import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("#100: sotd.js removes legacy iTunes fetches (RYM + R2 workflow)", () => {
  const sotd = read("assets/js/sotd.js");
  assert.doesNotMatch(sotd, /itunes\.apple\.com/i);
});

test("#100: challenge-export.js uses browser HTTP cache (cache: 'default') instead of 'no-cache'", () => {
  const exp = read("assets/js/challenge-export.js");
  assert.match(exp, /fetch\(url,\s*\{\s*mode:\s*"cors",\s*cache:\s*"default"\s*\}\)/);
  assert.doesNotMatch(exp, /cache:\s*"no-cache"/);
});

test("#100: R2 crossorigin='anonymous' is enabled on R2-CORS production origins and omitted on localhost/Live Server", () => {
  const sharedCode = read("assets/js/sosa-shared.js");
  const r2Url = "https://assets.sosaspeaks.org/covers/test.jpg";

  // Local VS Code Live Server must NOT emit crossorigin="anonymous" (R2 omits ACAO for 127.0.0.1/localhost)
  for (const localOrigin of ["http://127.0.0.1:5500", "http://localhost:5500"]) {
    const sbLocal = { window: { location: { origin: localOrigin } } };
    vm.runInNewContext(sharedCode, sbLocal);
    assert.equal(sbLocal.window.SosaShared.r2CrossOriginAttr(r2Url), "", `must omit crossorigin on ${localOrigin}`);
  }

  // Production origins receive anonymous CORS to share the single HTTP cache bucket with canvas samplers
  for (const prodOrigin of ["https://sosaspeaks.org", "https://sosaspeaks.github.io"]) {
    const sbProd = { window: { location: { origin: prodOrigin } } };
    vm.runInNewContext(sharedCode, sbProd);
    assert.equal(
      sbProd.window.SosaShared.r2CrossOriginAttr(r2Url),
      ' crossorigin="anonymous"',
      `must emit crossorigin on ${prodOrigin}`
    );
    assert.equal(
      sbProd.window.SosaShared.r2CrossOriginAttr("https://external.example.com/img.jpg"),
      "",
      "must never add crossorigin to third-party non-R2 hosts"
    );
  }

  for (const rel of [
    "assets/js/article-reader.js",
    "assets/js/sosa-study.js",
    "assets/js/sotd.js",
    "assets/js/challenge.js"
  ]) {
    const src = read(rel);
    assert.match(src, /r2CrossOriginAttr|isCorsOrigin|isR2CorsAllowed/, `${rel} should gate R2 anonymous CORS by origin`);
  }
});

test("#99: R2 Worker allows article-images and Studio uploads to upload.sosaspeaks.org/upload", () => {
  const worker = read("workers/r2-uploader/worker.js");
  assert.match(worker, /ALLOWED_FOLDERS\s*=\s*new Set\([^)]*"covers"[^)]*"article-images"/);

  const studio = read("assets/js/studio.js");
  assert.match(studio, /https:\/\/upload\.sosaspeaks\.org\/upload/);
  assert.match(studio, /form\.append\("folder",\s*STORAGE_BUCKET\)/);
  assert.doesNotMatch(studio, /cacheControl:\s*"3600"/);
});

test("#99: SosaShared.normalizeLegacyStorageUrl rewrites covers, artists, and article-images and excludes supabase.co/storage from isHostedAssetUrl", () => {
  const sharedCode = read("assets/js/sosa-shared.js");
  const sandbox = { window: {} };
  vm.runInNewContext(sharedCode, sandbox);
  const { isHostedAssetUrl, normalizeLegacyStorageUrl } = sandbox.window.SosaShared;

  const base = "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
  assert.equal(
    normalizeLegacyStorageUrl(`${base}covers/a.jpg`),
    "https://assets.sosaspeaks.org/covers/a.jpg"
  );
  assert.equal(
    normalizeLegacyStorageUrl(`${base}artists/b.png`),
    "https://assets.sosaspeaks.org/artists/b.png"
  );
  assert.equal(
    normalizeLegacyStorageUrl(`${base}article-images/slug/c.webp`),
    "https://assets.sosaspeaks.org/article-images/slug/c.webp"
  );
  assert.equal(isHostedAssetUrl("https://assets.sosaspeaks.org/covers/a.jpg"), true);
  assert.equal(isHostedAssetUrl(`${base}covers/a.jpg`), false);
});

test("#99: experimentalrap.html no longer hardcodes supabase.co/storage URLs and migration 020 exists", () => {
  const expRap = read("articles/sosa-study/experimentalrap.html");
  assert.doesNotMatch(expRap, /supabase\.co\/storage/);
  assert.match(expRap, /https:\/\/assets\.sosaspeaks\.org\/covers\/jpegmafia_experimental_rap_1791250445955\.jpg/);

  const sql020 = read("sql/020_migrate_article_images_to_r2.sql");
  assert.match(sql020, /UPDATE public\.articles[\s\S]*hero_image_url/);
  assert.match(sql020, /UPDATE public\.articles[\s\S]*body_html/);
  assert.match(sql020, /UPDATE public\.song_of_the_day/);

  const dlScript = read("scripts/download_supabase_storage.mjs");
  assert.match(dlScript, /"article-images"/);
});

test("#98: stats.js, challenge.js, sosa-study.js, and studio.js eliminate select('*') / heavy column egress", () => {
  const stats = read("assets/js/stats.js");
  assert.match(stats, /STATS_SPIN_COLS/);
  assert.match(stats, /STATS_BACKLOG_COLS/);
  assert.doesNotMatch(stats, /\.from\("spins"\)\s*\.select\("\*"\)/);
  assert.doesNotMatch(stats, /\.from\("challenge_backlog"\)\s*\.select\("\*"\)/);

  const challenge = read("assets/js/challenge.js");
  assert.match(challenge, /CHALLENGE_BACKLOG_COLS/);
  assert.match(challenge, /async function hydrateReleaseRichFields/);
  const spinColsMatch = challenge.match(/const CHALLENGE_SPIN_COLS\s*=\s*"([^"]+)"/);
  assert.ok(spinColsMatch, "CHALLENGE_SPIN_COLS should be declared");
  assert.doesNotMatch(spinColsMatch[1], /\bmemo\b|\btrack_ratings\b/);

  const study = read("assets/js/sosa-study.js");
  assert.match(study, /STUDY_SPIN_COLS/);
  assert.doesNotMatch(study, /\.from\("spins"\)\.select\("\*"\)/);

  const studio = read("assets/js/studio.js");
  assert.match(studio, /STUDIO_SAVE_RETURN_COLS/);
  assert.doesNotMatch(studio, /\.update\(payload\)\s*\.eq\("id",\s*targetIdAtStart\)\s*\.select\(\)/);

  const sql019 = read("sql/019_perf_egress_indexes_and_excerpts.sql");
  assert.match(sql019, /pg_trgm/);
  assert.match(sql019, /idx_spins_review_url_trgm/);
  assert.match(sql019, /ADD COLUMN IF NOT EXISTS excerpt TEXT/);
});

test("#98: sotd.js defers 500-row spins lookup behind admin modal and updates local state in-place", () => {
  const sotd = read("assets/js/sotd.js");
  assert.match(sotd, /async function ensureAdminSpinsLoaded/);
  assert.match(sotd, /if \(!isAdmin\) return spinsList;/);
  const loadDataBlock = sotd.slice(sotd.indexOf("async function loadData()"), sotd.indexOf("isDataLoaded = true;"));
  assert.doesNotMatch(loadDataBlock, /\.from\("spins"\)/, "loadData() must not eagerly fetch spins");
});

test("#98: sosaspins.js cuts /top100 boot egress, avoids articles.body_html, and lazy-loads comments", () => {
  const ss = read("assets/js/sosaspins.js");
  assert.match(ss, /const isTop100Dedicated = !!document\.getElementById\("top100DedicatedPage"\)/);
  assert.match(ss, /async function ensureTop100SpinsLoaded/);
  assert.match(ss, /async function loadCommentsForSpin/);
  const prefetchBlock = ss.slice(
    ss.indexOf("async function prefetchReviewPreviews"),
    ss.indexOf("function renderFullReviewPreviewHtml")
  );
  const primaryBootQuery = prefetchBlock.includes("slugsNeedingCleanExcerpt")
    ? prefetchBlock.slice(0, prefetchBlock.indexOf("if (slugsNeedingCleanExcerpt.length > 0)"))
    : prefetchBlock;
  assert.doesNotMatch(
    primaryBootQuery,
    /\.select\([^)]*body_html/,
    "prefetchReviewPreviews primary query must never select articles.body_html on feed boot"
  );
});

test("#101: dead jQuery & html-to-image removed, lazy loading added, and local images/icons optimized with zero broken refs", () => {
  for (const page of ["about.html", "article.html", "sosaspins.html", "top100.html"]) {
    assert.doesNotMatch(read(page), /code\.jquery\.com\/jquery/, `${page} must not load jQuery`);
  }
  assert.doesNotMatch(read("sosaspins.html"), /html-to-image/, "sosaspins.html must not load unused html-to-image");
  assert.match(read("assets/js/sosaspins.js"), /top100-export\.js/, "sosaspins.js lazy-loads top100-export.js on Top 100 PNG export");

  const aboutHtml = read("about.html");
  const mediaImgs = aboutHtml.match(/<img[^>]*about-media-img[^>]*>/g) || [];
  assert.equal(mediaImgs.length, 24, "about.html should have 24 shelf cover images");
  for (const tag of mediaImgs) {
    assert.match(tag, /loading="lazy"/, `missing loading="lazy" on ${tag}`);
    assert.match(tag, /decoding="async"/, `missing decoding="async" on ${tag}`);
  }

  const indexHtml = read("index.html");
  const fallbackImgs = indexHtml.match(/<img[^>]*class="post-img"[^>]*>/g) || [];
  assert.equal(fallbackImgs.length, 12, "index.html should have 12 fallback post-img tags");
  for (const tag of fallbackImgs.slice(3)) {
    assert.match(tag, /loading="lazy"/, `fallback card 4-12 missing loading="lazy": ${tag}`);
  }

  // Orphans deleted
  for (const orphan of [
    "assets/images/homepics/home24.png",
    "assets/images/homepics/home2.png",
    "assets/images/authors/sosaicon1.png",
    "assets/images/authors/sosaicon1.jpg",
    "assets/images/articles/022924-whistleblowers/snowden.jpeg",
    "assets/images/homepics/homeheader4.png"
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, orphan)), false, `${orphan} should be removed`);
  }

  // Optimized assets exist & meet tight size budgets
  assert.ok(fs.statSync(path.join(ROOT, "assets/images/homepics/homeheader4.webp")).size <= 180 * 1024);
  assert.ok(fs.statSync(path.join(ROOT, "assets/images/featured/preface-1.png")).size <= 220 * 1024);
  assert.ok(fs.statSync(path.join(ROOT, "assets/images/featured/intervention1.jpg")).size <= 130 * 1024);
  assert.ok(fs.statSync(path.join(ROOT, "assets/images/featured/brain-in-a-vat.jpeg")).size <= 120 * 1024);
  assert.ok(fs.statSync(path.join(ROOT, "assets/icons/aero/pause.png")).size <= 10 * 1024);
  assert.ok(fs.statSync(path.join(ROOT, "assets/images/homepics/Folder203.png")).size <= 10 * 1024);
});
