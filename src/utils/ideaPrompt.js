// Pure helpers for the Idea Bucket → #project-creation prompt. Extracted from
// ProjectTracker so the prompt logic can be unit-tested without rendering the
// tracker page. The component imports these so tests cover the shipped code.

// Ideas that must never appear in (or be marked by) a prompt: Asked = already
// history, Declined = explicitly rejected.
export const PROMPT_EXCLUDED_STATUSES = ['Asked', 'Declined']

// Candidate ideas for a prompt from a full item list (active and not Declined).
export function selectableIdeas(items) {
  return (items || []).filter(i => !PROMPT_EXCLUDED_STATUSES.includes(i.status))
}

// One request line, with Tab/Sub-tab context when the idea carries nav metadata.
export function requestLine(idea) {
  const nav = idea.nav_group
    ? `   [Tab: ${idea.nav_group}${idea.nav_item ? ` › ${idea.nav_item}` : ''}]`
    : ''
  return `- ${idea.text}${nav}`
}

// Structured one-project prompt. `items` should already be the SELECTED ideas.
export function buildProjectPrompt({ siteName, title, items }) {
  const list = items || []
  return [
    '#project-creation',
    `Site: ${siteName || ''}`,
    `Project: ${(title || '').trim() || '<add a project title>'}`,
    'Mode: Create after approval',
    `Idea Bucket IDs: ${list.map(i => i.id).join(', ') || '—'}`,
    'Requests:',
    ...list.map(requestLine),
  ].join('\n')
}

// Copy is allowed only with a project title and at least one selected idea.
export function canCopyPrompt({ title, items }) {
  return !!(title || '').trim() && (items || []).length > 0
}
