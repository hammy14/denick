#!/usr/bin/env node
// Migrate existing Learn Hub content into the CMS as DRAFTS (unpublished), so the
// catalog + structure land in tex7275_Content without anything going live. The real
// prose lives inside interactive React components, so this migrates what's reliably
// extractable — titles, levels, slugs, summaries (as excerpt + seed body), sort
// order, CVI learning paths — flagged per site but unpublished for reviewed publishing.
// Idempotent: skips slugs/paths that already exist. Run from /Users/endimac/denick.
import fs from 'fs'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API = (process.env.PT_API_BASE || 'http://localhost:3001/api')
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']
const j = (m, p, b) => fetch(`${API}${p}`, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }).then(async r => [r.status, await r.json().catch(() => null)])
const seed = (src, summary) => `<!-- Migrated from ${src}. Review, expand the full prose, and add {{widget: key}} tools, then publish per site. -->\n\n${summary || ''}`

async function main() {
  // Existing slugs for idempotency. slugToId tracks ids across this run too, so a
  // slug shared by both sites (e.g. beginner-roadmap) becomes ONE article flagged
  // for BOTH sites and linked into the right paths — not dropped on the second pass.
  const [, al] = await j('GET', '/learn/articles')
  const have = new Set((al?.articles || []).map(a => a.slug))
  const slugToId = new Map((al?.articles || []).map(a => [a.slug, a.id]))
  const [, pl] = await j('GET', '/learn/paths')
  const havePaths = new Set((pl?.paths || []).map(p => p.slug))
  const pathSlugToId = new Map((pl?.paths || []).map(p => [p.slug, p.id]))
  let createdA = 0, createdP = 0, skipped = 0, reflagged = 0

  async function makeArticle({ slug, title, level, excerpt, src, sort, siteId }) {
    if (!slug || !title) return null
    if (have.has(slug)) {
      skipped++
      const id = slugToId.get(slug)
      // Ensure this site is flagged too (shared slug across sites). Only add the
      // flag if it isn't already present, to avoid clobbering a reviewed variant.
      if (id) {
        const [, one] = await j('GET', `/learn/articles/${id}`)
        if (one && !(one.sites || []).some(x => x.site_id === siteId)) { await j('PUT', `/learn/articles/${id}/sites/${siteId}`, { is_published: false }); reflagged++ }
      }
      return id || null
    }
    const [s, d] = await j('POST', '/learn/articles', { slug, title, level: LEVELS.includes(level) ? level : 'All', excerpt: (excerpt || '').slice(0, 500), body: seed(src, excerpt), status: 'draft', sort_order: sort })
    if (s !== 200) { console.warn('article fail', slug, d?.error); return null }
    have.add(slug); slugToId.set(slug, d.id); createdA++
    await j('PUT', `/learn/articles/${d.id}/sites/${siteId}`, { is_published: false }) // flagged, unpublished
    return d.id
  }

  // ── CardSparky (site 1): registry SECTIONS catalog ──────────────────────────
  const reg = fs.readFileSync('/Users/endimac/cardsparky/src/components/LearnHub/learnRegistry.js', 'utf8')
  const secBody = reg.slice(reg.indexOf('export const SECTIONS'))
  const blocks = secBody.match(/\{[^{}]*?key:\s*'[^']+'[^{}]*?\}/gs) || []
  let idx = 0
  for (const blk of blocks) {
    const g = re => (blk.match(re) || [])[1]
    await makeArticle({
      slug: g(/key:\s*'([^']+)'/), title: g(/title:\s*'([^']+)'/), level: g(/level:\s*'([^']+)'/),
      excerpt: g(/summary:\s*'((?:[^'\\]|\\.)*)'/)?.replace(/\\'/g, "'"), src: `CardSparky Learn Hub (section ${g(/key:\s*'([^']+)'/)})`, sort: idx++, siteId: 1,
    })
  }

  // ── CardVaultIndex (site 5): learningPaths array (paths + pages) ─────────────
  const lh = fs.readFileSync('/Users/endimac/cardvaultindex/src/pages/LearningHub.jsx', 'utf8')
  const arrStart = lh.indexOf('learningPaths = [')
  let paths = []
  if (arrStart >= 0) {
    // Extract the array literal (pure data, no JSX/functions) and eval it.
    let depth = 0, start = lh.indexOf('[', arrStart), end = -1
    for (let i = start; i < lh.length; i++) { if (lh[i] === '[') depth++; else if (lh[i] === ']') { depth--; if (depth === 0) { end = i; break } } }
    try { paths = new Function(`return ${lh.slice(start, end + 1)}`)() } catch (e) { console.warn('CVI learningPaths parse failed:', e.message) }
  }
  let psort = 0
  for (const path of paths) {
    const pslug = path.id
    let pathId = pathSlugToId.get(pslug) || null
    if (!havePaths.has(pslug)) {
      const [s, d] = await j('POST', '/learn/paths', { slug: pslug, title: path.title, description: path.description || '', level: 'All', status: 'draft' })
      if (s === 200) { pathId = d.id; createdP++; havePaths.add(pslug); pathSlugToId.set(pslug, d.id); await j('PUT', `/learn/paths/${pathId}/sites/5`, { is_published: false }) }
    }
    const itemIds = []
    let asort = psort
    for (const pg of (path.pages || [])) {
      const id = await makeArticle({ slug: String(pg.path || '').replace(/^\//, ''), title: pg.name, level: 'All', excerpt: pg.desc, src: `CardVaultIndex Learn Hub (${pg.path})`, sort: asort++, siteId: 5 })
      if (id) itemIds.push(id)
    }
    psort = asort
    if (pathId && itemIds.length) await j('PUT', `/learn/paths/${pathId}/items`, { articleIds: itemIds })
  }

  console.log(`Migration done. Articles created: ${createdA} (skipped existing: ${skipped}). Paths created: ${createdP}. All DRAFT + unpublished.`)
}
main().catch(e => { console.error('Error:', e.message); process.exit(1) })
