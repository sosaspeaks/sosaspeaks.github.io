import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const cleanUrls = require("../assets/js/clean-urls.js");

test("isLocalDevHost identifies localhost, 127.0.0.1, [::1], and file protocol", () => {
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "127.0.0.1", protocol: "http:" }), true);
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "localhost", protocol: "http:" }), true);
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "::1", protocol: "http:" }), true);
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "", protocol: "file:" }), true);
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "sosaspeaks.org", protocol: "https:" }), false);
  assert.equal(cleanUrls.isLocalDevHost({ hostname: "sosaspeaks.github.io", protocol: "https:" }), false);
});

test("toCleanUrl strips .html from known root pages while preserving query strings and hashes", () => {
  assert.equal(cleanUrls.toCleanUrl("index.html"), "/");
  assert.equal(cleanUrls.toCleanUrl("/index.html#main-home"), "/#main-home");
  assert.equal(cleanUrls.toCleanUrl("studio.html#invoices"), "/studio#invoices");
  assert.equal(cleanUrls.toCleanUrl("/article.html?slug=my-essay"), "/article?slug=my-essay");
  assert.equal(cleanUrls.toCleanUrl("sosaspins.html?artist=Bj%C3%B6rk#top"), "/sosaspins?artist=Bj%C3%B6rk#top");
  assert.equal(cleanUrls.toCleanUrl("/challenge#recalibrate"), "/challenge#recalibrate");

  // External, hash-only, mailto, and legacy static articles/ paths stay untouched
  assert.equal(cleanUrls.toCleanUrl("https://github.com/sosaspeaks"), "https://github.com/sosaspeaks");
  assert.equal(cleanUrls.toCleanUrl("mailto:sosa@sosaspeaks.org"), "mailto:sosa@sosaspeaks.org");
  assert.equal(cleanUrls.toCleanUrl("#recalibrate"), "#recalibrate");
  assert.equal(cleanUrls.toCleanUrl("articles/empiricism061226.html"), "articles/empiricism061226.html");
});

test("toLocalHtmlUrl maps clean root paths back to .html for VS Code Live Server", () => {
  assert.equal(cleanUrls.toLocalHtmlUrl("/"), "/index.html");
  assert.equal(cleanUrls.toLocalHtmlUrl("/#main-home"), "/index.html#main-home");
  assert.equal(cleanUrls.toLocalHtmlUrl("/studio#invoices"), "/studio.html#invoices");
  assert.equal(cleanUrls.toLocalHtmlUrl("/studio?slug=draft-1#invoices"), "/studio.html?slug=draft-1#invoices");
  assert.equal(cleanUrls.toLocalHtmlUrl("/article?slug=my-essay"), "/article.html?slug=my-essay");
  assert.equal(cleanUrls.toLocalHtmlUrl("/sosaspins?artist=LOONA"), "/sosaspins.html?artist=LOONA");
  assert.equal(cleanUrls.toLocalHtmlUrl("top100"), "/top100.html");

  // Already .html or non-root/external stay untouched
  assert.equal(cleanUrls.toLocalHtmlUrl("/studio.html#invoices"), "/studio.html#invoices");
  assert.equal(cleanUrls.toLocalHtmlUrl("https://sosaspeaks.org/studio"), "https://sosaspeaks.org/studio");
  assert.equal(cleanUrls.toLocalHtmlUrl("articles/empiricism061226.html"), "articles/empiricism061226.html");
  assert.equal(cleanUrls.toLocalHtmlUrl("#section"), "#section");
});

test("resolvePageUrl picks clean paths in production and .html on Live Server", () => {
  const prodLoc = { hostname: "sosaspeaks.org", protocol: "https:" };
  const localLoc = { hostname: "127.0.0.1", protocol: "http:" };

  assert.equal(cleanUrls.resolvePageUrl("/studio#invoices", prodLoc), "/studio#invoices");
  assert.equal(cleanUrls.resolvePageUrl("sosaspins.html?artist=Test", prodLoc), "/sosaspins?artist=Test");
  assert.equal(cleanUrls.resolvePageUrl("/studio#invoices", localLoc), "/studio.html#invoices");
  assert.equal(cleanUrls.resolvePageUrl("/", localLoc), "/index.html");
});

test("getTidiedPathname strips .html only for known root pages on production", () => {
  assert.equal(cleanUrls.getTidiedPathname("/studio.html"), "/studio");
  assert.equal(cleanUrls.getTidiedPathname("/index.html"), "/");
  assert.equal(cleanUrls.getTidiedPathname("/sosaspins.html"), "/sosaspins");
  assert.equal(cleanUrls.getTidiedPathname("/studio"), null);
  assert.equal(cleanUrls.getTidiedPathname("/articles/empiricism061226.html"), null);
});

test("all 9 root HTML pages load clean-urls.js and contain zero root .html hrefs", () => {
  const rootPages = [
    "index.html",
    "about.html",
    "article.html",
    "challenge.html",
    "sosaspins.html",
    "sotd.html",
    "stats.html",
    "studio.html",
    "top100.html"
  ];
  const rootHrefRegex = /href="(?:https?:\/\/sosaspeaks\.org\/|\/)?(?:index|about|article|challenge|sosaspins|sotd|stats|studio|top100)\.html(?:[?#"][^"]*)?"/gi;

  for (const page of rootPages) {
    const html = fs.readFileSync(path.join(repoRoot, page), "utf8");
    assert.match(html, /assets\/js\/clean-urls\.js/, `${page} must load assets/js/clean-urls.js`);
    const stale = html.match(rootHrefRegex) || [];
    assert.deepEqual(stale, [], `${page} must not have root .html hrefs: ${stale.join(", ")}`);
  }
});

test("JS modules emit clean URLs while preserving legacy article.html?slug= compatibility", () => {
  const jsFiles = [
    "assets/js/about.js",
    "assets/js/article-reader.js",
    "assets/js/challenge.js",
    "assets/js/home-feed.js",
    "assets/js/main.js",
    "assets/js/sosaspins.js",
    "assets/js/sotd.js",
    "assets/js/stats.js",
    "assets/js/studio.js"
  ];
  const staleLinkRegex = /(?:href\s*=\s*["'`]|location\.(?:href|replace)\s*\(\s*["'`]|location\.href\s*=\s*["'`]|new URL\(\s*["'`])(?:\/)?(?:index|about|article|challenge|sosaspins|sotd|stats|studio|top100)\.html/gi;

  for (const rel of jsFiles) {
    const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    const matches = src.match(staleLinkRegex) || [];
    assert.deepEqual(matches, [], `${rel} must not emit root .html links: ${matches.join(", ")}`);
  }

  const shared = fs.readFileSync(path.join(repoRoot, "assets/js/sosa-shared.js"), "utf8");
  assert.match(shared, /\\\/\?\(\?:sosaspins\|article\|challenge/, "sosa-shared.js must allow clean & root-relative paths in memo sanitizer");
  assert.match(shared, /\(\?:\\\.html\)\?/, "sosa-shared.js must keep legacy .html URLs allowed");

  const spins = fs.readFileSync(path.join(repoRoot, "assets/js/sosaspins.js"), "utf8");
  assert.match(spins, /article\(\?:\\\.html\)\?\\\?/, "sosaspins.js must extract slugs from both /article?slug= and article.html?slug=");
});

test("review fixes: Live Server rewrites href on pointerdown/mousedown/focusin, main.js falls back locally, sosa-study matches clean+legacy slugs, and sosa-shared allows /article.html", () => {
  // Finding #1: bootBrowser in local Live Server mode rewrites anchor href on pointerdown/mousedown/focusin
  const listeners = new Map();
  const fakeDoc = {
    addEventListener(type, fn) {
      listeners.set(type, fn);
    }
  };
  const fakeWin = {
    location: { hostname: "127.0.0.1", protocol: "http:", pathname: "/index.html", search: "", hash: "" },
    open() {}
  };
  cleanUrls.bootBrowser(fakeWin, fakeDoc);
  assert.ok(listeners.has("pointerdown"), "must bind pointerdown for middle-click/context-menu");
  assert.ok(listeners.has("mousedown"), "must bind mousedown for right-click/middle-click");
  assert.ok(listeners.has("focusin"), "must bind focusin for keyboard navigation");

  let hrefVal = "/studio#invoices";
  const fakeAnchor = {
    hasAttribute: () => false,
    getAttribute: (k) => (k === "href" ? hrefVal : null),
    setAttribute: (k, v) => {
      if (k === "href") hrefVal = v;
    },
    closest: () => fakeAnchor
  };
  listeners.get("mousedown")({ target: fakeAnchor });
  assert.equal(hrefVal, "/studio.html#invoices");

  // Finding #2: main.js has local-dev fallback when clean-urls.js isn't loaded (legacy articles/*.html)
  const mainJs = fs.readFileSync(path.join(repoRoot, "assets/js/main.js"), "utf8");
  assert.match(mainJs, /resolveMainPageUrl/, "main.js must provide local-dev fallback for legacy articles/*.html");
  assert.match(mainJs, /127\.0\.0\.1/, "main.js fallback must detect local Live Server host");

  // Finding #3: sosa-study.js matches slug= for both clean /article?slug= and legacy article.html?slug=
  const studyJs = fs.readFileSync(path.join(repoRoot, "assets/js/sosa-study.js"), "utf8");
  assert.match(studyJs, /\/\^\\\/article\(\?:\\\.html\)\?\$\/i/, "sosa-study.js must match both /article and /article.html");
  assert.match(studyJs, /slug=\$\{cleanSlug\}/, "sosa-study.js must query review_url by slug= for clean/legacy parity");

  // Finding #4: sosa-shared.js memo allowlist accepts root-relative /article.html, /sosaspins.html, /challenge.html
  const sharedJs = fs.readFileSync(path.join(repoRoot, "assets/js/sosa-shared.js"), "utf8");
  const allowRegexMatches = sharedJs.match(/\/\^\(https\?:\\\/\\\/\|\\\/\?\(\?:sosaspins\|article\|challenge\|crates\|top100\|stats\|sotd\|about\|studio\)\(\?:\\\.html\)\?\(\?:\[\/\?#\]\|\$\)\|#\)\/i/g) || [];
  assert.equal(allowRegexMatches.length, 2, "sosa-shared.js must update both memo URL allowlist regexes");
});
