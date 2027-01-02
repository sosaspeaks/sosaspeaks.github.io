import test from "node:test";
import assert from "node:assert/strict";
import wrapups from "../assets/js/challenge-wrapups-core.js";

const SAMPLE_BACKLOG = [
  {
    id: 101,
    artist: "Stereolab",
    title: "Dots and Loops",
    release_year: 1997,
    type: "Album",
    runtime: "66m",
    month: "november",
    year: 2026,
    genres: ["Post-Rock", "Indietronica"],
    descriptors: ["hypnotic", "warm", "futuristic"],
    rym_rating: 4.14
  },
  {
    id: 102,
    artist: "Kanye West",
    title: "808s & Heartbreak",
    release_year: 2008,
    type: "Album",
    runtime: "52m",
    month: "november",
    year: 2026,
    relisten_reason: "Fresh Ears",
    prev_rating: 3.0,
    genres: ["Electropop", "Art Pop"],
    descriptors: ["cold", "melancholic"],
    rym_rating: 3.62
  },
  {
    id: 103,
    artist: "Captain Beefheart",
    title: "Trout Mask Replica",
    release_year: 1969,
    type: "Album",
    runtime: "79m",
    month: "november",
    year: 2026,
    genres: ["Experimental Rock"],
    descriptors: ["avant-garde", "chaotic"],
    rym_rating: 3.98
  },
  {
    id: 104,
    artist: "Burial",
    title: "Untrue",
    release_year: 2007,
    type: "Album",
    runtime: "51m",
    month: "november",
    year: 2026,
    genres: ["Future Garage", "Dubstep"],
    descriptors: ["nocturnal", "atmospheric", "urban"],
    rym_rating: 4.11
  },
  {
    id: 105,
    artist: "George Benson",
    title: "Breezin'",
    release_year: 1976,
    type: "Album",
    runtime: "39m",
    month: "november",
    year: 2026,
    genres: ["Smooth Jazz", "Jazz-Funk"],
    descriptors: ["warm", "mellow", "nostalgic"],
    rym_rating: 3.7
  }
];

const SAMPLE_SPINS = [
  {
    id: 501,
    artist: "Stereolab",
    title: "Dots and Loops",
    year: 1997,
    type: "Album",
    runtime: "66m",
    log_date: "11/14/26",
    rating: 4.5,
    rym_rating: 4.14,
    fav_tracks: "Brakhage",
    track_ratings: [{ title: "Brakhage", rating: 5.0, url: "https://example.com/brakhage", duration: "5:30" }],
    genres: ["Post-Rock", "Indietronica"],
    descriptors: ["hypnotic", "warm", "futuristic"]
  },
  {
    id: 502,
    artist: "Kanye West",
    title: "808s & Heartbreak",
    year: 2008,
    type: "Album",
    runtime: "52m",
    log_date: "11/18/26",
    rating: 4.5,
    rym_rating: 3.62,
    relisten: true,
    relisten_reason: "Fresh Ears",
    genres: ["Electropop", "Art Pop"],
    descriptors: ["cold", "melancholic"]
  },
  {
    id: 503,
    artist: "Captain Beefheart",
    title: "Trout Mask Replica",
    year: 1969,
    type: "Album",
    runtime: "79m",
    log_date: "11/10/26",
    rating: 2.5,
    rym_rating: 3.98,
    genres: ["Experimental Rock"],
    descriptors: ["avant-garde", "chaotic"]
  },
  {
    id: 504,
    artist: "Burial",
    title: "Untrue",
    year: 2007,
    type: "Album",
    runtime: "51m",
    log_date: "11/21/26",
    rating: 4.0,
    rym_rating: 4.11,
    genres: ["Future Garage", "Dubstep"],
    descriptors: ["nocturnal", "atmospheric", "urban"]
  },
  {
    id: 505,
    artist: "George Benson",
    title: "Breezin'",
    year: 1976,
    type: "Album",
    runtime: "39m",
    log_date: "11/04/26",
    rating: 4.0,
    rym_rating: 3.7,
    genres: ["Smooth Jazz", "Jazz-Funk"],
    descriptors: ["warm", "mellow", "nostalgic"]
  },
  // Off-backlog spin logged in November 2026
  {
    id: 506,
    artist: "Laura Mvula",
    title: "The Dreaming Room",
    year: 2016,
    type: "Album",
    runtime: "43m",
    log_date: "11/22/26",
    rating: 4.5,
    rym_rating: 3.56,
    genres: ["Art Pop", "Neo-Soul"],
    descriptors: ["lush", "triumphant"]
  },
  // Spin from a different month (should be excluded)
  {
    id: 507,
    artist: "Other Artist",
    title: "October Only",
    year: 2020,
    type: "Album",
    runtime: "40m",
    log_date: "10/12/26",
    rating: 5.0,
    rym_rating: 3.0
  }
];

const SAMPLE_CRATES = [
  {
    id: 901,
    artist: "Mariya Takeuchi",
    title: "Plastic Love",
    b_side_title: "Sweetest Music",
    release_year: 1984,
    runtime: "3:48",
    status: "keeper",
    triaged_at: "2026-11-19T15:00:00Z",
    audio_url: "https://example.com/plastic-love",
    genres: ["City Pop"],
    descriptors: ["lush"]
  }
];

test("candidate pool merges challenge backlog, off-backlog month spins, and 7-inch crates", () => {
  const pool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: SAMPLE_BACKLOG,
    loggedSpins: SAMPLE_SPINS,
    crateSingles: SAMPLE_CRATES
  });

  assert.equal(pool.length, 7);
  assert.ok(pool.some((c) => c.title === "The Dreaming Room" && c.source === "spin"));
  assert.ok(pool.some((c) => c.title === "Plastic Love" && c.source === "crate_single" && c.isSingle));
  assert.ok(!pool.some((c) => c.title === "October Only"));
});

test("auto-suggest engine ranks accurate winners across album and single categories", () => {
  const pool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: SAMPLE_BACKLOG,
    loggedSpins: SAMPLE_SPINS,
    crateSingles: SAMPLE_CRATES
  });
  const sugs = wrapups.computeAutoSuggestions(pool, { currentYear: 2026 });

  assert.equal(sugs.album_of_the_month[0].candidate.title, "Dots and Loops");
  assert.equal(sugs.apology_award[0].candidate.title, "808s & Heartbreak");
  assert.equal(sugs.sleeper_pick[0].candidate.title, "The Dreaming Room");
  assert.equal(sugs.biggest_letdown[0].candidate.title, "Trout Mask Replica");
  assert.equal(sugs.late_night_spin[0].candidate.title, "Untrue");
  assert.equal(sugs.time_capsule[0].candidate.title, "Breezin'");
  assert.equal(sugs.replay_magnet[0].trackTitle, "Brakhage");
  assert.equal(sugs.single_of_the_month[0].candidate.title, "Plastic Love");
  assert.equal(sugs.best_crate_pull[0].trackTitle, "Sweetest Music");
});

test("Album of the Month header pill never exposes RYM rating", () => {
  const pool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: SAMPLE_BACKLOG,
    loggedSpins: SAMPLE_SPINS,
    crateSingles: SAMPLE_CRATES
  });
  const resolved = wrapups.resolveAwardEntry(
    { backlog_id: 101, spin_id: 501, artist: "Stereolab", title: "Dots and Loops" },
    pool
  );
  const pill = wrapups.getAwardHeaderPill("album_of_the_month", resolved, { monthLabel: "November 2026" });
  assert.ok(!/rym/i.test(pill.text));
  assert.equal(wrapups.WRAPUP_CATEGORY_MAP.album_of_the_month.hideRymBadge, true);
});

test("article draft generator scaffolds valid wrapup shortcodes and parser extracts them cleanly", () => {
  const draft = wrapups.buildWrapupArticleDraft({
    month: "november",
    year: 2026,
    awards: {
      album_of_the_month: { artist: "Stereolab", title: "Dots and Loops", note: "Standout spin." },
      single_of_the_month: { artist: "Mariya Takeuchi", title: "Plastic Love" }
    }
  });

  assert.equal(draft.slug, "november-2026-listening-wrap-up");
  assert.equal(draft.published, false);
  const parsed = wrapups.parseWrapupShortcodes(draft.body_html);
  assert.equal(parsed.length, 3);
  assert.deepEqual(
    parsed.map((p) => `${p.kind}:${p.monthKey}:${p.categoryKey || ""}`),
    [
      "summary:november-2026:",
      "award:november-2026:album_of_the_month",
      "award:november-2026:single_of_the_month"
    ]
  );
});

test("relisten logged in a later month never leaks into the earlier first-listen month's Apology Award", () => {
  const backlog = [
    {
      id: 201,
      artist: "Jane Remover",
      title: "Revengeseekerz",
      release_year: 2025,
      type: "Album",
      runtime: "48m",
      month: "november",
      year: 2026
    }
  ];
  // Sorted newest-first like challenge.js: December relisten first, November first listen second
  const spins = [
    {
      id: 602,
      artist: "Jane Remover",
      title: "Revengeseekerz",
      year: 2025,
      type: "Album",
      runtime: "48m",
      log_date: "12/08/26",
      rating: 4.5,
      relisten: true,
      relisten_reason: "Fresh Ears"
    },
    {
      id: 601,
      artist: "Jane Remover",
      title: "Revengeseekerz",
      year: 2025,
      type: "Album",
      runtime: "48m",
      log_date: "11/12/26",
      rating: 3.0,
      relisten: false
    }
  ];

  // November: must match the November first-listen spin (3.0), NOT relisten, NOT in Apology Award
  const novPool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: backlog,
    loggedSpins: spins,
    getMatchingSpin: () => spins[0] // simulate challenge.js returning newest overall spin
  });
  assert.equal(novPool.length, 1);
  assert.equal(novPool[0].spinId, 601);
  assert.equal(novPool[0].rating, 3.0);
  assert.equal(novPool[0].isRelisten, false);
  assert.equal(novPool[0].ratingDelta, null);
  const novSugs = wrapups.computeAutoSuggestions(novPool, { currentYear: 2026 });
  assert.equal(novSugs.apology_award.length, 0);

  // December: must pick up December's relisten spin (4.5, delta +1.5) and suggest it for Apology Award
  const decPool = wrapups.buildMonthCandidatePool({
    month: "december",
    year: 2026,
    backlogEntries: backlog,
    loggedSpins: spins
  });
  assert.equal(decPool.length, 1);
  assert.equal(decPool[0].spinId, 602);
  assert.equal(decPool[0].isRelisten, true);
  assert.equal(decPool[0].prevRating, 3.0);
  assert.equal(decPool[0].ratingDelta, 1.5);
  const decSugs = wrapups.computeAutoSuggestions(decPool, { currentYear: 2026 });
  assert.equal(decSugs.apology_award[0].candidate.title, "Revengeseekerz");
});

test("parseFavTracks extracts all semicolon-separated tracks with pipe/markdown stream links and resolves honorable_mentions", () => {
  const parsed = wrapups.parseFavTracks(
    'Brakhage | https://soundcloud.com/test/brakhage ; ["The Flower Called Nowhere"](https://youtube.com/watch?v=abc) ; Diagonals, Part 1',
    [{ title: "Diagonals, Part 1", url: "https://bandcamp.com/track/diagonals" }]
  );
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], { title: "Brakhage", url: "https://soundcloud.com/test/brakhage" });
  assert.deepEqual(parsed[1], { title: "The Flower Called Nowhere", url: "https://youtube.com/watch?v=abc" });
  assert.deepEqual(parsed[2], { title: "Diagonals, Part 1", url: "https://bandcamp.com/track/diagonals" });

  const pool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: SAMPLE_BACKLOG,
    loggedSpins: SAMPLE_SPINS,
    crateSingles: SAMPLE_CRATES
  });
  const resolved = wrapups.resolveAwardEntry(
    {
      backlog_id: 101,
      spin_id: 501,
      artist: "Stereolab",
      title: "Dots and Loops",
      track_title: "Brakhage | https://soundcloud.com/test/brakhage",
      honorable_mentions: [
        { spin_id: 506, artist: "Laura Mvula", title: "The Dreaming Room", note: "Close #2 all month." }
      ]
    },
    pool
  );
  assert.equal(resolved.trackTitle, "Brakhage");
  assert.equal(resolved.trackUrl, "https://soundcloud.com/test/brakhage");
  assert.equal(resolved.honorableMentions.length, 1);
  assert.equal(resolved.honorableMentions[0].title, "The Dreaming Room");
  assert.equal(resolved.honorableMentions[0].note, "Close #2 all month.");
  assert.equal(resolved.honorableMentions[0].rating, 4.5);
});

test("relisten of a backlog album shows Relisten badge instead of Off-Backlog Spin", () => {
  const backlog = [
    {
      id: 301,
      artist: "Lucy Bedroque",
      title: "Fête de la Vanille",
      release_year: 2024,
      type: "EP",
      runtime: "19m 2s",
      month: "november",
      year: 2026
    }
  ];
  const spins = [
    {
      id: 702,
      artist: "Lucy Bedroque",
      title: "Fête de la Vanille",
      year: 2024,
      type: "EP",
      runtime: "19m 2s",
      log_date: "11/25/26",
      rating: 5.0,
      relisten: true
    },
    {
      id: 701,
      artist: "Lucy Bedroque",
      title: "Fête de la Vanille",
      year: 2024,
      type: "EP",
      runtime: "19m 2s",
      log_date: "11/05/26",
      rating: 4.5,
      relisten: false
    }
  ];

  const pool = wrapups.buildMonthCandidatePool({
    month: "november",
    year: 2026,
    backlogEntries: backlog,
    loggedSpins: spins
  });
  const relCand = pool.find((c) => c.spinId === 702);
  assert.ok(relCand);
  assert.equal(relCand.source, "challenge");
  assert.equal(relCand.onBacklog, true);
  assert.equal(relCand.backlogId, 301);
  assert.equal(relCand.isRelisten, true);

  const pill = wrapups.getAwardHeaderPill("best_production", relCand, { monthLabel: "November 2026" });
  assert.equal(pill.text, "↻ Relisten · 19m 2s");
  assert.ok(!/off-backlog/i.test(pill.text));
});
