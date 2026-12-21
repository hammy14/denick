import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

// CardSparky platform-wide "Card Tracked" metrics (all users), relocated here
// from the CardSparky app so they live only in the admin portal.
const PERIODS = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
]

export default function CardSparkyMetrics() {
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading') // loading | ok | error
  const [period, setPeriod] = useState('week')

  // Collectors drill-down
  const [showCollectors, setShowCollectors] = useState(false)
  const [collectors, setCollectors] = useState(null)
  const [collectorsState, setCollectorsState] = useState('idle') // idle | loading | ok | error

  useEffect(() => {
    let active = true
    authFetch(`${API_BASE}/api/cardsparky/metrics`)
      .then(r => { if (!r.ok) throw new Error(`metrics ${r.status}`); return r.json() })
      .then(d => { if (active) { setData(d); setState('ok') } })
      .catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [])

  const loadCollectors = () => {
    const next = !showCollectors
    setShowCollectors(next)
    if (next && collectorsState === 'idle') {
      setCollectorsState('loading')
      authFetch(`${API_BASE}/api/cardsparky/collectors`)
        .then(r => { if (!r.ok) throw new Error(`collectors ${r.status}`); return r.json() })
        .then(d => { setCollectors(d); setCollectorsState('ok') })
        .catch(() => setCollectorsState('error'))
    }
  }

  const fnum = n => Number(n ?? 0).toLocaleString()
  const fmoney = n => `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const fdate = d => (d ? new Date(d).toLocaleDateString() : '—')
  const addedValue = data?.added?.[period] ?? 0

  const kpis = [
    { label: 'Cards Tracked (all users)', value: data?.totalCards, accent: 'var(--blue)' },
    { label: 'Collectors', value: data?.collectors, accent: 'var(--green)', onClick: loadCollectors, active: showCollectors },
    { label: `Added ${PERIODS.find(p => p.key === period)?.label}`, value: addedValue, accent: 'var(--orange)' },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-header-title">🃏 CardSparky — Card Tracked</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          Platform-wide totals across every CardSparky user. Admin-only.
        </p>
      </div>

      {state === 'error' ? (
        <div className="opp-empty" style={{ padding: '1.5rem' }}>Couldn't load CardSparky metrics.</div>
      ) : (
        <>
          <div className="kpi-grid" style={{ marginBottom: 'var(--sp-4)' }}>
            {kpis.map(k => (
              <div
                key={k.label}
                className="kpi-card"
                onClick={k.onClick}
                style={{
                  cursor: k.onClick ? 'pointer' : 'default',
                  outline: k.active ? '2px solid var(--green)' : 'none',
                }}
                title={k.onClick ? 'Click to see who the collectors are' : undefined}
              >
                <div className="kpi-accent" style={{ background: k.accent }} />
                <div className="kpi-content">
                  <span className="kpi-value">{state === 'loading' ? '…' : fnum(k.value)}</span>
                  <span className="kpi-label">{k.label}{k.onClick ? ' ▸' : ''}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Added period toggle (sourced from each card's created date) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)', marginBottom: 'var(--sp-6)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>Added range:</span>
            {PERIODS.map(p => (
              <button
                key={p.key}
                className="sub-tab"
                onClick={() => setPeriod(p.key)}
                style={{
                  background: period === p.key ? 'var(--brand)' : 'transparent',
                  color: period === p.key ? '#fff' : 'var(--text-muted)',
                }}
              >
                {p.label}
              </button>
            ))}
            <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', marginLeft: 'auto' }}
              title="Counts are based on each card's created date. Cards added before this feature shipped have no creation date recorded and are not counted.">
              ⓘ counts cards created after 12/2026
            </span>
          </div>

          {/* Collector breakdown by user role (#2300) */}
          <div className="opp-section" style={{ marginBottom: 'var(--sp-6)' }}>
            <h3 style={{ marginTop: 0 }}>Collectors by user role</h3>
            {state === 'loading' ? (
              <p style={{ color: 'var(--text-muted)' }}>…</p>
            ) : data?.byRole?.length ? (
              <div style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                {data.byRole.map(b => (
                  <span key={b.role} className="badge" style={{ fontSize: 'var(--text-sm)' }}>
                    {b.role}: <strong>{fnum(b.collectors)}</strong>
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>No collectors yet.</p>
            )}
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', marginBottom: 0 }}>
              Collectors are matched to portal user accounts by name/email; unmatched owners show as “Unknown”.
            </p>
          </div>

          {/* Collectors drill-down (#2301) */}
          {showCollectors && (
            <div className="opp-section" style={{ marginBottom: 'var(--sp-6)' }}>
              <h3 style={{ marginTop: 0 }}>Who the collectors are</h3>
              {collectorsState === 'loading' && <p style={{ color: 'var(--text-muted)' }}>Loading collectors…</p>}
              {collectorsState === 'error' && <div className="opp-empty">Couldn't load collectors.</div>}
              {collectorsState === 'ok' && (
                collectors?.length ? (
                  <table className="opp-table">
                    <thead>
                      <tr>
                        <th>Collector</th>
                        <th>Role</th>
                        <th style={{ textAlign: 'right' }}>Cards</th>
                        <th style={{ textAlign: 'right' }}>Portfolio Value</th>
                        <th style={{ textAlign: 'right' }}>Graded</th>
                        <th style={{ textAlign: 'right' }}>Raw</th>
                        <th style={{ textAlign: 'right' }}>Sports</th>
                        <th>Last Activity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collectors.map(c => (
                        <tr key={c.owner}>
                          <td>{c.owner}</td>
                          <td><span className="badge">{c.role}</span></td>
                          <td style={{ textAlign: 'right' }}>{fnum(c.cards)}</td>
                          <td style={{ textAlign: 'right' }}>{fmoney(c.portfolioValue)}</td>
                          <td style={{ textAlign: 'right' }}>{fnum(c.graded)}</td>
                          <td style={{ textAlign: 'right' }}>{fnum(c.raw)}</td>
                          <td style={{ textAlign: 'right' }}>{fnum(c.sports)}</td>
                          <td>{fdate(c.lastActivity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="opp-empty">No collectors found.</div>
                )
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', marginBottom: 0 }}>
                Portfolio value = ungraded price × quantity, summed per collector.
              </p>
            </div>
          )}
        </>
      )}

      {data?.asOf && (
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
          As of {new Date(data.asOf).toLocaleString()}
        </p>
      )}
    </div>
  )
}
