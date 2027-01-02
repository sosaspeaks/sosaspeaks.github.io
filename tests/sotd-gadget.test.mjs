import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("index.html wires sotd-gadget.css and deferred sotd-gadget.js without eager miniplayer", () => {
  const html = read("index.html");
  assert.match(html, /assets\/css\/sotd-gadget\.css\?v=/);
  assert.match(html, /assets\/js\/sotd-gadget\.js\?v=[^"]+"\s+defer/);
  assert.doesNotMatch(html, /miniplayer\.js/);
  assert.doesNotMatch(html, /miniplayer\.css/);
});

test("sotd-gadget.js uses narrow 10-row query, R2 thumbs with GIF preservation, lazy miniplayer, and desktop/mobile state", () => {
  const js = read("assets/js/sotd-gadget.js");
  assert.match(js, /select=entry_date,title,artist,album,release_year,cover_url,audio_url,note&order=entry_date\.desc&limit=10/);
  assert.match(js, /if \(ext === "gif"\) return normalized;/);
  assert.match(js, /covers\/thumbs\/\$\{stem\}\.webp/);
  assert.match(js, /sosa_data_cache_inv_v1/);
  assert.match(js, /loadStylesheetOnce\("assets\/css\/miniplayer\.css/);
  assert.match(js, /loadScriptOnce\("assets\/js\/miniplayer\.js/);
  assert.match(js, /loadScriptOnce\("assets\/js\/miniplayer-drag\.js/);
  assert.match(js, /window\.playAudioTrack\(/);
  assert.match(js, /if \(isMobileViewport\(\)\)\s*\{\s*isMinimized = true;/);
});

test("sotd-gadget.css supports light/dark mode, .to-top clearance, mobile sheet, and reduced motion", () => {
  const css = read("assets/css/sotd-gadget.css");
  assert.match(css, /\.sotd-gadget\.has-totop-clearance/);
  assert.match(css, /\.sotd-pill\.has-totop-clearance/);
  assert.match(css, /body\.dark-mode \.sotd-gadget/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
