import rawTest from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const corePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets/js/scratchpad-core.js");
const HAS_SCRATCHPAD = fs.existsSync(corePath);
const core = HAS_SCRATCHPAD ? require(corePath) : null;
const test = HAS_SCRATCHPAD
  ? rawTest
  : (name, fn) => rawTest(name, { skip: "feat/album-scratchpad (scratchpad-core.js) not present on this branch" }, fn);

test("toggleTrackRating sets clamped half-star values and clears active value to null", () => {
  assert.equal(core.toggleTrackRating(null, 4.5), 4.5);
  assert.equal(core.toggleTrackRating(4.5, 4.5), null);
  assert.equal(core.toggleTrackRating(3.0, 5.5), 5.0);
  assert.equal(core.toggleTrackRating(null, 0.2), 0.5);
  assert.equal(core.toggleTrackRating(null, 3.74), 3.5);
  assert.equal(core.toggleTrackRating(null, 3.76), 4.0);
});

test("stepTrackRating steps in 0.5 increments and clears below 0.5", () => {
  assert.equal(core.stepTrackRating(null, 0.5), 0.5);
  assert.equal(core.stepTrackRating(null, -0.5), null);
  assert.equal(core.stepTrackRating(0.5, -0.5), null);
  assert.equal(core.stepTrackRating(4.5, 0.5), 5.0);
  assert.equal(core.stepTrackRating(5.0, 0.5), 5.0);
  assert.equal(core.stepTrackRating(3.5, -0.5), 3.0);
});

test("computeTrackStats ignores unrated tracks and avoids NaN or divide-by-zero", () => {
  const empty = core.computeTrackStats([]);
  assert.deepEqual(empty, {
    total: 0,
    ratedCount: 0,
    favCount: 0,
    average: null,
    averageFormatted: "—"
  });

  const unratedOnly = core.computeTrackStats([
    { title: "Intro", rating: null, fav: false },
    { title: "Outro", rating: "", fav: true }
  ]);
  assert.equal(unratedOnly.total, 2);
  assert.equal(unratedOnly.ratedCount, 0);
  assert.equal(unratedOnly.favCount, 1);
  assert.equal(unratedOnly.average, null);
  assert.equal(unratedOnly.averageFormatted, "—");

  const mixed = core.computeTrackStats([
    { title: "Sweet Crazy Love", rating: 5.0, fav: true },
    { title: "Uncover", rating: 5.0, fav: true },
    { title: "Girl Front", rating: 4.5, fav: false },
    { title: "ADD", rating: 4.0, fav: false },
    { title: "Chaotic", rating: null, fav: false }
  ]);
  assert.equal(mixed.total, 5);
  assert.equal(mixed.ratedCount, 4);
  assert.equal(mixed.favCount, 2);
  assert.equal(mixed.average, 4.625);
  assert.equal(mixed.averageFormatted, "4.63");
});

test("parsePastedTracklist handles numbered lines, tab-separated durations, and plain lines", () => {
  const text = [
    "01. ADD\t1:11",
    "2. Sweet Crazy Love 3:36",
    "3 - Uncover (3:20)",
    "LOONATIC"
  ].join("\n");

  const tracks = core.parsePastedTracklist(text);
  assert.equal(tracks.length, 4);
  assert.deepEqual(
    tracks.map((t) => ({ title: t.title, duration: t.duration, rating: t.rating, fav: t.fav })),
    [
      { title: "ADD", duration: "1:11", rating: null, fav: false },
      { title: "Sweet Crazy Love", duration: "3:36", rating: null, fav: false },
      { title: "Uncover", duration: "3:20", rating: null, fav: false },
      { title: "LOONATIC", duration: "", rating: null, fav: false }
    ]
  );
});

test("parseRymClipboardPayload parses RYM v2 JSON release export", () => {
  const payload = JSON.stringify({
    artist: "ODD EYE CIRCLE",
    title: "Max & Match",
    year: 2017,
    type: "Album",
    runtime: "26m 41s",
    rym_rating: 3.88,
    genres: ["K-Pop", "Synthpop"],
    secondary_genres: ["Contemporary R&B"],
    descriptors: ["melodic", "glossy"],
    tracklist: [
      { title: "ADD", duration: "1:11", url: "https://soundcloud.com/a/add" },
      { title: "Sweet Crazy Love", duration: "3:36", rating: 5.0 }
    ]
  });

  const parsed = core.parseRymClipboardPayload(payload);
  assert.equal(parsed.kind, "release");
  assert.equal(parsed.data.artist, "ODD EYE CIRCLE");
  assert.equal(parsed.data.track_ratings.length, 2);
  assert.equal(parsed.data.track_ratings[0].url, "https://soundcloud.com/a/add");
  assert.equal(parsed.data.track_ratings[1].rating, 5.0);
});

test("buildDraftFromChallengeAlbum preserves metadata and recalibrate state", () => {
  const backlogItem = {
    id: 42,
    artist: "Opeth",
    title: "Still Life",
    release_year: 1999,
    type: "Album",
    runtime: "62m 31s",
    cover_url: "https://assets.sosaspeaks.org/covers/still_life.jpg",
    month: "recalibrate",
    relisten_reason: "Slow Burn",
    prev_rating: 4.0,
    genres: ["Progressive Metal", "Progressive Death Metal"],
    descriptors: ["melancholic", "atmospheric"],
    track_ratings: [{ title: "The Moor", duration: "11:26", rating: 4.5 }]
  };

  const draft = core.buildDraftFromChallengeAlbum(backlogItem, null);
  assert.equal(draft.challenge_backlog_id, 42);
  assert.equal(draft.artist, "Opeth");
  assert.equal(draft.year, 1999);
  assert.equal(draft.relisten, true);
  assert.equal(draft.prev_rating, 4.0);
  assert.equal(draft.relisten_reason, "Slow Burn");
  assert.deepEqual(draft.genres, ["Progressive Metal", "Progressive Death Metal"]);
  assert.equal(draft.track_ratings[0].title, "The Moor");
  assert.equal(draft.track_ratings[0].rating, 4.5);
});

test("buildLogSpinHandoffPayload strips scratchpad-only fields and safely formats special-char fav tracks", () => {
  const draft = {
    id: "draft-uuid-123",
    artist: "David Bowie",
    title: '"Heroes"',
    year: 1977,
    type: "Album",
    runtime: "40m 29s",
    cover_url: "https://assets.sosaspeaks.org/covers/heroes.jpg",
    draft_rating: 4.5,
    memo: 'Opening notes on [track:"Heroes"].',
    track_ratings: [
      {
        title: '"Heroes"',
        duration: "6:07",
        url: "https://soundcloud.com/bowie/heroes",
        rating: 5.0,
        fav: true,
        note: "Fripp guitar feedback wall"
      },
      {
        title: "A | B <script>alert(1)</script>",
        duration: "3:12",
        url: "",
        rating: 4.0,
        fav: true,
        note: "Weird title edge case"
      },
      {
        title: "Moss Garden",
        duration: "5:03",
        url: "",
        rating: null,
        fav: false,
        note: ""
      }
    ]
  };

  const handoff = core.buildLogSpinHandoffPayload(draft);
  assert.equal(handoff.draft_id, "draft-uuid-123");
  assert.equal(handoff.draft_rating, 4.5);
  assert.equal(handoff.memo, 'Opening notes on [track:"Heroes"].');
  assert.deepEqual(handoff.fav_tracks, [
    '"Heroes" | https://soundcloud.com/bowie/heroes',
    "A / B <script>alert(1)</script>"
  ]);
  assert.equal(handoff.track_ratings.length, 3);
  assert.equal("note" in handoff.track_ratings[0], false);
  assert.equal("fav" in handoff.track_ratings[0], false);
  assert.deepEqual(handoff.track_ratings[0], {
    title: '"Heroes"',
    duration: "6:07",
    url: "https://soundcloud.com/bowie/heroes",
    rating: 5.0
  });
});

test("appendTrackNoteToMemo formats track citation cleanly on empty and populated memos", () => {
  assert.equal(
    core.appendTrackNoteToMemo("", "Sweet Crazy Love", "strings in the bridge hit hard"),
    "[[track:Sweet Crazy Love]] — strings in the bridge hit hard"
  );
  assert.equal(
    core.appendTrackNoteToMemo("First thought.", "LOONATIC", "shoegaze fuzz sits great"),
    "First thought.\n\n[[track:LOONATIC]] — shoegaze fuzz sits great"
  );
});

test("evaluateSyncConflict distinguishes in-sync, auto-refresh, and dirty conflict", () => {
  assert.equal(
    core.evaluateSyncConflict({
      loadedUpdatedAt: "2026-12-03T10:00:00.000Z",
      remoteUpdatedAt: "2026-12-03T10:00:00.000Z",
      isDirty: false
    }),
    "in-sync"
  );
  assert.equal(
    core.evaluateSyncConflict({
      loadedUpdatedAt: "2026-12-03T10:00:00.000Z",
      remoteUpdatedAt: "2026-12-03T10:05:00.000Z",
      isDirty: false
    }),
    "auto-refresh"
  );
  assert.equal(
    core.evaluateSyncConflict({
      loadedUpdatedAt: "2026-12-03T10:00:00.000Z",
      remoteUpdatedAt: "2026-12-03T10:05:00.000Z",
      isDirty: true
    }),
    "conflict"
  );
});

test("renderScratchpadMemoPreview escapes XSS in track titles and renders inline tokens", () => {
  const html = core.renderScratchpadMemoPreview(
    'Loved [[track:A <script>x</script>]] next to [[spin:LOONA - [X X]]].\n\n<blockquote>Lush harmonies</blockquote>',
    [{ title: "A <script>x</script>", url: "" }]
  );
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("&lt;script&gt;"), true);
  assert.equal(html.includes("sp-inline-track"), true);
  assert.equal(html.includes("sp-inline-spin"), true);
  assert.equal(html.includes("<blockquote>Lush harmonies</blockquote>"), true);
});

test("isMissingDraftsTableError detects missing PostgreSQL or PostgREST table errors", () => {
  assert.equal(core.isMissingDraftsTableError({ code: "42P01", message: 'relation "public.spin_drafts" does not exist' }), true);
  assert.equal(core.isMissingDraftsTableError({ code: "PGRST205", message: "Could not find the table 'public.spin_drafts' in the schema cache" }), true);
  assert.equal(core.isMissingDraftsTableError({ code: "42501", message: "new row violates row-level security policy" }), false);
});
