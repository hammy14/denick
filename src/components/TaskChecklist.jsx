import { useState } from 'react'

export default function TaskChecklist({ checklist = [], onChange }) {
  const [newItem, setNewItem] = useState('')
  const items = Array.isArray(checklist) ? checklist : []

  function toggle(idx) {
    const updated = items.map((item, i) => i === idx ? { ...item, done: !item.done } : item)
    onChange(updated)
  }

  function add(e) {
    e.preventDefault()
    if (!newItem.trim()) return
    onChange([...items, { text: newItem.trim(), done: false }])
    setNewItem('')
  }

  function remove(idx) {
    onChange(items.filter((_, i) => i !== idx))
  }

  const doneCount = items.filter(i => i.done).length

  return (
    <div style={{ marginTop: '0.5rem' }}>
      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>
        ☑️ Checklist {items.length > 0 && <span>({doneCount}/{items.length})</span>}
      </div>

      {items.length === 0 && (
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 0.5rem', lineHeight: 1.4 }}>
          Break this task into subtasks — add checkable items below. Progress shows as a done/total count on the task row.
        </p>
      )}

      {items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '0.5rem' }}>
          {items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.25rem 0' }}>
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggle(idx)}
                style={{ cursor: 'pointer', width: 16, height: 16 }}
              />
              <span style={{ flex: 1, fontSize: '0.82rem', textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--text-muted)' : 'var(--text)' }}>
                {item.text}
              </span>
              <button onClick={() => remove(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem', color: 'var(--red)', padding: '0 0.2rem' }}>✕</button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={add} style={{ display: 'flex', gap: '0.3rem' }}>
        <input
          value={newItem}
          onChange={e => setNewItem(e.target.value)}
          placeholder="Add checklist item..."
          style={{ flex: 1, padding: '0.3rem 0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.8rem', background: 'var(--card)', color: 'var(--text)' }}
        />
        <button type="submit" disabled={!newItem.trim()} style={{ padding: '0.3rem 0.6rem', background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.75rem', cursor: 'pointer', color: 'var(--text)' }}>+</button>
      </form>
    </div>
  )
}
