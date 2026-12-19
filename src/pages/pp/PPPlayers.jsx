import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import ConfirmDialog from '../../components/ConfirmDialog'

const API = `${API_BASE}/api/pp`
const EMPTY = { id: null, team_id: '', name: '', position: '', number: '', nationality: '', date_of_birth: '', height: '', weight: '', photo_url: '' }

export default function PPPlayers() {
  const [players, setPlayers] = useState([])
  const [teams, setTeams] = useState([])
  const [teamFilter, setTeamFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const showToast = useToast()

  async function load() {
    const [pr, tr] = await Promise.all([
      authFetch(`${API}/players${teamFilter ? `?team_id=${teamFilter}` : ''}`),
      authFetch(`${API}/teams`)
    ])
    if (pr.ok) setPlayers(await pr.json())
    if (tr.ok) setTeams(await tr.json())
  }

  useEffect(() => { load() }, [teamFilter])

  async function save() {
    if (!editing?.name || !editing?.team_id) return showToast('Name and team required', 'warning')
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/players/${editing.id}` : `${API}/players`
    const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    if (res.ok) { showToast(editing.id ? 'Player updated' : 'Player added', 'success'); setEditing(null); load() }
    else showToast('Failed to save', 'error')
  }

  async function del(id) {
    await authFetch(`${API}/players/${id}`, { method: 'DELETE' })
    showToast('Player deleted', 'info'); setConfirmDelete(null); load()
  }

  const F = ({ label, k, type = 'text' }) => (
    <div className="form-group">
      <label>{label}</label>
      <input type={type} className="opp-search" value={editing[k] || ''} onChange={e => setEditing(p => ({ ...p, [k]: e.target.value }))} />
    </div>
  )

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>🧑 Players</h3>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select className="opp-filter" value={teamFilter} onChange={e => setTeamFilter(e.target.value)}>
            <option value="">All Teams</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="btn-save" onClick={() => setEditing({ ...EMPTY })}>+ Add Player</button>
        </div>
      </div>

      <table className="opp-table">
        <thead><tr><th>#</th><th>Name</th><th>Position</th><th>Team</th><th>Nationality</th><th></th></tr></thead>
        <tbody>
          {players.map(p => (
            <tr key={p.id}>
              <td>{p.number || '—'}</td>
              <td><strong>{p.name}</strong></td>
              <td>{p.position || '—'}</td>
              <td>{p.team_name}</td>
              <td>{p.nationality || '—'}</td>
              <td>
                <button className="row-hover-btn" onClick={() => setEditing({ ...p, date_of_birth: p.date_of_birth?.slice(0, 10) })}>Edit</button>
                <button className="row-hover-btn" style={{ color: 'var(--red)' }} onClick={() => setConfirmDelete(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {players.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No players found. Add one or select a different team.</td></tr>}
        </tbody>
      </table>

      {editing && (
        <div className="panel-overlay">
          <div className="panel">
            <div className="panel-header"><h3>{editing.id ? 'Edit Player' : 'Add Player'}</h3><button onClick={() => setEditing(null)}>✕</button></div>
            <div className="panel-body">
              <div className="form-group">
                <label>Team *</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.team_id || ''} onChange={e => setEditing(p => ({ ...p, team_id: e.target.value }))}>
                  <option value="">Select team</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <F label="Name *" k="name" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Position</label>
                  <select className="opp-filter" style={{ width: '100%' }} value={editing.position || ''} onChange={e => setEditing(p => ({ ...p, position: e.target.value }))}>
                    <option value="">Select</option>
                    <option value="Goalkeeper">Goalkeeper</option>
                    <option value="Defender">Defender</option>
                    <option value="Midfielder">Midfielder</option>
                    <option value="Forward">Forward</option>
                  </select>
                </div>
                <F label="Number" k="number" type="number" />
              </div>
              <F label="Nationality" k="nationality" />
              <F label="Date of Birth" k="date_of_birth" type="date" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <F label="Height (cm)" k="height" type="number" />
                <F label="Weight (kg)" k="weight" type="number" />
              </div>
              <F label="Photo URL" k="photo_url" />
            </div>
            <div className="panel-footer">
              <button className="btn-save" onClick={save}>Save</button>
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && <ConfirmDialog message="Delete this player?" onConfirm={() => del(confirmDelete)} onCancel={() => setConfirmDelete(null)} />}
    </div>
  )
}
