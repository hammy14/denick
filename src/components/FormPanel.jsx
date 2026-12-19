/**
 * Reusable Form Panel Component (Task 572)
 * Shared UI pattern for form inputs across managers
 */

export default function FormPanel({ 
  title, 
  fields = [], 
  values = {}, 
  onChange, 
  onSubmit, 
  onCancel,
  submitLabel = 'Save',
  loading = false,
  error = null
}) {
  return (
    <form 
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit?.()
      }}
      style={{ 
        padding: '1.25rem 1.5rem', 
        borderBottom: '1px solid var(--border)', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '0.75rem' 
      }}
    >
      {title && (
        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', fontWeight: 600 }}>
          {title}
        </h4>
      )}

      {error && (
        <div style={{
          padding: '0.75rem',
          background: 'rgba(244,67,54,0.1)',
          color: 'var(--red)',
          borderRadius: '4px',
          fontSize: '0.85rem'
        }}>
          ⚠️ {error}
        </div>
      )}

      {fields.map((field, idx) => (
        <div key={idx} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: field.type === 'textarea' ? 'flex-start' : 'center' }}>
          {field.type === 'text' || field.type === 'email' || field.type === 'url' || field.type === 'number' ? (
            <input
              type={field.type}
              placeholder={field.placeholder}
              value={values[field.key] ?? ''}
              onChange={(e) => onChange?.(field.key, e.target.value)}
              style={{
                flex: field.flex || 1,
                minWidth: field.minWidth || '180px',
                padding: '0.5rem 0.75rem',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)'
              }}
            />
          ) : field.type === 'textarea' ? (
            <textarea
              placeholder={field.placeholder}
              rows={field.rows || 3}
              value={values[field.key] ?? ''}
              onChange={(e) => onChange?.(field.key, e.target.value)}
              style={{
                flex: field.flex || 1,
                minWidth: field.minWidth || '100%',
                padding: '0.5rem 0.75rem',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
          ) : field.type === 'select' ? (
            <select
              value={values[field.key] ?? ''}
              onChange={(e) => onChange?.(field.key, e.target.value)}
              style={{
                flex: field.flex || 1,
                minWidth: field.minWidth || '180px',
                padding: '0.5rem 0.75rem',
                borderRadius: '4px',
                border: '1px solid var(--border)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                cursor: 'pointer'
              }}
            >
              {field.options?.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : field.type === 'checkbox' ? (
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <input
                type="checkbox"
                checked={values[field.key] ?? false}
                onChange={(e) => onChange?.(field.key, e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{field.label}</span>
            </label>
          ) : null}
        </div>
      ))}

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button 
          type="submit" 
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            background: 'var(--brand)',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '0.9rem',
            fontWeight: 600,
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? '⏳ ' : ''}
          {submitLabel}
        </button>
        {onCancel && (
          <button 
            type="button" 
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '0.5rem 1rem',
              background: 'var(--card)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem',
              fontWeight: 600,
              opacity: loading ? 0.6 : 1
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
