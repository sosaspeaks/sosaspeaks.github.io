import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), "utf8");
}

test("index.html preconnects to Supabase and R2 CDN, loads versioned home-feed/main scripts, and omits legacy blocking loader", () => {
  const html = readRepoFile("index.html");
  assert.match(html, /rel="preconnect"\s+href="https:\/\/gxgfuomkjrhixcjfvhvj\.supabase\.co"/i);
  assert.match(html, /rel="preconnect"\s+href="https:\/\/assets\.sosaspeaks\.org"/i);
  assert.match(html, /home-feed\.js\?v=\d{8}[a-z]?/);
  assert.match(html, /main\.js\?v=\d{8}[a-z]?/);
  assert.doesNotMatch(html, /class="loader"/, "legacy full-screen blocking .loader overlay must stay removed");
});

test("home-feed.js exposes window.__sosaHomeFeedReady, uses stale-while-revalidate cache, masonry layout, and eager top cards", () => {
  const src = readRepoFile("assets/js/home-feed.js");
  assert.match(src, /window\.__sosaHomeFeedReady\s*=/, "home-feed.js must expose readiness promise");
  assert.match(src, /sosa_home_feed_cache_v\d+/, "home-feed.js must cache hydrated articles for instant repeat visits");
  assert.match(src, /imgLoading\s*=\s*idx\s*<\s*3\s*\?\s*"eager"\s*:\s*"lazy"/, "first 3 above-the-fold cards should load eagerly");
  assert.match(src, /waitForInitialCardImages/, "home-feed.js should briefly await initial card images");
  assert.match(src, /window\.layoutPostGridMasonry\s*=\s*layoutPostGridMasonry/, "home-feed.js must expose masonry layout helper for category filter");
});

test("main.js runs M1 Spatial FLIP + Aero sheen category filtering and hides K-1 cards cleanly", () => {
  const src = readRepoFile("assets/js/main.js");
  const css = readRepoFile("assets/css/style.css");
  assert.match(src, /is-flip-animating/, "main.js must animate surviving cards with FLIP");
  assert.match(src, /is-entering-sheen/, "main.js must trigger Aero specular sheen on newly entering cards");
  assert.match(src, /window\.layoutPostGridMasonry/, "main.js must recompute masonry spans before measuring FLIP targets");
  assert.match(css, /\.post-box\.is-k1-card\.is-hidden\s*\{\s*display:\s*none\s*!important;/, "style.css must ensure .is-hidden overrides K-1 card display: flex");
});
