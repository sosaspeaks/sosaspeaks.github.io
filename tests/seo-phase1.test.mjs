import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  SITE_URL,
  PRIMARY_ROUTES,
  canonicalUrl,
  buildSitemapEntries,
  buildSitemapXml,
  buildRobotsTxt
} from "../scripts/generate-seo-files.mjs";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Phase 1 SEO: canonicalUrl normalizes root, trailing slashes, and query params", () => {
  assert.equal(canonicalUrl("/"), `${SITE_URL}/`);
  assert.equal(canonicalUrl("/challenge/"), `${SITE_URL}/challenge`);
  assert.equal(canonicalUrl("top100"), `${SITE_URL}/top100`);
  assert.equal(canonicalUrl("//stats///"), `${SITE_URL}/stats`);
  assert.equal(
    canonicalUrl("/article?slug=empiricism-061226"),
    `${SITE_URL}/article?slug=empiricism-061226`
  );
});

test("Phase 1 SEO: sitemap builder filters drafts/unlisted, dedupes, and escapes XML", () => {
  const entries = buildSitemapEntries({
    today: "2026-12-28",
    articles: [
      { slug: "pub-essay", published: true, unlisted: false, updated_at: "2026-12-20T00:00:00Z" },
      { slug: "pub-essay", published: true, unlisted: false, updated_at: "2026-12-19T00:00:00Z" },
      { slug: "draft-essay", published: false, unlisted: false, updated_at: "2026-12-21T00:00:00Z" },
      { slug: "secret-essay", published: true, unlisted: true, updated_at: "2026-12-22T00:00:00Z" }
    ]
  });

  const locs = entries.map((e) => e.loc);
  assert.equal(locs.length, PRIMARY_ROUTES.length + 1);
  assert.ok(locs.includes(`${SITE_URL}/article?slug=pub-essay`));
  assert.ok(!locs.some((u) => u.includes("draft-essay") || u.includes("secret-essay")));
  assert.ok(!locs.some((u) => u.endsWith("/studio") || u.endsWith("/article")));

  const xml = buildSitemapXml([{ loc: `${SITE_URL}/article?slug=a&b=1`, lastmod: "2026-12-28" }]);
  assert.match(xml, /<loc>https:\/\/sosaspeaks\.org\/article\?slug=a&amp;b=1<\/loc>/);
});

test("Phase 1 SEO: committed sitemap.xml and robots.txt are valid and canonical", () => {
  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.doesNotMatch(sitemap, /\.html<\/loc>/);
  assert.doesNotMatch(sitemap, /\/studio<\/loc>/);
  assert.doesNotMatch(sitemap, /\/article<\/loc>/);

  for (const route of PRIMARY_ROUTES) {
    assert.ok(
      sitemap.includes(`<loc>${canonicalUrl(route.path)}</loc>`),
      `sitemap.xml missing ${route.path}`
    );
  }
  assert.match(sitemap, /<loc>https:\/\/sosaspeaks\.org\/article\?slug=empiricism-061226<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/sosaspeaks\.org\/article\?slug=tay-k-monstersundermybed-2026<\/loc>/);

  const robots = read("robots.txt");
  assert.equal(robots, buildRobotsTxt());
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Disallow: \/studio/);
  assert.match(robots, /Sitemap: https:\/\/sosaspeaks\.org\/sitemap\.xml/);
});

test("Phase 1 SEO: all root pages and legacy articles declare correct canonicals and studio noindex", () => {
  const expectedRootCanonicals = {
    "index.html": "https://sosaspeaks.org/",
    "about.html": "https://sosaspeaks.org/about",
    "sosaspins.html": "https://sosaspeaks.org/sosaspins",
    "challenge.html": "https://sosaspeaks.org/challenge",
    "top100.html": "https://sosaspeaks.org/top100",
    "stats.html": "https://sosaspeaks.org/stats",
    "sotd.html": "https://sosaspeaks.org/sotd",
    "crates.html": "https://sosaspeaks.org/crates",
    "genres.html": "https://sosaspeaks.org/genres",
    "studio.html": "https://sosaspeaks.org/studio"
  };

  for (const [file, expectedHref] of Object.entries(expectedRootCanonicals)) {
    const html = read(file);
    const match = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    assert.ok(match, `${file} missing <link rel="canonical">`);
    assert.equal(match[1], expectedHref, `${file} canonical mismatch`);
  }

  // studio.html must be noindex, nofollow
  assert.match(read("studio.html"), /<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i);

  // article.html must NOT hardcode a bare /article canonical; must handle dynamic slug canonical + bare noindex
  const articleHtml = read("article.html");
  assert.doesNotMatch(articleHtml, /<link\s+rel="canonical"\s+href="https:\/\/sosaspeaks\.org\/article"/i);
  assert.match(articleHtml, /https:\/\/sosaspeaks\.org\/article\?slug=/);
  assert.match(articleHtml, /noindex,\s*follow/);

  // article-reader.js must guard error/unlisted/draft views with noindex and sync canonical
  const readerJs = read("assets/js/article-reader.js");
  assert.match(readerJs, /function setCanonicalUrl/);
  assert.match(readerJs, /function setRobotsMeta/);
  assert.match(readerJs, /setRobotsMeta\("noindex, nofollow"\)/);

  // All 12 legacy articles/*.html must canonicalize to /article?slug=...
  const legacyArticles = fs.readdirSync(path.join(ROOT, "articles")).filter((f) => f.endsWith(".html"));
  assert.equal(legacyArticles.length, 12);
  for (const f of legacyArticles) {
    const html = read(path.join("articles", f));
    const expectedSlug = f === "empiricism061226.html" ? "empiricism-061226" : f.replace(/\.html$/, "");
    const match = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    assert.ok(match, `articles/${f} missing canonical`);
    assert.equal(
      match[1],
      `https://sosaspeaks.org/article?slug=${expectedSlug}`,
      `articles/${f} canonical mismatch`
    );
  }
});
