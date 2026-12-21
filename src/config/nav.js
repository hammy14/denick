// Central sidebar navigation config + per-site visibility logic.
//
// Shared by DenickLayout (which renders the sidebar for the active site) and
// the Site Tab Matrix page (which shows every tab against every site). Keeping
// both in one place means the matrix always reflects the real sidebar rules.
//
// A group is shown for a site when:
//   - it is marked `sites: 'all'` (always on), or
//   - its capability flag (`cap`) is enabled in the site's `capabilities`.
// Standard capability modules default on when a site has no capability data;
// the opt-in `soccer` module stays off unless explicitly enabled.

export const ALL_NAV_GROUPS = [
  { label: 'OVERVIEW', sites: 'all', items: [
    { key: 'dashboard', path: '/', label: 'Dashboard', icon: '🏠' },
  ]},
  { label: 'PROJECTS', sites: 'all', items: [
    { key: 'projects', path: '/projects', label: 'Project Tracker', icon: '📋' },
  ]},
  { label: 'CONTENT', cap: 'content', items: [
    { key: 'announcements', path: '/content/announcements', label: 'Announcements', icon: '📢' },
    { key: 'tips', path: '/content/tips', label: 'Tips', icon: '💡' },
    { key: 'news', path: '/content/news', label: 'Hobby News', icon: '📰' },
    { key: 'affiliates', path: '/content/affiliates', label: 'Affiliates', icon: '🔗' },
    { key: 'articles', path: '/content/articles', label: 'Articles', icon: '📝' },
    { key: 'cardsparky-metrics', path: '/cardsparky/metrics', label: 'Card Tracked', icon: '🃏' },
  ]},
  { label: 'SOCIAL MEDIA', cap: 'social', items: [
    { key: 'social-accounts', path: '/social/accounts', label: 'Accounts', icon: '📱' },
    { key: 'social-posts', path: '/social/posts', label: 'Posts', icon: '✍️' },
    { key: 'social-calendar', path: '/social/calendar', label: 'Calendar', icon: '📅' },
    { key: 'social-analytics', path: '/social/analytics', label: 'Analytics', icon: '📊' },
    { key: 'social-reddit', path: '/social/reddit', label: 'Reddit', icon: '🔗' },
  ]},
  { label: 'SOCCER BEACON', cap: 'soccer', items: [
    { key: 'pp-leagues', path: '/pp/leagues', label: 'Leagues', icon: '🏆' },
    { key: 'pp-teams', path: '/pp/teams', label: 'Teams', icon: '👕' },
    { key: 'pp-players', path: '/pp/players', label: 'Players', icon: '🧑' },
    { key: 'pp-matches', path: '/pp/matches', label: 'Matches', icon: '⚽' },
    { key: 'pp-articles', path: '/pp/articles', label: 'Articles', icon: '📰' },
    { key: 'pp-sync', path: '/pp/sync', label: 'API Sync', icon: '📡' },
  ]},
  { label: 'SEO', cap: 'seo', items: [
    { key: 'seo-research', path: '/seo/research', label: 'Research', icon: '🎯' },
    { key: 'seo-audit', path: '/seo/audit', label: 'Audit', icon: '🔍' },
  ]},
  { label: 'ANALYTICS', cap: 'analytics', items: [
    { key: 'analytics', path: '/analytics', label: 'Content Analytics', icon: '📈' },
  ]},
  { label: 'MONITORING', cap: 'monitoring', items: [
    { key: 'system-metrics', path: '/monitoring/system', label: 'System Metrics', icon: '🖥️' },
    { key: 'rank-tracking', path: '/monitoring/rank-tracking', label: 'Rank Tracking', icon: '🎯' },
    { key: 'search-console', path: '/monitoring/search-console', label: 'Search Console', icon: '🔍' },
    { key: 'user-behavior', path: '/monitoring/user-behavior', label: 'User Behavior', icon: '🔥' },
  ]},
  { label: 'TERMINAL OPERATIONS', sites: 'all', items: [
    { key: 'terminal-health', path: '/terminal/health', label: 'Health Dashboard', icon: '💚' },
    { key: 'terminal-control', path: '/terminal/control', label: 'Terminal Control', icon: '🎮' },
    { key: 'terminal-alerts', path: '/terminal/alerts', label: 'Alerts & Notifications', icon: '🔔' },
    { key: 'terminal-logs', path: '/terminal/logs', label: 'System Logs', icon: '📋' },
    { key: 'terminal-performance', path: '/terminal/performance', label: 'Performance Metrics', icon: '📊' },
    { key: 'terminal-backup', path: '/terminal/backup', label: 'Backup Status', icon: '💾' },
    { key: 'terminal-config', path: '/terminal/config', label: 'Configuration', icon: '⚙️' },
    { key: 'terminal-runbooks', path: '/terminal/runbooks', label: 'Runbooks', icon: '📖' },
    { key: 'terminal-database', path: '/terminal/database', label: 'Database Monitor', icon: '🗄️' },
  ]},
  { label: 'SITE MANAGEMENT', sites: 'all', items: [
    { key: 'logo', path: '/manage/logo', label: 'Logo', icon: '🃏' },
    { key: 'users', path: '/manage/users', label: 'Users', icon: '👥' },
    { key: 'databases', path: '/manage/databases', label: 'Databases', icon: '🗄️' },
    { key: 'login-history', path: '/manage/login-history', label: 'Login History', icon: '🔐' },
    { key: 'permissions', path: '/manage/permissions', label: 'Permissions', icon: '🛡️' },
    { key: 'sites', path: '/manage/sites', label: 'Sites', icon: '🌐' },
    { key: 'tab-matrix', path: '/manage/tab-matrix', label: 'Tab Matrix', icon: '🧩' },
    { key: 'qrg', path: '/manage/qrg', label: 'QRG & Docs', icon: '📖' },
    { key: 'plan-requests', path: '/manage/plan-requests', label: 'Plan Requests', icon: '⬆️' },
    { key: 'environment', path: '/manage/environment', label: 'Environment & Ops', icon: '⚙️' },
  ]},
]

const on = v => v === true || v === 1

// Whether a nav group (and therefore every tab inside it) is available for a
// given site. Mirrors the sidebar's filter exactly.
export function isGroupVisibleForSite(group, site) {
  if (group.sites === 'all') return true
  if (!group.cap) return false
  const caps = site?.capabilities
  if (!caps) return group.cap !== 'soccer'
  if (group.cap === 'soccer') return on(caps.soccer)
  return caps[group.cap] === undefined ? true : on(caps[group.cap])
}
