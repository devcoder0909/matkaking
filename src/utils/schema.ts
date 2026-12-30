import { CONTACT_WHATSAPP_URL, SITE, TELEGRAM_CHANNEL_URL } from '../config';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface ListSchemaItem {
  name: string;
  url: string;
  position?: number;
}

function toAbsoluteUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  return `${SITE.url}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function generateWebSiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    name: SITE.title,
    alternateName: [
      'SattaMatkaResult',
      'Satta Matka Result Today',
      'DPBoss Live Result',
      'DPBoss Net Satta Matka',
    ],
    url: `${SITE.url}/`,
    description: SITE.description,
    inLanguage: 'en-IN',
    publisher: { '@id': `${SITE.url}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE.url}/markets/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function generateOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE.url}/#organization`,
    name: SITE.title,
    url: `${SITE.url}/`,
    logo: {
      '@type': 'ImageObject',
      '@id': `${SITE.url}/#logo`,
      url: `${SITE.url}/og-default.png`,
      width: 1200,
      height: 630,
    },
    sameAs: [TELEGRAM_CHANNEL_URL],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      telephone: '+91-77359-66513',
      url: CONTACT_WHATSAPP_URL,
      availableLanguage: ['English', 'Hindi', 'Gujarati', 'Telugu'],
    },
  };
}

export function generateBreadcrumbNode(items: BreadcrumbItem[], currentUrl: string) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${currentUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.href ? toAbsoluteUrl(item.href) : currentUrl,
    })),
  };
}

const SITE_ORG_REF = {
  '@type': 'Organization',
  '@id': `${SITE.url}/#organization`,
  name: SITE.title,
  url: `${SITE.url}/`,
};

const SITE_WEB_REF = {
  '@type': 'WebSite',
  '@id': `${SITE.url}/#website`,
  name: SITE.title,
  url: `${SITE.url}/`,
};

export function generateWebPageNode(options: {
  title: string;
  description: string;
  canonical: string;
  pageType?: 'WebPage' | 'CollectionPage' | 'AboutPage';
  hasBreadcrumb?: boolean;
  hasSiteEntities?: boolean;
  mainEntityId?: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const {
    title,
    description,
    canonical,
    pageType = 'WebPage',
    hasBreadcrumb = true,
    hasSiteEntities = false,
    mainEntityId,
    datePublished,
    dateModified,
  } = options;

  return {
    '@type': pageType,
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: 'en-IN',
    isPartOf: hasSiteEntities ? { '@id': `${SITE.url}/#website` } : SITE_WEB_REF,
    about: hasSiteEntities ? { '@id': `${SITE.url}/#organization` } : SITE_ORG_REF,
    ...(hasBreadcrumb ? { breadcrumb: { '@id': `${canonical}#breadcrumb` } } : {}),
    ...(mainEntityId ? { mainEntity: { '@id': mainEntityId } } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

export function generateItemListNode(
  canonical: string,
  name: string,
  items: ListSchemaItem[],
  maxItems = 50
) {
  return {
    '@type': 'ItemList',
    '@id': `${canonical}#itemlist`,
    name,
    numberOfItems: items.length,
    itemListElement: items.slice(0, maxItems).map((item, index) => ({
      '@type': 'ListItem',
      position: item.position ?? index + 1,
      name: item.name,
      url: toAbsoluteUrl(item.url),
    })),
  };
}

export function generateFAQNode(canonical: string, items: { question: string; answer: string }[]) {
  return {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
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

export interface DatasetSchemaOptions {
  name: string;
  description: string;
  license?: string;
  temporalCoverage?: string;
  keywords?: string[];
  variableMeasured?: string[];
}

export function generateDatasetNode(canonical: string, dataset: DatasetSchemaOptions) {
  return {
    '@type': 'Dataset',
    '@id': `${canonical}#dataset`,
    name: dataset.name,
    description: dataset.description,
    url: canonical,
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
    license: dataset.license ?? `${SITE.url}/terms/`,
    creator: SITE_ORG_REF,
    publisher: SITE_ORG_REF,
    ...(dataset.temporalCoverage ? { temporalCoverage: dataset.temporalCoverage } : {}),
    ...(dataset.keywords && dataset.keywords.length > 0 ? { keywords: dataset.keywords } : {}),
    ...(dataset.variableMeasured && dataset.variableMeasured.length > 0
      ? { variableMeasured: dataset.variableMeasured }
      : {}),
  };
}

export interface ServiceSchemaOptions {
  name: string;
  serviceType: string;
  description: string;
  areaServed?: string;
  lowPrice?: string;
  highPrice?: string;
  priceCurrency?: string;
  offerCount?: number;
}

export function generateServiceNode(canonical: string, service: ServiceSchemaOptions) {
  return {
    '@type': 'Service',
    '@id': `${canonical}#service`,
    name: service.name,
    serviceType: service.serviceType,
    description: service.description,
    url: canonical,
    provider: SITE_ORG_REF,
    areaServed: {
      '@type': 'Country',
      name: service.areaServed ?? 'India',
    },
    ...(service.lowPrice && service.highPrice
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: service.priceCurrency ?? 'INR',
            lowPrice: service.lowPrice,
            highPrice: service.highPrice,
            offerCount: service.offerCount ?? 2,
          },
        }
      : {}),
  };
}

/**
 * Generates a single unified Schema.org @graph JSON-LD document with @id entity linking.
 */
export function buildPageSchemaGraph(options: {
  title: string;
  description: string;
  canonical: string;
  pageType?: 'WebPage' | 'CollectionPage' | 'AboutPage';
  breadcrumbs?: BreadcrumbItem[];
  faqs?: { question: string; answer: string }[];
  itemList?: { name: string; items: ListSchemaItem[]; maxItems?: number };
  dataset?: DatasetSchemaOptions;
  service?: ServiceSchemaOptions;
  includeSiteEntities?: boolean;
  datePublished?: string;
  dateModified?: string;
}): Record<string, unknown> {
  const {
    title,
    description,
    canonical,
    pageType = 'WebPage',
    breadcrumbs,
    faqs,
    itemList,
    dataset,
    service,
    includeSiteEntities = false,
    datePublished,
    dateModified,
  } = options;

  const graph: Record<string, unknown>[] = [];

  if (includeSiteEntities) {
    graph.push(generateOrganizationNode());
    graph.push(generateWebSiteNode());
  }

  const listNodeId = itemList ? `${canonical}#itemlist` : undefined;
  const datasetNodeId = dataset ? `${canonical}#dataset` : undefined;
  const serviceNodeId = service ? `${canonical}#service` : undefined;
  graph.push(
    generateWebPageNode({
      title,
      description,
      canonical,
      pageType,
      hasBreadcrumb: Boolean(breadcrumbs && breadcrumbs.length > 0),
      hasSiteEntities: includeSiteEntities,
      mainEntityId: serviceNodeId || datasetNodeId || listNodeId,
      datePublished,
      dateModified,
    })
  );

  if (breadcrumbs && breadcrumbs.length > 0) {
    graph.push(generateBreadcrumbNode(breadcrumbs, canonical));
  }

  if (service) {
    graph.push(generateServiceNode(canonical, service));
  }

  if (dataset) {
    graph.push(generateDatasetNode(canonical, dataset));
  }

  if (itemList && itemList.items.length > 0) {
    graph.push(
      generateItemListNode(canonical, itemList.name, itemList.items, itemList.maxItems ?? 50)
    );
  }

  if (faqs && faqs.length > 0) {
    graph.push(generateFAQNode(canonical, faqs));
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/* Backwards-compatible standalone builders */
export function generateWebSiteSchema() {
  return { '@context': 'https://schema.org', ...generateWebSiteNode() };
}

export function generateOrganizationSchema() {
  return { '@context': 'https://schema.org', ...generateOrganizationNode() };
}

export function generateBreadcrumbSchema(items: BreadcrumbItem[], currentUrl = `${SITE.url}/`) {
  return { '@context': 'https://schema.org', ...generateBreadcrumbNode(items, currentUrl) };
}

export function generateWebPageSchema(options: {
  title: string;
  description: string;
  canonical: string;
  pageType?: 'WebPage' | 'CollectionPage' | 'AboutPage';
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    '@context': 'https://schema.org',
    ...generateWebPageNode({ ...options, hasBreadcrumb: false }),
  };
}

export function generateFAQSchema(items: { question: string; answer: string }[]) {
  return { '@context': 'https://schema.org', ...generateFAQNode(`${SITE.url}/`, items) };
}
