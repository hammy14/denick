/**
 * Shared Site Icon Component
 *
 * ICON RESOLUTION — one rule, used everywhere
 * ===========================================
 * A single resolver decides which icon to show, in this precedence:
 *   1. site.icon_path from the database (if explicitly set)
 *   2. a bundled SVG in /public/site-icons/ matched by the site slug
 *   3. the site's emoji (DB `icon` field or a per-id fallback)
 *   4. a generic 🌐 globe
 *
 * If an <img> fails to load (missing/renamed file), it degrades to the emoji
 * instead of showing a broken image. New sites need no code changes: set their
 * icon_path in the sites table, or drop an SVG named after the slug.
 */

import { useState } from 'react'

// Emoji fallbacks by site id (used only when no image resolves).
const SITE_EMOJI = {
  1: '🃏', // CardSparky
  2: '🔎', // CaseCipher
  3: '🛡️', // Denick
  4: '⚽', // SoccerBeacon
  5: '🔐', // CardVaultIndex
  6: '📚', // Dark History America
  9: '🎯', // CoachEric
}

// Convert a site name to the slug used for bundled SVG filenames.
// "Dark History America" -> "darkhistoryamerica"
function slugify(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Resolve the best image src for a site, or null if none is known.
 * Accepts a full site object; falls back gracefully when fields are missing.
 */
export function resolveSiteIconSrc(site) {
  if (!site) return null
  if (site.icon_path) return site.icon_path
  const slug = slugify(site.name)
  return slug ? `/site-icons/${slug}.svg` : null
}

/**
 * Image that degrades to an emoji span if it fails to load.
 */
function SiteImg({ src, emoji, size, radius }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) {
    return <span style={{ fontSize: size * 0.8, lineHeight: 1, flexShrink: 0 }}>{emoji || '🌐'}</span>
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{ borderRadius: radius, display: 'inline-block', flexShrink: 0 }}
    />
  )
}

/**
 * Renders a site icon from a full site object.
 * This is the canonical component; SiteIcon (by id) is a thin wrapper.
 */
export function SiteSwitcherIcon({ site, size = 20 }) {
  return <SiteImg src={resolveSiteIconSrc(site)} emoji={site?.icon || SITE_EMOJI[site?.id]} size={size} radius={3} />
}

// SiteSettingsIcon kept as a named export for existing callers; same resolver.
export function SiteSettingsIcon({ site, size = 24 }) {
  return <SiteImg src={resolveSiteIconSrc(site)} emoji={site?.icon || SITE_EMOJI[site?.id]} size={size} radius={4} />
}

/**
 * Renders a site icon by id. Prefer passing a full site object via
 * SiteSwitcherIcon; this wrapper exists for callers that only hold an id.
 */
export function SiteIcon({ siteId, size = 16, site }) {
  const resolved = site || { id: siteId, name: SITE_NAME_BY_ID[siteId] }
  return <SiteImg src={resolveSiteIconSrc(resolved)} emoji={SITE_EMOJI[siteId]} size={size} radius={2} />
}

// Minimal id→name map so the id-only wrapper can find a bundled SVG.
// Names must match the sites table (and therefore the SVG slug).
const SITE_NAME_BY_ID = {
  1: 'CardSparky',
  2: 'CaseCipher',
  3: 'Denick',
  4: 'SoccerBeacon',
  5: 'CardVaultIndex',
  6: 'Dark History America',
  9: 'CoachEric',
}
