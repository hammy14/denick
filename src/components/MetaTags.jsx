/**
 * MetaTags Component
 * Manages dynamic meta tags, Open Graph, Twitter Cards, and canonical URLs
 * Uses React Helmet for server-side rendering compatibility
 */

import { Helmet } from 'react-helmet-async'

export function MetaTags({
  title = 'CardSparky - Sports Card Portfolio Tracker',
  description = 'Track, manage, and analyze your sports card collection with CardSparky. Get real-time prices, portfolio analytics, and investment insights.',
  canonical = 'https://cardsparky.com',
  image = 'https://cardsparky.com/og-image.png',
  type = 'website',
  author = 'CardSparky',
  keywords = 'sports cards, card collecting, portfolio tracker, card prices, investment',
  twitterHandle = '@cardsparky',
  children = null,
}) {
  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="theme-color" content="#0f172a" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

      {/* Canonical URL */}
      <link rel="canonical" href={canonical} />

      {/* Open Graph Tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content="CardSparky" />
      <meta property="og:locale" content="en_US" />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:creator" content={twitterHandle} />
      <meta name="twitter:site" content={twitterHandle} />

      {/* Additional SEO Tags */}
      <meta name="robots" content="index, follow" />
      <meta name="language" content="English" />
      <meta name="revisit-after" content="7 days" />

      {/* Favicon and App Icons */}
      <link rel="icon" type="image/x-icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

      {/* Preconnect to External Resources */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

      {children}
    </Helmet>
  )
}

/**
 * Page-specific meta tags helper
 */
export const PAGE_META = {
  home: {
    title: 'CardSparky - Sports Card Portfolio Tracker & Price Guide',
    description: 'Track your sports card collection, get real-time prices, analyze your portfolio, and discover investment opportunities.',
    keywords: 'sports cards, card collecting, portfolio tracker, card prices, sports card investment',
  },
  mycards: {
    title: 'My Cards - CardSparky Portfolio Tracker',
    description: 'Manage your sports card collection. Track individual cards, view portfolio analytics, and monitor card values.',
    keywords: 'my cards, card collection, portfolio management, card tracking',
  },
  learn: {
    title: 'Card Collecting 101 - Learn About Sports Cards',
    description: 'Complete guide to sports card collecting. Learn about card types, grading, storage, where to buy, and how to invest.',
    keywords: 'card collecting guide, sports cards 101, how to collect cards, card grading, card storage',
  },
  research: {
    title: 'Card Research & Price Guide - CardSparky',
    description: 'Research sports cards, check prices, view market trends, and find investment opportunities across all sports.',
    keywords: 'card prices, price guide, card research, market trends, card values',
  },
  blog: {
    title: 'Blog - CardSparky Sports Card Insights',
    description: 'Read articles about sports card collecting, investment strategies, grading, and market trends.',
    keywords: 'sports card blog, card collecting tips, investment strategies, card market',
  },
}

export default MetaTags
