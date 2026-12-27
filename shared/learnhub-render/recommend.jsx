// Personalized next-lesson (#2659) for the shared Learn Hub engine. A transparent
// heuristic (no ML): rank the open (unlocked, incomplete) items by relevance to
// the learner's signals — on CardSparky the sports they collect, on CVI the games
// they play — falling back to the next step in their path. Every suggestion comes
// with a plain-language reason so it's explainable.
import React from 'react'

// candidates: [{ slug, title, href, pathTitle, order?, complete?, locked?, tags?:[] }]
// signals: array of strings (e.g. owned sports / games the user plays)
export function recommendNext(candidates = [], { signals = [] } = {}) {
  const sig = new Set((signals || []).map(s => String(s).toLowerCase()))
  const open = candidates.filter(c => !c.complete && !c.locked)
  if (!open.length) return null

  const matchedTags = (c) => (c.tags || []).map(t => String(t).toLowerCase()).filter(t => sig.has(t))
  const score = (c) => {
    let s = 0
    if (matchedTags(c).length) s += 100 + matchedTags(c).length // relevance to collection/games
    s += Math.max(0, 100 - (c.order ?? 0))                      // earlier path items preferred
    return s
  }
  const best = open.slice().sort((a, b) => score(b) - score(a))[0]
  const m = matchedTags(best)
  const reason = m.length
    ? `Because you collect ${m.join(', ')}`
    : best.pathTitle ? `Next step in ${best.pathTitle}` : 'Your next step'
  return { item: best, reason }
}

export function RecommendedNext({ recommendation, accent = '#0271eb', LinkComponent }) {
  if (!recommendation || !recommendation.item) return null
  const { item, reason } = recommendation
  const A = LinkComponent || (({ to, children, ...p }) => <a href={to} {...p}>{children}</a>)
  return (
    <section className="learnhub-recommend" aria-label="Recommended next lesson"
             style={{ border: `1px solid ${accent}`, borderRadius: 12, padding: '1rem 1.25rem', margin: '1rem 0', background: '#fff' }}>
      <div style={{ fontSize: '.75rem', textTransform: 'uppercase', letterSpacing: '.05em', color: '#6b7280' }}>Recommended next</div>
      <A to={item.href} style={{ fontSize: '1.15rem', fontWeight: 700, color: accent, textDecoration: 'none', display: 'inline-block', margin: '.25rem 0' }}>
        {item.title} →
      </A>
      <div style={{ fontSize: '.9rem', color: '#6b7280' }}>{reason}</div>
    </section>
  )
}

export default recommendNext
