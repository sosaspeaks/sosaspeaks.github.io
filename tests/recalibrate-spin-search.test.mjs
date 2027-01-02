import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("#111: challenge.html adds Recalibrate historical spins autofill search UI", () => {
  const html = read("challenge.html");
  assert.match(html, /id="recalSpinSearchInput"/);
  assert.match(html, /id="recalSpinSearchResults"/);
  assert.match(html, /id="recalSpinSearchStatus"/);
  assert.match(html, /challenge\.css\?v=\d{8}[a-z]?/);
  assert.match(html, /challenge\.js\?v=\d{8}[a-z]?/);
});

test("#111: challenge.js queries Supabase spins server-side with ilike, limit(25), debounce, and autofills metadata", () => {
  const js = read("assets/js/challenge.js");
  assert.match(js, /HISTORICAL_SPIN_SEARCH_LIMIT\s*=\s*25/);
  assert.match(js, /\.from\("spins"\)\s*\.select\(HISTORICAL_SPIN_SEARCH_COLS\)\s*\.or\(`title\.ilike\.\$\{pattern\},artist\.ilike\.\$\{pattern\}`\)/);
  assert.match(js, /\.limit\(HISTORICAL_SPIN_SEARCH_LIMIT\)/);
  assert.match(js, /function sanitizePostgrestIlikeTerm/);
  assert.match(js, /function autofillAddModalFromSpin/);
  assert.match(js, /data-pull-mode="spins"/);
  assert.match(js, /executeAddHistoricalSpinToMonthRecalibrate/);
  assert.match(js, /recal-spin-rating-chip/);
  assert.match(js, /recal-spin-date-chip/);
  assert.match(js, /260\);/);
});

test("#111: sql/021_spins_search_trgm_indexes.sql creates pg_trgm GIN indexes on spins.title and spins.artist", () => {
  const sql = read("sql/021_spins_search_trgm_indexes.sql");
  assert.match(sql, /CREATE EXTENSION IF NOT EXISTS pg_trgm/i);
  assert.match(sql, /idx_spins_title_trgm[\s\S]*ON public\.spins USING gin \(title gin_trgm_ops\)/i);
  assert.match(sql, /idx_spins_artist_trgm[\s\S]*ON public\.spins USING gin \(artist gin_trgm_ops\)/i);
});

test("Recalibrate reasons use canonical buckets (Hazy, Longevity, Fresh Ears, Deep Dive, On the Cusp) with custom Aero dropdown and legacy migration", () => {
  const html = read("challenge.html");
  const js = read("assets/js/challenge.js");
  const sql = read("sql/022_migrate_recalibrate_reasons.sql");

  for (const label of ["Hazy", "Longevity", "Fresh Ears", "Deep Dive"]) {
    assert.match(html, new RegExp(`data-reason="${label}"`));
    assert.match(js, new RegExp(`value:\\s*"${label}"`));
  }
  assert.match(html, /id="addRelistenReasonDropdown"/);
  assert.match(html, /id="addRelistenReason"\s+value="Hazy"/);
  assert.doesNotMatch(html, /data-reason="Memory Fog"/);
  assert.doesNotMatch(html, /data-reason="Discography Run"/);
  assert.match(js, /"memory fog":\s*"Hazy"/);
  assert.match(js, /"time capsule":\s*"Longevity"/);
  assert.match(js, /"second chance":\s*"Fresh Ears"/);
  assert.match(js, /"tunnel vision":\s*"Deep Dive"/);
  assert.match(sql, /WHEN 'memory fog'\s+THEN 'Hazy'/);
  assert.match(sql, /WHEN 'time capsule'\s+THEN 'Longevity'/);
});
