import { SITE } from '../config';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.title,
    url: `${SITE.url}/`,
    description: SITE.description,
    inLanguage: 'en-IN',
  };
}

export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.title,
    url: `${SITE.url}/`,
    logo: `${SITE.url}/favicon.svg`,
  };
}

export function generateBreadcrumbSchema(items: BreadcrumbItem[], currentUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      ...(item.href
        ? {
            item: item.href.startsWith('http')
              ? item.href
              : `${SITE.url}${item.href.startsWith('/') ? item.href : `/${item.href}`}`,
          }
        : currentUrl
        ? { item: currentUrl }
        : {}),
    })),
  };
}

export function generateWebPageSchema(options: {
  title: string;
  description: string;
  canonical: string;
}) {
  const { title, description, canonical } = options;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: canonical,
    inLanguage: 'en-IN',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE.title,
      url: `${SITE.url}/`,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE.title,
      url: `${SITE.url}/`,
    },
  };
}

export function generateFAQSchema(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
