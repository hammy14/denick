// Shared site-scoping rule for the Social Media section.
//
// Each sub-tab shows the active site's data; Denick (id 3) is the hub and shows
// the all-sites aggregate. Use these helpers so every Social page scopes the
// same way instead of each one doing (or forgetting) it on its own.

export const DENICK_SITE_ID = 3

// The site_id to filter by, or null to mean "all sites" (Denick / no active site).
export function scopedSiteId(activeSite) {
  const id = activeSite?.id
  if (!id || id === DENICK_SITE_ID) return null
  return id
}

// Query-string fragment, e.g. "?site_id=4" or "" (all). `leading` controls
// whether it starts with ? or & so it can be appended to an existing query.
export function siteQuery(activeSite, leading = '?') {
  const id = scopedSiteId(activeSite)
  return id ? `${leading}site_id=${id}` : ''
}

// True when the active site is the Denick hub (showing all sites).
export function isAllSites(activeSite) {
  return scopedSiteId(activeSite) === null
}
