/**
 * Reusable Filter Bar Component (Task 572)
 * Shared UI pattern for filtering content across managers
 */

export default function FilterBar({ 
  filters = [], 
  onFilterChange, 
  searchTerm, 
  onSearchChange,
  selectedCount = 0,
  onSelectAll,
  onClearSelection
}) {
  return (
    <div style={{ 
      padding: '1rem 1.5rem', 
      background: 'var(--gray-50)', 
      borderBottom: '1px solid var(--border)', 
      display: 'flex', 
      gap: '1rem', 
      flexWrap: 'wrap', 
      alignItems: 'center' 
    }}>
      {searchTerm !== undefined && (
        <input
          type="text"
          placeholder="Search..."
          value={searchTerm}
          onChange={(e) => onSearchChange?.(e.target.value)}
          style={{ 
            flex: 1, 
            minWidth: '200px',
            padding: '0.5rem 0.75rem',
            borderRadius: '4px',
            border: '1px solid var(--border)',
            fontSize: '0.9rem'
          }}
        />
      )}

      {filters.map((filter, idx) => (
        <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {filter.label && (
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              {filter.label}:
            </span>
          )}
          <button
            onClick={() => onFilterChange?.(filter.key, null)}
            style={{
              padding: '0.4rem 0.8rem',
              background: filter.value === null ? 'var(--brand)' : 'var(--card)',
              color: filter.value === null ? 'white' : 'var(--text)',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
              transition: 'all 0.2s'
            }}
          >
            All
          </button>
          {filter.options?.map(opt => (
            <button
              key={opt.value}
              onClick={() => onFilterChange?.(filter.key, filter.value === opt.value ? null : opt.value)}
              style={{
                padding: '0.4rem 0.8rem',
                background: filter.value === opt.value ? (opt.color || 'var(--brand)') : 'var(--card)',
                color: filter.value === opt.value ? 'white' : 'var(--text)',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
                transition: 'all 0.2s'
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      ))}

      {selectedCount > 0 && (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
            {selectedCount} selected
          </span>
          {onClearSelection && (
            <button
              onClick={onClearSelection}
              style={{
                padding: '0.4rem 0.8rem',
                background: 'var(--card)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600
              }}
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  )
}
