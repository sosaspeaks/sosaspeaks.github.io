import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const ROOT_PAGES = [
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

test("#102: CSS @import Google Fonts removed, preconnects & font <link> added across all 9 pages, and CJK variable fonts dropped", () => {
  for (const cssFile of [
    "assets/css/style.css",
    "assets/css/sosaspins.css",
    "assets/css/challenge.css",
    "assets/css/review.css"
  ]) {
    const css = read(cssFile);
    assert.doesNotMatch(css, /@import\s+url\(['"]https:\/\/fonts\.googleapis\.com/i, `${cssFile} must not @import Google Fonts`);
  }

  for (const page of ROOT_PAGES) {
    const html = read(page);
    assert.match(html, /rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"/i, `${page} missing fonts.googleapis preconnect`);
    assert.match(html, /rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"/i, `${page} missing fonts.gstatic preconnect`);
    assert.match(html, /rel="preconnect"\s+href="https:\/\/gxgfuomkjrhixcjfvhvj\.supabase\.co"/i, `${page} missing Supabase preconnect`);
    assert.match(html, /rel="preconnect"\s+href="https:\/\/assets\.sosaspeaks\.org"/i, `${page} missing R2 preconnect`);
    assert.match(html, /fonts\.googleapis\.com\/css2/i, `${page} should load Google Fonts via <link>`);
    assert.doesNotMatch(html, /Noto\+Sans\+(TC|SC)/i, `${page} must not eagerly download CJK variable fonts`);
  }

  // Verify unified ?v= across shared scripts/stylesheets
  const collectVers = (asset) => {
    const set = new Set();
    const re = new RegExp(`${asset.replace(".", "\\.")}\\?v=([a-z0-9]+)`, "gi");
    for (const page of ROOT_PAGES) {
      for (const m of read(page).matchAll(re)) set.add(m[1]);
    }
    return set;
  };
  for (const shared of ["sosa-auth.js", "main.js", "sosa-shared.js", "style.css", "aero-tokens.css", "aero-capsules.js"]) {
    const vers = collectVers(shared);
    assert.ok(vers.size <= 1, `Mismatched ?v= versions for ${shared}: ${[...vers].join(", ")}`);
  }
});

test("#103: stats.js lazy-renders hidden tabs/charts once, aero-capsules.js removes global body observer & sync reflow, studio.js drops DOMParser word count", () => {
  const stats = read("assets/js/stats.js");
  assert.match(stats, /const dirtyExplorerViews = new Set/);
  assert.match(stats, /function isCanvasInActiveView\(/);
  assert.match(stats, /function renderExplorerViewContent\(/);
  const bootBlock = stats.slice(stats.indexOf("setActiveExplorerView(currentExplorerView);"), stats.indexOf("} catch (err) {\r\n      console.error(\"Error loading stats:\"") > 0 ? stats.indexOf("} catch (err) {\r\n      console.error(\"Error loading stats:\"") : stats.indexOf("console.error(\"Error loading stats:\""));
  assert.doesNotMatch(bootBlock, /renderCharts\(/, "stats.js boot must not duplicate renderCharts()");

  const capsules = read("assets/js/aero-capsules.js");
  assert.doesNotMatch(capsules, /observer\.observe\(document\.body/, "aero-capsules.js must not observe document.body subtree");
  assert.doesNotMatch(capsules, /void\s+glider\.offsetWidth/, "aero-capsules.js must not force synchronous reflow via offsetWidth");
  assert.match(capsules, /requestAnimationFrame/);

  const studio = read("assets/js/studio.js");
  const wcBlock = studio.slice(studio.indexOf("function calculateWordCount"), studio.indexOf("function estimateReadTime"));
  assert.doesNotMatch(wcBlock, /stripHtml\(|new DOMParser/, "calculateWordCount must use fast regex stripping instead of DOMParser");
  assert.match(studio, /function scheduleCodeHighlight\(/);
  assert.match(studio, /addEventListener\("input",\s*scheduleCodeHighlight\)/);
});

test("#104: stats.html & sotd.html switch to aero-shell.css and admin/export/miniplayer bundles lazy-load", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "assets/css/aero-shell.css")));
  const shellSize = fs.statSync(path.join(ROOT, "assets/css/aero-shell.css")).size;
  assert.ok(shellSize < 60 * 1024, `aero-shell.css should stay compact (got ${shellSize} bytes)`);

  const statsHtml = read("stats.html");
  assert.match(statsHtml, /assets\/css\/aero-shell\.css/);
  assert.doesNotMatch(statsHtml, /assets\/css\/sosaspins\.css/);

  const sotdHtml = read("sotd.html");
  assert.match(sotdHtml, /assets\/css\/aero-shell\.css/);
  assert.doesNotMatch(sotdHtml, /assets\/css\/challenge\.css/);

  const sosaspinsHtml = read("sosaspins.html");
  assert.doesNotMatch(sosaspinsHtml, /track-url-fetcher\.(js|css)/);

  const challengeHtml = read("challenge.html");
  assert.doesNotMatch(challengeHtml, /track-url-fetcher\.(js|css)/);
  assert.doesNotMatch(challengeHtml, /challenge-export\.js/);

  const top100Html = read("top100.html");
  assert.doesNotMatch(top100Html, /html-to-image/);

  const articleHtml = read("article.html");
  assert.doesNotMatch(articleHtml, /miniplayer\.(js|css)|miniplayer-drag\.js/);

  assert.match(read("assets/js/sosa-shared.js"), /loadScriptOnce/);
  assert.match(read("assets/js/sosa-shared.js"), /loadStylesheetOnce/);
  assert.match(read("assets/js/article-reader.js"), /needsMiniPlayer/);
});

test("#105: fixed body bg moved to body::before, lazy <img> reflections/blur-bg, windowed challenge Cover Flow, and passive scroll listeners", () => {
  for (const cssFile of [
    "assets/css/style.css",
    "assets/css/sosaspins.css",
    "assets/css/challenge.css",
    "assets/css/review.css"
  ]) {
    const css = read(cssFile);
    assert.doesNotMatch(css, /background-attachment:\s*fixed/i, `${cssFile} must not use background-attachment: fixed`);
    assert.match(css, /body::before\s*\{[\s\S]*?position:\s*fixed/i, `${cssFile} should use GPU-promoted body::before`);
    assert.doesNotMatch(css, /transition\s*:\s*all\s+/i, `${cssFile} should not use transition: all`);
  }

  assert.match(read("assets/js/home-feed.js"), /<img[^>]+class="study-(?:blur|split)-bg"[^>]+loading="/);
  assert.match(read("assets/js/sosaspins.js"), /<img class="spin-cover-reflection"[^>]+loading="lazy"/);
  assert.match(read("assets/js/challenge.js"), /const CF_WINDOW_RADIUS = 10;/);
  assert.match(read("assets/js/challenge.js"), /class="cf-card-reflection"[^>]+loading="lazy"/);
  assert.match(read("assets/js/challenge.js"), /header\.classList\.toggle\("shadow",\s*window\.scrollY > 0\);\s*\},\s*\{\s*passive:\s*true\s*\}/);
  assert.match(read("assets/js/sotd.js"), /header\.classList\.toggle\("shadow",\s*window\.scrollY > 0\);\s*\},\s*\{\s*passive:\s*true\s*\}/);
  assert.match(read("assets/js/sosaspins.js"), /_cachedTop100ContainerRect/);
});

test("#106: R2 Upload Worker caches sc:client_id/JWT/searches, enforces 40-subrequest budget, times out YouTube fetches, cancels 3xx bodies, and drops R2 head()", () => {
  const worker = read("workers/r2-uploader/worker.js");
  assert.match(worker, /MAX_SUBREQUESTS_PER_INVOCATION = 40/);
  assert.match(worker, /scClientIdInFlight/);
  assert.match(worker, /SC_CLIENT_ID_CACHE_URL/);
  assert.match(worker, /JWT_CACHE_TTL_SECONDS = 60/);
  assert.match(worker, /sha256Hex/);
  assert.match(worker, /res\.body\.cancel\(\)/);
  assert.match(worker, /YOUTUBE_FETCH_TIMEOUT_MS = 5000/);
  assert.doesNotMatch(worker, /ASSETS_BUCKET\.head\(/, "worker should skip extra R2 head() Class B op");

  const wrangler = read("workers/r2-uploader/wrangler.toml");
  assert.match(wrangler, /head_sampling_rate\s*=\s*0\.1/);
});

test("regression: aero-shell.css scopes .window.w7-window rules to .sosa-modal-backdrop and top100 artists preserve stored avg_rating/spins_count", () => {
  const shell = read("assets/css/aero-shell.css");
  assert.doesNotMatch(
    shell,
    /(^|\n)\.window\.w7-window\b/,
    "aero-shell.css must not style bare .window.w7-window (breaks stats-window-frame 1240px width & titlebar)"
  );
  assert.match(shell, /\.sosa-modal-backdrop\s+\.window\.w7-window/);
  assert.match(shell, /#adminTriggerBtn[\s\S]*?background:\s*transparent/);

  const ss = read("assets/js/sosaspins.js");
  assert.match(ss, /avg_rating:\s*hasLiveStats\s*\?\s*stats\.avg\s*:\s*storedAvg/);
  assert.match(ss, /const ratingStr = hasLiveStats \? stats\.avg : fallbackAvg;/);
  assert.match(ss, /var _trackUrlFetcherAttached = false;/, "sosaspins.js must use var to prevent TDZ during early getSession()");
  assert.match(ss, /var allCommentsFullyLoaded = false;/, "sosaspins.js must use var to prevent TDZ during early getSession()");
  assert.match(read("assets/js/challenge.js"), /var _challengeTrackFetcherAttached = false;/, "challenge.js must use var to prevent TDZ during early getSession()");
});
