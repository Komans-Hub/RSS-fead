import type { ParsedFeed, ParsedFeedItem, FeedFormat } from '@/types';

// ---------------------------------------------
//  Feed Parser  (RSS 1/2 + Atom, no dependencies)
//  Works in-browser via DOMParser
// ---------------------------------------------

export async function parseFeedFromUrl(url: string): Promise<ParsedFeed> {
  // Use allorigins CORS proxy for client-side fetching
  const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
  const res = await fetch(proxy, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const text: string = json.contents;
  if (!text) throw new Error('Empty response');
  return parseFeedXml(text, url);
}

export function parseFeedXml(xml: string, sourceUrl: string): ParsedFeed {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) throw new Error('XML parse error: ' + parseError.textContent?.slice(0, 120));

  // Detect format
  const root = doc.documentElement.localName.toLowerCase();
  if (root === 'feed') return parseAtom(doc, sourceUrl);
  if (root === 'rss') return parseRss2(doc, sourceUrl);
  if (root === 'rdf' || doc.querySelector('channel')) return parseRss1(doc, sourceUrl);
  throw new Error('Unrecognized feed format: ' + root);
}

// -- Atom --------------------------------------

function parseAtom(doc: Document, sourceUrl: string): ParsedFeed {
  const t = (sel: string) => text(doc, sel);
  const siteUrl = linkHref(doc, 'alternate') || linkHref(doc, '') || siteFromUrl(sourceUrl);

  const items: ParsedFeedItem[] = Array.from(doc.querySelectorAll('feed > entry')).map((e) => {
    const content = text(e, 'content') || text(e, 'summary') || '';
    const excerpt = makeExcerpt(content);
    const url = linkHref(e, 'alternate') || text(e, 'id') || '';
    return {
      guid: text(e, 'id') || url,
      title: decodeEntities(text(e, 'title') || 'Untitled'),
      url,
      excerpt,
      content: content.includes('<') ? sanitize(content) : undefined,
      author: text(e, 'author > name') || text(e, 'name') || undefined,
      imageUrl: ogImage(content) || mediaUrl(e) || undefined,
      publishedAt: parseDate(text(e, 'published') || text(e, 'updated') || ''),
    };
  });

  return {
    meta: {
      title: decodeEntities(t('feed > title') || 'Unnamed feed'),
      description: t('feed > subtitle') || t('feed > tagline') || undefined,
      siteUrl,
      format: 'atom',
    },
    items,
  };
}

// -- RSS 2.0 -----------------------------------

function parseRss2(doc: Document, sourceUrl: string): ParsedFeed {
  const channel = doc.querySelector('channel');
  if (!channel) throw new Error('No <channel> element');

  const items: ParsedFeedItem[] = Array.from(doc.querySelectorAll('item')).map((e) => {
    const desc    = text(e, 'description') || '';
    // content:encoded lives in the content namespace — CSS escaped-colon selectors
    // throw SyntaxError in Firefox, so we use getElementsByTagNameNS instead.
    const encoded = nsText(e, 'http://purl.org/rss/1.0/modules/content/', 'encoded');
    const body    = encoded || desc;
    const excerpt = makeExcerpt(body);
    const link    = text(e, 'link') || text(e, 'guid') || '';

    return {
      guid: text(e, 'guid') || link || String(Math.random()),
      title: decodeEntities(text(e, 'title') || 'Untitled'),
      url: link,
      excerpt,
      content: body.includes('<') ? sanitize(body) : undefined,
      // dc:creator also uses a namespace
      author: text(e, 'author') || nsText(e, 'http://purl.org/dc/elements/1.1/', 'creator') || undefined,
      imageUrl: ogImage(body) || mediaUrl(e) || undefined,
      publishedAt: parseDate(text(e, 'pubDate') || nsText(e, 'http://purl.org/dc/elements/1.1/', 'date') || ''),
    };
  });

  return {
    meta: {
      title: decodeEntities(text(channel, 'title') || 'Unnamed feed'),
      description: text(channel, 'description') || undefined,
      siteUrl: text(channel, 'link') || siteFromUrl(sourceUrl),
      format: 'rss2',
    },
    items,
  };
}

// -- RSS 1.0 / RDF ----------------------------

function parseRss1(doc: Document, sourceUrl: string): ParsedFeed {
  const channel = doc.querySelector('channel');
  const items: ParsedFeedItem[] = Array.from(doc.querySelectorAll('item')).map((e) => {
    const desc = text(e, 'description') || '';
    return {
      guid: nsText(e, 'http://www.w3.org/1999/02/22-rdf-syntax-ns#', 'about')
              || text(e, 'link') || String(Math.random()),
      title: decodeEntities(text(e, 'title') || 'Untitled'),
      url: text(e, 'link') || '',
      excerpt: makeExcerpt(desc),
      content: desc.includes('<') ? sanitize(desc) : undefined,
      author: nsText(e, 'http://purl.org/dc/elements/1.1/', 'creator') || undefined,
      imageUrl: ogImage(desc) || undefined,
      publishedAt: parseDate(nsText(e, 'http://purl.org/dc/elements/1.1/', 'date') || ''),
    };
  });

  return {
    meta: {
      title: decodeEntities(text(channel, 'title') || 'Unnamed feed'),
      description: text(channel, 'description') || undefined,
      siteUrl: text(channel, 'link') || siteFromUrl(sourceUrl),
      format: 'rss1',
    },
    items,
  };
}

// -- DOM helpers -------------------------------

function text(parent: Document | Element | null, selector: string): string {
  if (!parent) return '';
  try {
    return parent.querySelector(selector)?.textContent?.trim() ?? '';
  } catch {
    // CSS selector might be invalid for namespace selectors in some browsers
    return '';
  }
}

/**
 * Namespace-safe text extraction via getElementsByTagNameNS.
 * Replaces `element.querySelector('ns\\:localName')` which throws SyntaxError
 * in Firefox when the colon appears inside a CSS selector.
 */
function nsText(parent: Document | Element | null, ns: string, localName: string): string {
  if (!parent) return '';
  const els = parent.getElementsByTagNameNS(ns, localName);
  return els[0]?.textContent?.trim() ?? '';
}

/**
 * Extract a URL from media:content or media:thumbnail elements (any media namespace URI).
 * Handles both `url` attribute and plain text content, across media namespace variants.
 */
function mediaUrl(el: Element): string | undefined {
  // media namespace can be declared with different URIs in the wild
  const MEDIA_NS = [
    'http://search.yahoo.com/mrss/',
    'http://search.yahoo.com/mrss',
    'http://www.rssboard.org/media-rss',
  ];
  for (const ns of MEDIA_NS) {
    const content   = el.getElementsByTagNameNS(ns, 'content')[0];
    const thumbnail = el.getElementsByTagNameNS(ns, 'thumbnail')[0];
    const node = content ?? thumbnail;
    if (node) {
      const url = node.getAttribute('url') || node.textContent?.trim();
      if (url) return url;
    }
  }
  return undefined;
}

function linkHref(parent: Document | Element, rel: string): string {
  const links = parent.querySelectorAll('link');
  for (const l of Array.from(links)) {
    const r = l.getAttribute('rel') ?? '';
    if (rel === '' || r === rel || (!r && rel === 'alternate')) {
      const href = l.getAttribute('href') || l.textContent?.trim() || '';
      if (href) return href;
    }
  }
  return '';
}

// -- Text helpers ------------------------------

function makeExcerpt(html: string, maxLen = 280): string {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > maxLen ? plain.slice(0, maxLen).replace(/\s+\S*$/, '') + '…' : plain;
}

function decodeEntities(str: string): string {
  const d = new DOMParser().parseFromString(`<!doctype html><body>${str}`, 'text/html');
  return d.body.textContent || str;
}

function sanitize(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, 'about:blank#blocked-');
}

function ogImage(html: string): string | undefined {
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1] : undefined;
}

function imgSrc(str: string): string | undefined {
  const m = str.match(/url=["']?([^"'\s>]+)/i);
  return m ? m[1] : undefined;
}

function siteFromUrl(feedUrl: string): string {
  try { return new URL(feedUrl).origin; } catch { return feedUrl; }
}

// -- Date parser -------------------------------
// Handles: ISO 8601, RFC 822/2822, common variants

const DATE_FORMATS = [
  // ISO 8601
  /^\d{4}-\d{2}-\d{2}T/,
  // RFC 2822 (Mon, 01 Jan 2024 00:00:00 +0000)
  /^\w+,\s+\d+\s+\w+\s+\d{4}/,
];

export function parseDate(raw: string): Date {
  if (!raw) return new Date();
  const trimmed = raw.trim();

  // Standard Date constructor handles ISO 8601 and RFC 2822
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) return d;

  // Try stripping timezone name in parens: "Thu, 01 Jan 2026 12:00:00 GMT (UTC)"
  const stripped = trimmed.replace(/\s+\(.*\)$/, '');
  const d2 = new Date(stripped);
  if (!isNaN(d2.getTime())) return d2;

  return new Date(); // fallback to now
}
