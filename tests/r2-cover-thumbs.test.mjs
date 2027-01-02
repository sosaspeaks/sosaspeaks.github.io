import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function loadSosaShared(origin = "https://sosaspeaks.org") {
  const ctx = {
    window: { location: { origin } },
    document: {},
    URL,
    console
  };
  ctx.window = ctx;
  ctx.location = { origin };
  vm.runInNewContext(read("assets/js/sosa-shared.js"), ctx);
  return ctx.SosaShared;
}

test("getCoverThumbUrl maps static R2 covers to covers/thumbs/<stem>.webp and preserves GIFs/artists/non-R2", () => {
  const shared = loadSosaShared();
  assert.equal(
    shared.getCoverThumbUrl("https://assets.sosaspeaks.org/covers/chief_keef_almighty_so.jpg"),
    "https://assets.sosaspeaks.org/covers/thumbs/chief_keef_almighty_so.webp"
  );
  assert.equal(
    shared.getCoverThumbUrl("https://assets.sosaspeaks.org/covers/the_black_parade_1234.png"),
    "https://assets.sosaspeaks.org/covers/thumbs/the_black_parade_1234.webp"
  );
  // Legacy Supabase storage cover URLs normalize first, then map to thumb
  assert.equal(
    shared.getCoverThumbUrl("https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/covers/test_album.jpg"),
    "https://assets.sosaspeaks.org/covers/thumbs/test_album.webp"
  );
  // Animated GIF covers MUST stay untouched
  assert.equal(
    shared.getCoverThumbUrl("https://assets.sosaspeaks.org/covers/leroy_dariacore_2.gif"),
    "https://assets.sosaspeaks.org/covers/leroy_dariacore_2.gif"
  );
  // Already-thumb, artist portraits, and local placeholders pass through untouched
  assert.equal(
    shared.getCoverThumbUrl("https://assets.sosaspeaks.org/covers/thumbs/already.webp"),
    "https://assets.sosaspeaks.org/covers/thumbs/already.webp"
  );
  assert.equal(
    shared.getCoverThumbUrl("https://assets.sosaspeaks.org/artists/chief_keef.jpg"),
    "https://assets.sosaspeaks.org/artists/chief_keef.jpg"
  );
  assert.equal(
    shared.getCoverThumbUrl("assets/images/spins/placeholder.png"),
    "assets/images/spins/placeholder.png"
  );
});

test("handleCoverImgError falls back from thumb to data-full-src, then to placeholder", () => {
  const shared = loadSosaShared();
  const attrs = new Map([["data-full-src", "https://assets.sosaspeaks.org/covers/full.jpg"]]);
  const classes = new Set();
  const img = {
    src: "https://assets.sosaspeaks.org/covers/thumbs/full.webp",
    onerror: () => {},
    getAttribute: (k) => attrs.get(k) ?? null,
    removeAttribute: (k) => attrs.delete(k),
    classList: { add: (c) => classes.add(c) }
  };

  // First error (e.g. missing thumb 404) -> falls back to full original
  shared.handleCoverImgError(img);
  assert.equal(img.src, "https://assets.sosaspeaks.org/covers/full.jpg");
  assert.equal(attrs.has("data-full-src"), false);
  assert.notEqual(img.onerror, null);

  // Second error (original also fails) -> falls back to placeholder and detaches onerror
  shared.handleCoverImgError(img);
  assert.equal(img.src, "assets/images/spins/placeholder.png");
  assert.equal(img.onerror, null);
  assert.equal(classes.has("is-loaded"), true);
});

test("R2 Worker supports covers/thumbs allowlist, dual multipart thumb upload, and preserves GIFs", () => {
  const worker = read("workers/r2-uploader/worker.js");
  assert.match(worker, /ALLOWED_FOLDERS\s*=\s*new Set\([^)]*"covers\/thumbs"/);
  assert.match(worker, /form\.get\("thumb"\)/);
  assert.match(worker, /verifiedMime !== "image\/gif" && thumbBytes/);
  assert.match(worker, /covers\/thumbs\/\$\{finalStem\}\.webp/);
  assert.match(worker, /Direct covers\/thumbs uploads must be WebP/);
});

test("Portal grids wire getCoverThumbUrl with data-full-src fallback while keeping Podium #1-3 full-res", () => {
  const sosaspins = read("assets/js/sosaspins.js");
  const challenge = read("assets/js/challenge.js");
  const sotd = read("assets/js/sotd.js");

  assert.match(sosaspins, /const getCoverThumbUrl = SOSA_SHARED\.getCoverThumbUrl/);
  assert.match(sosaspins, /podium-cover-img" fetchpriority="high"/);
  assert.match(sosaspins, /data-src="\$\{thumbCoverSrc\}" data-full-src="\$\{coverSrc\}"/);
  assert.match(challenge, /getCoverThumbUrl\(coverSrc\).*data-full-src/s);
  assert.match(sotd, /sotd-wall-art.*sosaCoverFallback/s);
});
