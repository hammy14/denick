import { useState } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

export default function TaskTemplateCreator({ onTemplateCreated, onClose }) {
  const [templateName, setTemplateName] = useState('')
  const [templateDescription, setTemplateDescription] = useState('')
  const [templateData, setTemplateData] = useState({
    title: '',
    description: '',
    type: 'Enhancement',
    priority: 'Medium',
    shirt_size: 'M',
    tags: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleFieldChange = (field, value) => {
    setTemplateData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleCreateTemplate = async () => {
    if (!templateName.trim()) {
      setError('Template name is required')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Save template to localStorage
      const templates = JSON.parse(localStorage.getItem('taskTemplates') || '[]')
      
      const newTemplate = {
        id: Date.now(),
        name: templateName,
        description: templateDescription,
        data: templateData,
        createdAt: new Date().toISOString(),
        usageCount: 0
      }

      templates.push(newTemplate)
      localStorage.setItem('taskTemplates', JSON.stringify(templates))

      setTemplateName('')
      setTemplateDescription('')
      setTemplateData({
        title: '',
        description: '',
        type: 'Enhancement',
        priority: 'Medium',
        shirt_size: 'M',
        tags: ''
      })

      if (onTemplateCreated) {
        onTemplateCreated(newTemplate)
      }

      onClose()
    } catch (err) {
      setError(err.message || 'Failed to create template')
    } finally {
      setLoading(false)
    }
  }

  return (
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
        maxWidth: 600,
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem' }}>
          📋 Create Task Template
        </h2>

        {error && (
          <div style={{
            padding: '0.75rem',
            background: '#fee2e2',
            color: '#991b1b',
            borderRadius: 4,
            marginBottom: '1rem',
            fontSize: '0.9rem'
          }}>
            {error}
          </div>
        )}

        {/* Template Name */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Template Name *
          </label>
          <input
            type="text"
            placeholder="e.g., Bug Report, Feature Request"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 4,
              border: '1px solid var(--border)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Template Description */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Template Description
          </label>
          <textarea
            placeholder="Describe what this template is for..."
            value={templateDescription}
            onChange={(e) => setTemplateDescription(e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 4,
              border: '1px solid var(--border)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
              minHeight: 80,
              resize: 'vertical'
            }}
          />
        </div>

        {/* Task Title Template */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Task Title Template
          </label>
          <input
            type="text"
            placeholder="e.g., [BUG] Issue with..."
            value={templateData.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 4,
              border: '1px solid var(--border)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Task Description Template */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Task Description Template
          </label>
          <textarea
            placeholder="e.g., Steps to reproduce:&#10;1. ...&#10;2. ...&#10;Expected: ...&#10;Actual: ..."
            value={templateData.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 4,
              border: '1px solid var(--border)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
              minHeight: 100,
              resize: 'vertical'
            }}
          />
        </div>

        {/* Type, Priority, Size Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Type
            </label>
            <select
              value={templateData.type}
              onChange={(e) => handleFieldChange('type', e.target.value)}
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              <option>Bug</option>
              <option>Feature</option>
              <option>Enhancement</option>
              <option>Documentation</option>
              <option>Refactor</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Priority
            </label>
            <select
              value={templateData.priority}
              onChange={(e) => handleFieldChange('priority', e.target.value)}
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Size
            </label>
            <select
              value={templateData.shirt_size}
              onChange={(e) => handleFieldChange('shirt_size', e.target.value)}
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              <option>XS</option>
              <option>S</option>
              <option>M</option>
              <option>L</option>
              <option>XL</option>
            </select>
          </div>
        </div>

        {/* Tags */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Tags (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g., urgent, frontend, backend"
            value={templateData.tags}
            onChange={(e) => handleFieldChange('tags', e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 4,
              border: '1px solid var(--border)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={handleCreateTemplate}
            disabled={loading}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading ? 'Creating...' : '✅ Create Task Template'}
          </button>
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--gray-200)',
              color: 'var(--text-muted)',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
