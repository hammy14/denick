/**
 * Reusable List Item Component (Task 572)
 * Shared UI pattern for displaying list items across managers
 */

export default function ListItem({ 
  id,
  title, 
  subtitle, 
  badges = [], 
  content, 
  actions = [],
  selected = false,
  onSelect,
  onEdit,
  onDelete,
  highlighted = false,
  children
}) {
  return (
    <div 
      style={{
        padding: '1rem',
        background: selected ? 'rgba(2,113,235,0.05)' : 'var(--card)',
        border: selected ? '2px solid var(--blue)' : '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        display: 'flex',
        gap: '1rem',
        alignItems: 'flex-start',
        position: 'relative',
        transition: 'all 0.2s'
      }}
      onMouseEnter={(e) => {
        if (!selected) e.currentTarget.style.borderColor = 'var(--text-muted)'
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.borderColor = 'var(--border)'
      }}
    >
      {onSelect && (
        <div style={{ position: 'absolute', top: '1rem', left: '1rem' }}>
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect?.(id)}
            style={{ cursor: 'pointer', width: '18px', height: '18px' }}
          />
        </div>
      )}

      {highlighted && (
        <div style={{
          position: 'absolute',
          top: '0.5rem',
          right: '0.5rem',
          background: 'var(--orange)',
          color: 'white',
          padding: '0.25rem 0.5rem',
          borderRadius: '4px',
          fontSize: '0.75rem',
          fontWeight: 700
        }}>
          ⭐ Featured
        </div>
      )}

      <div style={{ flex: 1, minWidth: 0, marginLeft: onSelect ? '2rem' : 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{title}</span>
          {badges.map((badge, idx) => (
            <span 
              key={idx} 
              className="badge" 
              style={{
                background: badge.background || 'var(--gray-100)',
                color: badge.color || 'var(--text)',
                fontSize: '0.75rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px'
              }}
            >
              {badge.label}
            </span>
          ))}
        </div>

        {subtitle && (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
            {subtitle}
          </div>
        )}

        {content && (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '0.4rem' }}>
            {content}
          </div>
        )}

        {children}
      </div>

      {(onEdit || onDelete || actions.length > 0) && (
        <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
          {onEdit && (
            <button 
              onClick={() => onEdit?.(id)}
              className="icon-btn"
              title="Edit"
              style={{ cursor: 'pointer' }}
            >
              ✏️
            </button>
          )}
          {onDelete && (
            <button 
              onClick={() => onDelete?.(id)}
              className="icon-btn"
              title="Delete"
              style={{ cursor: 'pointer' }}
            >
              🗑️
            </button>
          )}
          {actions.map((action, idx) => (
            <button
              key={idx}
              onClick={() => action.onClick?.(id)}
              className="icon-btn"
              title={action.title}
              style={{ cursor: 'pointer' }}
            >
              {action.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
