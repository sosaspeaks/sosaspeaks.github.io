import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const Core = require(path.join(ROOT, "assets/js/crates-core.js"));
const CleanUrls = require(path.join(ROOT, "assets/js/clean-urls.js"));
const DataCache = require(path.join(ROOT, "assets/js/sosa-data-cache.js"));

test("RYM_PARENT_CRATES separates requested primary lineages without duplicates", () => {
  const ids = Core.RYM_PARENT_CRATES.map((c) => c.id);
  const required = [
    "Punk", "Post-Punk", "Hardcore", "R&B", "Soul", "Funk",
    "Hip Hop", "Electronic", "Dance", "Pop", "Rock",
    "Ambient", "Experimental", "Industrial", "Noise",
    "Psychedelia", "Folk", "Singer-Songwriter", "Jazz",
    "Metal", "Blues", "Classical", "Country", "New Age", "Reggae / Dub"
  ];
  for (const name of required) {
    assert.ok(ids.includes(name), `Missing required RYM parent crate: ${name}`);
  }
  assert.equal(new Set(ids).size, ids.length, "Parent crate IDs must be unique");
});

test("SEEDED_GENRES_BY_PARENT has zero duplicate subgenres across parent crates", () => {
  const seen = new Map();
  for (const [parent, genres] of Object.entries(Core.SEEDED_GENRES_BY_PARENT)) {
    for (const g of genres) {
      const k = Core.normalizeGenreKey(g);
      assert.ok(!seen.has(k), `Duplicate genre "${g}" in both ${seen.get(k)} and ${parent}`);
      seen.set(k, parent);
    }
  }
  assert.ok(seen.size >= 578, `Expected >= 578 seeded SosaSpins genres, got ${seen.size}`);
});

test("resolveSingleParentCrates maps subgenres cleanly and respects remote DB overrides", () => {
  const customMap = Core.buildGenreParentMap([
    { genre: "Post-Hardcore", parent_crate: "Punk" },
    { genre: "Hyper-Salsa", parent_crate: "Regional / Global" }
  ]);

  assert.equal(Core.getParentCrateForGenre("Post-Hardcore", customMap), "Punk");
  assert.equal(Core.getParentCrateForGenre("Hyper-Salsa", customMap), "Regional / Global");
  assert.equal(Core.getParentCrateForGenre("Cloud Rap", customMap), "Hip Hop");
  assert.equal(Core.getParentCrateForGenre("Neo-Soul", customMap), "Soul");
  assert.equal(Core.getParentCrateForGenre("Contemporary R&B", customMap), "R&B");
  assert.equal(Core.getParentCrateForGenre("Post-Punk", customMap), "Post-Punk");

  const resolved = Core.resolveSingleParentCrates(
    { genres: ["Cloud Rap", "Vaporwave"] },
    Core.DEFAULT_GENRE_PARENT_MAP
  );
  assert.deepEqual(resolved.crates, ["Hip Hop", "Electronic"]);
  assert.equal(resolved.primaryCrate, "Hip Hop");

  const unfiled = Core.resolveSingleParentCrates(
    { genres: ["Brand New Microgenre 2099"] },
    Core.DEFAULT_GENRE_PARENT_MAP
  );
  assert.deepEqual(unfiled.crates, ["Unfiled"]);
  assert.deepEqual(unfiled.unmappedGenres, ["Brand New Microgenre 2099"]);
});

test("buildCrateShelfSummary hides empty crates by default and exposes them when showEmpty is true", () => {
  const singles = [
    { id: 1, artist: "Burial", title: "Archangel", genres: ["UK Garage"], status: "unplayed" },
    { id: 2, artist: "Fugazi", title: "Waiting Room", genres: ["Post-Hardcore"], status: "keep" }
  ];

  const activeOnly = Core.buildCrateShelfSummary(singles, Core.DEFAULT_GENRE_PARENT_MAP, { showEmpty: false });
  assert.equal(activeOnly.length, 2);
  assert.deepEqual(activeOnly.map((c) => c.id).sort(), ["Dance", "Hardcore"]);

  const withEmpty = Core.buildCrateShelfSummary(singles, Core.DEFAULT_GENRE_PARENT_MAP, { showEmpty: true });
  assert.equal(withEmpty.length, Core.RYM_PARENT_CRATES.length);
  assert.equal(withEmpty[0].totalCount, 1);
  assert.equal(withEmpty[withEmpty.length - 1].totalCount, 0);

  // primaryCrateOnly hides cross-crate duplicates and uses first genre's root crate
  const multiGenre = [
    { id: 99, artist: "Test", title: "Multi", genres: ["Dark Plugg", "Psychedelic Pop", "Shoegaze"], status: "unplayed" }
  ];
  const allCrates = Core.buildCrateShelfSummary(multiGenre, Core.DEFAULT_GENRE_PARENT_MAP, { primaryCrateOnly: false });
  assert.equal(allCrates.length, 3);
  const primaryOnly = Core.buildCrateShelfSummary(multiGenre, Core.DEFAULT_GENRE_PARENT_MAP, { primaryCrateOnly: true });
  assert.deepEqual(primaryOnly.map((c) => c.id), ["Hip Hop"]);
  assert.equal(Core.filterCrateSingles(multiGenre, { crateId: "Rock", primaryCrateOnly: true }).length, 0);
  assert.equal(Core.filterCrateSingles(multiGenre, { crateId: "Hip Hop", primaryCrateOnly: true }).length, 1);
});

test("filterCrateSingles supports parent crate, subgenre, status, double-sided A/B, and search", () => {
  const singles = [
    { id: 1, artist: "Joy Division", title: "Transmission", b_side_title: "Novelty", genres: ["Post-Punk"], status: "keep", release_year: 1979 },
    { id: 2, artist: "The Cure", title: "A Forest", b_side_title: "", genres: ["Post-Punk", "Gothic Rock"], status: "unplayed", release_year: 1980 },
    { id: 3, artist: "Mobb Deep", title: "Shook Ones, Pt. II", b_side_title: "Shook Ones, Pt. I", genres: ["Boom Bap"], status: "promote_lp", release_year: 1995 }
  ];

  const postPunk = Core.filterCrateSingles(singles, { crateId: "Post-Punk" });
  assert.equal(postPunk.length, 2);

  const gothOnly = Core.filterCrateSingles(singles, { crateId: "Post-Punk", subgenre: "Gothic Rock" });
  assert.deepEqual(gothOnly.map((s) => s.id), [2]);

  const abOnly = Core.filterCrateSingles(singles, { onlyDoubleSided: true });
  assert.deepEqual(abOnly.map((s) => s.id).sort(), [1, 3]);

  const bSideSearch = Core.filterCrateSingles(singles, { search: "novelty" });
  assert.deepEqual(bSideSearch.map((s) => s.id), [1]);
});

test("pickJukeboxSingle prioritizes unplayed singles and avoids immediate repeats", () => {
  const singles = [
    { id: 1, artist: "A", title: "One", genres: ["Boom Bap"], status: "keep" },
    { id: 2, artist: "B", title: "Two", genres: ["Boom Bap"], status: "unplayed" },
    { id: 3, artist: "C", title: "Three", genres: ["Boom Bap"], status: "unplayed" }
  ];

  const first = Core.pickJukeboxSingle(singles, { excludeId: 2, preferUnplayed: true, rng: () => 0 });
  assert.equal(first.single.id, 3);
  assert.equal(first.wasUnplayed, true);
  assert.equal(first.pickedFromFallback, false);

  const allTriaged = [
    { id: 10, artist: "X", title: "Kept", genres: ["House"], status: "keep" },
    { id: 11, artist: "Y", title: "Passed", genres: ["House"], status: "pass" }
  ];
  const fallback = Core.pickJukeboxSingle(allTriaged, { preferUnplayed: true, rng: () => 0 });
  assert.equal(fallback.single.id, 10, "Fallback prefers non-passed singles over passed");
  assert.equal(fallback.pickedFromFallback, true);
});

test("buildPromoteToBacklogPayload builds a valid challenge_backlog Album entry", () => {
  const payload = Core.buildPromoteToBacklogPayload(
    {
      artist: "Burial",
      title: "Archangel",
      album_title: "Untrue",
      release_year: 2007,
      cover_url: "https://assets.sosaspeaks.org/covers/untrue.jpg",
      genres: ["UK Garage", "Post-Dubstep"],
      secondary_genres: ["Ambient"]
    },
    { month: "april", year: 2027, position: 12 }
  );

  assert.equal(payload.artist, "Burial");
  assert.equal(payload.title, "Untrue");
  assert.equal(payload.type, "Album");
  assert.equal(payload.month, "april");
  assert.equal(payload.year, 2027);
  assert.equal(payload.position, 12);
  assert.deepEqual(payload.genres, ["UK Garage", "Post-Dubstep"]);
});

test("parseRymSinglePayload cleanly maps v2.1 Copy 7\" and standard Copy Release A/B sides & links", () => {
  const fromCopyRelease = Core.parseRymSinglePayload({
    source: "RateYourMusic",
    export_type: "release",
    artist: "Joy Division",
    title: "Transmission",
    year: 1979,
    runtime: "7m 36s",
    parent_album: "Substance",
    cover_url: "https://e.snmc.io/i/600/s/test.jpg",
    url: "https://rateyourmusic.com/release/single/joy-division/transmission/",
    genres: ["Post-Punk"],
    secondary_genres: ["Gothic Rock"],
    tracklist: [
      { num: "A", title: "Transmission", duration: "3:36", url: "https://bandcamp.com/EmbeddedPlayer/album=1/track=11/" },
      { num: "B", title: "Novelty", duration: "4:00", url: "https://bandcamp.com/EmbeddedPlayer/album=1/track=22/" }
    ]
  });

  assert.equal(fromCopyRelease.artist, "Joy Division");
  assert.equal(fromCopyRelease.title, "Transmission");
  assert.equal(fromCopyRelease.b_side_title, "Novelty");
  assert.equal(fromCopyRelease.audio_url, "https://bandcamp.com/EmbeddedPlayer/album=1/track=11/");
  assert.equal(fromCopyRelease.b_side_audio_url, "https://bandcamp.com/EmbeddedPlayer/album=1/track=22/");
  assert.equal(fromCopyRelease.album_title, "Substance");
  assert.equal(fromCopyRelease.runtime, "3:36");

  // Slash-titled 7" with 2 distinct YouTube links and no tracklist
  const slashSingle = Core.parseRymSinglePayload({
    artist: "The Smiths",
    title: "How Soon Is Now? / Well I Wonder",
    year: 1985,
    media_urls: [
      "https://www.youtube.com/watch?v=sideA123",
      "https://www.youtube.com/watch?v=sideB456"
    ],
    url: "https://rateyourmusic.com/release/single/the-smiths/how-soon-is-now/"
  });
  assert.equal(slashSingle.title, "How Soon Is Now?");
  assert.equal(slashSingle.b_side_title, "Well I Wonder");
  assert.equal(slashSingle.audio_url, "https://www.youtube.com/watch?v=sideA123");
  assert.equal(slashSingle.b_side_audio_url, "https://www.youtube.com/watch?v=sideB456");
});

test("multi-level RYM lineage resolves deep chains, builds nested subtrees, and blocks cycles", () => {
  assert.deepEqual(
    Core.resolveGenreLineage("Dark Plugg", Core.DEFAULT_GENRE_PARENT_MAP),
    ["Hip Hop", "Trap", "Plugg", "Dark Plugg"]
  );
  assert.equal(Core.getParentCrateForGenre("Dark Plugg", Core.DEFAULT_GENRE_PARENT_MAP), "Hip Hop");
  assert.equal(Core.getImmediateParent("Dark Plugg", Core.DEFAULT_GENRE_PARENT_MAP), "Plugg");

  assert.deepEqual(
    Core.resolveGenreLineage("Traditional Black Gospel", Core.DEFAULT_GENRE_PARENT_MAP),
    ["Gospel", "Black Gospel", "Traditional Black Gospel"]
  );
  assert.equal(Core.getParentCrateForGenre("Traditional Black Gospel", Core.DEFAULT_GENRE_PARENT_MAP), "Gospel");

  const hipHopTree = Core.buildGenreSubtree("Hip Hop", Core.DEFAULT_GENRE_PARENT_MAP);
  const trapNode = hipHopTree.children.find((n) => n.genre === "Trap");
  assert.ok(trapNode, "Trap should be a direct child of Hip Hop");
  const pluggNode = trapNode.children.find((n) => n.genre === "Plugg");
  assert.ok(pluggNode, "Plugg should be nested under Trap");
  assert.ok(pluggNode.children.some((n) => n.genre === "Dark Plugg"), "Dark Plugg should be nested under Plugg");

  // Cycle protection
  assert.equal(Core.wouldCreateCycle("Trap", "Dark Plugg", Core.DEFAULT_GENRE_PARENT_MAP), true);
  assert.equal(Core.wouldCreateCycle("Dark Plugg", "Hip Hop", Core.DEFAULT_GENRE_PARENT_MAP), false);
});

test("crates.html, SQL migration 023, clean-urls, data-cache, and SosaSpins Genre menu are properly wired", () => {
  assert.ok(CleanUrls.ROOT_PAGES.has("crates"), "clean-urls ROOT_PAGES must include crates");
  assert.equal(CleanUrls.toCleanUrl("/crates.html"), "/crates");
  assert.equal(CleanUrls.toLocalHtmlUrl("/crates"), "/crates.html");

  assert.ok(DataCache.CACHED_TABLES.has("crate_singles"), "SosaDataCache must track crate_singles");
  assert.ok(DataCache.CACHED_TABLES.has("genre_parents"), "SosaDataCache must track genre_parents");

  const cratesHtml = fs.readFileSync(path.join(ROOT, "crates.html"), "utf8");
  assert.match(cratesHtml, /assets\/css\/crates\.css/);
  assert.match(cratesHtml, /assets\/css\/genre-hierarchy\.css/);
  assert.match(cratesHtml, /assets\/js\/crates-core\.js/);
  assert.match(cratesHtml, /assets\/js\/genre-hierarchy-modal\.js/);
  assert.match(cratesHtml, /assets\/js\/crates\.js/);
  assert.match(cratesHtml, /data-portal="crates"/);
  assert.doesNotMatch(cratesHtml, /href="\/?(?:index|about|sosaspins|challenge|top100|stats|sotd|studio|crates)\.html"/);

  const sosaspinsHtml = fs.readFileSync(path.join(ROOT, "sosaspins.html"), "utf8");
  assert.match(sosaspinsHtml, /id="openGenreHierarchyBtn"/);
  assert.match(sosaspinsHtml, /assets\/js\/genre-hierarchy-modal\.js/);
  assert.match(sosaspinsHtml, /data-portal="crates"/);

  const sql = fs.readFileSync(path.join(ROOT, "sql/023_seven_inch_crates.sql"), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.genre_parents/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.crate_singles/);
  assert.match(sql, /\(SELECT private\.is_admin\(\)\)/);
  assert.match(sql, /ON CONFLICT \(genre\) DO UPDATE/);
});
