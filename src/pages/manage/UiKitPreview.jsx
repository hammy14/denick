import { useState } from 'react'
import { Button, Card, StatCard, Badge, Table, Input, Toast, EmptyState, Skeleton, UI_THEMES } from '../../components/ui'

// Live preview of the "Now" foundation — the token layer + component kit rendered
// in all three themes (focused / command / workspace). The theme is applied to a
// local container (data-ui) so switching here doesn't restyle the admin chrome;
// the real switcher (useUiTheme) applies it to <html> globally.
export default function UiKitPreview() {
  const [ui, setUi] = useState('focused')

  const seg = (id, name) => (
    <button key={id} onClick={() => setUi(id)}
      style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer',
               background: ui === id ? '#1b2a6b' : '#fff', color: ui === id ? '#fff' : '#334155', fontWeight: 600, fontSize: 13 }}>
      {name}
    </button>
  )

  const taskCols = [
    { key: 'task', label: 'Task' },
    { key: 'status', label: 'Status', render: r => <Badge>{r.status}</Badge> },
    { key: 'size', label: 'Size' },
  ]
  const taskRows = [
    { task: 'Content-health dashboard', status: 'In review', size: 'M' },
    { task: 'Badges & certificate', status: 'Done', size: 'M' },
    { task: 'Accessibility pass', status: 'In progress', size: 'M' },
    { task: 'AI variant drafting', status: 'Blocked', size: 'S' },
  ]

  return (
    <div style={{ padding: '1.5rem 2rem', maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ fontFamily: "'Plus Jakarta Sans'", fontWeight: 800, fontSize: 24 }}>UI Kit — the "Now" foundation</h1>
      <p style={{ color: '#64748b', fontSize: 13, margin: '4px 0 16px' }}>
        One token layer, one component kit, three themes. Pages adopt these components per the roadmap; the switcher below previews each look.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        {UI_THEMES.map(t => seg(t.id, t.name))}
        <span style={{ alignSelf: 'center', color: '#94a3b8', fontSize: 12, marginLeft: 6 }}>
          {UI_THEMES.find(t => t.id === ui)?.hint}
        </span>
      </div>

      {/* Everything inside is themed by data-ui */}
      <div className="ui-surface" data-ui={ui} style={{ borderRadius: 16, padding: 22, border: '1px solid var(--ui-border)' }}>
        <div className="ui-stat-grid" style={{ marginBottom: 18 }}>
          <StatCard label="Active projects" value="7" delta="▲ 2 this week" />
          <StatCard label="Open tasks" value="41" delta="▲ 12 in progress" deltaTone="warn" />
          <StatCard label="Published articles" value="128" delta="▲ 6" />
          <StatCard label="Sites" value="6" delta="all healthy" deltaTone="info" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, alignItems: 'start' }}>
          <Card title="Active tasks" actions={<Button variant="ghost">Filters</Button>} bodyless>
            <Table columns={taskCols} rows={taskRows} rowKey={(r) => r.task} />
          </Card>

          <div style={{ display: 'grid', gap: 16 }}>
            <Card title="Components">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <Badge tone="ok">Done</Badge><Badge tone="warn">In progress</Badge><Badge tone="info">In review</Badge><Badge tone="danger">Blocked</Badge>
              </div>
              <Input placeholder="Search articles…" />
            </Card>

            <Card title="Feedback">
              <div style={{ display: 'grid', gap: 9 }}>
                <Toast tone="ok" icon="✓" action="Undo">Published “card-identification”</Toast>
                <Toast tone="err" icon="✕" action="Retry">Deploy failed — origin ahead</Toast>
              </div>
            </Card>

            <Card title="Loading & empty">
              <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <Skeleton height={48} /><Skeleton height={48} /><Skeleton height={48} />
              </div>
              <EmptyState title="No tasks in this filter" action={<Button variant="primary">+ New task</Button>}>
                Try clearing filters, or add the first task.
              </EmptyState>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
