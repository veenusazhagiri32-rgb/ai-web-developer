import type { GeneratedWebsiteData, WebsiteSeoConfig } from '../types/website';

export function getDefaultSeoConfig(site: GeneratedWebsiteData): WebsiteSeoConfig {
  const brand = (site.brandName || 'Untitled Brand').trim();
  const tagline = (site.tagline || 'Modern Web Experience').trim();

  // Optimal title: 30-60 characters
  let metaTitle = `${brand} — ${tagline}`;
  if (metaTitle.length < 30) {
    metaTitle = `${brand} — ${tagline} | Official Website`;
  }
  if (metaTitle.length > 60) {
    metaTitle = metaTitle.slice(0, 57) + '...';
  }

  // Optimal description: 120-160 characters
  let baseDesc = site.aboutBody || site.heroSubheadline || '';
  if (!baseDesc || baseDesc.length < 50) {
    baseDesc = `Explore ${brand}. ${tagline}. Built with cutting-edge responsive design, lightning-fast performance, and refined digital experiences.`;
  }
  // Trim to 155 chars cleanly on a word boundary
  let metaDescription = baseDesc.replace(/\s+/g, ' ').trim();
  if (metaDescription.length > 155) {
    const trimmed = metaDescription.slice(0, 152);
    metaDescription = trimmed.slice(0, trimmed.lastIndexOf(' ')) + '...';
  }

  const defaultImg =
    site.heroImageUrl ||
    site.secondaryImageUrl ||
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80';

  const defaultKeywords = Array.from(
    new Set([
      brand.toLowerCase(),
      site.category.toLowerCase(),
      'design',
      'portfolio',
      'interactive web',
      'official website',
    ])
  );

  let structuredType: WebsiteSeoConfig['structuredDataType'] = 'Organization';
  if (site.category === 'E-commerce') structuredType = 'Product';
  else if (site.category === 'Portfolio') structuredType = 'Person';
  else if (site.category === 'Business' || site.category === 'Creative Studio' || site.category === 'Agency') structuredType = 'Organization';
  else if (site.category === 'Education' || site.category === 'Modern SaaS') structuredType = 'WebApplication';

  return {
    metaTitle,
    metaDescription,
    ogTitle: metaTitle,
    ogDescription: metaDescription,
    ogImageUrl: defaultImg,
    ogImageAlt: `${brand} visual presentation banner`,
    ogType: site.category === 'Blog' ? 'article' : site.category === 'Portfolio' ? 'profile' : 'website',
    twitterCard: 'summary_large_image',
    canonicalUrl: '',
    keywords: defaultKeywords,
    author: brand,
    structuredDataType: structuredType,
  };
}

export function resolveSiteSeo(site: GeneratedWebsiteData): WebsiteSeoConfig {
  if (site.seo && site.seo.metaTitle && site.seo.metaDescription) {
    return site.seo;
  }
  const fallback = getDefaultSeoConfig(site);
  return {
    ...fallback,
    ...(site.seo || {}),
  };
}

export interface SeoHealthEvaluation {
  score: number;
  status: 'excellent' | 'good' | 'needs-work';
  checks: {
    id: string;
    label: string;
    passed: boolean;
    recommendation: string;
  }[];
}

export function calculateSeoHealthScore(seo: WebsiteSeoConfig): SeoHealthEvaluation {
  const checks: SeoHealthEvaluation['checks'] = [];
  let score = 0;

  // Title check (30 - 60 chars)
  const titleLen = (seo.metaTitle || '').length;
  if (titleLen >= 30 && titleLen <= 60) {
    score += 25;
    checks.push({
      id: 'title-length',
      label: 'Page Title Length',
      passed: true,
      recommendation: `Title is ${titleLen} characters (ideal: 30–60).`,
    });
  } else if (titleLen > 0) {
    score += 15;
    checks.push({
      id: 'title-length',
      label: 'Page Title Length',
      passed: false,
      recommendation:
        titleLen < 30
          ? `Title is short (${titleLen} chars). Expand to 30–60 for better click-through rate.`
          : `Title is long (${titleLen} chars). Google may truncate titles exceeding 60 characters.`,
    });
  } else {
    checks.push({
      id: 'title-length',
      label: 'Page Title Length',
      passed: false,
      recommendation: 'Page title is missing.',
    });
  }

  // Description check (120 - 160 chars)
  const descLen = (seo.metaDescription || '').length;
  if (descLen >= 110 && descLen <= 160) {
    score += 25;
    checks.push({
      id: 'desc-length',
      label: 'Meta Description Length',
      passed: true,
      recommendation: `Description is ${descLen} characters (ideal: 120–160).`,
    });
  } else if (descLen >= 50 && descLen < 110) {
    score += 15;
    checks.push({
      id: 'desc-length',
      label: 'Meta Description Length',
      passed: false,
      recommendation: `Description is ${descLen} chars. Adding a bit more detail (up to 160) improves search snippets.`,
    });
  } else if (descLen > 160) {
    score += 15;
    checks.push({
      id: 'desc-length',
      label: 'Meta Description Length',
      passed: false,
      recommendation: `Description is ${descLen} chars. Snippets will be cut off beyond 160 characters.`,
    });
  } else {
    checks.push({
      id: 'desc-length',
      label: 'Meta Description Length',
      passed: false,
      recommendation: 'Meta description is missing or too brief.',
    });
  }

  // OpenGraph Image check
  if (seo.ogImageUrl && seo.ogImageUrl.trim().length > 5) {
    score += 25;
    checks.push({
      id: 'og-image',
      label: 'OpenGraph Social Card Image',
      passed: true,
      recommendation: 'Valid social card banner URL is configured for rich preview sharing.',
    });
  } else {
    checks.push({
      id: 'og-image',
      label: 'OpenGraph Social Card Image',
      passed: false,
      recommendation: 'Provide an OpenGraph image URL for rich link previews on social platforms.',
    });
  }

  // Keywords and Author check
  const hasKeywords = Boolean(seo.keywords && seo.keywords.length >= 3);
  const hasAuthor = Boolean(seo.author && seo.author.trim().length > 0);
  if (hasKeywords && hasAuthor) {
    score += 15;
    checks.push({
      id: 'metadata-richness',
      label: 'Keywords & Brand Authorship',
      passed: true,
      recommendation: 'Brand authorship and indexing keywords are defined.',
    });
  } else {
    score += 5;
    checks.push({
      id: 'metadata-richness',
      label: 'Keywords & Brand Authorship',
      passed: false,
      recommendation: 'Add author attribution and at least 3 descriptive keywords.',
    });
  }

  // Structured Data check
  if (seo.structuredDataType) {
    score += 10;
    checks.push({
      id: 'structured-data',
      label: 'Schema.org Structured Data',
      passed: true,
      recommendation: `Configured as Schema.org ${seo.structuredDataType}.`,
    });
  }

  const status: SeoHealthEvaluation['status'] =
    score >= 85 ? 'excellent' : score >= 60 ? 'good' : 'needs-work';

  return { score, status, checks };
}

export function generateSeoStructuredDataJsonLd(
  site: GeneratedWebsiteData,
  seo: WebsiteSeoConfig
): Record<string, unknown> {
  const type = seo.structuredDataType || 'Organization';
  const url = seo.canonicalUrl || 'https://example.com';

  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': type,
    name: site.brandName,
    description: seo.metaDescription,
    url: url,
    image: seo.ogImageUrl,
  };

  if (type === 'WebApplication') {
    return {
      ...base,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'All',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    };
  }

  if (type === 'Product') {
    return {
      ...base,
      brand: {
        '@type': 'Brand',
        name: site.brandName,
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
    };
  }

  if (type === 'Person') {
    return {
      ...base,
      jobTitle: site.tagline,
      sameAs: [],
    };
  }

  return base;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateSeoHeadTagsHtml(
  site: GeneratedWebsiteData,
  seo: WebsiteSeoConfig
): string {
  const safeTitle = escapeHtml(seo.metaTitle || `${site.brandName} — ${site.tagline}`);
  const safeDesc = escapeHtml(seo.metaDescription || site.heroSubheadline || '');
  const safeOgTitle = escapeHtml(seo.ogTitle || seo.metaTitle || safeTitle);
  const safeOgDesc = escapeHtml(seo.ogDescription || seo.metaDescription || safeDesc);
  const safeOgImg = escapeHtml(seo.ogImageUrl || site.heroImageUrl || '');
  const safeOgAlt = escapeHtml(seo.ogImageAlt || `${site.brandName} preview`);
  const safeBrand = escapeHtml(site.brandName);
  const ogType = escapeHtml(seo.ogType || 'website');
  const twitterCard = escapeHtml(seo.twitterCard || 'summary_large_image');
  const keywordsStr = escapeHtml((seo.keywords || []).join(', '));
  const authorStr = escapeHtml(seo.author || site.brandName);

  const tags: string[] = [
    `  <title>${safeTitle}</title>`,
    `  <meta name="description" content="${safeDesc}" />`,
  ];

  if (keywordsStr) {
    tags.push(`  <meta name="keywords" content="${keywordsStr}" />`);
  }
  if (authorStr) {
    tags.push(`  <meta name="author" content="${authorStr}" />`);
  }
  if (seo.canonicalUrl && seo.canonicalUrl.trim().length > 0) {
    const safeUrl = escapeHtml(seo.canonicalUrl.trim());
    tags.push(`  <link rel="canonical" href="${safeUrl}" />`);
    tags.push(`  <meta property="og:url" content="${safeUrl}" />`);
  }

  // OpenGraph tags
  tags.push(
    `  <meta property="og:type" content="${ogType}" />`,
    `  <meta property="og:site_name" content="${safeBrand}" />`,
    `  <meta property="og:title" content="${safeOgTitle}" />`,
    `  <meta property="og:description" content="${safeOgDesc}" />`
  );

  if (safeOgImg) {
    tags.push(
      `  <meta property="og:image" content="${safeOgImg}" />`,
      `  <meta property="og:image:alt" content="${safeOgAlt}" />`,
      `  <meta property="og:image:width" content="1200" />`,
      `  <meta property="og:image:height" content="630" />`
    );
  }

  // Twitter cards
  tags.push(
    `  <meta name="twitter:card" content="${twitterCard}" />`,
    `  <meta name="twitter:title" content="${safeOgTitle}" />`,
    `  <meta name="twitter:description" content="${safeOgDesc}" />`
  );

  if (safeOgImg) {
    tags.push(
      `  <meta name="twitter:image" content="${safeOgImg}" />`,
      `  <meta name="twitter:image:alt" content="${safeOgAlt}" />`
    );
  }

  // JSON-LD Structured Data
  const jsonLd = generateSeoStructuredDataJsonLd(site, seo);
  tags.push(
    `  <script type="application/ld+json">`,
    `  ${JSON.stringify(jsonLd, null, 2).replace(/\n/g, '\n  ')}`,
    `  </script>`
  );

  return tags.join('\n');
}
