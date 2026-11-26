export interface PageMetadata {
  title: string;
  description: string;
  noindex?: boolean;
  canonicalPath?: string;
  type?: 'website' | 'article';
  image?: string;
}

export const defaultMetadata: PageMetadata = {
  title: 'Ashamei Foundation — Empowering Communities, Transforming Lives',
  description: 'Ashamei Foundation supports healthcare, education, sustainable livelihoods and community development across India. Explore our programs and get involved.',
};

// Only published, navigable pages belong here. Account screens and unpublished
// CMS content must never be advertised in the build's sitemap.
export const publicPageMetadata: Record<string, PageMetadata> = {
  '/': defaultMetadata,
  '/about': {
    title: 'About Us | Ashamei Foundation',
    description: 'Meet Ashamei Foundation, our team and the values guiding our work in healthcare, education, livelihoods and lasting community development.',
  },
  '/programs': {
    title: 'Our Programs | Ashamei Foundation',
    description: 'Explore Ashamei Foundation programs in healthcare, education, livelihoods, corporate social responsibility and financial assistance.',
  },
  '/programs/health-sector': {
    title: 'Health Sector | Ashamei Foundation',
    description: 'Learn how Ashamei Foundation supports preventive care, mobile health units and community clinics for people in underserved neighborhoods.',
  },
  '/programs/research-development-education': {
    title: 'Research, Development & Education | Ashamei Foundation',
    description: 'Discover our education and applied research programs, from community learning hubs to tuition support for first-generation learners.',
  },
  '/programs/livelihood-financial-inclusion': {
    title: 'Livelihood & Social Empowerment | Ashamei Foundation',
    description: 'Explore skills training, women-led self-help groups and support for sustainable village businesses through Ashamei Foundation.',
  },
  '/programs/csr-activities': {
    title: 'Corporate Social Responsibility | Ashamei Foundation',
    description: 'Work with Ashamei Foundation on corporate social responsibility programs supporting healthcare, education and community development.',
  },
  '/programs/financial-assistance': {
    title: 'Financial Assistance & Micro-Grants | Ashamei Foundation',
    description: 'Learn about Ashamei Foundation financial assistance programs, including educational advances, livelihood support and emergency medical grants.',
  },
  '/get-involved': {
    title: 'Get Involved | Ashamei Foundation',
    description: 'Volunteer, partner with Ashamei Foundation or contact our team to support programs in healthcare, education and sustainable community development.',
  },
  '/blogs': {
    title: 'Stories & Updates | Ashamei Foundation',
    description: 'Read community stories, program updates and articles from Ashamei Foundation on healthcare, education, livelihoods and social impact.',
  },
  '/donate': {
    title: 'Contribute | Ashamei Foundation',
    description: 'Support Ashamei Foundation healthcare camps, remedial education, and sustainable livelihoods. 100% tax-exempt under Section 80G.',
  },
};

const privatePageTitles: Record<string, string> = {
  '/login': 'Sign In',
  '/signup': 'Create an Account',
  '/forgot-password': 'Forgot Password',
  '/reset-password': 'Reset Password',
  '/admin': 'Admin Dashboard',
  '/profile': 'Your Profile',
  '/addBlog': 'Write a Story',
  '/myblogs': 'Your Stories',
  '/my-donations': 'My Contributions',
  '/unsubscribe': 'Unsubscribe',
};

export function normalizeSiteOrigin(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password
      || url.pathname !== '/' || url.search || url.hash) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function pageMetadata(pathname: string): PageMetadata {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (publicPageMetadata[path]) return publicPageMetadata[path];
  if (path === '/contact') return { ...publicPageMetadata['/get-involved'], canonicalPath: '/get-involved' };
  if (privatePageTitles[path]) return {
    title: `${privatePageTitles[path]} | Ashamei Foundation`,
    description: defaultMetadata.description,
    noindex: true,
  };
  if (/^\/blogs\/[^/]+$/.test(path)) return { ...publicPageMetadata['/blogs'], type: 'article' };
  return {
    title: 'Page Not Found | Ashamei Foundation',
    description: 'This page is unavailable. Explore Ashamei Foundation programs, read our stories or contact our team.',
    noindex: true,
  };
}

/** Update existing head tags so SPA navigation does not leave duplicate metadata. */
export function applyPageMetadata(metadata: PageMetadata, pathname: string, siteOrigin?: string) {
  document.title = metadata.title;
  const meta = (attribute: 'name' | 'property', key: string, content: string) => {
    let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }
    element.content = content;
  };
  meta('name', 'description', metadata.description);
  meta('name', 'robots', metadata.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  meta('property', 'og:title', metadata.title);
  meta('property', 'og:description', metadata.description);
  meta('property', 'og:type', metadata.type || 'website');
  meta('name', 'twitter:card', 'summary_large_image');
  meta('name', 'twitter:title', metadata.title);
  meta('name', 'twitter:description', metadata.description);

  const origin = normalizeSiteOrigin(siteOrigin);
  const path = metadata.canonicalPath || pathname.replace(/\/+$/, '') || '/';
  const canonicalUrl = origin && !metadata.noindex ? new URL(path, origin).href : undefined;
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonicalUrl) {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    meta('property', 'og:url', canonicalUrl);
  } else {
    canonical?.remove();
    document.head.querySelector('meta[property="og:url"]')?.remove();
  }

  let image: string | undefined;
  if (metadata.image && origin) {
    try {
      const url = new URL(metadata.image, origin);
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) image = url.href;
    } catch { /* Invalid CMS media must not interrupt page rendering. */ }
  }
  if (image) {
    meta('property', 'og:image', image);
    meta('name', 'twitter:image', image);
  } else {
    document.head.querySelector('meta[property="og:image"]')?.remove();
    document.head.querySelector('meta[name="twitter:image"]')?.remove();
  }
}
