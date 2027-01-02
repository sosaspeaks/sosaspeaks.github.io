import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CSS_DIR = path.join(ROOT, "assets", "css");

const ALL_CSS_FILES = fs
  .readdirSync(CSS_DIR)
  .filter((f) => f.endsWith(".css"))
  .sort();

const ALL_HTML_FILES = fs
  .readdirSync(ROOT)
  .filter((f) => f.endsWith(".html"))
  .sort();

const readCss = (name) => fs.readFileSync(path.join(CSS_DIR, name), "utf8");
const stripCssComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

test("CSS guardrails: every stylesheet has balanced curly braces", () => {
  for (const file of ALL_CSS_FILES) {
    const clean = stripCssComments(readCss(file));
    const open = (clean.match(/\{/g) || []).length;
    const close = (clean.match(/\}/g) || []).length;
    assert.equal(open, close, `${file} has unbalanced braces (${open} '{' vs ${close} '}')`);
  }
});

test("CSS guardrails: no Google Fonts @import or background-attachment: fixed", () => {
  for (const file of ALL_CSS_FILES) {
    const clean = stripCssComments(readCss(file));
    assert.doesNotMatch(
      clean,
      /@import\s+url\(['"]?https:\/\/fonts\.googleapis\.com/i,
      `${file} must load Google Fonts via <link>, never CSS @import`
    );
    assert.doesNotMatch(
      clean,
      /background-attachment\s*:\s*fixed/i,
      `${file} must not use background-attachment: fixed (use body::before fixed gradient)`
    );
  }
});

test("CSS guardrails: no nested backdrop-filter on modals, scrims, dropdown portals, or AOTM hero", () => {
  const modalRules = [
    { file: "export-studio.css", selector: /\.export-studio-window\s*\{[^}]*\}/ },
    { file: "aero-tokens.css", selector: /\.aero-select-portal-menu\s*\{[^}]*\}/ },
    { file: "stats.css", selector: /\.monthly-hero-glass\s*\{[^}]*\}/ }
  ];

  for (const { file, selector } of modalRules) {
    const clean = stripCssComments(readCss(file));
    const m = clean.match(selector);
    assert.ok(m, `${file} missing expected rule matching ${selector}`);
    assert.doesNotMatch(
      m[0],
      /backdrop-filter\s*:\s*blur\(/i,
      `${file} rule ${selector} must not nest backdrop-filter: blur(...) (causes WebRender/Chromium blur tearing)`
    );
  }
});

test("CSS guardrails: studio metadata form max-height never clips hero controls and Clouds tags use Plus Jakarta Sans", () => {
  const studioCss = stripCssComments(readCss("studio.css"));
  const metaMatch = studioCss.match(/\.metadata-form-body\s*\{([^}]*)\}/);
  assert.ok(metaMatch, "studio.css missing .metadata-form-body rule");
  const maxHMatch = metaMatch[1].match(/max-height\s*:\s*(\d+)px/i);
  if (maxHMatch) {
    assert.ok(
      Number(maxHMatch[1]) >= 1000,
      `studio.css .metadata-form-body max-height (${maxHMatch[1]}px) is too low and will clip hero controls`
    );
  }

  const statsCss = stripCssComments(readCss("stats.css"));
  const cloudMatch = statsCss.match(/\.desc-cloud-tag\s*\{([^}]*)\}/);
  assert.ok(cloudMatch, "stats.css missing .desc-cloud-tag rule");
  assert.match(
    cloudMatch[1],
    /font-family\s*:\s*["']?Plus Jakarta Sans/i,
    "stats.css .desc-cloud-tag must explicitly set Plus Jakarta Sans to avoid system button font mismatch"
  );
});

test("CSS guardrails: animated stylesheets include prefers-reduced-motion and dark-mode parity", () => {
  const checked = [
    "aero-tokens.css",
    "aero-shell.css",
    "style.css",
    "stats.css",
    "studio.css",
    "challenge.css",
    "sosaspins.css"
  ];
  for (const file of checked) {
    const css = readCss(file);
    assert.match(css, /prefers-reduced-motion\s*:\s*reduce/i, `${file} must honor prefers-reduced-motion: reduce`);
    assert.match(css, /\.dark-mode\b/, `${file} must provide body.dark-mode parity`);
  }
});

test("CSS guardrails: shared CSS/JS cache-busters (?v=) are synchronized across all root HTML pages", () => {
  const sharedAssets = [
    "aero-tokens.css",
    "aero-shell.css",
    "style.css",
    "dock.css",
    "miniplayer.css",
    "export-studio.css",
    "clean-urls.js",
    "sosa-auth.js",
    "sosa-shared.js",
    "aero-capsules.js",
    "aero-select.js",
    "dock.js",
    "export-studio-ui.js"
  ];

  for (const asset of sharedAssets) {
    const versions = new Map();
    const re = new RegExp(`${asset.replace(".", "\\.")}\\?v=([a-z0-9]+)`, "gi");
    for (const htmlFile of ALL_HTML_FILES) {
      const html = fs.readFileSync(path.join(ROOT, htmlFile), "utf8");
      for (const m of html.matchAll(re)) {
        const ver = m[1];
        if (!versions.has(ver)) versions.set(ver, []);
        versions.get(ver).push(htmlFile);
      }
    }
    assert.ok(
      versions.size <= 1,
      `Mismatched ?v= cache-busters for ${asset}: ${Array.from(versions.entries())
        .map(([v, files]) => `${v} (${files.join(", ")})`)
        .join(" vs ")}`
    );
  }
});
