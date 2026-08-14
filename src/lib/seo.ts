export const SITE_NAME = 'Taskly';
export const SITE_URL = 'https://taskly.app';
export const OG_IMAGE = '/og-image.png';
export const LOCALE = 'en_US';

export const HOMEPAGE_TITLE = 'Taskly — Free Online Todo List & Task Manager App';
export const HOMEPAGE_DESCRIPTION =
  'Taskly is a free online todo list and task manager app to organize your daily tasks, priorities, subtasks, and due dates — with analytics to track your productivity. Simple, fast, and private.';

export interface JsonLdObject {
  '@context': string;
  '@type': string | string[];
  [key: string]: unknown;
}

export function webAppJsonLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url: SITE_URL + '/',
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    description: HOMEPAGE_DESCRIPTION,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: 'Free forever',
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export function articleJsonLd(opts: {
  headline: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
}): JsonLdObject {
  const date = new Date();
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    image: [SITE_URL + OG_IMAGE],
    datePublished: opts.datePublished ?? date.toISOString(),
    dateModified: opts.dateModified ?? date.toISOString(),
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    mainEntityOfPage: SITE_URL + opts.path,
  };
}
