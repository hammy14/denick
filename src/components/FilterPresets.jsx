import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'

const API = `${API_BASE}/api`

export default function FilterPresets({ currentFilters, onPresetLoad }) {
  const [presets, setPresets] = useState([])
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [presetName, setPresetName] = useState('')
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    loadPresets()
  }, [activeSite?.id])

  const loadPresets = async () => {
    try {
      // Load from localStorage for now (can be replaced with API call)
      const stored = localStorage.getItem(`filterPresets_${activeSite?.id}`)
      if (stored) {
        setPresets(JSON.parse(stored))
      }
    } catch {}
    setLoading(false)
  }

  const savePreset = () => {
    if (!presetName.trim()) return

    const newPreset = {
      id: Date.now(),
      name: presetName,
      filters: currentFilters,
      createdAt: new Date().toISOString()
    }

    const updated = [...presets, newPreset]
    setPresets(updated)
    localStorage.setItem(`filterPresets_${activeSite?.id}`, JSON.stringify(updated))
    setPresetName('')
    setShowSaveDialog(false)
  }

  const deletePreset = (id) => {
    const updated = presets.filter(p => p.id !== id)
    setPresets(updated)
    localStorage.setItem(`filterPresets_${activeSite?.id}`, JSON.stringify(updated))
  }

  const loadPreset = (preset) => {
    onPresetLoad(preset.filters)
  }

  return (
    <div style={{ marginBottom: 'var(--sp-4)' }}>
      {/* Presets Bar */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        alignItems: 'center',
        flexWrap: 'wrap',
        padding: 'var(--sp-2)',
        background: 'var(--gray-50)',
        borderRadius: 4,
        border: '1px solid var(--border)'
      }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
          📌 Presets:
        </span>

        {presets.length === 0 ? (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
            No saved presets
          </span>
        ) : (
          presets.map(preset => (
            <div
              key={preset.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.3rem 0.6rem',
                background: 'white',
                borderRadius: 3,
                border: '1px solid var(--border)',
                fontSize: '0.8rem'
              }}
            >
              <button
                onClick={() => loadPreset(preset)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--blue)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  padding: 0,
                  fontSize: '0.8rem'
                }}
              >
                {preset.name}
              </button>
              <button
                onClick={() => deletePreset(preset.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--red)',
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: '0.75rem',
                  opacity: 0.6
                }}
              >
                ✕
              </button>
            </div>
          ))
        )}

        <button
          onClick={() => setShowSaveDialog(true)}
          style={{
            padding: '0.3rem 0.6rem',
            borderRadius: 3,
            border: '1px solid var(--border)',
            background: 'var(--green)',
            color: 'white',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            marginLeft: 'auto'
          }}
        >
          💾 Save Current
        </button>
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: 8,
            padding: '2rem',
            maxWidth: 400,
            width: '90%',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Save Filter Preset</h3>
            <input
              type="text"
              placeholder="Enter preset name..."
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              autoFocus
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                marginBottom: '1rem'
              }}
            />
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={savePreset}
                disabled={!presetName.trim()}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--green)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  cursor: presetName.trim() ? 'pointer' : 'not-allowed',
                  opacity: presetName.trim() ? 1 : 0.6
                }}
              >
                Save
              </button>
              <button
                onClick={() => setShowSaveDialog(false)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--gray-200)',
                  color: 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
