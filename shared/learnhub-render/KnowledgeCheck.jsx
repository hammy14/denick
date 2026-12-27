// Knowledge-check quiz (#2657) for the shared Learn Hub render engine. Dependency
// -free and inline-styled (no per-site CSS import), themed via `accent`. Passing
// (score >= passThreshold) fires onResult({ passed, score }) — the site marks the
// article complete in central progress, which unlocks the next path item.
//
// quiz shape: { title?, passThreshold=70, questions:[{ id, question, options:[],
//   correctAnswer, hint? }] }
import React, { useState } from 'react'

export function KnowledgeCheck({ quiz, accent = '#0271eb', onResult }) {
  const questions = Array.isArray(quiz?.questions) ? quiz.questions : []
  const passThreshold = Number(quiz?.passThreshold) || 70
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(0)

  if (!questions.length) return null
  const q = questions[idx]
  const last = idx === questions.length - 1
  const allAnswered = questions.every(x => answers[x.id] !== undefined)

  const submit = () => {
    const correct = questions.filter(x => answers[x.id] === x.correctAnswer).length
    const s = Math.round((correct / questions.length) * 100)
    setScore(s); setDone(true)
    if (onResult) onResult({ passed: s >= passThreshold, score: s })
  }
  const retry = () => { setIdx(0); setAnswers({}); setDone(false); setScore(0) }

  const box = { border: '1px solid #e5e7eb', borderRadius: 12, padding: '1rem 1.25rem', margin: '1.5rem 0', background: '#fff' }

  if (done) {
    const passed = score >= passThreshold
    const correct = questions.filter(x => answers[x.id] === x.correctAnswer).length
    return (
      <section className="learnhub-quiz" style={box} aria-label="Knowledge check results">
        <h3 style={{ marginTop: 0 }}>Knowledge check {passed ? 'passed' : 'not passed yet'}</h3>
        <p role="status"><strong>{score}%</strong> — {correct} of {questions.length} correct (need {passThreshold}%).</p>
        {passed
          ? <p style={{ color: '#15803d' }}>Nice work — this unlocks the next step.</p>
          : <p style={{ color: '#b45309' }}>Review the material above and try again.</p>}
        <ol style={{ paddingLeft: '1.2rem' }}>
          {questions.map(x => {
            const ok = answers[x.id] === x.correctAnswer
            return (
              <li key={x.id} style={{ marginBottom: '.4rem' }}>
                <span aria-hidden="true">{ok ? '✓ ' : '✗ '}</span>{x.question}
                {!ok && <div style={{ fontSize: '.9em', color: '#6b7280' }}>Correct: {x.correctAnswer}</div>}
              </li>
            )
          })}
        </ol>
        {!passed && <button type="button" onClick={retry} style={{ padding: '.5rem 1rem', borderRadius: 8, border: `1px solid ${accent}`, background: '#fff', color: accent, cursor: 'pointer' }}>Retry</button>}
      </section>
    )
  }

  return (
    <section className="learnhub-quiz" style={box} aria-label={quiz?.title || 'Knowledge check'}>
      <h3 style={{ marginTop: 0 }}>{quiz?.title || 'Knowledge check'}</h3>
      <p style={{ color: '#6b7280', fontSize: '.9rem' }} role="status" aria-live="polite">Question {idx + 1} of {questions.length}</p>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 600, marginBottom: '.5rem' }}>{q.question}</legend>
        {(q.options || []).map((opt, i) => (
          <label key={i} style={{ display: 'block', padding: '.4rem 0', cursor: 'pointer' }}>
            <input type="radio" name={`q-${q.id}`} value={opt} checked={answers[q.id] === opt}
                   onChange={() => setAnswers({ ...answers, [q.id]: opt })} style={{ marginRight: '.5rem' }} />
            {opt}
          </label>
        ))}
      </fieldset>
      {q.hint && <p style={{ fontSize: '.85rem', color: '#6b7280' }}>💡 {q.hint}</p>}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '.75rem' }}>
        <button type="button" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}
                style={{ padding: '.5rem 1rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: idx === 0 ? 'default' : 'pointer' }}>← Previous</button>
        {!last
          ? <button type="button" onClick={() => setIdx(idx + 1)} disabled={answers[q.id] === undefined}
                    style={{ padding: '.5rem 1rem', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer' }}>Next →</button>
          : <button type="button" onClick={submit} disabled={!allAnswered}
                    style={{ padding: '.5rem 1rem', borderRadius: 8, border: 0, background: accent, color: '#fff', cursor: allAnswered ? 'pointer' : 'default', opacity: allAnswered ? 1 : 0.6 }}>Submit</button>}
      </div>
    </section>
  )
}

export default KnowledgeCheck

// Path locking (#2657): given a path's ordered article slugs and the set of
// completed slugs, mark each item locked until the previous item is complete.
// The first item is always unlocked. Returns [{ slug, complete, locked }].
export function computePathLocking(orderedSlugs = [], completed = new Set()) {
  const set = completed instanceof Set ? completed : new Set(completed || [])
  let prevComplete = true
  return orderedSlugs.map((slug) => {
    const complete = set.has(slug)
    const locked = !prevComplete
    prevComplete = complete
    return { slug, complete, locked }
  })
}
