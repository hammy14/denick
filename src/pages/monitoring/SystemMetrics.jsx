import { useApi } from '../../hooks/useApi'
import AsyncBoundary from '../../components/AsyncBoundary'
import { SkeletonKpis } from '../../components/Skeleton'

const SEVERITY_LABEL = { critical: 'Critical', warning: 'Warning', info: 'Info' }

function Kpi({ label, value, sub }) {
  return (
    <div className="kpi-card">
      <div className="kpi-content" style={{ flex: 1 }}>
        <span className="kpi-value">{value}</span>
        <span className="kpi-label">{label}</span>
        {sub && <span className="kpi-label" style={{ color: 'var(--text-muted)' }}>{sub}</span>}
      </div>
    </div>
  )
}

export default function SystemMetrics() {
  const metrics = useApi('/api/monitoring/metrics')
  const endpoints = useApi('/api/monitoring/endpoints?limit=20')
  const alerts = useApi('/api/monitoring/alerts?limit=10')

  const reloadAll = () => { metrics.reload(); endpoints.reload(); alerts.reload() }
  const m = metrics.data || {}
  const rows = endpoints.data?.endpoints || []
  const alertList = alerts.data?.alerts || []

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-header-title">System Metrics</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Live API request, error, and performance metrics for the Denick backend.
          </p>
        </div>
        <button className="btn-save" onClick={reloadAll}>Refresh</button>
      </div>

      {/* KPIs */}
      <section aria-label="Key metrics" style={{ marginTop: 'var(--sp-4)' }}>
        <AsyncBoundary
          loading={metrics.loading}
          error={metrics.error}
          onRetry={metrics.reload}
          skeleton={<SkeletonKpis count={4} />}
        >
          <div className="kpi-grid">
            <Kpi label="Requests" value={m.requests ?? '—'} />
            <Kpi label="Error rate (5xx)" value={m.errorRate ?? '—'} sub={`${m.errors ?? 0} server · ${m.clientErrors ?? 0} client (4xx)`} />
            <Kpi label="Avg response" value={m.avgResponseTime ?? '—'} />
            <Kpi label="Memory" value={m.memory?.heapUsed ?? '—'} sub={`of ${m.memory?.heapTotal ?? '—'}`} />
          </div>
        </AsyncBoundary>
      </section>

      {/* Per-route table */}
      <section aria-label="Per-route metrics" className="opp-section" style={{ marginTop: 'var(--sp-6)' }}>
        <div className="opp-header" style={{ padding: 'var(--sp-3) var(--sp-4)' }}>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Endpoints <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 'var(--text-sm)' }}>(slowest / most errors first)</span></h2>
        </div>
        <AsyncBoundary
          loading={endpoints.loading}
          error={endpoints.error}
          isEmpty={rows.length === 0}
          onRetry={endpoints.reload}
          empty={<div style={{ padding: 'var(--sp-6)', textAlign: 'center', color: 'var(--text-muted)' }}>No requests recorded yet.</div>}
        >
          <div className="opp-table-wrap">
            <table className="opp-table">
              <caption className="sr-only">API endpoints with request counts, errors, and response times</caption>
              <thead>
                <tr>
                  <th scope="col">Route</th>
                  <th scope="col">Requests</th>
                  <th scope="col">5xx</th>
                  <th scope="col">4xx</th>
                  <th scope="col">Avg</th>
                  <th scope="col">Max</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.route}>
                    <td style={{ fontFamily: 'var(--font-mono, monospace)' }}>{r.route}</td>
                    <td>{r.count}</td>
                    <td style={{ color: r.serverErrors > 0 ? 'var(--red)' : 'inherit', fontWeight: r.serverErrors > 0 ? 700 : 400 }}>{r.serverErrors}</td>
                    <td>{r.clientErrors}</td>
                    <td>{r.avgTime}ms</td>
                    <td>{r.maxTime}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AsyncBoundary>
      </section>

      {/* Alerts */}
      <section aria-label="Recent alerts" className="opp-section" style={{ marginTop: 'var(--sp-6)' }}>
        <div className="opp-header" style={{ padding: 'var(--sp-3) var(--sp-4)' }}>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Recent alerts</h2>
        </div>
        <AsyncBoundary
          loading={alerts.loading}
          error={alerts.error}
          isEmpty={alertList.length === 0}
          onRetry={alerts.reload}
          empty={<div style={{ padding: 'var(--sp-6)', textAlign: 'center', color: 'var(--text-muted)' }}>✅ No recent alerts.</div>}
        >
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {alertList.map((a, i) => (
              <li key={i} style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'baseline', padding: 'var(--sp-2) var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
                <span className={`badge badge-${a.severity === 'critical' ? 'red' : a.severity === 'warning' ? 'gold' : 'blue'}`}>
                  {SEVERITY_LABEL[a.severity] || a.severity}
                </span>
                <span style={{ flex: 1 }}>{a.message}</span>
                <time style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }} dateTime={a.timestamp}>
                  {new Date(a.timestamp).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        </AsyncBoundary>
      </section>
    </div>
  )
}
