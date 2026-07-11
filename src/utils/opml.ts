import type { OPMLFeed, OPMLImportResult } from '@/types';

// ── OPML Parser ───────────────────────────────────────────────

export function parseOPML(xmlString: string): OPMLImportResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) throw new Error('Invalid XML: ' + parseError.textContent?.slice(0, 80));

  const feeds: OPMLFeed[] = [];
  const seen = new Set<string>();
  const duplicates: string[] = [];
  const invalid: string[] = [];

  // Recursively traverse all <outline> nodes
  function walkOutlines(node: Element, inheritedCategory?: string) {
    const children = Array.from(node.children).filter(n => n.tagName === 'outline');
    for (const outline of children) {
      // xmlUrl attribute — case-insensitive variants
      const xmlUrl =
        outline.getAttribute('xmlUrl') ||
        outline.getAttribute('xmlurl') ||
        outline.getAttribute('xmlURL') ||
        '';

      const title =
        outline.getAttribute('title') ||
        outline.getAttribute('text') ||
        '';

      const htmlUrl =
        outline.getAttribute('htmlUrl') ||
        outline.getAttribute('htmlurl') ||
        outline.getAttribute('htmlURL') ||
        '';

      const type = outline.getAttribute('type') ?? '';

      // Determine if this is a category (has children, no xmlUrl) or a feed
      const hasChildren = Array.from(outline.children).some(c => c.tagName === 'outline');

      if (xmlUrl) {
        // It's a feed entry
        const normalizedUrl = xmlUrl.trim();

        if (!isValidUrl(normalizedUrl)) {
          invalid.push(title || normalizedUrl);
        } else if (seen.has(normalizedUrl)) {
          duplicates.push(title || normalizedUrl);
        } else {
          seen.add(normalizedUrl);
          feeds.push({
            title: title || extractDomain(normalizedUrl),
            xmlUrl: normalizedUrl,
            htmlUrl: htmlUrl || undefined,
            category: inheritedCategory,
          });
        }

        // Still recurse for deeply nested outlines
        if (hasChildren) walkOutlines(outline, (inheritedCategory ?? title) || undefined);
      } else if (hasChildren) {
        // It's a category/folder — use its title as the category name for children
        const catName = title || undefined;
        walkOutlines(outline, catName);
      } else if (!xmlUrl && !hasChildren) {
        // outline with no children and no xmlUrl — could be a bare xmlUrl entry
        const bare = outline.getAttribute('xmlUrl') ?? outline.getAttribute('xmlurl') ?? '';
        if (bare) invalid.push(title || bare);
      }
    }
  }

  const body = doc.querySelector('body');
  if (!body) throw new Error('OPML file has no <body> element');
  walkOutlines(body);

  return { feeds, duplicates, invalid };
}

// ── OPML Exporter ─────────────────────────────────────────────

export interface OPMLExportFeed {
  title: string;
  xmlUrl: string;
  htmlUrl?: string;
  categoryName?: string;
}

export function generateOPML(
  feeds: OPMLExportFeed[],
  title = 'Frontpage Subscriptions'
): string {
  const now = new Date().toISOString();

  // Group by category
  const byCategory = new Map<string, OPMLExportFeed[]>();
  const uncategorized: OPMLExportFeed[] = [];

  for (const f of feeds) {
    if (f.categoryName) {
      if (!byCategory.has(f.categoryName)) byCategory.set(f.categoryName, []);
      byCategory.get(f.categoryName)!.push(f);
    } else {
      uncategorized.push(f);
    }
  }

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const feedLine = (f: OPMLExportFeed, indent: number) => {
    const pad = '  '.repeat(indent);
    return `${pad}<outline type="rss" text="${esc(f.title)}" title="${esc(f.title)}" xmlUrl="${esc(f.xmlUrl)}"${f.htmlUrl ? ` htmlUrl="${esc(f.htmlUrl)}"` : ''} />`;
  };

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '  <head>',
    `    <title>${esc(title)}</title>`,
    `    <dateCreated>${now}</dateCreated>`,
    '  </head>',
    '  <body>',
  ];

  for (const [cat, catFeeds] of byCategory.entries()) {
    lines.push(`    <outline text="${esc(cat)}" title="${esc(cat)}">`);
    catFeeds.forEach(f => lines.push(feedLine(f, 3)));
    lines.push('    </outline>');
  }

  uncategorized.forEach(f => lines.push(feedLine(f, 2)));

  lines.push('  </body>', '</opml>');
  return lines.join('\n');
}

// ── Helpers ───────────────────────────────────────────────────

function isValidUrl(url: string): boolean {
  try { new URL(url); return true; } catch { return false; }
}

function extractDomain(url: string): string {
  try { return new URL(url).hostname.replace('www.', ''); } catch { return url; }
}
