import { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { resolveSiteIconSrc } from '../../components/SiteIcon'
import { ALL_NAV_GROUPS, isGroupVisibleForSite, isItemVisibleForSite } from '../../config/nav'

// A site's brand logo, rendered at a fixed height with its aspect ratio
// preserved (logos range from square marks to wide wordmarks). Source order:
// the site's full brand logo (/site-logos/<slug>.svg, pulled from each site's
// own logo), then the square site-icon, then the site's emoji.
function slugify(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}
function SiteLogo({ site, height = 30 }) {
  const slug = slugify(site?.name)
  const candidates = [
    slug ? `/site-logos/${slug}.svg` : null,
    resolveSiteIconSrc(site),
  ].filter(Boolean)
  const [idx, setIdx] = useState(0)
  if (idx >= candidates.length) {
    return <span style={{ fontSize: height * 0.8, lineHeight: 1 }}>{site?.icon || '🌐'}</span>
  }
  return (
    <img
      src={candidates[idx]}
      alt={`${site?.name || 'site'} logo`}
      onError={() => setIdx(i => i + 1)}
      style={{ height, maxWidth: 140, width: 'auto', objectFit: 'contain', display: 'block' }}
    />
  )
}

// A distinct accent color per section, so each group reads as its own block.
const GROUP_COLORS = {
  'OVERVIEW': '#3b82f6',
  'PROJECTS': '#6366f1',
  'CONTENT': '#0d9488',
  'SOCIAL MEDIA': '#8b5cf6',
  'SOCCER BEACON': '#10b981',
  'SEO': '#f59e0b',
  'ANALYTICS': '#06b6d4',
  'MONITORING': '#ef4444',
  'TERMINAL OPERATIONS': '#64748b',
  'SITE MANAGEMENT': '#e05c4b',
}
const groupColor = label => GROUP_COLORS[label] || '#64748b'

const COLLAPSE_KEY = 'denick_matrix_collapsed_sections'
function loadCollapsed() {
  try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY)) || {} } catch { return {} }
}

// Site Tab Matrix — every sidebar tab (rows) against every managed site
// (columns), showing which site exposes which tab. Visibility is derived from
// the same capability rules the sidebar uses (see src/config/nav.js), so this
// table always matches what each site actually sees. Sections are collapsible
// and color-coded.
export default function SiteTabMatrix() {
  const { sites } = useSite()
  const [status, setStatus] = useState({})      // { [siteId]: { live, code, domain } }
  const [statusLoading, setStatusLoading] = useState(true)
  const [collapsed, setCollapsed] = useState(loadCollapsed)

  const toggleSection = (label) => {
    setCollapsed(prev => {
      const next = { ...prev, [label]: !prev[label] }
      try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }
  const setAll = (value) => {
    const next = value ? Object.fromEntries(ALL_NAV_GROUPS.map(g => [g.label, true])) : {}
    setCollapsed(next)
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  // Live reachability of each site's production domain (checked server-side).
  useEffect(() => {
    let cancelled = false
    authFetch(`${API_BASE}/api/sites/status`)
      .then(r => (r.ok ? r.json() : {}))
      .then(d => { if (!cancelled) setStatus(d || {}) })
      .catch(() => { if (!cancelled) setStatus({}) })
      .finally(() => { if (!cancelled) setStatusLoading(false) })
    return () => { cancelled = true }
  }, [])

  const cellBorder = '1px solid var(--border)'
  const headCell = {
    padding: '0.6rem 0.75rem',
    borderBottom: cellBorder,
    borderRight: cellBorder,
    fontSize: '0.72rem',
    fontWeight: 700,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    background: 'var(--gray-50)',
    whiteSpace: 'nowrap',
  }
  const stickyFirst = {
    position: 'sticky',
    left: 0,
    zIndex: 2,
    background: 'var(--gray-50)',
    textAlign: 'left',
    minWidth: 200,
  }
  const ctrlBtn = {
    padding: '0.3rem 0.7rem', borderRadius: 6, border: '1px solid var(--border)',
    background: 'var(--card)', color: 'var(--text)', fontSize: '0.75rem', fontWeight: 600,
    cursor: 'pointer',
  }

  // Count of available tabs per site (excludes coming-soon tabs), for the summary row.
  const totals = sites.map(site =>
    ALL_NAV_GROUPS.reduce(
      (n, g) => n + (isGroupVisibleForSite(g, site) ? g.items.filter(i => !i.comingSoon && isItemVisibleForSite(i, site)).length : 0),
      0
    )
  )

  return (
    <div>
      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>🧩 Site Tab Matrix</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Every sidebar tab across every managed site. A tab is available for a site when its
          section is enabled for that site (always-on sections, or the site&apos;s capability flags).
        </p>
      </div>

      {sites.length === 0 ? (
        <div className="opp-section" style={{ padding: 'var(--sp-4)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          No sites loaded yet.
        </div>
      ) : (
        <>
          {/* Legend + expand/collapse controls */}
          <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: 'var(--sp-3)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: 'var(--green)', fontWeight: 700 }}>✓</span> available
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>—</span> not available
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: '#f59e0b', fontWeight: 700 }}>soon</span> coming soon
            </span>
            <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: '0.5rem' }}>
              <button onClick={() => setAll(false)} style={ctrlBtn}>Expand all</button>
              <button onClick={() => setAll(true)} style={ctrlBtn}>Collapse all</button>
            </span>
          </div>

          <div className="opp-section" style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.84rem' }}>
              <thead>
                <tr>
                  <th style={{ ...headCell, ...stickyFirst }}>Tab</th>
                  {sites.map(site => {
                    const st = status[site.id]
                    const live = !!st?.live
                    return (
                      <th key={site.id} style={{ ...headCell, textAlign: 'center', minWidth: 130, verticalAlign: 'bottom' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                          <div style={{ height: 32, display: 'flex', alignItems: 'center' }}>
                            <SiteLogo site={site} height={30} />
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text)', textTransform: 'none' }}>{site.name}</span>
                          {site.domain && (
                            <a
                              href={`https://${site.domain}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontSize: '0.64rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0, textDecoration: 'none' }}
                            >
                              {site.domain}
                            </a>
                          )}
                          <span
                            title={statusLoading ? 'Checking…' : live ? `Live (HTTP ${st.code})` : 'Not reachable'}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.62rem', fontWeight: 600, textTransform: 'none', letterSpacing: 0, color: statusLoading ? 'var(--text-muted)' : live ? 'var(--green)' : 'var(--text-muted)' }}
                          >
                            {statusLoading ? '⋯ checking' : live ? '✓ live' : '○ offline'}
                          </span>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {ALL_NAV_GROUPS.map(group => (
                  <GroupRows
                    key={group.label}
                    group={group}
                    sites={sites}
                    cellBorder={cellBorder}
                    stickyLeft={stickyFirst.background}
                    color={groupColor(group.label)}
                    collapsed={!!collapsed[group.label]}
                    onToggle={() => toggleSection(group.label)}
                  />
                ))}

                {/* Totals */}
                <tr>
                  <td style={{
                    position: 'sticky', left: 0, zIndex: 1,
                    padding: '0.55rem 0.75rem', borderTop: `2px solid var(--border)`, borderRight: cellBorder,
                    background: 'var(--gray-50)', fontWeight: 700, fontSize: '0.78rem',
                  }}>
                    Tabs available
                  </td>
                  {totals.map((t, i) => (
                    <td key={sites[i].id} style={{
                      padding: '0.55rem 0.75rem', borderTop: `2px solid var(--border)`, borderRight: cellBorder,
                      textAlign: 'center', fontWeight: 700,
                    }}>
                      {t}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

// A collapsible, color-accented group: a clickable header row that toggles the
// tab rows below it.
function GroupRows({ group, sites, cellBorder, stickyLeft, color, collapsed, onToggle }) {
  const availableIn = sites.filter(s => isGroupVisibleForSite(group, s)).length

  return (
    <>
      <tr>
        <td
          colSpan={sites.length + 1}
          onClick={onToggle}
          role="button"
          tabIndex={0}
          aria-expanded={!collapsed}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle() } }}
          style={{
            padding: '0.55rem 0.75rem',
            background: `color-mix(in srgb, ${color} 12%, var(--card))`,
            borderBottom: cellBorder,
            borderTop: `2px solid ${color}`,
            borderLeft: `4px solid ${color}`,
            position: 'sticky',
            left: 0,
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ color, fontSize: '0.7rem', width: 10, display: 'inline-block', transition: 'transform 0.15s', transform: collapsed ? 'rotate(-90deg)' : 'none' }}>▼</span>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text)' }}>{group.label}</span>
            <span style={{
              fontSize: '0.6rem', fontWeight: 700, color, background: `color-mix(in srgb, ${color} 18%, var(--card))`,
              padding: '0.1rem 0.45rem', borderRadius: 999, textTransform: 'uppercase', letterSpacing: '0.04em',
            }}>
              {group.sites === 'all' ? 'always on' : group.cap}
            </span>
            <span style={{ marginLeft: 'auto', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              {group.items.length} {group.items.length === 1 ? 'tab' : 'tabs'} · in {availableIn}/{sites.length} sites
            </span>
          </div>
        </td>
      </tr>
      {!collapsed && group.items.map(item => (
        <tr key={item.key}>
          <td style={{
            position: 'sticky', left: 0, zIndex: 1,
            padding: '0.5rem 0.75rem 0.5rem 1.1rem', borderBottom: cellBorder, borderRight: cellBorder,
            borderLeft: `4px solid color-mix(in srgb, ${color} 45%, transparent)`,
            background: stickyLeft, whiteSpace: 'nowrap',
          }}>
            <span aria-hidden="true" style={{ marginRight: '0.5rem' }}>{item.icon}</span>
            {item.label}
            {item.comingSoon && (
              <span style={{ marginLeft: '0.5rem', fontSize: '0.55rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#f59e0b', background: 'rgba(245,158,11,0.14)', padding: '0.05rem 0.35rem', borderRadius: 999 }}>soon</span>
            )}
          </td>
          {sites.map(site => {
            if (item.comingSoon) {
              return (
                <td key={site.id} title={`${item.label} — coming soon`}
                  style={{ padding: '0.5rem 0.75rem', borderBottom: cellBorder, borderRight: cellBorder, textAlign: 'center', color: '#f59e0b', fontWeight: 600, fontSize: '0.68rem' }}>
                  soon
                </td>
              )
            }
            const has = isGroupVisibleForSite(group, site) && isItemVisibleForSite(item, site)
            return (
              <td
                key={site.id}
                title={`${item.label} — ${site.name}: ${has ? 'available' : 'not available'}`}
                style={{
                  padding: '0.5rem 0.75rem', borderBottom: cellBorder, borderRight: cellBorder,
                  textAlign: 'center',
                  color: has ? 'var(--green)' : 'var(--text-muted)',
                  fontWeight: has ? 700 : 400,
                }}
              >
                {has ? '✓' : '—'}
              </td>
            )
          })}
        </tr>
      ))}
    </>
  )
}
