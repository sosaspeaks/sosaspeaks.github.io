#!/usr/bin/env node
/**
 * Generate sitemap.xml, robots.txt, feed.xml (RSS 2.0), and llms.txt for sosaspeaks.org
 *
 * Pure builder functions are exported for unit testing.
 * When executed directly (`node scripts/generate-seo-files.mjs`), fetches
 * published, non-unlisted articles from Supabase (read-only via public anon key)
 * and writes discovery files to the repository root.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_URL = "https://sosaspeaks.org";
export const SITE_NAME = "SosaSpeaks";
export const SITE_DESCRIPTION =
  "Independent essays on politics, philosophy, and history alongside SosaSpins — a personal music listening archive, album reviews, and monthly challenges.";

export const PRIMARY_ROUTES = [
  {
    path: "/",
    file: "index.html",
    name: "SosaSpeaks Home & Essay Feed",
    summary: "Latest published essays on politics, philosophy, history, media, and Sosa Studies album analyses.",
    changefreq: "weekly",
    priority: "1.0"
  },
  {
    path: "/sosaspins",
    file: "sosaspins.html",
    name: "SosaSpins Listening Archive",
    summary: "Personal music listening diary, 0-5 half-star album ratings, favorite tracks, 3D Cover Flow, and listening notes.",
    changefreq: "daily",
    priority: "0.9"
  },
  {
    path: "/challenge",
    file: "challenge.html",
    name: "Monthly Listening Challenge",
    summary: "6x6 monthly album listening challenge (36 records per month), recalibration queue, and monthly wrap-up superlatives.",
    changefreq: "weekly",
    priority: "0.9"
  },
  {
    path: "/top100",
    file: "top100.html",
    name: "Top 100 Albums & Top 50 Artists",
    summary: "Curated all-time Top 100 Albums and Top 50 Artists rankings with archived editions and rank diffs.",
    changefreq: "monthly",
    priority: "0.8"
  },
  {
    path: "/sotd",
    file: "sotd.html",
    name: "Song of the Day Calendar",
    summary: "One hand-picked track per day across week, month, and 365-day cover-art calendar views.",
    changefreq: "daily",
    priority: "0.8"
  },
  {
    path: "/crates",
    file: "crates.html",
    name: "7\" Crates (45 RPM Singles)",
    summary: "Standalone 7-inch 45 RPM singles organized inside genre record crates with turntable playback.",
    changefreq: "weekly",
    priority: "0.7"
  },
  {
    path: "/genres",
    file: "genres.html",
    name: "Genre Hierarchy Atlas",
    summary: "Interactive multi-level RYM genre lineage tree and album dossier browser across spins and challenge records.",
    changefreq: "weekly",
    priority: "0.7"
  },
  {
    path: "/stats",
    file: "stats.html",
    name: "Listening Insights & Statistics",
    summary: "Music analytics dashboard covering rating distributions, genre breakdowns, artist orbits, and yearly trends.",
    changefreq: "weekly",
    priority: "0.7"
  },
  {
    path: "/about",
    file: "about.html",
    name: "About Sosa",
    summary: "Author bio, web design portfolio, favorite media shelf, and curated Aero Keyring Webring.",
    changefreq: "monthly",
    priority: "0.6"
  }
];

export const PRIVATE_DISALLOW_PATHS = ["/studio", "/studio.html"];

/**
 * Normalize any site-relative path into an absolute canonical URL.
 * Root "/" keeps its single trailing slash; all other routes omit trailing slashes.
 */
export function canonicalUrl(inputPath = "/") {
  const raw = String(inputPath || "/").trim();
  const [rawPathname, ...queryParts] = raw.split("?");
  const query = queryParts.length ? `?${queryParts.join("?")}` : "";
  let pathname = rawPathname.startsWith("/") ? rawPathname : `/${rawPathname}`;
  pathname = pathname.replace(/\/{2,}/g, "/");
  if (pathname === "/") return `${SITE_URL}/${query}`;
  pathname = pathname.replace(/\/+$/, "");
  return `${SITE_URL}${pathname}${query}`;
}

export function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function escapeCdata(str) {
  return String(str ?? "").replace(/\]\]>/g, "]]]]><![CDATA[>");
}

export function stripMarkup(str) {
  return String(str ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatIsoDate(value, fallbackDate) {
  if (value) {
    const dt = new Date(value);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toISOString().slice(0, 10);
    }
  }
  return fallbackDate || new Date().toISOString().slice(0, 10);
}

export function formatRfc2822Date(value, fallbackDate) {
  const dt = value ? new Date(value) : null;
  if (dt && !Number.isNaN(dt.getTime())) {
    return dt.toUTCString();
  }
  const fb = fallbackDate ? new Date(fallbackDate) : new Date();
  return Number.isNaN(fb.getTime()) ? new Date().toUTCString() : fb.toUTCString();
}

function getArticlePlainTitle(article) {
  const base = stripMarkup(article && article.title);
  const sub = stripMarkup(article && article.title_subtitle);
  if (article && article.post_type === "sosa-study" && article.study_artist) {
    return `A Sosa Study: ${article.study_artist} - ${article.study_album || base}${article.study_year ? ` (${article.study_year})` : ""}`;
  }
  if (sub && base && !base.includes(sub)) {
    return `${base}: ${sub}`;
  }
  return base || String((article && article.slug) || "Untitled");
}

function getArticleSummary(article) {
  const raw = stripMarkup((article && (article.subtitle || article.excerpt)) || "");
  if (raw.length <= 220) return raw;
  const sliced = raw.slice(0, 219);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function getArticleAuthorNames(article) {
  if (!article || !Array.isArray(article.authors) || article.authors.length === 0) {
    return "Sosa";
  }
  const names = article.authors
    .map((a) => stripMarkup(typeof a === "string" ? a : a && a.name))
    .filter(Boolean);
  return names.length ? names.join(", ") : "Sosa";
}

function filterPublishedArticles(articles = []) {
  const seen = new Set();
  const out = [];
  for (const article of articles) {
    if (!article || !article.slug) continue;
    if (article.published === false || article.unlisted === true) continue;
    const slug = String(article.slug).trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(article);
  }
  return out;
}

/**
 * Build deduped sitemap entries from primary root portals + published articles.
 */
export function buildSitemapEntries({
  articles = [],
  today = new Date().toISOString().slice(0, 10),
  getFileLastMod = null
} = {}) {
  const seen = new Set();
  const entries = [];

  const pushEntry = (entry) => {
    if (!entry || !entry.loc || seen.has(entry.loc)) return;
    seen.add(entry.loc);
    entries.push(entry);
  };

  for (const route of PRIMARY_ROUTES) {
    const fileDate = typeof getFileLastMod === "function" ? getFileLastMod(route.file) : null;
    pushEntry({
      loc: canonicalUrl(route.path),
      lastmod: formatIsoDate(fileDate, today),
      changefreq: route.changefreq,
      priority: route.priority
    });
  }

  for (const article of filterPublishedArticles(articles)) {
    const slug = String(article.slug).trim();
    pushEntry({
      loc: canonicalUrl(`/article?slug=${encodeURIComponent(slug)}`),
      lastmod: formatIsoDate(article.updated_at || article.published_at, today),
      changefreq: "monthly",
      priority: "0.8"
    });
  }

  return entries;
}

export function buildSitemapXml(entries) {
  const urlNodes = entries
    .map(
      (e) =>
        `  <url>\n` +
        `    <loc>${escapeXml(e.loc)}</loc>\n` +
        (e.lastmod ? `    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n` : "") +
        (e.changefreq ? `    <changefreq>${escapeXml(e.changefreq)}</changefreq>\n` : "") +
        (e.priority ? `    <priority>${escapeXml(e.priority)}</priority>\n` : "") +
        `  </url>`
    )
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urlNodes}\n` +
    `</urlset>\n`
  );
}

export function buildRobotsTxt() {
  const disallowLines = PRIVATE_DISALLOW_PATHS.map((p) => `Disallow: ${p}`).join("\n");
  return (
    `# SosaSpeaks & SosaSpins — Crawler Directives\n` +
    `# Wildcard allows search engines and AI search/retrieval bots.\n` +
    `# Model-training opt-outs mirror Cloudflare AI Crawl Control.\n\n` +
    `User-agent: *\n` +
    `Allow: /\n` +
    `${disallowLines}\n\n` +
    `User-agent: GPTBot\n` +
    `Disallow: /\n\n` +
    `User-agent: ClaudeBot\n` +
    `Disallow: /\n\n` +
    `Sitemap: ${canonicalUrl("/sitemap.xml")}\n`
  );
}

/**
 * Build RSS 2.0 feed.xml for published, non-unlisted essays sorted newest-first.
 */
export function buildFeedXml(articles = [], { buildDate = new Date().toISOString() } = {}) {
  const published = filterPublishedArticles(articles).sort((a, b) => {
    const da = new Date(a.published_at || a.updated_at || 0).getTime();
    const db = new Date(b.published_at || b.updated_at || 0).getTime();
    return db - da;
  });

  const itemsXml = published
    .map((article) => {
      const link = canonicalUrl(`/article?slug=${encodeURIComponent(String(article.slug).trim())}`);
      const title = getArticlePlainTitle(article);
      const description = getArticleSummary(article) || title;
      const pubDate = formatRfc2822Date(article.published_at || article.updated_at, buildDate);
      const rawCats = Array.isArray(article.categories)
        ? article.categories
        : article.category
          ? [article.category]
          : article.post_type === "sosa-study"
            ? ["Music"]
            : [];
      const catXml = rawCats
        .map((c) => stripMarkup(c))
        .filter(Boolean)
        .map((c) => `      <category><![CDATA[${escapeCdata(c)}]]></category>\n`)
        .join("");
      return (
        `    <item>\n` +
        `      <title><![CDATA[${escapeCdata(title)}]]></title>\n` +
        `      <link>${escapeXml(link)}</link>\n` +
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>\n` +
        `      <pubDate>${escapeXml(pubDate)}</pubDate>\n` +
        `${catXml}` +
        `      <description><![CDATA[${escapeCdata(description)}]]></description>\n` +
        `    </item>`
      );
    })
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(SITE_NAME)}</title>\n` +
    `    <link>${escapeXml(canonicalUrl("/"))}</link>\n` +
    `    <description>${escapeXml(SITE_DESCRIPTION)}</description>\n` +
    `    <language>en-us</language>\n` +
    `    <lastBuildDate>${escapeXml(formatRfc2822Date(buildDate))}</lastBuildDate>\n` +
    `    <atom:link href="${escapeXml(canonicalUrl("/feed.xml"))}" rel="self" type="application/rss+xml" />\n` +
    `${itemsXml}\n` +
    `  </channel>\n` +
    `</rss>\n`
  );
}

/**
 * Build concise /llms.txt site overview following llmstxt.org conventions.
 */
export function buildLlmsTxt(articles = []) {
  const published = filterPublishedArticles(articles).sort((a, b) => {
    const da = new Date(a.published_at || a.updated_at || 0).getTime();
    const db = new Date(b.published_at || b.updated_at || 0).getTime();
    return db - da;
  });

  const portalLines = PRIMARY_ROUTES.map(
    (r) => `- [${r.name}](${canonicalUrl(r.path)}): ${r.summary}`
  ).join("\n");

  const essayLines = published
    .map((article) => {
      const url = canonicalUrl(`/article?slug=${encodeURIComponent(String(article.slug).trim())}`);
      const title = getArticlePlainTitle(article);
      const date = formatIsoDate(article.published_at || article.updated_at, "");
      const authors = getArticleAuthorNames(article);
      const summary = getArticleSummary(article);
      return `- [${title}](${url}) (${date}, by ${authors})${summary ? `: ${summary}` : ""}`;
    })
    .join("\n");

  return (
    `# SosaSpeaks & SosaSpins\n\n` +
    `> ${SITE_DESCRIPTION} Created and maintained by Sosa (https://sosaspeaks.org/about).\n\n` +
    `## Main Portals\n\n` +
    `${portalLines}\n\n` +
    `## Published Essays & Sosa Studies\n\n` +
    `${essayLines}\n\n` +
    `## Discovery & Feeds\n\n` +
    `- [XML Sitemap](${canonicalUrl("/sitemap.xml")}): Canonical index of public portals and published essays.\n` +
    `- [RSS 2.0 Feed](${canonicalUrl("/feed.xml")}): Latest published essays and Sosa Studies.\n` +
    `- [Robots Directives](${canonicalUrl("/robots.txt")}): Search and AI crawler access policy.\n`
  );
}

function readPublicSupabaseConfig(rootDir) {
  const readerPath = path.join(rootDir, "assets", "js", "article-reader.js");
  const src = fs.readFileSync(readerPath, "utf8");
  const url = (src.match(/SUPABASE_URL\s*=\s*["']([^"']+)["']/) || [])[1];
  const anonKey = (src.match(/SUPABASE_ANON_KEY\s*=\s*["']([^"']+)["']/) || [])[1];
  if (!url || !anonKey) {
    throw new Error("Could not extract public Supabase URL/key from assets/js/article-reader.js");
  }
  return { url, anonKey };
}

async function fetchPublishedArticles(rootDir) {
  const { url, anonKey } = readPublicSupabaseConfig(rootDir);
  const endpoint =
    `${url}/rest/v1/articles` +
    `?select=slug,title,title_subtitle,subtitle,excerpt,categories,post_type,study_artist,study_album,study_year,authors,published_at,updated_at,published,unlisted` +
    `&published=eq.true&unlisted=eq.false&order=published_at.desc`;
  const res = await fetch(endpoint, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`
    },
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) {
    throw new Error(`Supabase articles fetch failed (${res.status})`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) {
    throw new Error("Supabase articles response was not an array");
  }
  return rows;
}

async function main() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const rootDir = path.resolve(__dirname, "..");
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const articles = await fetchPublishedArticles(rootDir);
  const getFileLastMod = (relFile) => {
    try {
      const stat = fs.statSync(path.join(rootDir, relFile));
      return stat.mtime.toISOString().slice(0, 10);
    } catch (_) {
      return today;
    }
  };

  const entries = buildSitemapEntries({ articles, today, getFileLastMod });
  const sitemapXml = buildSitemapXml(entries);
  const robotsTxt = buildRobotsTxt();
  const feedXml = buildFeedXml(articles, { buildDate: now.toISOString() });
  const llmsTxt = buildLlmsTxt(articles);

  fs.writeFileSync(path.join(rootDir, "sitemap.xml"), sitemapXml, "utf8");
  fs.writeFileSync(path.join(rootDir, "robots.txt"), robotsTxt, "utf8");
  fs.writeFileSync(path.join(rootDir, "feed.xml"), feedXml, "utf8");
  fs.writeFileSync(path.join(rootDir, "llms.txt"), llmsTxt, "utf8");

  const essayCount = entries.length - PRIMARY_ROUTES.length;
  console.log(`Generated sitemap.xml (${entries.length} URLs: ${PRIMARY_ROUTES.length} portals + ${essayCount} essays)`);
  console.log(`Generated robots.txt`);
  console.log(`Generated feed.xml (${essayCount} RSS items)`);
  console.log(`Generated llms.txt (${essayCount} essays + ${PRIMARY_ROUTES.length} portals)`);
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((err) => {
    console.error("Failed to generate SEO files:", err);
    process.exit(1);
  });
}
