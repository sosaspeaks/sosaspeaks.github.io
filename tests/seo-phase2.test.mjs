import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const SosaSEO = require("../assets/js/seo-meta.js");

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Phase 2 SEO: seo-meta.js pure builders strip HTML, preserve stable @id, and build valid BlogPosting JSON-LD", () => {
  assert.equal(SosaSEO.SITE_URL, "https://sosaspeaks.org");
  assert.equal(
    SosaSEO.stripMarkup('<a href="https://youtube.com">“America Is Not The World”</a> - Morrissey'),
    "“America Is Not The World” - Morrissey"
  );

  const person = SosaSEO.personJsonLd();
  assert.equal(person["@type"], "Person");
  assert.equal(person["@id"], "https://sosaspeaks.org/#person");
  assert.ok(Array.isArray(person.sameAs) && person.sameAs.length >= 3);

  const site = SosaSEO.websiteJsonLd();
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.author["@id"], "https://sosaspeaks.org/#person");

  const studyPost = SosaSEO.blogPostingJsonLd({
    slug: "tay-k-monstersundermybed-2026",
    post_type: "sosa-study",
    study_artist: "Tay-K",
    study_album: "#MonstersUnderMyBed",
    study_year: 2026,
    title: "A Sosa Study: Tay-K - <i>#MonstersUnderMyBed</i> (2026)",
    subtitle: "<i>Solitary</i> confinement &amp; sentencing study.",
    published_at: "2026-11-23T00:00:00Z",
    updated_at: "2026-12-08T00:00:00Z",
    authors: [{ name: "Sosa" }, { name: "rawls" }]
  });

  assert.equal(studyPost["@type"], "BlogPosting");
  assert.equal(studyPost.headline, "A Sosa Study: Tay-K - #MonstersUnderMyBed (2026)");
  assert.equal(studyPost.description, "Solitary confinement & sentencing study.");
  assert.equal(studyPost.url, "https://sosaspeaks.org/article?slug=tay-k-monstersundermybed-2026");
  assert.equal(studyPost.author.length, 2);
  assert.equal(studyPost.author[0]["@id"], "https://sosaspeaks.org/#person");
  assert.equal(studyPost.author[1].name, "rawls");
});

test("Phase 2 SEO: default 1200x630 Aero OG card exists and meets size budget", () => {
  const ogPath = path.join(ROOT, "assets/images/homepics/og-card-1200x630.jpg");
  assert.ok(fs.existsSync(ogPath), "og-card-1200x630.jpg must exist");
  const size = fs.statSync(ogPath).size;
  assert.ok(size > 10 * 1024 && size <= 200 * 1024, `OG card size ${size} bytes out of range`);
});

test("Phase 2 SEO: all public root pages have unique titles/descriptions, complete OG/Twitter cards, and valid JSON-LD", () => {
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

  const titles = new Set();
  const descs = new Set();

  for (const file of publicRootPages) {
    const html = read(file);
    const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1]?.trim();
    const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [])[1]?.trim();

    assert.ok(title && title !== "SosaSpeaks" && !title.startsWith("Loading Essay"), `${file} needs descriptive title`);
    assert.ok(desc && !desc.includes("so much information, but know so little"), `${file} needs unique description`);
    assert.ok(!titles.has(title), `Duplicate title on ${file}: ${title}`);
    assert.ok(!descs.has(desc), `Duplicate description on ${file}: ${desc}`);
    titles.add(title);
    descs.add(desc);

    for (const ogProp of ["og:type", "og:site_name", "og:locale", "og:title", "og:description", "og:image"]) {
      assert.match(html, new RegExp(`property="${ogProp}"`, "i"), `${file} missing ${ogProp}`);
    }
    if (file !== "article.html") {
      assert.match(html, /property="og:url"/i, `${file} missing og:url`);
    }
    for (const twName of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      assert.match(html, new RegExp(`name="${twName}"`, "i"), `${file} missing ${twName}`);
    }
    assert.match(html, /og-card-1200x630\.jpg/, `${file} should reference 1200x630 OG card`);

    if (file !== "article.html") {
      const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      assert.ok(ldMatch, `${file} missing JSON-LD`);
      const parsed = JSON.parse(ldMatch[1]);
      assert.equal(parsed["@context"], "https://schema.org", `${file} invalid JSON-LD @context`);
      assert.ok(Array.isArray(parsed["@graph"]) && parsed["@graph"].length >= 2, `${file} JSON-LD @graph incomplete`);
    }
  }
});

test("Phase 2 SEO: all 12 legacy articles have unique titles, descriptions, OG/Twitter, and valid BlogPosting JSON-LD", () => {
  const legacyFiles = fs.readdirSync(path.join(ROOT, "articles")).filter((f) => f.endsWith(".html"));
  assert.equal(legacyFiles.length, 12);

  for (const f of legacyFiles) {
    const html = read(path.join("articles", f));
    const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1]?.trim();
    const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [])[1]?.trim();

    assert.ok(title && title !== "SosaSpeaks" && title.endsWith("SosaSpeaks"), `articles/${f} bad title: ${title}`);
    assert.ok(desc && desc.length >= 60 && !desc.includes("so much information"), `articles/${f} bad desc`);
    assert.match(html, /property="og:type"\s+content="article"/i, `articles/${f} missing og:type=article`);
    assert.match(html, /name="twitter:card"\s+content="summary_large_image"/i, `articles/${f} missing twitter:card`);

    const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `articles/${f} missing JSON-LD`);
    const parsed = JSON.parse(ldMatch[1]);
    assert.equal(parsed["@context"], "https://schema.org");
    const postNode = parsed["@graph"].find((n) => n["@type"] === "BlogPosting");
    const crumbNode = parsed["@graph"].find((n) => n["@type"] === "BreadcrumbList");
    assert.ok(postNode && postNode.datePublished && postNode.headline, `articles/${f} invalid BlogPosting`);
    assert.ok(crumbNode && crumbNode.itemListElement.length === 2, `articles/${f} invalid BreadcrumbList`);
  }
});

test("Phase 2 SEO: article.html loads seo-meta.js and article-reader.js syncs OG/Twitter and JSON-LD", () => {
  const articleHtml = read("article.html");
  const seoIdx = articleHtml.indexOf("assets/js/seo-meta.js");
  const readerIdx = articleHtml.indexOf("assets/js/article-reader.js");
  assert.ok(seoIdx > 0 && readerIdx > seoIdx, "article.html must load seo-meta.js before article-reader.js");

  const readerJs = read("assets/js/article-reader.js");
  assert.match(readerJs, /seo\.applySocialMeta\(/);
  assert.match(readerJs, /seo\.blogPostingJsonLd\(/);
  assert.match(readerJs, /clearArticleStructuredData\(/);
});
