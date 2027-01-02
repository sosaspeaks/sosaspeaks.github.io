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

test("aero-tokens.css defines shared downward Win7 Aero header tooltips with light/dark parity", () => {
  const css = readRepoFile("assets/css/aero-tokens.css");
  assert.match(css, /\[data-nav-tooltip\]::after/, "must define tooltip pill on [data-nav-tooltip]::after");
  assert.match(css, /\[data-nav-tooltip\]::before/, "must define caret arrow on [data-nav-tooltip]::before");
  assert.match(css, /content:\s*attr\(data-nav-tooltip\)/, "must render text from data-nav-tooltip attribute");
  assert.match(css, /\[data-nav-tooltip-align="left"\]::after/, "must support left-aligned tooltips for home logo");
  assert.match(css, /body\.dark-mode\s+\[data-nav-tooltip\]::after/, "must support dark mode Aero tooltip");
  assert.match(css, /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/, "must gate hover on fine pointers");
  assert.match(css, /\[data-nav-tooltip\]:focus-visible::after/, "must reveal tooltip on keyboard focus-visible");

  const openBraces = (css.match(/\{/g) || []).length;
  const closeBraces = (css.match(/\}/g) || []).length;
  assert.equal(openBraces, closeBraces, "aero-tokens.css braces must remain balanced");
});

test("all 9 root HTML pages wire Aero data-nav-tooltip on header icons without colliding title attributes", () => {
  const pages = [
    "index.html",
    "about.html",
    "article.html",
    "sosaspins.html",
    "challenge.html",
    "top100.html",
    "stats.html",
    "sotd.html",
    "studio.html"
  ];

  const aeroTokenVersions = new Set();
  for (const page of pages) {
    const html = readRepoFile(page);
    const tokenMatch = html.match(/aero-tokens\.css\?v=(\d{8}[a-z]?)/);
    assert.ok(tokenMatch, `${page} must load versioned aero-tokens.css?v=YYYYMMDD[a-z]`);
    aeroTokenVersions.add(tokenMatch[1]);
    assert.match(html, /data-nav-tooltip="Home"/, `${page} must have Home tooltip on header logo`);
    assert.match(html, /data-nav-tooltip="SosaSpins"/, `${page} must have SosaSpins tooltip on folder icon`);

    if (page !== "studio.html") {
      assert.match(html, /data-nav-tooltip="About"/, `${page} must have About tooltip on messenger icon`);
    }
    if (page !== "article.html") {
      assert.match(html, /id="adminTriggerBtn"[^>]*data-nav-tooltip="/, `${page} must have data-nav-tooltip on #adminTriggerBtn`);
    }
    if (page === "index.html") {
      assert.match(html, /id="studioQuickLink"[^>]*data-nav-tooltip="Writing Studio"/, "index.html must have tooltip on #studioQuickLink");
    }

    // Ensure no element has BOTH data-nav-tooltip and native title (avoids double tooltip popup)
    const doubleTooltipTags = html.match(/<[^>]*data-nav-tooltip="[^"]*"[^>]*\btitle="[^"]*"[^>]*>|<[^>]*\btitle="[^"]*"[^>]*data-nav-tooltip="[^"]*"[^>]*>/gi) || [];
    assert.deepEqual(doubleTooltipTags, [], `${page} must not mix title= and data-nav-tooltip= on the same tag`);
  }
  assert.equal(aeroTokenVersions.size, 1, `all pages must share the same aero-tokens.css?v= version, found: ${[...aeroTokenVersions].join(", ")}`);
});

test("JS modules update data-nav-tooltip instead of native title on dynamic header buttons", () => {
  const files = [
    "assets/js/main.js",
    "assets/js/studio.js",
    "assets/js/sosaspins.js",
    "assets/js/challenge.js",
    "assets/js/stats.js"
  ];
  for (const rel of files) {
    const src = readRepoFile(rel);
    assert.doesNotMatch(src, /adminTriggerBtn\.title\s*=/, `${rel} should update data-nav-tooltip instead of adminTriggerBtn.title`);
    assert.doesNotMatch(src, /studioQuickLink\.title\s*=/, `${rel} should update data-nav-tooltip instead of studioQuickLink.title`);
    assert.match(src, /data-nav-tooltip/, `${rel} must sync data-nav-tooltip on dynamic header buttons`);
  }
});
