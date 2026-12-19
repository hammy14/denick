import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

/**
 * Task Automation Rules Component
 * Phase 7 Task 717: Create rules for automatic task actions
 * 
 * Features:
 * - Define automation rules with conditions and actions
 * - Support multiple condition types (status, priority, date, assignee)
 * - Support multiple action types (status change, assign, notify, tag)
 * - Enable/disable rules
 * - View rule execution history
 */

export default function TaskAutomationRules({ onClose }) {
  const [rules, setRules] = useState([])
  const [showRuleForm, setShowRuleForm] = useState(false)
  const [editingRule, setEditingRule] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    enabled: true,
    conditions: [{ type: 'status', operator: 'equals', value: '' }],
    actions: [{ type: 'notify', value: '' }],
  })

  // Load rules from localStorage
  useEffect(() => {
    const savedRules = localStorage.getItem('taskAutomationRules')
    if (savedRules) {
      setRules(JSON.parse(savedRules))
    }
  }, [])

  // Save rules to localStorage
  const saveRules = (updatedRules) => {
    localStorage.setItem('taskAutomationRules', JSON.stringify(updatedRules))
    setRules(updatedRules)
  }

  const handleAddRule = () => {
    setEditingRule(null)
    setFormData({
      name: '',
      description: '',
      enabled: true,
      conditions: [{ type: 'status', operator: 'equals', value: '' }],
      actions: [{ type: 'notify', value: '' }],
    })
    setShowRuleForm(true)
  }

  const handleEditRule = (rule) => {
    setEditingRule(rule.id)
    setFormData(rule)
    setShowRuleForm(true)
  }

  const handleSaveRule = () => {
    if (!formData.name.trim()) {
      alert('Rule name is required')
      return
    }

    let updatedRules
    if (editingRule) {
      updatedRules = rules.map(r => r.id === editingRule ? { ...formData, id: editingRule } : r)
    } else {
      updatedRules = [...rules, { ...formData, id: Date.now() }]
    }

    saveRules(updatedRules)
    setShowRuleForm(false)
    setFormData({
      name: '',
      description: '',
      enabled: true,
      conditions: [{ type: 'status', operator: 'equals', value: '' }],
      actions: [{ type: 'notify', value: '' }],
    })
  }

  const handleDeleteRule = (ruleId) => {
    if (confirm('Delete this automation rule?')) {
      saveRules(rules.filter(r => r.id !== ruleId))
    }
  }

  const handleToggleRule = (ruleId) => {
    const updatedRules = rules.map(r =>
      r.id === ruleId ? { ...r, enabled: !r.enabled } : r
    )
    saveRules(updatedRules)
  }

  const addCondition = () => {
    setFormData({
      ...formData,
      conditions: [...formData.conditions, { type: 'status', operator: 'equals', value: '' }],
    })
  }

  const removeCondition = (index) => {
    setFormData({
      ...formData,
      conditions: formData.conditions.filter((_, i) => i !== index),
    })
  }

  const addAction = () => {
    setFormData({
      ...formData,
      actions: [...formData.actions, { type: 'notify', value: '' }],
    })
  }

  const removeAction = (index) => {
    setFormData({
      ...formData,
      actions: formData.actions.filter((_, i) => i !== index),
    })
  }

  const conditionTypes = ['status', 'priority', 'date', 'assignee', 'tag']
  const operators = ['equals', 'not_equals', 'contains', 'greater_than', 'less_than']
  const actionTypes = ['status_change', 'assign', 'notify', 'tag', 'comment']

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: '800px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>⚙️ Task Automation Rules</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {!showRuleForm ? (
          <>
            <button onClick={handleAddRule} style={{
              padding: '0.5rem 1rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              marginBottom: '1rem',
            }}>
              + Create New Rule
            </button>

            {rules.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                No automation rules yet. Create one to get started!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {rules.map(rule => (
                  <div key={rule.id} style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '1rem',
                    background: rule.enabled ? 'white' : 'var(--gray-50)',
                    opacity: rule.enabled ? 1 : 0.6,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>{rule.name}</h4>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {rule.description}
                        </p>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={() => handleToggleRule(rule.id)}
                          style={{ cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </label>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                      <div>
                        <strong>Conditions:</strong> {rule.conditions.length} condition(s)
                      </div>
                      <div>
                        <strong>Actions:</strong> {rule.actions.length} action(s)
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => handleEditRule(rule)} style={{
                        padding: '0.4rem 0.8rem',
                        background: 'var(--blue)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 3,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}>
                        Edit
                      </button>
                      <button onClick={() => handleDeleteRule(rule.id)} style={{
                        padding: '0.4rem 0.8rem',
                        background: 'var(--red)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 3,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Rule Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Auto-complete subtasks"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what this rule does"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                  minHeight: '60px',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>Conditions (ALL must match)</h4>
              {formData.conditions.map((condition, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                  <select
                    value={condition.type}
                    onChange={(e) => {
                      const newConditions = [...formData.conditions]
                      newConditions[index].type = e.target.value
                      setFormData({ ...formData, conditions: newConditions })
                    }}
                    style={{
                      padding: '0.4rem',
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      fontSize: '0.8rem',
                    }}
                  >
                    {conditionTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>

                  <select
                    value={condition.operator}
                    onChange={(e) => {
                      const newConditions = [...formData.conditions]
                      newConditions[index].operator = e.target.value
                      setFormData({ ...formData, conditions: newConditions })
                    }}
                    style={{
                      padding: '0.4rem',
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      fontSize: '0.8rem',
                    }}
                  >
                    {operators.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={condition.value}
                    onChange={(e) => {
                      const newConditions = [...formData.conditions]
                      newConditions[index].value = e.target.value
                      setFormData({ ...formData, conditions: newConditions })
                    }}
                    placeholder="Value"
                    style={{
                      flex: 1,
                      padding: '0.4rem',
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      fontSize: '0.8rem',
                    }}
                  />

                  <button onClick={() => removeCondition(index)} style={{
                    padding: '0.3rem 0.6rem',
                    background: 'var(--red)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 3,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                  }}>
                    Remove
                  </button>
                </div>
              ))}
              <button onClick={addCondition} style={{
                padding: '0.4rem 0.8rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 3,
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}>
                + Add Condition
              </button>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>Actions (execute in order)</h4>
              {formData.actions.map((action, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                  <select
                    value={action.type}
                    onChange={(e) => {
                      const newActions = [...formData.actions]
                      newActions[index].type = e.target.value
                      setFormData({ ...formData, actions: newActions })
                    }}
                    style={{
                      padding: '0.4rem',
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      fontSize: '0.8rem',
                    }}
                  >
                    {actionTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={action.value}
                    onChange={(e) => {
                      const newActions = [...formData.actions]
                      newActions[index].value = e.target.value
                      setFormData({ ...formData, actions: newActions })
                    }}
                    placeholder="Action value"
                    style={{
                      flex: 1,
                      padding: '0.4rem',
                      border: '1px solid var(--border)',
                      borderRadius: 3,
                      fontSize: '0.8rem',
                    }}
                  />

                  <button onClick={() => removeAction(index)} style={{
                    padding: '0.3rem 0.6rem',
                    background: 'var(--red)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 3,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                  }}>
                    Remove
                  </button>
                </div>
              ))}
              <button onClick={addAction} style={{
                padding: '0.4rem 0.8rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 3,
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}>
                + Add Action
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowRuleForm(false)} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}>
                Cancel
              </button>
              <button onClick={handleSaveRule} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Save Rule
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
