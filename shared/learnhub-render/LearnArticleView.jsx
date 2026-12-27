// Presentational view for one CMS Learn Hub article: title, level, prose + widgets.
// Styling is driven by per-site `tokens` (colors/spacing) so each site keeps its
// look without the package hard-coding a theme.
import React from 'react'
import { ArticleBody } from './renderBody.jsx'
import { KnowledgeCheck } from './KnowledgeCheck.jsx'

const DEFAULT_TOKENS = { accent: '#0271eb', levelBg: '#eef4fe', levelFg: '#0b1f3a', maxWidth: 820 }

// onQuizResult({ passed, score }) fires when the article's knowledge check is
// submitted; the site uses it to mark the article complete on pass (#2657).
export default function LearnArticleView({ article, widgets = {}, tools = {}, tokens = {}, onQuizResult }) {
  if (!article) return null
  const t = { ...DEFAULT_TOKENS, ...tokens }
  return (
    <article className="learnhub-article" style={{ maxWidth: t.maxWidth, margin: '0 auto' }}>
      <header style={{ marginBottom: '1rem' }}>
        {article.level && (
          <span className="learnhub-level" aria-label={`Level: ${article.level}`} style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', background: t.levelBg, color: t.levelFg, padding: '0.15rem 0.5rem', borderRadius: 999, marginBottom: '0.5rem' }}>{article.level}</span>
        )}
        <h1 style={{ color: t.accent, margin: '0.25rem 0' }}>{article.title}</h1>
        {article.excerpt && <p className="learnhub-excerpt" style={{ color: '#5b6472', fontSize: '1.05rem' }}>{article.excerpt}</p>}
      </header>
      <ArticleBody body={article.body} widgets={widgets} tools={tools} />
      {article.quiz && article.quiz.questions && article.quiz.questions.length > 0 && (
        <KnowledgeCheck quiz={article.quiz} accent={t.accent} onResult={onQuizResult} />
      )}
    </article>
  )
}
