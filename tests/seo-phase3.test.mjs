import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildFeedXml,
  buildLlmsTxt,
  PRIMARY_ROUTES
} from "../scripts/generate-seo-files.mjs";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Phase 3 SEO: buildFeedXml & buildLlmsTxt strip HTML, filter drafts/unlisted, and format cleanly", () => {
  const sample = [
    {
      slug: "newer-post",
      title: "Study: <i>Alpha</i>",
      subtitle: '<a href="https://example.com">“Quote”</a> &amp; notes',
      categories: ["Music", "Politics"],
      published: true,
      unlisted: false,
      published_at: "2026-12-01T12:00:00Z",
      authors: [{ name: "Sosa" }]
    },
    {
      slug: "older-post",
      title: "Earlier Essay",
      excerpt: "Plain excerpt text",
      published: true,
      unlisted: false,
      published_at: "2024-05-01T12:00:00Z"
    },
    {
      slug: "hidden-draft",
      title: "Secret Draft",
      published: false,
      unlisted: false,
      published_at: "2026-12-20T12:00:00Z"
    }
  ];

  const feed = buildFeedXml(sample, { buildDate: "2026-12-28T12:00:00Z" });
  assert.match(feed, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(feed, /<title><!\[CDATA\[Study: Alpha\]\]><\/title>/);
  assert.match(feed, /<description><!\[CDATA\[“Quote” & notes\]\]><\/description>/);
  assert.doesNotMatch(feed, /hidden-draft/);
  assert.ok(feed.indexOf("newer-post") < feed.indexOf("older-post"), "RSS must sort newest-first");

  const llms = buildLlmsTxt(sample);
  assert.match(llms, /^# SosaSpeaks & SosaSpins/);
  assert.match(llms, /\[Study: Alpha\]\(https:\/\/sosaspeaks\.org\/article\?slug=newer-post\)/);
  assert.doesNotMatch(llms, /hidden-draft/);
  assert.match(llms, /https:\/\/sosaspeaks\.org\/feed\.xml/);
});

test("Phase 3 SEO: committed feed.xml and llms.txt exist and contain canonical links", () => {
  const feed = read("feed.xml");
  assert.match(feed, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(feed, /href="https:\/\/sosaspeaks\.org\/feed\.xml"/);
  assert.match(feed, /https:\/\/sosaspeaks\.org\/article\?slug=tay-k-monstersundermybed-2026/);
  assert.doesNotMatch(feed, /\.html<\/link>/);

  const llms = read("llms.txt");
  for (const r of PRIMARY_ROUTES) {
    assert.ok(llms.includes(r.path === "/" ? "https://sosaspeaks.org/" : `https://sosaspeaks.org${r.path}`));
  }
  assert.match(llms, /https:\/\/sosaspeaks\.org\/sitemap\.xml/);
});

test("Phase 3 SEO: public root pages expose RSS/llms discovery, single H1, main landmarks, and fixed citation links", () => {
  const publicRootPages = [
    "index.html",
    "about.html",
    "article.html",
    "sosaspins.html",
    "challenge.html",
    "top100.html",
    "stats.html",
    "sotd.html",
    "crates.html",
    "genres.html"
  ];

  for (const file of publicRootPages) {
    const html = read(file);
    assert.match(
      html,
      /<link\s+rel="alternate"\s+type="application\/rss\+xml"[^>]*href="https:\/\/sosaspeaks\.org\/feed\.xml"/i,
      `${file} missing RSS alternate link`
    );
    assert.match(html, /<main[\s>]/i, `${file} missing <main> landmark`);
    if (file !== "article.html") {
      const h1Matches = html.match(/<h1\b/gi) || [];
      assert.equal(h1Matches.length, 1, `${file} should have exactly 1 <h1> (found ${h1Matches.length})`);
    }
  }

  assert.match(
    read("index.html"),
    /<link\s+rel="alternate"\s+type="text\/plain"[^>]*href="https:\/\/sosaspeaks\.org\/llms\.txt"/i
  );

  const hagopian = read("articles/hagopianreview031325.html");
  assert.doesNotMatch(hagopian, /href="www\./i, "broken scheme-less external links must be fixed");
  assert.match(hagopian, /href="https:\/\/www\.archives\.gov\//);
  assert.match(hagopian, /href="https:\/\/www\.cnn\.com\//);
});

test("Phase 3 SEO: branded 404.html uses noindex, root-relative /assets paths, clean portal links, and dark-mode parity", () => {
  const html = read("404.html");
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,\s*follow"/i);
  assert.match(html, /<h1\b[^>]*>This page isn’t in the archive\.<\/h1>/);
  assert.match(html, /<main\b/i);
  assert.match(html, /body\.dark-mode/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /\/assets\/js\/clean-urls\.js\?v=/);
  // All asset refs on 404.html must be root-relative so nested 404 paths resolve cleanly
  assert.doesNotMatch(html, /(?:src|href)="assets\//i, "404.html must use root-relative /assets/ paths");
  assert.doesNotMatch(html, /href="\/?(index|about|sosaspins|challenge|top100|crates)\.html"/i);
});
