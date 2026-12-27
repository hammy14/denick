// Gamification (#2658) for the shared Learn Hub engine: badges, streaks, level,
// and a printable completion certificate — all derived from central progress
// (#2656), so it's consistent across sites and reportable. Dependency-free and
// inline-styled; config-driven badge rules so sites can extend them.
import React from 'react'

const POINTS_PER_LESSON = 10
const LESSONS_PER_LEVEL = 5

export const DEFAULT_BADGES = [
  { id: 'first-steps', icon: '🎯', name: 'First Steps', desc: 'Complete your first lesson', test: s => s.completed >= 1 },
  { id: 'getting-going', icon: '📚', name: 'Getting Going', desc: 'Complete 5 lessons', test: s => s.completed >= 5 },
  { id: 'scholar', icon: '🎓', name: 'Scholar', desc: 'Complete 10 lessons', test: s => s.completed >= 10 },
  { id: 'expert', icon: '🏆', name: 'Expert', desc: 'Complete 20 lessons', test: s => s.completed >= 20 },
  { id: 'streak-3', icon: '🔥', name: 'On a Roll', desc: '3-day learning streak', test: s => s.streak >= 3 },
  { id: 'streak-7', icon: '⚡', name: 'Streak Master', desc: '7-day learning streak', test: s => s.streak >= 7 },
  { id: 'level-5', icon: '👑', name: 'Level 5', desc: 'Reach level 5', test: s => s.level >= 5 },
]

export function computeStats(completedCount = 0, streak = 0) {
  const completed = Math.max(0, completedCount | 0)
  const points = completed * POINTS_PER_LESSON
  const level = 1 + Math.floor(completed / LESSONS_PER_LEVEL)
  const intoLevel = completed % LESSONS_PER_LEVEL
  return { completed, points, level, toNext: LESSONS_PER_LEVEL - intoLevel, levelPct: Math.round((intoLevel / LESSONS_PER_LEVEL) * 100), streak: Math.max(0, streak | 0) }
}

export function computeBadges(stats, badges = DEFAULT_BADGES) {
  return badges.map(b => ({ id: b.id, icon: b.icon, name: b.name, desc: b.desc, earned: !!b.test(stats) }))
}

// Compact stats + streak header.
export function ProgressSummary({ stats, accent = '#0271eb' }) {
  if (!stats) return null
  const cell = { textAlign: 'center' }
  const num = { fontSize: '1.5rem', fontWeight: 800, color: accent }
  const lbl = { fontSize: '.75rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.04em' }
  return (
    <div className="learnhub-stats" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center', margin: '1rem 0' }} aria-label="Your learning progress">
      <div style={cell}><div style={num}>{stats.completed}</div><div style={lbl}>Lessons</div></div>
      <div style={cell}><div style={num}>{stats.points}</div><div style={lbl}>Points</div></div>
      <div style={cell}><div style={num}>{stats.level}</div><div style={lbl}>Level</div></div>
      <div style={cell}><div style={num}>{stats.streak}🔥</div><div style={lbl}>Day streak</div></div>
    </div>
  )
}

export function BadgeShelf({ badges = [], accent = '#0271eb' }) {
  if (!badges.length) return null
  return (
    <div className="learnhub-badges" style={{ display: 'flex', gap: '.75rem', flexWrap: 'wrap', margin: '1rem 0' }} aria-label="Badges">
      {badges.map(b => (
        <div key={b.id} title={b.desc} aria-label={`${b.name}: ${b.desc}${b.earned ? ' (earned)' : ' (locked)'}`}
             style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 84, padding: '.6rem .4rem', borderRadius: 10, border: `1px solid ${b.earned ? accent : '#e5e7eb'}`, background: b.earned ? '#fff' : '#f9fafb', opacity: b.earned ? 1 : 0.5 }}>
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">{b.icon}</span>
          <span style={{ fontSize: '.7rem', textAlign: 'center', marginTop: '.25rem', fontWeight: 600 }}>{b.name}</span>
        </div>
      ))}
    </div>
  )
}

// Shareable completion certificate (print / save-as-PDF via the browser).
export function Certificate({ learner = 'Learner', pathTitle, siteName = 'Learn Hub', accent = '#0271eb', date = new Date() }) {
  const dstr = (date instanceof Date ? date : new Date(date)).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
  return (
    <figure className="learnhub-certificate" style={{ border: `3px solid ${accent}`, borderRadius: 14, padding: '2rem', textAlign: 'center', maxWidth: 640, margin: '1rem auto', background: '#fff' }}>
      <div style={{ fontSize: '.8rem', letterSpacing: '.2em', textTransform: 'uppercase', color: '#6b7280' }}>{siteName}</div>
      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: accent, margin: '.5rem 0' }}>Certificate of Completion</div>
      <p style={{ margin: '.5rem 0' }}>This certifies that</p>
      <p style={{ fontSize: '1.3rem', fontWeight: 700 }}>{learner}</p>
      <p style={{ margin: '.5rem 0' }}>has completed the learning path</p>
      <p style={{ fontSize: '1.1rem', fontWeight: 700 }}>{pathTitle}</p>
      <figcaption style={{ marginTop: '1rem', color: '#6b7280', fontSize: '.9rem' }}>{dstr}</figcaption>
      <button type="button" onClick={() => { try { window.print() } catch { /* ignore */ } }}
              style={{ marginTop: '1rem', padding: '.5rem 1rem', borderRadius: 8, border: 0, background: accent, color: '#fff', cursor: 'pointer' }}>
        Print / Save as PDF
      </button>
    </figure>
  )
}
