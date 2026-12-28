#!/usr/bin/env node
/**
 * Generate sitemap.xml and robots.txt for sosaspeaks.org
 *
 * Pure builder functions are exported for unit testing.
 * When executed directly (`node scripts/generate-seo-files.mjs`), fetches
 * published, non-unlisted articles from Supabase (read-only via public anon key)
 * and writes `sitemap.xml` and `robots.txt` to the repository root.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_URL = "https://sosaspeaks.org";

export const PRIMARY_ROUTES = [
  { path: "/", file: "index.html", changefreq: "weekly", priority: "1.0" },
  { path: "/sosaspins", file: "sosaspins.html", changefreq: "daily", priority: "0.9" },
  { path: "/challenge", file: "challenge.html", changefreq: "weekly", priority: "0.9" },
  { path: "/top100", file: "top100.html", changefreq: "monthly", priority: "0.8" },
  { path: "/sotd", file: "sotd.html", changefreq: "daily", priority: "0.8" },
  { path: "/crates", file: "crates.html", changefreq: "weekly", priority: "0.7" },
  { path: "/genres", file: "genres.html", changefreq: "weekly", priority: "0.7" },
  { path: "/stats", file: "stats.html", changefreq: "weekly", priority: "0.7" },
  { path: "/about", file: "about.html", changefreq: "monthly", priority: "0.6" }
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

export function formatIsoDate(value, fallbackDate) {
  if (value) {
    const dt = new Date(value);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toISOString().slice(0, 10);
    }
  }
  return fallbackDate || new Date().toISOString().slice(0, 10);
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

  for (const article of articles) {
    if (!article || !article.slug) continue;
    if (article.published === false || article.unlisted === true) continue;
    const slug = String(article.slug).trim();
    if (!slug) continue;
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
    `?select=slug,published_at,updated_at,published,unlisted` +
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
  const today = new Date().toISOString().slice(0, 10);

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

  fs.writeFileSync(path.join(rootDir, "sitemap.xml"), sitemapXml, "utf8");
  fs.writeFileSync(path.join(rootDir, "robots.txt"), robotsTxt, "utf8");

  console.log(`Generated sitemap.xml (${entries.length} URLs: ${PRIMARY_ROUTES.length} portals + ${entries.length - PRIMARY_ROUTES.length} published essays)`);
  console.log(`Generated robots.txt`);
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
