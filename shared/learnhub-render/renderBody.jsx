// Renders a Learn Hub article body: prose (Markdown) interleaved with interactive
// tools. Two token forms (the CMS ships keys + context, never code):
//   {{widget: key}}                     — embed the tool inline (per-site registry)
//   {{widget: key | k=v&k2=v2}}         — embed inline, pre-filled with context
//   {{tool: key | Label | k=v&k2=v2}}   — a "try it now" deep link to the tool's
//                                         route (per-site route map), context in
//                                         the query string
// Widgets resolve against a per-site registry (sports on CardSparky, TCG on
// CardVaultIndex); deep-link routes against a per-site `tools` map. Context is
// passed to embedded widgets as `context`/`query` props (tools opt in to reading
// it) and appended to deep-link URLs.
import React from 'react'
import { Markdown } from './markdown.jsx'

const TOKEN_RE = /\{\{\s*(widget|tool)\s*:\s*([a-z0-9-]+)\s*(?:\|([^}]*))?\}\}/gi

// Parse a "k=v&k2=v2" context string into a normalized query string + object.
function parseContext(raw) {
  const s = (raw || '').trim()
  if (!s) return { query: '', context: {} }
  try {
    const sp = new URLSearchParams(s)
    const context = {}
    for (const [k, v] of sp) context[k] = v
    return { query: sp.toString(), context }
  } catch {
    return { query: '', context: {} }
  }
}

export function ArticleBody({ body, widgets = {}, tools = {} }) {
  if (!body) return null
  const segments = []
  let last = 0
  let m
  TOKEN_RE.lastIndex = 0
  while ((m = TOKEN_RE.exec(body)) !== null) {
    if (m.index > last) segments.push({ type: 'prose', text: body.slice(last, m.index) })
    const kind = m[1].toLowerCase()
    const key = m[2].toLowerCase()
    const rest = m[3] || ''
    if (kind === 'tool') {
      // {{tool: key | Label | params}}
      const parts = rest.split('|')
      const label = (parts[0] || '').trim()
      const { query } = parseContext(parts[1])
      segments.push({ type: 'tool', key, label, query })
    } else {
      // {{widget: key | params}}
      segments.push({ type: 'widget', key, ...parseContext(rest) })
    }
    last = m.index + m[0].length
  }
  if (last < body.length) segments.push({ type: 'prose', text: body.slice(last) })

  return (
    <div className="learnhub-body">
      {segments.map((seg, i) => {
        if (seg.type === 'prose') return <Markdown key={i} text={seg.text} />

        if (seg.type === 'tool') {
          const route = tools[seg.key]
          // No route mapped on this site — skip rather than render a dead link.
          if (!route) return null
          const href = seg.query ? `${route}?${seg.query}` : route
          return (
            <a key={i} className="learnhub-try" data-tool={seg.key} href={href}
               style={{ display: 'inline-block', margin: '0.75rem 0', padding: '0.55rem 1rem', borderRadius: 8, fontWeight: 700, textDecoration: 'none', border: '1px solid currentColor' }}>
              {seg.label || 'Try it now'} →
            </a>
          )
        }

        // widget
        const Widget = widgets[seg.key]
        if (Widget) return <div key={i} className="learnhub-widget" data-widget={seg.key}><Widget context={seg.context} query={seg.query} /></div>
        // Unknown/unavailable widget for this site — show a safe, visible placeholder
        // instead of silently dropping it (and so lint/authoring can catch it).
        return (
          <div key={i} role="note" aria-label={`Interactive tool ${seg.key} is not available here`} className="learnhub-widget-missing" style={{ border: '1px dashed #c0392b', borderRadius: 8, padding: '0.6rem 0.8rem', color: '#c0392b', fontSize: '0.85rem', margin: '0.75rem 0' }}>
            <span aria-hidden="true">⚠️ </span>Interactive tool “{seg.key}” isn’t available here.
          </div>
        )
      })}
    </div>
  )
}

export default ArticleBody
