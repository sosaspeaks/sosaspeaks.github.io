import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const rendererSource = read("assets/js/article-export.js");

function createHarness() {
  const ops = { drawImage: [], fillText: [], images: [] };
  const fontStack = [];
  const gradient = () => ({ addColorStop() {} });
  const ctx = {
    font: "400 16px serif",
    textAlign: "left",
    textBaseline: "top",
    save() {
      fontStack.push({ font: this.font, textAlign: this.textAlign, textBaseline: this.textBaseline });
    },
    restore() {
      const state = fontStack.pop();
      if (state) Object.assign(this, state);
    },
    setTransform() {},
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    closePath() {},
    rect() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    drawImage(...args) { ops.drawImage.push(args); },
    fillText(text, x, y) {
      ops.fillText.push({ text: String(text), x, y, font: this.font, baseline: this.textBaseline });
    },
    measureText(text) {
      const size = Number(this.font.match(/(\d+(?:\.\d+)?)px/)?.[1] || 16);
      return { width: String(text).length * size * 0.48 };
    }
  };
  const canvas = {
    width: 0,
    height: 0,
    dataset: {},
    getContext: () => ctx
  };
  class FakeImage {
    constructor() {
      this.naturalWidth = 1100;
      this.naturalHeight = 733;
      this.onload = null;
      this.onerror = null;
    }
    set src(value) {
      this._src = value;
      ops.images.push(value);
      queueMicrotask(() => this.onload && this.onload());
    }
    get src() { return this._src; }
  }
  const window = { location: { hostname: "localhost", protocol: "http:" } };
  const sandbox = {
    window,
    document: { fonts: { load: () => Promise.resolve() } },
    Image: FakeImage,
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask
  };
  vm.runInNewContext(rendererSource, sandbox, { filename: "article-export.js" });
  return { canvas, ops, exporter: window.SosaArticleExport };
}

const article = {
  title: "What the Mirror Kept",
  post_type: "poetry",
  categories: ["Poetry"],
  authors: [{ name: "Sosa" }],
  published_at: "2027-01-01",
  hero_image: "/hero.jpg"
};
const excerpt = [
  "You held the mirror to the window",
  "and let the morning choose a side.",
  "Between the face you keep",
  "and the one you give away,",
  "a room unlocked itself."
].join("\n");

async function render(style, options = {}) {
  const harness = createHarness();
  await harness.exporter.renderArticleCard(harness.canvas, { ...article, ...(options.article || {}) }, {
    format: "story",
    layout: "poetry",
    poetryHeroStyle: style,
    theme: "chapbook",
    excerpt,
    useHeroTint: false,
    showMeta: true,
    ...options
  });
  return harness;
}

test("Poetry hero styles preload and draw exactly one hero at 1080 × 1920", async () => {
  for (const style of ["plate", "split", "immersion"]) {
    const { canvas, ops } = await render(style);
    assert.equal(canvas.width, 1080, style);
    assert.equal(canvas.height, 1920, style);
    assert.equal(ops.images.length, 1, `${style} must preload the Poetry hero`);
    assert.equal(ops.drawImage.length, 1, `${style} must draw the Poetry hero once`);
    for (const line of excerpt.split("\n")) {
      assert.ok(ops.fillText.some((op) => op.text === line), `${style} omitted stanza line: ${line}`);
    }
    const continuation = ops.fillText.find((op) => op.text === "CONTINUE READING AT SOSASPEAKS.ORG");
    assert.ok(continuation, `${style} omitted its continuation cue`);
    assert.ok(continuation.y <= 770, `${style} continuation cue entered the footer zone`);
  }
});

test("Poetry hero styles retain their distinct photo geometry", async () => {
  const plate = await render("plate");
  const split = await render("split");
  const immersion = await render("immersion");
  assert.equal(plate.ops.drawImage[0][1], 38, "Plate uses the inset content edge");
  assert.ok(split.ops.drawImage[0][4] > 200 && split.ops.drawImage[0][4] < 960, "Split uses a partial-height photo");
  assert.equal(immersion.ops.drawImage[0][4], 960, "Full-bleed covers the Story height");
});

test("Poetry hero styles render across every theme and aspect format", async () => {
  const expected = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080] };
  for (const format of Object.keys(expected)) {
    for (const theme of ["editorial", "aero", "chapbook", "obsidian", "terminal"]) {
      for (const style of ["plate", "split", "immersion"]) {
        const { canvas, ops } = await render(style, { format, theme });
        assert.deepEqual([canvas.width, canvas.height], expected[format], `${format}/${theme}/${style}`);
        assert.equal(ops.drawImage.length, 1, `${format}/${theme}/${style} hero`);
      }
    }
  }
});

test("Poetry without a hero keeps the no-image fallback and performs no image load", async () => {
  const { ops } = await render("split", { article: { hero_image: "" }, excerpt: "" });
  assert.equal(ops.images.length, 0);
  assert.equal(ops.drawImage.length, 0);
  assert.ok(ops.fillText.some((op) => op.text.startsWith("Add a stanza excerpt")));
});

test("Studio exposes the Poetry-only style selector and forwards its state", () => {
  const html = read("studio.html");
  const js = read("assets/js/studio.js");
  assert.match(html, /id="aePoetryHeroGroup"/);
  for (const style of ["plate", "split", "immersion"]) {
    assert.match(html, new RegExp(`data-ae-poetry-hero="${style}"`));
  }
  assert.match(js, /aePoetryHeroGroup\.style\.display = aeState\.layout === "poetry" \? "" : "none"/);
  assert.match(js, /poetryHeroStyle: aeState\.poetryHeroStyle/);
  assert.match(js, /data-ae-poetry-hero/);
});

test("Studio and lazy article renderer cache-busters are synchronized", () => {
  const html = read("studio.html");
  const js = read("assets/js/studio.js");
  const studioVersion = html.match(/assets\/js\/studio\.js\?v=([^\"]+)/)?.[1];
  const exporterVersion = js.match(/assets\/js\/article-export\.js\?v=([^\"]+)/)?.[1];
  assert.ok(studioVersion);
  assert.ok(exporterVersion);
  assert.equal(exporterVersion, studioVersion);
});
