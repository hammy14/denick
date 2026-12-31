import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'

/**
 * GuidedTour — a dependency-free, spotlight-style product tour.
 *
 * Props:
 *   steps: [{ selector?, title, body, placement?, onEnter?, enterDelay? }]
 *     - selector: CSS selector of the element to spotlight (querySelector → first match).
 *       Omit for a centered, un-anchored step (intro/outro).
 *     - onEnter(): optional; run when the step is entered (e.g. expand a row). May
 *       return a Promise; measuring waits for it + enterDelay ms before spotlighting.
 *   open:     whether the tour is showing.
 *   onClose:  called when the tour is dismissed (skip/esc/finish).
 *   onFinish: called additionally when the user reaches the end and clicks Done.
 *   storageKey: if set, localStorage[key] = '1' is written when the tour ends.
 *
 * Keyboard: →/Enter next, ← back, Esc skip.
 */
export default function GuidedTour({ steps = [], open, onClose, onFinish, storageKey }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const step = steps[i]
  const isLast = i === steps.length - 1
  // Note: this component is remounted (via `key`) each time the tour opens, so
  // step state starts fresh at 0 without a reset effect.

  const measure = useCallback(() => {
    const sel = steps[i]?.selector
    const el = sel ? document.querySelector(sel) : null
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      const r = el.getBoundingClientRect()
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
    } else {
      setRect(null)
    }
  }, [steps, i])

  // On entering a step: run its onEnter, then measure after a tick (for re-render).
  useEffect(() => {
    if (!open || !step) return
    let raf, timer, cancelled = false
    Promise.resolve(step.onEnter?.()).then(() => {
      if (cancelled) return
      raf = requestAnimationFrame(() => { timer = setTimeout(measure, step.enterDelay ?? 80) })
    })
    return () => { cancelled = true; cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [open, step, measure])

  // Keep the spotlight aligned while the page scrolls/resizes.
  useEffect(() => {
    if (!open) return
    const onMove = () => measure()
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => { window.removeEventListener('resize', onMove); window.removeEventListener('scroll', onMove, true) }
  }, [open, measure])

  const end = useCallback((finished) => {
    if (storageKey) { try { localStorage.setItem(storageKey, '1') } catch { /* ignore */ } }
    if (finished) onFinish?.()
    onClose?.()
  }, [storageKey, onFinish, onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') end(false)
      else if (e.key === 'ArrowRight' || e.key === 'Enter') setI(n => Math.min(steps.length - 1, n + 1))
      else if (e.key === 'ArrowLeft') setI(n => Math.max(0, n - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, steps.length, end])

  if (!open || !step) return null

  const PAD = 6
  const vw = window.innerWidth, vh = window.innerHeight
  const CARD_W = 340

  // Tooltip placement relative to the spotlight (fallback: centered).
  let cardStyle
  if (rect) {
    const below = rect.top + rect.height + 14
    const placeBelow = below + 180 < vh || rect.top < 180
    let left = Math.min(Math.max(12, rect.left + rect.width / 2 - CARD_W / 2), vw - CARD_W - 12)
    cardStyle = placeBelow
      ? { top: rect.top + rect.height + PAD + 12, left }
      : { bottom: vh - rect.top + PAD + 12, left }
  } else {
    cardStyle = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
  }

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }} aria-live="polite" role="dialog" aria-label="Guided tour">
      {/* Click-catcher so the rest of the page can't be interacted with mid-tour. */}
      <div style={{ position: 'absolute', inset: 0, background: rect ? 'transparent' : 'rgba(15,23,42,0.55)' }} onClick={() => { /* swallow */ }} />

      {/* Spotlight ring (the big box-shadow dims everything around the target). */}
      {rect && (
        <div style={{
          position: 'absolute',
          top: rect.top - PAD, left: rect.left - PAD,
          width: rect.width + PAD * 2, height: rect.height + PAD * 2,
          borderRadius: 8, boxShadow: '0 0 0 9999px rgba(15,23,42,0.55)',
          outline: '2px solid var(--brand, #1b2a6b)', outlineOffset: 1,
          pointerEvents: 'none', transition: 'all 0.25s ease', zIndex: 9999,
        }} />
      )}

      {/* Tooltip card */}
      <div style={{
        position: 'absolute', width: CARD_W, maxWidth: 'calc(100vw - 24px)', zIndex: 10000,
        background: 'var(--card, #fff)', color: 'var(--text, #131722)',
        border: '1px solid var(--border, #e7ebf2)', borderRadius: 12,
        boxShadow: '0 16px 40px rgba(15,23,42,0.28)', padding: '1rem 1.1rem', ...cardStyle,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted, #5b6476)' }}>
            Step {i + 1} of {steps.length}
          </span>
          <button onClick={() => end(false)} aria-label="Close tour" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: 'var(--text-muted, #5b6476)', lineHeight: 1 }}>✕</button>
        </div>
        <h4 style={{ margin: '0 0 0.4rem', fontSize: '1rem', fontWeight: 800, color: 'var(--text, #131722)' }}>{step.title}</h4>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.5, color: 'var(--text, #131722)' }}>{step.body}</div>

        {/* Progress dots */}
        <div style={{ display: 'flex', gap: 4, margin: '0.8rem 0 0.6rem', flexWrap: 'wrap' }}>
          {steps.map((_, n) => (
            <span key={n} onClick={() => setI(n)} style={{ width: 7, height: 7, borderRadius: '50%', cursor: 'pointer', background: n === i ? 'var(--brand, #1b2a6b)' : 'var(--border, #cbd5e1)' }} />
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button onClick={() => end(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted, #5b6476)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>Skip tour</button>
          <div style={{ display: 'flex', gap: 8 }}>
            {i > 0 && (
              <button onClick={() => setI(n => Math.max(0, n - 1))} style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border, #e7ebf2)', background: 'var(--card, #fff)', color: 'var(--text, #131722)', borderRadius: 8, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>Back</button>
            )}
            {isLast
              ? <button onClick={() => end(true)} style={{ padding: '0.4rem 1rem', border: 'none', background: 'var(--brand, #1b2a6b)', color: '#fff', borderRadius: 8, fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>Done</button>
              : <button onClick={() => setI(n => Math.min(steps.length - 1, n + 1))} style={{ padding: '0.4rem 1rem', border: 'none', background: 'var(--brand, #1b2a6b)', color: '#fff', borderRadius: 8, fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>Next →</button>}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
