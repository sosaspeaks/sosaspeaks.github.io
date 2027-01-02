import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const YearEnd = require("../assets/js/yearend-wrapups-core.js");

const SAMPLE_SPINS = [
  {
    id: 101,
    artist: "Jane Remover",
    title: "Revengeseekerz",
    year: 2026,
    type: "Album",
    runtime: "48m 14s",
    rating: 5.0,
    rym_rating: 3.9,
    log_date: "12/14/26",
    relisten: true,
    rating_shift: "3.5 -> 5.0",
    genres: ["Digicore", "Hyperpop", "Rage"],
    secondary_genres: ["Electropop", "Experimental Hip Hop"],
    cover_url: "https://assets.sosaspeaks.org/covers/revengeseekerz.webp",
    track_ratings: [
      { title: "TWICE REMOVED", rating: 5.0, url: "https://www.youtube.com/watch?v=opener1" },
      { title: "JRJRJR [Danny Brown]", rating: 5.0, url: "https://www.youtube.com/watch?v=mid1" },
      { title: "FINALE", rating: 4.5, url: "https://www.youtube.com/watch?v=closer1" }
    ],
    fav_tracks: ["JRJRJR|https://www.youtube.com/watch?v=mid1"]
  },
  {
    id: 102,
    artist: "Lucy Bedroque",
    title: "Fête de la Vanille",
    year: 2026,
    type: "EP",
    runtime: "19m 02s",
    rating: 5.0,
    rym_rating: 3.4,
    log_date: "11/20/26",
    relisten: false,
    genres: ["Digicore", "Indietronica"],
    secondary_genres: ["Glitch Pop"],
    cover_url: "https://assets.sosaspeaks.org/covers/vanille.webp",
    fav_tracks: ["Pretty Peach|https://www.youtube.com/watch?v=peach1"]
  },
  {
    id: 103,
    artist: "Lucy Bedroque",
    title: "Second EP",
    year: 2025,
    type: "EP",
    runtime: "22m 10s",
    rating: 4.5,
    rym_rating: 3.5,
    log_date: "11/22/26",
    relisten: false,
    genres: ["Digicore"]
  },
  {
    id: 104,
    artist: "Chief Keef",
    title: "Back From the Dead 2",
    year: 2014,
    type: "Mixtape",
    runtime: "1h 18m",
    rating: 4.5,
    rym_rating: 3.6,
    log_date: "12/29/26",
    relisten: true,
    rating_shift: "3.0 → 4.5",
    genres: ["Experimental Hip Hop", "Chicago Drill"]
  },
  {
    id: 105,
    artist: "Chief Keef",
    title: "Finally Rich",
    year: 2012,
    type: "Album",
    runtime: "54m",
    rating: 4.5,
    log_date: "08/10/25",
    relisten: false
  },
  {
    id: 106,
    artist: "Hyped Band",
    title: "Overrated LP",
    year: 2026,
    type: "Album",
    runtime: "44m",
    rating: 2.0,
    rym_rating: 4.1,
    log_date: "06/05/26",
    relisten: false
  },
  {
    id: 107,
    artist: "underscores",
    title: "Do It",
    year: 2026,
    type: "Single",
    runtime: "3m 18s",
    rating: 4.5,
    log_date: "09/12/26",
    relisten: false,
    fav_tracks: ["Do It|https://www.youtube.com/watch?v=single1"]
  }
];

test("buildDefaultCategories organizes 3 acts with 2026 releases first and dynamic Freshman Class", () => {
  const cats = YearEnd.buildDefaultCategories(2026);
  const act1Keys = cats.filter((c) => c.act === "act1").map((c) => c.key);
  const act2Keys = cats.filter((c) => c.act === "act2").map((c) => c.key);
  const act3Keys = cats.filter((c) => c.act === "act3").map((c) => c.key);

  assert.ok(act1Keys.includes("album_of_the_year"));
  assert.ok(act1Keys.includes("best_ep"));
  assert.ok(act1Keys.includes("song_of_the_year"));
  assert.ok(act1Keys.includes("best_single"));
  assert.ok(act1Keys.includes("best_music_video"));
  assert.ok(act1Keys.includes("best_opener_closer"));
  assert.ok(act1Keys.includes("sleeper_pick"));
  assert.ok(act1Keys.includes("biggest_letdown"));

  const freshman = cats.find((c) => c.key === "freshman_class");
  assert.equal(freshman.act, "act2");
  assert.equal(freshman.label, "Freshman Class of '26");
  assert.ok(act2Keys.includes("artist_of_the_year"));
  assert.ok(act3Keys.includes("first_time_classic"));
  assert.ok(act3Keys.includes("apology_award"));
});

test("computeYearlyStats accurately splits 2026 releases vs archival/backlog spins", () => {
  const stats = YearEnd.computeYearlyStats(SAMPLE_SPINS, 2026);
  assert.equal(stats.totalSpins, 6); // excludes id 105 logged in 2025
  assert.equal(stats.releasesCount, 4); // ids 101, 102, 106, 107
  assert.equal(stats.archivalCount, 2); // ids 103 (2025), 104 (2014)
  assert.equal(stats.releasesPct, 67);
  assert.equal(stats.archivalPct, 33);
  assert.equal(stats.fiveStarCount, 2);
  assert.equal(stats.uniqueArtists, 5);
  assert.equal(stats.totalHours, 4); // ~214.7 mins -> 4h
});

test("computeArtistSummaries detects Freshman Class accurately (excludes artists logged in prior years)", () => {
  const artists = YearEnd.computeArtistSummaries(
    SAMPLE_SPINS,
    2026,
    [{ canonical_artist: "Lucy Bedroque", aliases: ["glutmother"], portrait_url: "https://assets.sosaspeaks.org/artists/lucy.webp" }],
    [{ artist: "Chief Keef", custom_image: "https://assets.sosaspeaks.org/artists/keef.webp" }]
  );
  const lucy = artists.find((a) => a.artist === "Lucy Bedroque");
  const keef = artists.find((a) => a.artist === "Chief Keef");

  assert.equal(lucy.isFreshman, true);
  assert.equal(lucy.spinCount, 2);
  assert.equal(lucy.portraitUrl, "https://assets.sosaspeaks.org/artists/lucy.webp");
  assert.equal(lucy.hasRealPortrait, true);
  assert.equal(lucy.gatewayAlbum, "Fête de la Vanille");

  assert.equal(keef.isFreshman, false); // Chief Keef was already logged in 2025
  assert.equal(keef.portraitUrl, "https://assets.sosaspeaks.org/artists/keef.webp");
  assert.equal(keef.hasRealPortrait, true);

  // Rendering an artist award upgrades stale /covers/ fallbacks to the live artist portrait
  const artistMap = new Map(artists.map((a) => [a.key, a]));
  const artistCardHtml = YearEnd.renderY1AwardCardHtml(
    {
      key: "artist_of_the_year",
      kind: "artist",
      label: "Artist of the Year",
      placements: [
        { rank: 1, artist: "Lucy Bedroque", coverUrl: "https://assets.sosaspeaks.org/covers/old_fallback.jpg" }
      ]
    },
    { year: 2026, artistMap }
  );
  assert.match(artistCardHtml, /https:\/\/assets\.sosaspeaks\.org\/artists\/lucy\.webp/);
});

test("extractYearTrackPool pulls 2026 tracks, strips bracketed artist tags, and flags opener/closer", () => {
  const tracks = YearEnd.extractYearTrackPool(SAMPLE_SPINS, 2026, { releaseYearOnly: true });
  const opener = tracks.find((t) => t.trackTitle === "TWICE REMOVED");
  const mid = tracks.find((t) => t.trackTitle === "JRJRJR Danny Brown");
  const closer = tracks.find((t) => t.trackTitle === "FINALE");
  const peach = tracks.find((t) => t.trackTitle === "Pretty Peach");

  assert.ok(opener && opener.isOpener === true && opener.isCloser === false);
  assert.ok(mid && mid.trackUrl.includes("mid1"));
  assert.ok(closer && closer.isCloser === true);
  assert.ok(peach && peach.artist === "Lucy Bedroque");
});

test("autoSuggestPlacements ranks Best EP, Biggest Letdown, Freshman Class, and Apology Award accurately", () => {
  const cats = YearEnd.buildDefaultCategories(2026);
  const ctx = { allSpins: SAMPLE_SPINS, artistProfiles: [], topArtists: [], year: 2026 };

  const epTop = YearEnd.autoSuggestPlacements(cats.find((c) => c.key === "best_ep"), ctx);
  assert.equal(epTop[0].title, "Fête de la Vanille");

  const letdownTop = YearEnd.autoSuggestPlacements(cats.find((c) => c.key === "biggest_letdown"), ctx);
  assert.equal(letdownTop[0].title, "Overrated LP");

  const freshTop = YearEnd.autoSuggestPlacements(cats.find((c) => c.key === "freshman_class"), ctx);
  assert.equal(freshTop[0].artist, "Lucy Bedroque");

  const apologyTop = YearEnd.autoSuggestPlacements(cats.find((c) => c.key === "apology_award"), ctx);
  assert.equal(apologyTop.length, 2);
  assert.equal(apologyTop[0].ratingShift, "3.5 → 5.0");

  // Best Single strictly includes only type: Single spins (never Album/EP tracks)
  const singleCat = cats.find((c) => c.key === "best_single");
  assert.equal(singleCat.singlesOnly, true);
  const singleTop = YearEnd.autoSuggestPlacements(singleCat, ctx);
  assert.equal(singleTop.length, 1);
  assert.equal(singleTop[0].trackTitle, "Do It");
  assert.equal(singleTop[0].artist, "underscores");

  // Even with zero Single spins in the pool, Best Single never falls back to Album/EP tracks
  const noSinglesCtx = { ...ctx, allSpins: SAMPLE_SPINS.filter((s) => s.type !== "Single") };
  assert.equal(YearEnd.autoSuggestPlacements(singleCat, noSinglesCtx).length, 0);
});

test("scaffoldYearEndArticleHtml and renderers generate valid shortcodes, summary split bar, and Y1 cards", () => {
  const wrapup = YearEnd.normalizeWrapupRecord({ year: 2026 }, 2026);
  wrapup.categories[0].placements = [
    { rank: 1, spinId: 101, artist: "Jane Remover", title: "Revengeseekerz", year: 2026, rating: 5.0, note: "Peak chaos." },
    { rank: 2, spinId: 102, artist: "Lucy Bedroque", title: "Fête de la Vanille", year: 2026, rating: 5.0, note: "Tight EP." }
  ];
  const html = YearEnd.scaffoldYearEndArticleHtml(wrapup);
  const parsed = YearEnd.parseYearEndShortcodes(html);
  assert.equal(parsed.summaries.length, 1);
  assert.equal(parsed.summaries[0].year, 2026);
  assert.ok(parsed.awards.length >= 12);

  const stats = YearEnd.computeYearlyStats(SAMPLE_SPINS, 2026);
  const bannerHtml = YearEnd.renderSummaryBannerHtml(wrapup, stats);
  assert.match(bannerHtml, /ye-s1-ribbon/);
  assert.match(bannerHtml, /4 from (?:&#39;|')26 \(67%\) · 2 Backlog/);
  assert.match(bannerHtml, /ye-mobile-toc/);

  const tocHtml = YearEnd.renderMarginTocHtml(wrapup);
  assert.match(tocHtml, /ye-margin-toc/);
  assert.match(tocHtml, /Best Music Video/);
  assert.match(tocHtml, /Freshman Class of (?:&#39;|')26/);

  const spinMap = new Map(SAMPLE_SPINS.map((s) => [String(s.id), s]));
  const cardHtml = YearEnd.renderY1AwardCardHtml(wrapup.categories[0], { year: 2026, spinMap });
  assert.match(cardHtml, /ye-fg1-award/);
  assert.match(cardHtml, /ye-ah2-head/);
  assert.match(cardHtml, /ye-plinth-cap is-p1/);
  assert.match(cardHtml, /ye-medal is-1">#1<\/span>/);
  assert.doesNotMatch(cardHtml, /#1 WINNER/);
  assert.match(cardHtml, /ye-score is-badge/);
  assert.match(cardHtml, /Revengeseekerz/);
  // All primary AND secondary genres appear on both #1 winner and #2 runner-up
  assert.match(cardHtml, /ye-chip is-primary-genre">Rage<\/span>/);
  assert.match(cardHtml, /ye-chip is-secondary-genre">Electropop<\/span>/);
  assert.match(cardHtml, /ye-chip is-secondary-genre">Experimental Hip Hop<\/span>/);
  assert.match(cardHtml, /ye-chip is-secondary-genre">Glitch Pop<\/span>/);

  assert.equal(YearEnd.extractYouTubeId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(YearEnd.getYouTubeThumbUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");

  const mvCat = wrapup.categories.find((c) => c.key === "best_music_video");
  mvCat.placements = [
    { rank: 1, artist: "Portraits of Tracy", trackTitle: "MTV!", director: "Tracy", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", note: "Wild editing." },
    { rank: 2, artist: "leroy", trackTitle: "Status", videoUrl: "https://youtu.be/abcdefghijk" }
  ];
  const mvHtml = YearEnd.renderY1AwardCardHtml(mvCat, { year: 2026 });
  assert.match(mvHtml, /ye-mv-section/);
  assert.match(mvHtml, /is-video-award/);
  assert.match(mvHtml, /ye-ah2-head/);
  assert.match(mvHtml, /data-ye-mv-inline="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  assert.match(mvHtml, /Dir\. Tracy/);
  assert.match(mvHtml, /ye-mv-runners/);
});

test("Freshman Class YB-3B Yearbook upgrades legacy artist records, excludes top 3 from Rest of Class, and preserves per-yearbook customImage", () => {
  // Legacy saved freshman_class with kind: "artist" upgrades cleanly to kind: "yearbook"
  const legacyNorm = YearEnd.normalizeWrapupRecord(
    {
      year: 2026,
      categories: [
        {
          key: "freshman_class",
          act: "act2",
          kind: "artist",
          label: "Freshman Class of '26",
          placements: [
            { rank: 1, artist: "Lucy Bedroque", customImage: "https://assets.sosaspeaks.org/yearbook/lucy-special.jpg", note: "Top discovery." },
            { rank: 2, artist: "Jane Remover" },
            { rank: 3, artist: "underscores" }
          ],
          roster: [
            { artist: "Lucy Bedroque" }, // duplicate officer — must be excluded from Rest of the Class!
            { artist: "Hyped Band", customImage: "https://assets.sosaspeaks.org/yearbook/hyped-custom.jpg", gatewayAlbum: "Overrated LP" }
          ]
        }
      ]
    },
    2026
  );

  const freshCat = legacyNorm.categories[0];
  assert.equal(freshCat.kind, "yearbook");
  assert.equal(YearEnd.isYearbookCategory(freshCat), true);

  const artists = YearEnd.computeArtistSummaries(
    SAMPLE_SPINS,
    2026,
    [
      { canonical_artist: "Lucy Bedroque", portrait_url: "https://assets.sosaspeaks.org/artists/lucy-universal.webp" },
      { canonical_artist: "Hyped Band", portrait_url: "https://assets.sosaspeaks.org/artists/hyped-universal.webp" }
    ],
    []
  );
  const artistMap = new Map(artists.map((a) => [a.key, a]));

  const ybHtml = YearEnd.renderY1AwardCardHtml(freshCat, { year: 2026, artistMap });
  assert.match(ybHtml, /ye-yearbook-section/);
  assert.match(ybHtml, /★ Valedictorian/);
  assert.match(ybHtml, /★ Salutatorian/);
  assert.match(ybHtml, /★ Class President/);
  assert.match(ybHtml, /The Rest of the Class · 1 Artist/);
  // Per-yearbook customImage MUST strictly override universal portrait_url for both officers and classmates
  assert.match(ybHtml, /https:\/\/assets\.sosaspeaks\.org\/yearbook\/lucy-special\.jpg/);
  assert.doesNotMatch(ybHtml, /lucy-universal\.webp/);
  assert.match(ybHtml, /https:\/\/assets\.sosaspeaks\.org\/yearbook\/hyped-custom\.jpg/);
  assert.doesNotMatch(ybHtml, /hyped-universal\.webp/);
  // Ensure Lucy Bedroque is NOT duplicated inside the 6-column Rest of the Class grid
  const rosterPart = ybHtml.split("ye-yb3-roster-grid")[1] || "";
  assert.doesNotMatch(rosterPart, /Lucy Bedroque/);
  assert.match(rosterPart, /Hyped Band/);
});
