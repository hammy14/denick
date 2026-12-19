// ============================================================================
//  ingest-cards-pricecharting.mjs
//  Transform + load a reformatted PriceCharting CSV into a sport's Cards
//  catalog, and append a dated snapshot into card_price_history.
//
//  Runs from Denick (the single price-refresh home). One DB connection.
//
//  Usage:
//    node scripts/ingest-cards-pricecharting.mjs --file=./templateinsert.csv
//    node scripts/ingest-cards-pricecharting.mjs --file=data.csv --sport=baseball
//    node scripts/ingest-cards-pricecharting.mjs --file=data.csv --dry-run
//    node scripts/ingest-cards-pricecharting.mjs --file=data.csv --date=2026-07-07
//
//  Flags:
//    --file=PATH     (required) CSV to ingest
//    --sport=KEY     sport key (default: baseball) -> picks db + set table
//    --date=YYYY-MM-DD  snapshot date for history (default: today)
//    --dry-run       parse + report only, write nothing
//    --chunk=N       upsert batch size (default: 500)
//
//  Expected CSV header (order-independent; matched by name):
//    id, loose-price, cib-price, new-price, graded-price, box-only-price,
//    manual-only-price, bgs-10-price, condition-17-price, condition-18-price,
//    retail-loose-buy, retail-loose-sell, retail-cib-buy, retail-cib-sell,
//    retail-new-buy, retail-new-sell, upc, sales-volume, epid, release-date,
//    Card Number, Player, set_id
// ============================================================================

import mysql from 'mysql2/promise.js'
import fs from 'node:fs'

// ── sport -> { db, setTable, priceIdCol } ──────────────────────────────────
// Baseball maps against SportsCardsPro, so the price id lands in
// sportscardspro_id. Adjust per sport as their id source is confirmed.
const SPORTS = {
  baseball:   { db: 'tex7275_Baseball',   setTable: 'BaseballSets', priceIdCol: 'sportscardspro_id' },
  basketball: { db: 'tex7275_Basketball', setTable: 'BKSets',       priceIdCol: 'sportscardspro_id' },
  football:   { db: 'tex7275_Football',   setTable: 'FootballSets', priceIdCol: 'sportscardspro_id' },
  hockey:     { db: 'tex7275_Hockey',     setTable: 'HockeySets',   priceIdCol: 'sportscardspro_id' },
  soccer:     { db: 'tex7275_Soccer',     setTable: 'Sets',         priceIdCol: 'sportscardspro_id' },
}

// ── args ────────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const [k, v] = a.replace(/^--/, '').split('=')
    return [k, v === undefined ? true : v]
  })
)

const filePath = args.file
const sportKey = (args.sport || 'baseball').toLowerCase()
const dryRun   = !!args['dry-run']
const chunkSize = Number(args.chunk) || 500
const snapDate = args.date || new Date().toISOString().slice(0, 10)

if (!filePath) {
  console.error('ERROR: --file=PATH is required')
  process.exit(1)
}
const sport = SPORTS[sportKey]
if (!sport) {
  console.error(`ERROR: unknown --sport=${sportKey}. Known: ${Object.keys(SPORTS).join(', ')}`)
  process.exit(1)
}
if (!fs.existsSync(filePath)) {
  console.error(`ERROR: file not found: ${filePath}`)
  process.exit(1)
}

// ── transforms ────────────────────────────────────────────────────────────
// money: "$1.85 " -> 1.85 ; ""/"-"/null -> null
function toMoney (raw) {
  if (raw == null) return null
  const s = String(raw).replace(/\$/g, '').replace(/,/g, '').trim()
  if (s === '' || s === '-') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
// int: "123" -> 123 ; ""/null -> null
function toInt (raw) {
  if (raw == null) return null
  const s = String(raw).replace(/,/g, '').trim()
  if (s === '') return null
  const n = parseInt(s, 10)
  return Number.isFinite(n) ? n : null
}
// M/D/YY -> YYYY-MM-DD (assume 20YY for YY < 70, else 19YY) ; "" -> null
function toDate (raw) {
  if (raw == null) return null
  const s = String(raw).trim()
  if (s === '') return null
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
  if (!m) return null
  let [, mm, dd, yy] = m
  let year = parseInt(yy, 10)
  if (yy.length === 2) year = year < 70 ? 2000 + year : 1900 + year
  const mo = String(parseInt(mm, 10)).padStart(2, '0')
  const da = String(parseInt(dd, 10)).padStart(2, '0')
  return `${year}-${mo}-${da}`
}
function toText (raw) {
  if (raw == null) return ''
  return String(raw).trim()
}

// ── minimal RFC-4180 CSV parser (handles quotes, commas, BOM, CRLF) ────────
function parseCsv (text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1) // strip BOM
  const rows = []
  let row = [], field = '', inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += c
    } else {
      if (c === '"') inQuotes = true
      else if (c === ',') { row.push(field); field = '' }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else if (c === '\r') { /* ignore, handled by \n */ }
      else field += c
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows
}

// ── header -> Cards column map ──────────────────────────────────────────────
// CSV header (normalized lower) -> our transform target
const PRICE_COLS = {
  'loose-price':        'loose_price',
  'cib-price':          'grade7_price',
  'new-price':          'grade8_price',
  'graded-price':       'grade9_price',
  'box-only-price':     'grade95_price',
  'manual-only-price':  'psa10_price',
  'bgs-10-price':       'bgs10_price',
  'condition-17-price': 'cgc10_price',
  'condition-18-price': 'sgc10_price',
  'retail-loose-buy':   'retail_loose_buy',
  'retail-loose-sell':  'retail_loose_sell',
  'retail-cib-buy':     'retail_cib_buy',
  'retail-cib-sell':    'retail_cib_sell',
  'retail-new-buy':     'retail_new_buy',
  'retail-new-sell':    'retail_new_sell',
}

// Column list written to Cards (order matters for the INSERT).
const CARD_COLS = [
  'set_id', 'Number', 'Name', 'release_date', 'upc', 'epid', 'sales_volume',
  sport.priceIdCol, // sportscardspro_id (or pricecharting_id per sport)
  'loose_price', 'grade7_price', 'grade8_price', 'grade9_price', 'grade95_price',
  'psa10_price', 'bgs10_price', 'cgc10_price', 'sgc10_price',
  'retail_loose_buy', 'retail_loose_sell', 'retail_cib_buy', 'retail_cib_sell',
  'retail_new_buy', 'retail_new_sell',
  'price_updated_at',
]

async function main () {
  const raw = fs.readFileSync(filePath, 'utf8')
  const rows = parseCsv(raw).filter(r => r.length > 1 || (r.length === 1 && r[0].trim() !== ''))
  if (!rows.length) { console.error('ERROR: empty file'); process.exit(1) }

  const header = rows[0].map(h => h.trim().toLowerCase())
  const idx = name => header.indexOf(name)

  const iId    = idx('id')
  const iNum   = idx('card number')
  const iName  = idx('player')
  const iSet   = idx('set_id')
  const iDate  = idx('release-date')
  const iUpc   = idx('upc')
  const iEpid  = idx('epid')
  const iVol   = idx('sales-volume')
  if (iId < 0 || iSet < 0) {
    console.error('ERROR: CSV must contain "id" and "set_id" columns')
    process.exit(1)
  }

  const priceIdx = {} // CardsCol -> csv column index
  for (const [csvCol, cardCol] of Object.entries(PRICE_COLS)) {
    priceIdx[cardCol] = idx(csvCol)
  }

  // run timestamp tags exactly the rows touched this run (for the history pass)
  const runTs = new Date().toISOString().slice(0, 19).replace('T', ' ')

  const records = []
  let skipped = 0
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]
    const priceId = toText(row[iId])
    if (!priceId) { skipped++; continue }
    const rec = {
      set_id:            toInt(row[iSet]),
      Number:            iNum  >= 0 ? toText(row[iNum]) : '',
      Name:              iName >= 0 ? toText(row[iName]) : '',
      release_date:      iDate >= 0 ? toDate(row[iDate]) : null,
      upc:               iUpc  >= 0 ? toText(row[iUpc]) : '',
      epid:              iEpid >= 0 ? toText(row[iEpid]) : '',
      sales_volume:      iVol  >= 0 ? toInt(row[iVol]) : null,
      [sport.priceIdCol]: priceId,
      price_updated_at:  runTs,
    }
    for (const [cardCol, ci] of Object.entries(priceIdx)) {
      rec[cardCol] = ci >= 0 ? toMoney(row[ci]) : null
    }
    records.push(rec)
  }

  console.log('─'.repeat(64))
  console.log(`Sport      : ${sportKey}  (${sport.db}.Cards, id -> ${sport.priceIdCol})`)
  console.log(`File       : ${filePath}`)
  console.log(`Snapshot   : ${snapDate}`)
  console.log(`Parsed     : ${records.length} rows  (skipped ${skipped} with no id)`)
  const withSet = records.filter(r => r.set_id != null).length
  console.log(`With set_id: ${withSet} / ${records.length}`)
  if (records.length) {
    const s = records[0]
    console.log('Sample     :', JSON.stringify({
      [sport.priceIdCol]: s[sport.priceIdCol], set_id: s.set_id,
      Name: s.Name, Number: s.Number, loose_price: s.loose_price,
      release_date: s.release_date,
    }))
  }
  console.log('─'.repeat(64))

  if (dryRun) {
    console.log('DRY RUN — no database writes performed.')
    return
  }

  const pool = mysql.createPool({
    host: '132.148.76.22',
    user: 'tex7275_TexSparky',
    password: 'Sparky#2020',
    database: sport.db,
    waitForConnections: true,
    connectionLimit: 2,
    queueLimit: 0,
    multipleStatements: false,
  })

  try {
    const conn = await pool.getConnection()
    try {
      const placeholders = '(' + CARD_COLS.map(() => '?').join(',') + ')'
      // update every price/structure column on conflict; keep created_at
      const updateCols = CARD_COLS.filter(c => c !== sport.priceIdCol)
      const updateClause = updateCols.map(c => `${c}=VALUES(${c})`).join(', ')

      let upserted = 0
      for (let i = 0; i < records.length; i += chunkSize) {
        const chunk = records.slice(i, i + chunkSize)
        const sql =
          `INSERT INTO Cards (${CARD_COLS.join(',')}) VALUES ` +
          chunk.map(() => placeholders).join(',') +
          ` ON DUPLICATE KEY UPDATE ${updateClause}`
        const params = []
        for (const rec of chunk) for (const col of CARD_COLS) params.push(rec[col])
        const [res] = await conn.query(sql, params)
        upserted += chunk.length
        process.stdout.write(`\r  upserted ${upserted}/${records.length} ...`)
      }
      process.stdout.write('\n')

      // history snapshot: one INSERT..SELECT over just the rows touched this run
      const [hist] = await conn.query(
        `INSERT INTO card_price_history
           (card_id, snap_date, loose_price, psa10_price,
            retail_loose_buy, retail_cib_buy, retail_new_buy,
            retail_loose_sell, retail_cib_sell, retail_new_sell, sales_volume)
         SELECT id, ?, loose_price, psa10_price,
                retail_loose_buy, retail_cib_buy, retail_new_buy,
                retail_loose_sell, retail_cib_sell, retail_new_sell, sales_volume
         FROM Cards
         WHERE price_updated_at = ?
         ON DUPLICATE KEY UPDATE
           loose_price=VALUES(loose_price), psa10_price=VALUES(psa10_price),
           retail_loose_buy=VALUES(retail_loose_buy), retail_cib_buy=VALUES(retail_cib_buy),
           retail_new_buy=VALUES(retail_new_buy), retail_loose_sell=VALUES(retail_loose_sell),
           retail_cib_sell=VALUES(retail_cib_sell), retail_new_sell=VALUES(retail_new_sell),
           sales_volume=VALUES(sales_volume)`,
        [snapDate, runTs]
      )

      console.log(`✓ Cards upserted : ${upserted}`)
      console.log(`✓ History rows   : ${hist.affectedRows} (snap_date ${snapDate})`)
    } finally {
      conn.release()
    }
  } catch (err) {
    console.error('\nERROR:', err.message)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

main()
