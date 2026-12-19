/**
 * Sitemap Generation Routes
 * Generates XML sitemaps for SEO
 */

import { Router } from 'express'

export default function sitemapRoutes(pools) {
  const r = Router()

  /**
   * Main sitemap index
   * Lists all available sitemaps
   */
  r.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.BASE_URL || 'https://cardsparky.com'
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/sitemap-pages.xml</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap-blog.xml</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap-cards.xml</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </sitemap>
</sitemapindex>`

    res.type('application/xml').send(xml)
  })

  /**
   * Pages sitemap
   * Static pages with high priority
   */
  r.get('/sitemap-pages.xml', (req, res) => {
    const baseUrl = process.env.BASE_URL || 'https://cardsparky.com'
    const pages = [
      { url: '/', priority: 1.0, changefreq: 'daily' },
      { url: '/mycards', priority: 0.9, changefreq: 'daily' },
      { url: '/learn', priority: 0.8, changefreq: 'weekly' },
      { url: '/research', priority: 0.8, changefreq: 'daily' },
      { url: '/blog', priority: 0.7, changefreq: 'weekly' },
      { url: '/about', priority: 0.6, changefreq: 'monthly' },
      { url: '/contact', priority: 0.5, changefreq: 'monthly' },
    ]

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url>
    <loc>${baseUrl}${page.url}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`

    res.type('application/xml').send(xml)
  })

  /**
   * Blog sitemap
   * Blog posts with publication dates
   */
  r.get('/sitemap-blog.xml', (req, res) => {
    const baseUrl = process.env.BASE_URL || 'https://cardsparky.com'
    const blogPosts = [
      { slug: 'getting-started-card-collecting', date: '2025-01-15', priority: 0.8 },
      { slug: 'psa-bgs-sgc-grading-comparison', date: '2025-06-10', priority: 0.8 },
      { slug: 'rookie-cards-investment-guide', date: '2025-02-20', priority: 0.7 },
      { slug: 'card-storage-protection-guide', date: '2025-03-10', priority: 0.7 },
      { slug: 'where-to-buy-sports-cards', date: '2025-04-05', priority: 0.7 },
      { slug: 'card-market-trends-2025', date: '2025-05-01', priority: 0.8 },
    ]

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${blogPosts.map(post => `  <url>
    <loc>${baseUrl}/blog/${post.slug}</loc>
    <lastmod>${post.date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${post.priority}</priority>
  </url>`).join('\n')}
</urlset>`

    res.type('application/xml').send(xml)
  })

  /**
   * Cards sitemap
   * Dynamic card pages (if applicable)
   */
  r.get('/sitemap-cards.xml', (req, res) => {
    const baseUrl = process.env.BASE_URL || 'https://cardsparky.com'
    const sports = [
      'Baseball', 'Basketball', 'Football', 'Soccer', 'Hockey',
      'MMA', 'Wrestling', 'Racing', 'Formula 1', 'Boxing',
      'Golf', 'Tennis', 'Pokemon', 'Magic', 'YuGiOh', 'Funko'
    ]

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sports.map(sport => `  <url>
    <loc>${baseUrl}/research?sport=${encodeURIComponent(sport)}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.6</priority>
  </url>`).join('\n')}
</urlset>`

    res.type('application/xml').send(xml)
  })

  return r
}
