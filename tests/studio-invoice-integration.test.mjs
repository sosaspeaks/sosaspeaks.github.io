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

test("studio.html loads JetBrains Mono, invoice CSS/JS, and hides admin invoice UI by default", () => {
  const html = readRepoFile("studio.html");
  assert.match(html, /JetBrains\+Mono/i, "studio.html must load JetBrains Mono");
  assert.match(html, /Plus\+Jakarta\+Sans/i, "studio.html must load Plus Jakarta Sans");
  assert.match(html, /assets\/css\/studio-invoice\.css/, "studio.html must link studio-invoice.css");
  assert.match(html, /assets\/js\/studio-invoice-core\.js/, "studio.html must load studio-invoice-core.js");
  assert.match(html, /assets\/js\/studio-invoice\.js/, "studio.html must load studio-invoice.js");

  assert.match(
    html,
    /<div[^>]*id="studioModeSwitcher"[^>]*style="[^"]*display:\s*none/i,
    "#studioModeSwitcher must be hidden by default before auth"
  );
  assert.match(
    html,
    /<main[^>]*id="invoiceWorkspace"[^>]*style="[^"]*display:\s*none/i,
    "#invoiceWorkspace must be hidden by default before auth"
  );
  assert.equal(
    (html.match(/id="invoiceWorkspace"/g) || []).length,
    1,
    "#invoiceWorkspace must appear exactly once in studio.html"
  );

  const lower = html.toLowerCase();
  assert.equal(lower.includes("jared"), false, "no private client name in studio.html");
  assert.equal(lower.includes("mbself"), false, "no private client domain in studio.html");
  assert.equal(lower.includes("byrachellauren"), false, "no private project domain in studio.html");
});

test("studio.js dispatches studio:auth-change and respects active invoices mode on auth unlock", () => {
  const studioJs = readRepoFile("assets/js/studio.js");
  assert.match(studioJs, /studio:auth-change/, "studio.js must emit studio:auth-change event");
  assert.match(studioJs, /__sosaStudioIsAdmin/, "studio.js must track window.__sosaStudioIsAdmin");
  assert.match(studioJs, /studio-mode-invoices/, "studio.js must respect studio-mode-invoices when showing workspace");
});

test("studio-invoice.js renders both logos, SBU branding, escaped inputs, and enforces admin gating", () => {
  const invJs = readRepoFile("assets/js/studio-invoice.js");
  assert.match(invJs, /assets\/images\/homepics\/Sosa-Icon-V3\.png/, "must render Sosa-Icon-V3.png");
  assert.match(
    invJs,
    /assets\/images\/homepics\/sosaspeaks-logo-3-dark\.png/,
    "must render pre-inverted high-DPI sosaspeaks-logo-3-dark.png (no CSS filter rasterization in PDF)"
  );
  assert.equal(
    fs.existsSync(path.join(repoRoot, "assets/images/homepics/sosaspeaks-logo-3-dark.png")),
    true,
    "sosaspeaks-logo-3-dark.png asset must exist"
  );
  assert.match(invJs, /An SBU of SosaSpeaks/, "must show SBU of SosaSpeaks branding");
  assert.match(invJs, /sosaspeaks\.org/, "must display sosaspeaks.org");
  assert.match(invJs, /studio:auth-change/, "must react to studio:auth-change");
  assert.match(invJs, /escapeInvoiceHtml/, "must escape user inputs in invoice sheet");
  assert.match(invJs, /beforeprint/, "must swap document.title on beforeprint");
  assert.match(invJs, /afterprint/, "must restore document.title on afterprint");

  const lower = invJs.toLowerCase();
  assert.equal(lower.includes("jared"), false, "no private client name in studio-invoice.js");
  assert.equal(lower.includes("mbself"), false, "no private client domain in studio-invoice.js");
  assert.equal(lower.includes("byrachellauren"), false, "no private project domain in studio-invoice.js");
});

test("studio-invoice.css enforces US Letter print rules, dark-mode isolation, and balanced braces", () => {
  const css = readRepoFile("assets/css/studio-invoice.css");
  assert.match(css, /@page\s*\{[^}]*size:\s*letter\s+portrait;[^}]*margin:\s*0\.5in;/s);
  assert.match(css, /print-color-adjust:\s*exact/);
  assert.match(css, /-webkit-print-color-adjust:\s*exact/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
  assert.match(css, /Plus Jakarta Sans/);
  assert.match(css, /JetBrains Mono/);
  assert.match(css, /body\.studio-body\.studio-mode-invoices\.dark-mode/);
  assert.doesNotMatch(
    css,
    /\.inv-logo-wordmark\s*\{[^}]*filter\s*:/,
    ".inv-logo-wordmark must not use CSS filter (causes blurry low-DPI rasterization in Chrome PDF)"
  );

  const openBraces = (css.match(/\{/g) || []).length;
  const closeBraces = (css.match(/\}/g) || []).length;
  assert.equal(openBraces, closeBraces, "CSS braces must be balanced");
});

test("review fixes: #studioModeSwitcher uses studio-view-capsule, Ctrl+S is isolated, print title is idempotent, and Reset All confirms", () => {
  const html = readRepoFile("studio.html");
  const studioJs = readRepoFile("assets/js/studio.js");
  const invJs = readRepoFile("assets/js/studio-invoice.js");

  // Finding #1: #studioModeSwitcher must carry studio-view-capsule for Aero glass styling & glider positioning
  assert.match(
    html,
    /id="studioModeSwitcher"[^>]*class="[^"]*\bstudio-view-capsule\b[^"]*"/,
    "#studioModeSwitcher must include studio-view-capsule class"
  );
  assert.match(
    invJs,
    /dispatchEvent\(new Event\("resize"\)\)/,
    "studio-invoice.js must trigger resize when revealing #studioModeSwitcher so aero-capsules.js measures glider width"
  );

  // Finding #2: studio.js Ctrl+S must not fire when in Invoices mode
  assert.match(
    studioJs,
    /!document\.body\.classList\.contains\("studio-mode-invoices"\)[\s\S]{0,120}key\.toLowerCase\(\)\s*===\s*"s"/,
    "studio.js Ctrl+S handler must ignore Invoices mode"
  );

  // Finding #3: applyPrintTitle must capture savedOriginalTitle only once and restorePrintTitle must reset to null
  assert.match(
    invJs,
    /let savedOriginalTitle\s*=\s*null;/,
    "savedOriginalTitle must initialize to null"
  );
  assert.match(
    invJs,
    /if\s*\(savedOriginalTitle\s*===\s*null\)\s*\{?\s*savedOriginalTitle\s*=\s*document\.title;/,
    "applyPrintTitle must not overwrite savedOriginalTitle on double-call"
  );
  assert.match(
    invJs,
    /savedOriginalTitle\s*=\s*null;/,
    "restorePrintTitle must reset savedOriginalTitle to null"
  );

  // Finding #4: Reset All must confirm before erasing saved payment handles
  assert.match(
    invJs,
    /invResetAllBtn[\s\S]{0,220}window\.confirm\(/,
    "Reset All button must confirm before wiping saved payment handles"
  );
});

test("03 Post-Launch Care renders crisp SVG checkboxes, complimentary $0 item badge, and enlarged wordmark", () => {
  const html = readRepoFile("studio.html");
  const css = readRepoFile("assets/css/studio-invoice.css");
  const invJs = readRepoFile("assets/js/studio-invoice.js");

  assert.match(html, /id="invMaintSelectedOption"/, "studio.html must provide pre-selection control for 03 checkboxes");
  assert.match(invJs, /inv-maint-checklist/, "studio-invoice.js must render 03 maintenance checklist");
  assert.match(invJs, /inv-maint-checkbox/, "studio-invoice.js must render crisp square checkboxes for 03");
  assert.match(invJs, /inv-maint-checkbox-svg/, "03 checkboxes must use crisp inline SVG so they render reliably in all browsers and PDFs");
  assert.match(invJs, /data-maint-choice=/, "03 preview rows must support direct click toggling");
  assert.match(invJs, /is-free-line/, "complimentary $0.00 line items must render with complimentary styling");
  assert.match(invJs, /INCLUDED/, "complimentary $0.00 line items must render INCLUDED badge");
  assert.match(css, /\.inv-maint-checkbox/, "studio-invoice.css must style 03 checkboxes");
  assert.match(css, /\.inv-free-badge/, "studio-invoice.css must style INCLUDED badge for free items");

  const wordmarkMatch = css.match(/\.inv-logo-wordmark\s*\{[^}]*height:\s*(\d+)px/);
  assert.ok(wordmarkMatch, "studio-invoice.css must define .inv-logo-wordmark pixel height");
  assert.ok(Number(wordmarkMatch[1]) >= 28, `expected .inv-logo-wordmark height >= 28px, got ${wordmarkMatch[1]}px`);
});

test("one-page print fit applies auto-zoom guard in CSS and measures natural content height in JS", () => {
  const css = readRepoFile("assets/css/studio-invoice.css");
  const invJs = readRepoFile("assets/js/studio-invoice.js");

  assert.match(css, /zoom:\s*var\(--inv-print-zoom,\s*1\)/, "print CSS must apply --inv-print-zoom guard");
  assert.match(css, /#invoiceSheet\.is-print-scaled/, "print CSS must drop min-height when auto-scaled");
  assert.match(invJs, /computePrintFitScale/, "studio-invoice.js must compute 1-page print fit scale");
  assert.match(invJs, /--inv-print-zoom/, "studio-invoice.js must set --inv-print-zoom CSS variable");
});

test("scoped invoice role gates Writing Studio and other portals while keeping personal emails out of source", () => {
  const sosaAuthJs = readRepoFile("assets/js/sosa-auth.js");
  const studioJs = readRepoFile("assets/js/studio.js");
  const invJs = readRepoFile("assets/js/studio-invoice.js");
  const mainJs = readRepoFile("assets/js/main.js");
  const spinsJs = readRepoFile("assets/js/sosaspins.js");
  const challengeJs = readRepoFile("assets/js/challenge.js");
  const sotdJs = readRepoFile("assets/js/sotd.js");
  const statsJs = readRepoFile("assets/js/stats.js");
  const readerJs = readRepoFile("assets/js/article-reader.js");
  const studioHtml = readRepoFile("studio.html");

  assert.match(sosaAuthJs, /window\.sosaGetSessionRole\s*=/);
  assert.match(sosaAuthJs, /window\.sosaIsInvoiceOnlySession\s*=/);
  assert.match(sosaAuthJs, /window\.sosaIsFullAdminSession\s*=/);

  assert.match(studioJs, /isInvoiceOnly/, "studio.js must detect invoice-only sessions");
  assert.match(studioJs, /if\s*\(!isSignedIn\s*\|\|\s*!sb\)/, "handleSignOutRequest must allow invoice-only users to sign out");
  assert.match(invJs, /isInvoiceOnly/, "studio-invoice.js must lock invoice-only users to Invoice Studio");
  assert.match(invJs, /canUseInvoices/, "studio-invoice.js must gate on canUseInvoices");

  assert.match(mainJs, /sosaIsInvoiceOnlySession/);
  assert.match(spinsJs, /sosaIsFullAdminSession/);
  assert.match(challengeJs, /sosaIsFullAdminSession/);
  assert.match(sotdJs, /sosaIsFullAdminSession/);
  assert.match(statsJs, /sosaIsFullAdminSession/);
  assert.match(readerJs, /sosaIsFullAdminSession/);

  for (const [name, content] of [
    ["studio.html", studioHtml],
    ["studio.js", studioJs],
    ["studio-invoice.js", invJs],
    ["sosa-auth.js", sosaAuthJs],
    ["main.js", mainJs]
  ]) {
    assert.equal(
      content.toLowerCase().includes("gillianasosa08"),
      false,
      `personal email must not be hardcoded in ${name}`
    );
  }
});
