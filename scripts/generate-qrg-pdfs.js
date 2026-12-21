#!/usr/bin/env node
/**
 * Generate a Denick-branded PDF QRG and Admin QRG for every tab/page and file
 * them (shared, site_id NULL) in the QRG & Docs library.
 *
 * PDFs are written to the local doc-store; the DB record (shared tex7275_Content)
 * points at the filename. Because local and the VPS do NOT share doc-store, run
 * the companion rsync (see README note / the deploy step) to copy the generated
 * PDFs to the server too.
 *
 * Idempotent: re-running overwrites the PDFs and updates the matching records.
 *
 * Usage:  node scripts/generate-qrg-pdfs.js
 */
import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import mysql from 'mysql2/promise'
import PDFDocument from 'pdfkit'
import { ALL_NAV_GROUPS } from '../src/config/nav.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DOC_STORE = path.join(__dirname, '..', 'doc-store')
fs.mkdirSync(DOC_STORE, { recursive: true })

// ── Denick brand ────────────────────────────────────────────────────────────
const NAVY = '#1b2a6b', BLUE = '#3b82f6', AMBER = '#f59e0b'
const TEXT = '#1e293b', MUTED = '#64748b', LIGHT = '#eef2f7', HAIR = '#dbe2ec'
const PAGE_W = 612, MARGIN = 54, CONTENT_W = PAGE_W - MARGIN * 2

// ── Per-tab facts (same source used for the library content) ─────────────────
const FACTS = {
  dashboard: { access: 'Admin & Viewer', p: 'The home screen for the selected site: at-a-glance KPIs plus quick actions and recent activity.', t: ['Read the KPI cards (active projects, open tasks, tasks done, posts published, social accounts, system health).', 'Use the primary buttons to create a Project, Task (Cmd+K), Post, or Announcement.', 'Open the grouped menus (Templates, Tasks, Automation, Reports, Tools) for less-common actions.', 'Switch the Overview / Kanban / Tasks / Alerts views to drill into work.'], tip: ['Press Cmd+K (Ctrl+K) anywhere to create a task fast.'], data: 'Projects, social analytics, DB health and activity feed for the active site.', ep: ['GET /api/pt/projects', 'GET /api/social/analytics', 'GET /api/health', 'GET /api/activity'] },
  projects: { access: 'Admin & Viewer', p: 'Full project and task management for the site - phases, Kanban, templates, dependencies and progress.', t: ['Create and edit projects and their tasks.', 'Move tasks across the Kanban board.', 'Group tasks by phase and track completion.', 'Use templates and dependencies to plan work.'], data: 'Project Tracker tables.', ep: ['GET/POST /api/pt/projects', '/api/pt/tasks'] },
  announcements: { p: 'Create and publish announcements that appear on the public site.', t: ['Add, edit, schedule and publish announcements.', 'Unpublish or delete items no longer needed.'], data: 'tex7275_Content - announcements' },
  tips: { p: 'Manage the hobby tips shown on the site.', t: ['Add, edit and order tips.', 'Publish or hide tips.'], data: 'tex7275_Content - tips' },
  news: { p: 'Manage hobby news items for the site.', t: ['Create and edit news entries.', 'Publish or archive items.'], data: 'tex7275_Content - news' },
  affiliates: { p: 'Manage the site affiliate cards AND the central Affiliate Tracking IDs that every site reads at runtime.', t: ['Edit affiliate cards shown on the site.', 'In the Affiliate Tracking IDs panel, select a site and enter its Amazon tag, eBay campaign ID and TCGplayer Impact URL, then Save.'], tip: ['IDs saved here flow to each site within ~10 minutes via /api/affiliate/config - no rebuild needed.'], data: 'tex7275_Content - affiliate_cards, affiliate_settings', ep: ['GET/PUT /api/affiliate-settings', 'GET /api/affiliate/cards'] },
  articles: { p: 'Author and manage long-form articles for the site.', t: ['Create, edit and publish articles.', 'Use the rich text / markdown editor.'], data: 'tex7275_Content - articles' },
  'social-accounts': { p: 'Connect and configure the site social media accounts.', t: ['Add handles and profile URLs per platform (Facebook, Instagram, Twitter, YouTube, TikTok, Reddit).', 'Activate or deactivate accounts.'], data: 'tex7275_Social - social_accounts' },
  'social-posts': { p: 'Compose, schedule and publish social posts.', t: ['Write a post and attach media.', 'Schedule for later or publish now.', 'Track post status.'] },
  'social-calendar': { p: 'Calendar view of scheduled and published social posts.', t: ['See posts by day/week.', 'Spot gaps and rebalance the schedule.'] },
  'social-analytics': { access: 'Admin & Viewer', p: 'Engagement and reach analytics across the site social accounts.', t: ['Review totals and published counts.', 'Compare performance across platforms.'] },
  'social-reddit': { p: 'Manage Reddit posting and monitoring for the site.', t: ['Configure subreddits and post.', 'Monitor activity.'] },
  'pp-leagues': { p: 'Manage soccer leagues (Soccer Beacon sites).', t: ['Add and edit leagues.', 'Set which leagues the site covers.'], note: 'Only visible for sites with the Soccer module enabled.' },
  'pp-teams': { p: 'Manage soccer teams.', t: ['Add and edit teams and crests.'], note: 'Soccer module only.' },
  'pp-players': { p: 'Manage players.', t: ['Add and edit player records.'], note: 'Soccer module only.' },
  'pp-matches': { p: 'Manage matches and fixtures.', t: ['Review fixtures and results.'], note: 'Soccer module only.' },
  'pp-articles': { p: 'Manage soccer articles.', t: ['Author match/league articles.'], note: 'Soccer module only.' },
  'pp-sync': { access: 'Admin', p: 'Sync league/team/match data from the external football data provider.', t: ['Trigger a data sync.', 'Review sync status and last run.'], note: 'Soccer module only. Uses an external API key configured server-side.' },
  'seo-research': { p: 'Keyword and SEO opportunity research for the site.', t: ['Research keywords and difficulty.', 'Save opportunities to act on.'] },
  'seo-audit': { p: 'Run through the SEO audit checklist for the site.', t: ['Work the checklist items.', 'Track what is done vs outstanding.'] },
  analytics: { access: 'Admin & Viewer', p: 'Content performance analytics for the site.', t: ['Review content metrics and trends.'] },
  'system-metrics': { access: 'Admin', p: 'Server and system metrics for monitoring.', t: ['Watch CPU/memory/throughput.'] },
  'rank-tracking': { p: 'Track keyword search rankings over time.', t: ['Add keywords to track.', 'Review rank movement.'] },
  'search-console': { p: 'Google Search Console data surfaced in the portal.', t: ['Review impressions, clicks and queries.'], note: 'Requires a Search Console connection.' },
  'user-behavior': { p: 'User behavior and heatmap insights.', t: ['Review interaction heatmaps and journeys.'] },
  'terminal-health': { access: 'Admin', p: 'Health dashboard for terminal/service instances.', t: ['See each instance status at a glance.'], data: 'Terminal Operations tables' },
  'terminal-control': { access: 'Admin', p: 'Start, stop and restart terminal instances.', t: ['Run instance actions.', 'Trigger rolling restarts.'], ep: ['PUT /api/terminal/instances/:id/action', 'POST /api/terminal/instances/rolling-restart'] },
  'terminal-alerts': { access: 'Admin', p: 'Operational alerts and notifications.', t: ['Review and acknowledge alerts.'] },
  'terminal-logs': { access: 'Admin', p: 'System logs with filtering and export.', t: ['Filter logs.', 'Export or clean up old logs.'], ep: ['GET /api/terminal/logs', 'GET /api/terminal/logs/export'] },
  'terminal-performance': { access: 'Admin', p: 'Performance metrics, trends and anomaly detection.', t: ['Review trends.', 'Investigate anomalies.'], ep: ['GET /api/terminal/performance', 'GET /api/terminal/performance/anomalies'] },
  'terminal-backup': { access: 'Admin', p: 'Backup status - create, verify, restore and schedule backups.', t: ['Create a backup.', 'Verify or restore an existing backup.', 'Review the backup schedule.'], ep: ['GET/POST /api/terminal/backups'] },
  'terminal-config': { access: 'Admin', p: 'Operational configuration with change auditing.', t: ['Review and update configuration.'] },
  'terminal-runbooks': { access: 'Admin', p: 'Operational runbooks for common procedures.', t: ['Follow a runbook step by step.'] },
  'terminal-database': { access: 'Admin', p: 'Database monitoring for the stack.', t: ['Watch DB metrics and connections.'] },
  logo: { access: 'Admin & Viewer', p: 'Preview the active site logo at several sizes on light/dark backgrounds, plus the wordmark.', t: ['Review how the brand mark renders at each size.'] },
  users: { access: 'Admin', p: 'Manage portal users and their roles (admin/viewer).', t: ['Create, edit and deactivate users.', 'Set roles.'], data: 'tex7275_Auth - users' },
  databases: { access: 'Admin', p: 'Inspect the managed databases, tables and metrics.', t: ['Browse databases and tables.', 'Review connection/size metrics.'] },
  'login-history': { access: 'Admin', p: 'Audit trail of portal logins.', t: ['Review who signed in and when.'] },
  permissions: { access: 'Admin', p: 'Manage fine-grained admin permissions.', t: ['Grant or revoke permissions.'] },
  sites: { access: 'Admin', p: 'The site registry - the source of truth for every managed site.', t: ['Add a site (Quick Add or New Site Wizard).', 'Edit name, domain, ports, database and capabilities.', 'Share a site via QR code.', 'Delete a site.'], tip: ['Capabilities set here drive which tabs each site sees (see Tab Matrix).'], data: 'tex7275_Auth - sites', ep: ['GET/POST/PUT/DELETE /api/sites'] },
  'tab-matrix': { access: 'Admin & Viewer', p: 'A matrix of every sidebar tab (rows) against every site (columns), with each site logo, domain and live status.', t: ['Scan availability per tab/site.', 'Expand/collapse sections.', 'Open a site from its live link.'], data: 'Derived from each site capabilities + live status probe', ep: ['GET /api/sites/status'] },
  qrg: { access: 'Admin', p: 'This document library - QRGs, admin runbooks, screenshots and links, per site plus a shared set.', t: ['Browse by category and search.', 'Upload a file (PDF/image, up to 10MB).', 'Write a markdown doc or add a link.', 'Edit or delete documents.'], tip: ['Docs filed as Shared appear for every site.'], data: 'tex7275_Content - site_documents (+ private doc-store for files)', ep: ['GET/POST/PUT/DELETE /api/site-documents', 'POST /api/site-documents/upload'] },
  'plan-requests': { access: 'Admin', p: 'Approve or reject user subscription upgrade requests.', t: ['Review pending requests.', 'Approve (applies the plan) or reject.'], ep: ['POST /api/auth/plan-requests/:id/approve', 'POST /api/auth/plan-requests/:id/reject'] },
  environment: { access: 'Admin', p: 'Environment & Ops - each site configuration plus local dev and production status, with run commands.', t: ['Scan the all-sites overview (local FE/BE + prod live).', 'Open the selected site API URLs, DB, modules and run commands.', 'Copy a start command or open a local URL.'], tip: ['Local dev status only shows when you run the portal locally.'], data: 'sites registry + live probes', ep: ['GET /api/sites/:id/environment', 'GET /api/sites/ops-status'] },
}

const titleCase = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())

// ── PDF drawing helpers ───────────────────────────────────────────────────────
function header(doc, variant) {
  doc.save()
  doc.rect(0, 0, PAGE_W, 96).fill(NAVY)
  // logo mark
  doc.roundedRect(MARGIN, 28, 40, 40, 8).fill(AMBER)
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('D', MARGIN + 11, 36)
  // wordmark
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('DENICK', MARGIN + 54, 32)
  doc.fillColor('#c7d2f0').font('Helvetica').fontSize(8).text('A D M I N   P O R T A L', MARGIN + 56, 60)
  // badge
  const badge = variant === 'admin' ? 'ADMIN QRG' : 'QUICK REFERENCE'
  const bw = doc.font('Helvetica-Bold').fontSize(9).widthOfString(badge) + 22
  const bx = PAGE_W - MARGIN - bw
  doc.roundedRect(bx, 36, bw, 24, 12).fill(variant === 'admin' ? BLUE : AMBER)
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9).text(badge, bx + 11, 43)
  doc.restore()
  doc.y = 120
  doc.x = MARGIN
}

function ensureSpace(doc, h) {
  if (doc.y + h > 792 - 72) { doc.addPage(); doc.y = 72; doc.x = MARGIN }
}
function title(doc, text) {
  ensureSpace(doc, 40)
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(20).text(text, MARGIN, doc.y, { width: CONTENT_W })
  doc.moveDown(0.2)
}
function meta(doc, text) {
  doc.fillColor(MUTED).font('Helvetica').fontSize(9).text(text, { width: CONTENT_W })
  doc.moveTo(MARGIN, doc.y + 6).lineTo(PAGE_W - MARGIN, doc.y + 6).strokeColor(HAIR).lineWidth(1).stroke()
  doc.moveDown(1)
}
function para(doc, text) {
  ensureSpace(doc, 40)
  doc.fillColor(TEXT).font('Helvetica').fontSize(10.5).text(text, { width: CONTENT_W, lineGap: 2 })
  doc.moveDown(0.8)
}
function heading(doc, text, color = BLUE) {
  ensureSpace(doc, 30)
  const y = doc.y
  doc.rect(MARGIN, y + 2, 4, 13).fill(color)
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(12).text(text, MARGIN + 12, y, { width: CONTENT_W - 12 })
  doc.moveDown(0.4)
}
function bullets(doc, items, { mono = false } = {}) {
  items.forEach(it => {
    ensureSpace(doc, 22)
    const y = doc.y
    doc.fillColor(AMBER).font('Helvetica-Bold').fontSize(10.5).text('•', MARGIN + 4, y)
    doc.fillColor(TEXT).font(mono ? 'Courier' : 'Helvetica').fontSize(mono ? 9.5 : 10.5)
      .text(it, MARGIN + 18, y, { width: CONTENT_W - 18, lineGap: 1.5 })
    doc.moveDown(0.25)
  })
  doc.moveDown(0.5)
}
function callout(doc, text) {
  ensureSpace(doc, 46)
  const y = doc.y
  const h = doc.font('Helvetica-Oblique').fontSize(9.5).heightOfString(text, { width: CONTENT_W - 24 }) + 16
  doc.roundedRect(MARGIN, y, CONTENT_W, h, 6).fill(LIGHT)
  doc.rect(MARGIN, y, 4, h).fill(AMBER)
  doc.fillColor(NAVY).font('Helvetica-Oblique').fontSize(9.5).text('Note:  ' + text, MARGIN + 16, y + 8, { width: CONTENT_W - 24 })
  doc.y = y + h + 10
}
function footers(doc) {
  const range = doc.bufferedPageRange()
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i)
    // Writing in the footer band is below the bottom margin; zero it (and
    // disable line-breaking) so pdfkit doesn't treat it as overflow and add
    // blank pages.
    doc.page.margins.bottom = 0
    const y = 792 - 48
    doc.moveTo(MARGIN, y).lineTo(PAGE_W - MARGIN, y).strokeColor(HAIR).lineWidth(1).stroke()
    doc.fillColor(MUTED).font('Helvetica').fontSize(8)
      .text(`Denick Admin Portal  ·  Quick Reference  ·  ${new Date().toLocaleDateString()}`, MARGIN, y + 8, { lineBreak: false })
    doc.fillColor(MUTED).font('Helvetica').fontSize(8)
      .text(`Page ${i + 1} of ${range.count}`, PAGE_W - MARGIN - 80, y + 8, { width: 80, align: 'right', lineBreak: false })
  }
}

function renderPdf(outPath, draw) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: MARGIN, bufferPages: true })
    const stream = fs.createWriteStream(outPath)
    doc.pipe(stream)
    draw(doc)
    footers(doc)
    doc.end()
    stream.on('finish', resolve)
    stream.on('error', reject)
  })
}

function drawQRG(doc, label, group, path_, f) {
  header(doc, 'qrg')
  title(doc, `${label} — Quick Reference Guide`)
  meta(doc, `Location:  ${group}  >  ${label}        Path:  ${path_}`)
  para(doc, f.p || `The ${label} page in the ${group} section.`)
  if (f.note) callout(doc, f.note)
  heading(doc, 'Getting here')
  bullets(doc, ['Sign in to the Denick Admin Portal.', 'Choose the target site in the site selector (top-left).', `In the sidebar, open ${group} > ${label}.`])
  heading(doc, 'What you can do')
  bullets(doc, f.t || ['Review and manage the items on this page.'])
  if (f.tip && f.tip.length) { heading(doc, 'Tips', AMBER); bullets(doc, f.tip) }
}

function drawAdmin(doc, label, group, path_, f) {
  const access = f.access || 'Admin'
  header(doc, 'admin')
  title(doc, `${label} — Admin QRG`)
  meta(doc, `Module:  ${group}  >  ${label}        Path:  ${path_}        Access:  ${access}`)
  para(doc, f.p || `Administration notes for the ${label} page.`)
  if (f.note) callout(doc, f.note)
  heading(doc, 'Access & scope')
  bullets(doc, [`Role required: ${access}.`, 'Scoped to the active site selected in the site switcher (shared/global items noted otherwise).'])
  heading(doc, 'Data source')
  bullets(doc, [f.data || 'Portal application database for this module.'])
  if (f.ep && f.ep.length) { heading(doc, 'Related API endpoints'); bullets(doc, f.ep, { mono: true }) }
  heading(doc, 'Troubleshooting', '#ef4444')
  bullets(doc, [
    'Empty or stale data: confirm the correct site is selected and refresh; check the backend via Environment & Ops > Sites Overview.',
    `Permission denied (403): the action needs the ${access} role.`,
    'Nothing saves: check the browser network tab and API health at /api/health.',
  ])
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT || 3306), database: 'tex7275_Content',
  })
  await conn.query(`CREATE TABLE IF NOT EXISTS site_documents (
    id INT AUTO_INCREMENT PRIMARY KEY, site_id INT NULL,
    category VARCHAR(20) NOT NULL DEFAULT 'other', kind VARCHAR(12) NOT NULL DEFAULT 'markdown',
    title VARCHAR(255) NOT NULL, description VARCHAR(1000) DEFAULT '', tags VARCHAR(500) DEFAULT '',
    content MEDIUMTEXT NULL, file_name VARCHAR(255) DEFAULT '', file_path VARCHAR(255) DEFAULT '',
    mime_type VARCHAR(120) DEFAULT '', size_bytes INT DEFAULT 0, url VARCHAR(1000) DEFAULT '',
    sort_order INT DEFAULT 0, uploaded_by VARCHAR(120) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_cat (category))`)

  // Some labels repeat across groups (e.g. "Articles" in Content and Soccer
  // Beacon). Qualify those with their group so titles are unique and clear.
  const labelCount = {}
  ALL_NAV_GROUPS.forEach(g => g.items.forEach(i => { labelCount[i.label] = (labelCount[i.label] || 0) + 1 }))
  const displayName = (label, gLabel) => labelCount[label] > 1 ? `${label} (${gLabel})` : label

  // Clean slate for generated docs, then insert fresh (keyed per tab).
  await conn.query("DELETE FROM site_documents WHERE tags LIKE '%generated%' AND site_id IS NULL")

  let n = 0
  const insertFile = async (title_, category, tags, description, fileName, filePath, size) => {
    await conn.query('INSERT INTO site_documents (site_id, category, kind, title, description, tags, file_name, file_path, mime_type, size_bytes, uploaded_by) VALUES (NULL,?,?,?,?,?,?,?,?,?,?)',
      [category, 'file', title_, description, tags, fileName, filePath, 'application/pdf', size, 'System'])
    n++
  }

  for (const group of ALL_NAV_GROUPS) {
    const gLabel = titleCase(group.label)
    for (const item of group.items) {
      const f = FACTS[item.key] || {}
      const name = displayName(item.label, gLabel)
      // QRG
      const qFile = `qrg-${item.key}.pdf`
      await renderPdf(path.join(DOC_STORE, qFile), d => drawQRG(d, name, gLabel, item.path, f))
      await insertFile(`${name} — QRG`, 'qrg', `qrg, generated, ${item.key}`,
        `Quick reference for ${name} (${gLabel}).`, `${name} - QRG.pdf`, qFile, fs.statSync(path.join(DOC_STORE, qFile)).size)
      // Admin QRG
      const aFile = `admin-qrg-${item.key}.pdf`
      await renderPdf(path.join(DOC_STORE, aFile), d => drawAdmin(d, name, gLabel, item.path, f))
      await insertFile(`${name} — Admin QRG`, 'admin_doc', `admin, qrg, generated, ${item.key}`,
        `Admin reference for ${name} (${gLabel}).`, `${name} - Admin QRG.pdf`, aFile, fs.statSync(path.join(DOC_STORE, aFile)).size)
    }
  }
  await conn.end()
  console.log(`✓ Branded PDF QRGs generated — ${n} documents (shared). Files in ${DOC_STORE}`)
}

main().catch(err => { console.error('Generate failed:', err.message); process.exit(1) })
