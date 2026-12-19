/**
 * SEO Heading Component
 * Provides semantic heading elements with proper hierarchy
 * Helps with SEO by maintaining proper H1-H6 structure
 */

export function H1({ children, className = '', id = '', ...props }) {
  return (
    <h1 className={`seo-h1 ${className}`} id={id} {...props}>
      {children}
    </h1>
  )
}

export function H2({ children, className = '', id = '', ...props }) {
  return (
    <h2 className={`seo-h2 ${className}`} id={id} {...props}>
      {children}
    </h2>
  )
}

export function H3({ children, className = '', id = '', ...props }) {
  return (
    <h3 className={`seo-h3 ${className}`} id={id} {...props}>
      {children}
    </h3>
  )
}

export function H4({ children, className = '', id = '', ...props }) {
  return (
    <h4 className={`seo-h4 ${className}`} id={id} {...props}>
      {children}
    </h4>
  )
}

/**
 * Semantic Section Component
 * Groups related content with proper structure
 */
export function Section({ title, children, className = '', ...props }) {
  return (
    <section className={`seo-section ${className}`} {...props}>
      {title && <H2>{title}</H2>}
      {children}
    </section>
  )
}

/**
 * Semantic Article Component
 * Wraps article content with proper structure
 */
export function Article({ title, children, className = '', ...props }) {
  return (
    <article className={`seo-article ${className}`} {...props}>
      {title && <H1>{title}</H1>}
      {children}
    </article>
  )
}

/**
 * Content Structure Helper
 * Ensures proper heading hierarchy and semantic structure
 */
export function ContentStructure({ children }) {
  return (
    <div className="seo-content-structure">
      {children}
    </div>
  )
}

export default {
  H1,
  H2,
  H3,
  H4,
  Section,
  Article,
  ContentStructure,
}
