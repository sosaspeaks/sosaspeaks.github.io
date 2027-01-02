import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const js = read("assets/js/sosaspins.js");
const css = read("assets/css/sosaspins.css");
const spinsHtml = read("sosaspins.html");
const top100Html = read("top100.html");

test("Music Video rows get the widescreen matte and separate taxonomy row only for Music Videos", () => {
  assert.match(js, /const isMusicVideoSpin = displayType === "Music Video";/);
  assert.match(js, /const coverWrapStyle = isMusicVideoSpin \? ` style="--spin-cover:/);
  assert.match(js, /<div class="spin-cover-wrap"\$\{coverWrapStyle\}>/);
  assert.match(js, /\$\{isMusicVideoSpin \? "" : taxonomyContextHtml\}/);
  assert.match(js, /\$\{isMusicVideoSpin && taxonomyContextHtml \? `<div class="spin-taxonomy-row">\$\{taxonomyContextHtml\}<\/div>` : ""\}/);
});

test("Music Video Concept A cover geometry is 164 × 92 desktop and responsive 16:9 below", () => {
  const section = css.slice(css.indexOf("Music Video Spins — Concept A"));
  assert.match(section, /width: 164px !important;\s*height: 92px !important;/);
  assert.match(section, /object-fit: contain !important;/);
  assert.match(section, /background-image: var\(--spin-cover\);/);
  assert.match(section, /\.spin-cover-reflection \{\s*display: none !important;/);
  assert.match(section, /grid-template-columns: 124px minmax\(0, 1fr\) !important;/);
  assert.match(section, /width: 124px !important;\s*height: 70px !important;/);
  assert.match(section, /width: 108px !important;\s*height: 61px !important;/);
  assert.match(section, /body\.dark-mode \.timeline-row\[data-type="Music Video"\] \.spin-cover-wrap/);
});

test("SosaSpins CSS and JS cache-busters are identical across both consumers", () => {
  for (const html of [spinsHtml, top100Html]) {
    assert.match(html, /assets\/css\/sosaspins\.css\?v=20270102a/);
    assert.match(html, /assets\/js\/sosaspins\.js\?v=20270102a/);
  }
});
