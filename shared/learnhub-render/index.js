// Learn Hub shared render package — one engine, embedded in each site with its own
// per-site widget registry (sports vs TCG) and styling tokens. Copy this folder
// into a site's src/ (see scripts/sync-learnhub-render.sh). The CMS ships prose +
// {{widget: key}}; the site supplies the widget components and tokens.
export { Markdown } from './markdown.jsx'
export { ArticleBody } from './renderBody.jsx'
export { default as LearnArticleView } from './LearnArticleView.jsx'
export { fetchLearnHub, fetchLearnArticle, fetchLearnPath } from './learnData.js'
export { createProgressClient } from './progressClient.js'
export { KnowledgeCheck, computePathLocking } from './KnowledgeCheck.jsx'
export { DEFAULT_BADGES, computeStats, computeBadges, ProgressSummary, BadgeShelf, Certificate } from './gamification.jsx'
export { recommendNext, RecommendedNext } from './recommend.jsx'
