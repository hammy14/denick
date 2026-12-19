// Lightweight, dependency-free RSS/Atom parsing + manufacturer-news fetch pipeline.
// Fetched feed content is UNTRUSTED: we strip tags, clamp lengths, and route every
// item into the "pending" review queue for a human to approve before it goes live.

const UA = 'Mozilla/5.0 (compatible; CardSparkyNewsBot/1.0; +https://cardsparky.com)'

// Seed feeds (CardSparky = site 1). Google News search feeds are reliable and
// not bot-blocked; admins can add/edit real manufacturer feeds in the UI.
const gnews = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`
export const SEED_FEEDS = [
  { site_id: 1, name: 'Topps',        rss_url: gnews('"Topps" trading cards') },
  { site_id: 1, name: 'Panini',       rss_url: gnews('"Panini" trading cards') },
  { site_id: 1, name: 'Upper Deck',   rss_url: gnews('"Upper Deck" trading cards') },
  { site_id: 1, name: 'Bowman',       rss_url: gnews('"Bowman" baseball cards') },
  { site_id: 1, name: 'Leaf',         rss_url: gnews('"Leaf" trading cards') },
  { site_id: 1, name: 'Fanatics',     rss_url: gnews('"Fanatics" trading cards') },
  { site_id: 1, name: 'Donruss',      rss_url: gnews('"Donruss" cards') },
  { site_id: 1, name: 'Cardboard Connection', rss_url: 'https://www.cardboardconnection.com/feed' },
]

export async function ensureFeedsTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS manufacturer_feeds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL DEFAULT 1,
    name VARCHAR(255) NOT NULL,
    rss_url VARCHAR(1000) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    last_fetched_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`).catch(() => {})
  const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM manufacturer_feeds').catch(() => [[{ cnt: 1 }]])
  if (cnt === 0) {
    for (const f of SEED_FEEDS) {
      await pool.query('INSERT INTO manufacturer_feeds (site_id, name, rss_url, enabled) VALUES (?, ?, ?, 1)',
        [f.site_id, f.name, f.rss_url]).catch(() => {})
    }
  }
}

function decodeEntities(s = '') {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#0*39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'))
  return m ? m[1] : ''
}

function extractLink(block) {
  // Atom: <link href="..."/>  (prefer rel="alternate" or no rel)
  const atom = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)
  if (atom && atom[1]) return decodeEntities(atom[1])
  // RSS: <link>URL</link>
  const rss = block.match(/<link>([\s\S]*?)<\/link>/i)
  return rss ? decodeEntities(rss[1]) : ''
}

function extractImage(block) {
  const m =
    block.match(/<media:content[^>]*url=["']([^"']+)["']/i) ||
    block.match(/<media:thumbnail[^>]*url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image/i)
  return m ? decodeEntities(m[1]) : ''
}

// Parse RSS 2.0 <item> or Atom <entry>. Returns normalized items.
export function parseFeed(xml = '') {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []
  const items = []
  for (const b of blocks) {
    const title = decodeEntities(tag(b, 'title'))
    if (!title) continue
    const url = extractLink(b)
    const summary = decodeEntities(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content'))
    const rawDate = tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date')
    const d = rawDate ? new Date(decodeEntities(rawDate)) : null
    const published_at = d && !isNaN(d.getTime()) ? d : null
    const srcM = b.match(/<source[^>]*>([\s\S]*?)<\/source>/i)
    const source = srcM ? decodeEntities(srcM[1]) : ''
    items.push({ title, url, summary, published_at, source, image_url: extractImage(b) })
  }
  return items
}

export async function fetchFeedItems(url, { timeoutMs = 12000 } = {}) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const xml = await res.text()
    return parseFeed(xml)
  } finally {
    clearTimeout(t)
  }
}

// Fetch all enabled feeds and insert new items into the news review queue as
// status=pending. Dedupe by (site_id, url). Returns a run summary.
export async function runNewsFetch(pools, { siteId = null, maxPerFeed = 25 } = {}) {
  const pool = pools['tex7275_Content']
  await ensureFeedsTable(pool)
  const [feeds] = await pool.query(
    `SELECT * FROM manufacturer_feeds WHERE enabled = 1 ${siteId ? 'AND site_id = ?' : ''}`,
    siteId ? [siteId] : []
  )
  let fetched = 0, inserted = 0, skipped = 0
  const errors = []
  for (const f of feeds) {
    try {
      const items = (await fetchFeedItems(f.rss_url)).slice(0, maxPerFeed)
      for (const it of items) {
        fetched++
        if (!it.url) { skipped++; continue }
        // Per-item isolation: one bad row must not lose the rest of the feed.
        try {
          const [ex] = await pool.query('SELECT id FROM news WHERE site_id = ? AND url = ? LIMIT 1', [f.site_id, it.url])
          if (ex.length) { skipped++; continue }
          await pool.query(
            `INSERT INTO news (site_id, title, summary, url, source, image_url, published_at, status, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 'rss')`,
            [
              f.site_id,
              it.title.slice(0, 500),
              it.summary ? it.summary.slice(0, 5000) : null,
              it.url.slice(0, 1000),
              (it.source || f.name).slice(0, 255),
              it.image_url ? it.image_url.slice(0, 1000) : null,
              it.published_at,
            ]
          )
          inserted++
        } catch (itemErr) {
          skipped++
          errors.push(`${f.name} item: ${itemErr.code || itemErr.message}`)
        }
      }
      await pool.query('UPDATE manufacturer_feeds SET last_fetched_at = NOW() WHERE id = ?', [f.id]).catch(() => {})
    } catch (e) {
      errors.push(`${f.name}: ${e.message}`)
    }
  }
  return { feeds: feeds.length, fetched, inserted, skipped, errors }
}
