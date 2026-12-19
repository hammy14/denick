/**
 * JSON-LD Schema Markup Utilities
 * Generates structured data for SEO and rich snippets
 */

/**
 * Organization Schema
 * Describes the organization behind the website
 */
export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'CardSparky',
    url: 'https://cardsparky.com',
    logo: 'https://cardsparky.com/logo.png',
    description: 'Sports card portfolio tracker and price guide',
    sameAs: [
      'https://twitter.com/cardsparky',
      'https://facebook.com/cardsparky',
      'https://instagram.com/cardsparky',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Support',
      email: 'support@cardsparky.com',
    },
  }
}

/**
 * BreadcrumbList Schema
 * Helps search engines understand site structure
 */
export function breadcrumbSchema(breadcrumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

/**
 * FAQPage Schema
 * Displays FAQ in search results
 */
export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

/**
 * Product Schema
 * For individual card listings
 */
export function productSchema(card) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${card.year} ${card.player} ${card.card}`,
    description: card.description || `${card.year} ${card.player} trading card`,
    image: card.imageUrl || 'https://cardsparky.com/placeholder.png',
    brand: {
      '@type': 'Brand',
      name: card.brand || 'Trading Card',
    },
    offers: {
      '@type': 'Offer',
      url: card.url,
      priceCurrency: 'USD',
      price: card.price || '0',
      availability: card.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating: card.rating ? {
      '@type': 'AggregateRating',
      ratingValue: card.rating.value,
      ratingCount: card.rating.count,
    } : undefined,
  }
}

/**
 * Article Schema
 * For blog posts
 */
export function articleSchema(article) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt,
    image: article.image || 'https://cardsparky.com/placeholder.png',
    datePublished: article.date,
    dateModified: article.modified || article.date,
    author: {
      '@type': 'Person',
      name: article.author || 'CardSparky Team',
    },
    publisher: {
      '@type': 'Organization',
      name: 'CardSparky',
      logo: {
        '@type': 'ImageObject',
        url: 'https://cardsparky.com/logo.png',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': article.url,
    },
  }
}

/**
 * WebPage Schema
 * General page schema
 */
export function webPageSchema(page) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: page.url,
    image: page.image || 'https://cardsparky.com/placeholder.png',
    datePublished: page.datePublished,
    dateModified: page.dateModified,
    author: {
      '@type': 'Organization',
      name: 'CardSparky',
    },
    publisher: {
      '@type': 'Organization',
      name: 'CardSparky',
      logo: {
        '@type': 'ImageObject',
        url: 'https://cardsparky.com/logo.png',
      },
    },
  }
}

/**
 * LocalBusiness Schema
 * If CardSparky has physical locations
 */
export function localBusinessSchema(business) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    image: business.image,
    description: business.description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressRegion: business.address.state,
      postalCode: business.address.zip,
      addressCountry: 'US',
    },
    telephone: business.phone,
    url: business.website,
    openingHoursSpecification: business.hours?.map(h => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.day,
      opens: h.opens,
      closes: h.closes,
    })),
  }
}

/**
 * SearchAction Schema
 * Enables sitelinks search box in Google
 */
export function searchActionSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: 'https://cardsparky.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://cardsparky.com/search?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

/**
 * AggregateOffer Schema
 * For product listings with multiple offers
 */
export function aggregateOfferSchema(offers) {
  const prices = offers.map(o => parseFloat(o.price)).filter(p => !isNaN(p))
  return {
    '@context': 'https://schema.org',
    '@type': 'AggregateOffer',
    priceCurrency: 'USD',
    lowPrice: Math.min(...prices),
    highPrice: Math.max(...prices),
    offerCount: offers.length,
  }
}

/**
 * VideoObject Schema
 * For embedded videos
 */
export function videoSchema(video) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: video.thumbnail,
    uploadDate: video.uploadDate,
    duration: video.duration,
    contentUrl: video.contentUrl,
    embedUrl: video.embedUrl,
  }
}

export default {
  organizationSchema,
  breadcrumbSchema,
  faqSchema,
  productSchema,
  articleSchema,
  webPageSchema,
  localBusinessSchema,
  searchActionSchema,
  aggregateOfferSchema,
  videoSchema,
}
