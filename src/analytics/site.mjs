export const measurementId = 'G-1FQ468YY1J';
const productionHosts = ['vikramkangotra.com', 'vikram-kangotra.github.io'];
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term'];
const isSlug = (value) => typeof value === 'string' && value.length <= 100 && slug.test(value);
const oneOf = (...values) => (value) => values.includes(value);
const smallCount = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 500;

const schemas = {
  writing_search: { placement: oneOf('archive', 'quick_search'), result_count: smallCount },
  writing_search_select: { placement: oneOf('quick_search', 'archive_search'), content_id: isSlug, result_count: smallCount },
  article_bookmark: { content_id: isSlug, result: oneOf('saved', 'removed') },
  article_engaged: { content_id: isSlug },
  project_source_click: { content_id: isSlug },
  contact_click: { placement: oneOf('home', 'footer', 'article', 'header') },
  course_entry_click: { content_id: isSlug, result: oneOf('start', 'resume', 'revisit') },
  course_checkpoint_result: { content_id: isSlug, step_number: smallCount, result: oneOf('passed', 'failed', 'error') },
  playground_run_result: { workspace_kind: oneOf('assembly', 'boot_sector', 'kernel'), result: oneOf('booted', 'not_booted') },
  signal_hint_shown: { placement: oneOf('home') },
  signal_start: { path_type: oneOf('cold', 'warm'), discovery: oneOf('autoplay', 'after_hint', 'unprompted') },
  signal_result: { path_type: oneOf('cold', 'warm'), result: oneOf('completed', 'dismissed', 'navigation', 'reduced_motion', 'fallback') },
};

export function isProductionAnalyticsHost(hostname, environment) {
  return environment === 'production' && productionHosts.includes(hostname);
}

const sections = [
  [/^\/$/, 'home'],
  [/^\/blogs(?:\/([a-z0-9-]+))?$/, 'writing'],
  [/^\/projects(?:\/([a-z0-9-]+))?$/, 'projects'],
  [/^\/learn\/os\/playground$/, 'playground'],
  [/^\/learn\/os\/reference(?:\/([a-z0-9-]+))?$/, 'reference'],
  [/^\/learn\/os(?:\/([a-z0-9-]+))?$/, 'course'],
];

export function describePage(rawPath, route) {
  const path = rawPath.replace(/\/+$/, '') || '/';
  if (route !== '/404') {
    for (const [pattern, section] of sections) {
      const match = pattern.exec(path);
      if (match && (!match[1] || isSlug(match[1]))) return { path, site_section: section, ...(match[1] ? { content_id: match[1] } : {}) };
    }
  }
  return { path: '/404', site_section: 'not_found' };
}

function initialLocation(url, path) {
  const landing = new URL(path, url.origin);
  for (const key of campaignKeys) {
    const value = url.searchParams.get(key);
    // Ordinary campaign labels only. Don't copy arbitrary query strings.
    if (value && /^[a-z0-9][a-z0-9._~ -]{0,79}$/i.test(value)) landing.searchParams.set(key, value);
  }
  return landing.href;
}

function safeReferrer(raw) {
  try {
    const url = new URL(raw);
    return /^https?:$/.test(url.protocol) ? url.origin : '';
  } catch {
    return '';
  }
}

export function createSiteAnalytics(send) {
  let page;
  let currentPath;
  return {
    pageView(href, { title, referrer, route, restored = false } = {}) {
      const url = new URL(href);
      const { path, ...metadata } = describePage(url.pathname, route);
      const urlWithoutQuery = new URL(path, url.origin).href;
      if (urlWithoutQuery === currentPath && !restored) return false;
      const page_location = !currentPath || restored ? initialLocation(url, path) : urlWithoutQuery;
      const page_referrer = currentPath && currentPath !== urlWithoutQuery ? currentPath : safeReferrer(referrer);
      page = {
        page_location,
        page_referrer,
        page_title: path === '/404' ? 'Page not found' : (title || '').slice(0, 100),
        ...metadata,
      };
      currentPath = urlWithoutQuery;
      send('set', {
        page_location: page.page_location, page_referrer: page.page_referrer, page_title: page.page_title,
      });
      send('event', 'page_view', page);
      return true;
    },
    event(name, params = {}) {
      const schema = Object.hasOwn(schemas, name) ? schemas[name] : null;
      if (!schema || !page) return false;
      const keys = Object.keys(schema);
      if (!keys.every((key) => schema[key](params[key]))) return false;
      const data = Object.fromEntries(keys.map((key) => [key, params[key]]));
      send('event', name, { ...page, ...data });
      return true;
    },
  };
}

let tracker;
export function startSiteAnalytics() {
  if (typeof window === 'undefined' || !isProductionAnalyticsHost(window.location.hostname, process.env.NODE_ENV)) return null;
  if (tracker) return tracker;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
  }
  window.gtag('js', new Date());
  let configured = false;
  tracker = createSiteAnalytics((command, ...args) => {
    if (!configured && command === 'set') {
      window.gtag('config', measurementId, {
        ...args[0],
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      configured = true;
    }
    window.gtag(command, ...args);
  });
  return tracker;
}

export function trackSiteEvent(name, params) {
  return tracker?.event(name, params) || false;
}
