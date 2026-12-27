// Minimal, dependency-free Markdown → React renderer for the Learn Hub render
// package. Builds React elements (never dangerouslySetInnerHTML), so content from
// the CMS is XSS-safe. Supports: #/##/### headings, paragraphs, **bold**,
// *italic*, `code`, [links](url), ![image](alt/url), - and 1. lists, --- rules.
import React from 'react'

// Visually-hidden but screen-reader-available (a11y, #2661).
export const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }

// Inline formatting within a single line → array of React nodes.
function renderInline(text, keyBase) {
  const nodes = []
  let rest = text
  let i = 0
  // Order matters: images before links (both use the `](` shape).
  const patterns = [
    { re: /!\[([^\]]*)\]\(([^)\s]+)\)/, make: (m, k) => <img key={k} src={m[2]} alt={m[1]} loading="lazy" style={{ maxWidth: '100%', borderRadius: 8 }} /> },
    { re: /\[([^\]]+)\]\(([^)\s]+)\)/, make: (m, k) => {
      const ext = /^https?:/.test(m[2])
      // External links open in a new tab; announce that to screen readers and
      // use rel=noopener noreferrer (security + reverse-tabnabbing).
      return ext
        ? <a key={k} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}<span style={SR_ONLY}> (opens in a new tab)</span></a>
        : <a key={k} href={m[2]}>{m[1]}</a>
    } },
    { re: /\*\*([^*]+)\*\*/, make: (m, k) => <strong key={k}>{m[1]}</strong> },
    { re: /\*([^*]+)\*/, make: (m, k) => <em key={k}>{m[1]}</em> },
    { re: /`([^`]+)`/, make: (m, k) => <code key={k}>{m[1]}</code> },
  ]
  while (rest) {
    let best = null
    for (const p of patterns) {
      const m = p.re.exec(rest)
      if (m && (best === null || m.index < best.m.index)) best = { p, m }
    }
    if (!best) { nodes.push(rest); break }
    if (best.m.index > 0) nodes.push(rest.slice(0, best.m.index))
    nodes.push(best.p.make(best.m, `${keyBase}-${i++}`))
    rest = rest.slice(best.m.index + best.m[0].length)
  }
  return nodes
}

export function Markdown({ text }) {
  if (!text) return null
  const lines = String(text).replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let para = []
  let list = null // { ordered, items: [] }
  const flushPara = () => { if (para.length) { blocks.push({ type: 'p', text: para.join(' ') }); para = [] } }
  const flushList = () => { if (list) { blocks.push({ type: 'list', ...list }); list = null } }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) { flushPara(); flushList(); continue }
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    const ul = /^\s*[-*]\s+(.*)$/.exec(line)
    const ol = /^\s*\d+\.\s+(.*)$/.exec(line)
    if (line.trim() === '---') { flushPara(); flushList(); blocks.push({ type: 'hr' }); continue }
    if (h) { flushPara(); flushList(); blocks.push({ type: 'h', level: h[1].length, text: h[2] }); continue }
    if (ul || ol) {
      flushPara()
      const ordered = !!ol
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] } }
      list.items.push((ul || ol)[1])
      continue
    }
    flushList()
    para.push(line.trim())
  }
  flushPara(); flushList()

  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === 'h') { const Tag = `h${Math.min(b.level + 1, 4)}`; return <Tag key={i}>{renderInline(b.text, `h${i}`)}</Tag> }
        if (b.type === 'hr') return <hr key={i} />
        if (b.type === 'p') return <p key={i}>{renderInline(b.text, `p${i}`)}</p>
        if (b.type === 'list') {
          const Tag = b.ordered ? 'ol' : 'ul'
          return <Tag key={i}>{b.items.map((it, j) => <li key={j}>{renderInline(it, `l${i}-${j}`)}</li>)}</Tag>
        }
        return null
      })}
    </>
  )
}

export default Markdown
