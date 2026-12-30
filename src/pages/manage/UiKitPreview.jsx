import { useState } from 'react'
import { Button, Card, StatCard, Badge, Table, Input, Toast, EmptyState, Skeleton, UI_THEMES, DataTable, toast } from '../../components/ui'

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

  const STATUSES = ['Backlog', 'In progress', 'In review', 'Done', 'Blocked']
  const SIZES = ['XS', 'S', 'M', 'L', 'XL']
  const AREAS = ['dashboard', 'export', 'filter', 'bulk ops', 'inline edit', 'pagination']
  const [tasks, setTasks] = useState(() => Array.from({ length: 24 }).map((_, i) => ({
    id: i + 1, task: `Task ${i + 1} — ${AREAS[i % AREAS.length]}`, status: STATUSES[i % STATUSES.length], size: SIZES[i % SIZES.length],
  })))
  const taskColumns = [
    { key: 'task', label: 'Task', sortable: true },
    { key: 'status', label: 'Status', sortable: true, editable: true, options: STATUSES },
    { key: 'size', label: 'Size', sortable: true, editable: true, options: SIZES },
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
          <Card title="Active tasks (DataTable)" bodyless>
            <div style={{ padding: '0 1rem 1rem' }}>
              <DataTable
                columns={taskColumns}
                rows={tasks}
                rowKey={r => r.id}
                selectable
                pageSize={20}
                storageKey="demo-tasks"
                csv={{ filename: 'tasks' }}
                filters={[{ key: 'status', label: 'Status', options: STATUSES.map(s => ({ value: s, label: s })) }]}
                onEdit={(row, key, value) => setTasks(ts => ts.map(t => (t.id === row.id ? { ...t, [key]: value } : t)))}
                bulkActions={[
                  { label: 'Mark Done', onRun: (sel, clear) => { setTasks(ts => ts.map(t => (sel.some(s => s.id === t.id) ? { ...t, status: 'Done' } : t))); toast({ tone: 'ok', message: `${sel.length} marked Done` }); clear() } },
                  { label: 'Archive', onRun: (sel, clear) => { toast({ tone: 'ok', message: `${sel.length} archived (demo)` }); clear() } },
                ]}
              />
            </div>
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
