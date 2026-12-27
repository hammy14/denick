/**
 * Regression tests for the Idea Bucket → #project-creation prompt (task #2595,
 * project #131). Guards the one-project prompt contract: only eligible + selected
 * ideas, a required title, structured output, and Tab/Sub-tab context.
 */
import { selectableIdeas, requestLine, buildProjectPrompt, canCopyPrompt, PROMPT_EXCLUDED_STATUSES } from '../../src/utils/ideaPrompt.js'

const idea = (id, text, status = 'New', extra = {}) => ({ id, text, status, ...extra })

describe('selectableIdeas', () => {
  it('excludes Asked and Declined, keeps active statuses', () => {
    const items = [
      idea(1, 'keep new', 'New'),
      idea(2, 'keep considering', 'Considering'),
      idea(3, 'keep planned', 'Planned'),
      idea(4, 'drop asked', 'Asked'),
      idea(5, 'drop declined', 'Declined'),
    ]
    const ids = selectableIdeas(items).map(i => i.id)
    expect(ids).toEqual([1, 2, 3])
  })
  it('is defensive about null/empty input', () => {
    expect(selectableIdeas(null)).toEqual([])
    expect(selectableIdeas([])).toEqual([])
  })
  it('exposes the excluded statuses it enforces', () => {
    expect(PROMPT_EXCLUDED_STATUSES).toContain('Asked')
    expect(PROMPT_EXCLUDED_STATUSES).toContain('Declined')
  })
})

describe('requestLine', () => {
  it('appends Tab › Sub-tab context when present', () => {
    expect(requestLine(idea(1, 'add csv export', 'New', { nav_group: 'SEO', nav_item: 'Research' })))
      .toBe('- add csv export   [Tab: SEO › Research]')
  })
  it('appends only the Tab when there is no sub-tab', () => {
    expect(requestLine(idea(1, 'x', 'New', { nav_group: 'CONTENT' }))).toBe('- x   [Tab: CONTENT]')
  })
  it('omits context entirely when the idea has no nav metadata', () => {
    expect(requestLine(idea(1, 'plain idea'))).toBe('- plain idea')
  })
})

describe('buildProjectPrompt', () => {
  const items = [
    idea(10, 'add csv export', 'New', { nav_group: 'SEO', nav_item: 'Research' }),
    idea(12, 'save searches', 'Considering'),
  ]
  it('produces the structured one-project format with selected ids and requests', () => {
    const out = buildProjectPrompt({ siteName: 'Denick', title: 'Research Tab Enhancements', items })
    expect(out).toContain('#project-creation')
    expect(out).toContain('Site: Denick')
    expect(out).toContain('Project: Research Tab Enhancements')
    expect(out).toContain('Mode: Create after approval')
    expect(out).toContain('Idea Bucket IDs: 10, 12')
    expect(out).toContain('Requests:')
    expect(out).toContain('- add csv export   [Tab: SEO › Research]')
    expect(out).toContain('- save searches')
  })
  it('shows a placeholder when the title is missing (so copy stays gated)', () => {
    const out = buildProjectPrompt({ siteName: 'Denick', title: '   ', items })
    expect(out).toContain('Project: <add a project title>')
  })
  it('only includes the ids/requests of the items passed in (the selection)', () => {
    const out = buildProjectPrompt({ siteName: 'Denick', title: 'T', items: [items[1]] })
    expect(out).toContain('Idea Bucket IDs: 12')
    expect(out).not.toContain('add csv export')
  })
  it('handles an empty selection without crashing', () => {
    const out = buildProjectPrompt({ siteName: 'Denick', title: 'T', items: [] })
    expect(out).toContain('Idea Bucket IDs: —')
  })
})

describe('canCopyPrompt', () => {
  it('requires both a non-empty title and at least one item', () => {
    expect(canCopyPrompt({ title: 'T', items: [idea(1, 'x')] })).toBe(true)
    expect(canCopyPrompt({ title: '', items: [idea(1, 'x')] })).toBe(false)
    expect(canCopyPrompt({ title: '   ', items: [idea(1, 'x')] })).toBe(false)
    expect(canCopyPrompt({ title: 'T', items: [] })).toBe(false)
  })
})
