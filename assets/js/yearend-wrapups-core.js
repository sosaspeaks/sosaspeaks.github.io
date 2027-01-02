/* ==========================================================================
   SosaSpins — Annual Year-End Wrap-Up Awards Core Module
   Shared between studio.html, article.html, and Node unit tests.
   Zero-build vanilla ES6+ UMD pattern matching challenge-wrapups-core.js.
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaYearEndWrapups = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ACT_ORDER = ["act1", "act2", "act3"];

  function getActMeta(actId, year) {
    const yr = Number(year) || new Date().getFullYear();
    const yy = String(yr).slice(-2);
    switch (actId) {
      case "act1":
        return {
          id: "act1",
          label: `Act I — Released in ${yr}`,
          shortTag: `Act I · '${yy}`,
          kicker: `${yr} Releases Only`
        };
      case "act2":
        return {
          id: "act2",
          label: `Act II — Artists of ${yr}`,
          shortTag: "Act II",
          kicker: "Portraits & Year Stats"
        };
      default:
        return {
          id: "act3",
          label: `Act III — ${yr} in Listening`,
          shortTag: "Act III",
          kicker: "Archival · Relistens · Rotation"
        };
    }
  }

  function buildDefaultCategories(year) {
    const yr = Number(year) || new Date().getFullYear();
    const yy = String(yr).slice(-2);
    return [
      // ACT I — RELEASED IN YYYY
      {
        key: "album_of_the_year",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Album of the Year",
        meaning: `Standout full-length releases of ${yr}`,
        icon: "bxs-crown",
        tone: "gold",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_ep",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Best EP / Short Project",
        meaning: `Standout EPs and compact projects released in ${yr}`,
        icon: "bx-disc",
        tone: "teal",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "song_of_the_year",
        act: "act1",
        kind: "track",
        releaseYearOnly: true,
        label: "Song of the Year",
        meaning: `Standout tracks released in ${yr}`,
        icon: "bxs-music",
        tone: "sky",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_single",
        act: "act1",
        kind: "track",
        releaseYearOnly: true,
        singlesOnly: true,
        label: "Best Single",
        meaning: `Favorite standalone or lead singles dropped in ${yr}`,
        icon: "bx-radio-circle-marked",
        tone: "amber",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_production",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Best Production & Sonic World",
        meaning: `Strongest beatwork, mixing, or sound design of ${yr}`,
        icon: "bx-slider-alt",
        tone: "teal",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_album_art",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Best Album Art / Visual World",
        meaning: `Favorite covers and visual packaging from ${yr}`,
        icon: "bx-image",
        tone: "indigo",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_music_video",
        act: "act1",
        kind: "video",
        releaseYearOnly: true,
        label: "Best Music Video",
        meaning: `Standout visual direction, editing, or world-building in a ${yr} music video`,
        icon: "bxs-movie-play",
        tone: "rose",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "best_opener_closer",
        act: "act1",
        kind: "track",
        releaseYearOnly: true,
        allowRoleTag: true,
        label: "Best Opener / Closer",
        meaning: `Strongest first impressions and curtain calls of ${yr}`,
        icon: "bx-transfer-alt",
        tone: "sky",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "sleeper_pick",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Sleeper Pick",
        meaning: `Unexpected listens that massively overdelivered`,
        icon: "bxs-bolt",
        tone: "emerald",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "biggest_letdown",
        act: "act1",
        kind: "album",
        releaseYearOnly: true,
        label: "Biggest Letdown",
        meaning: `Hyped or anticipated releases that fell flat`,
        icon: "bx-trending-down",
        tone: "rose",
        enabled: true,
        placements: [],
        honorableMentions: []
      },

      // ACT II — ARTISTS OF YYYY
      {
        key: "artist_of_the_year",
        act: "act2",
        kind: "artist",
        releaseYearOnly: false,
        allowGateway: true,
        label: "Artist of the Year",
        meaning: `Overall MVP artists across new releases, catalog dives, and rotation`,
        icon: "bxs-star",
        tone: "gold",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "freshman_class",
        act: "act2",
        kind: "yearbook",
        releaseYearOnly: false,
        allowGateway: true,
        label: `Freshman Class of '${yy}`,
        meaning: `Every new-to-me artist discovered in ${yr} — class officers & full directory`,
        icon: "bxs-graduation",
        tone: "emerald",
        enabled: true,
        placements: [],
        roster: [],
        rosterEdited: false,
        honorableMentions: []
      },
      {
        key: "best_discography_dive",
        act: "act2",
        kind: "artist",
        releaseYearOnly: false,
        allowGateway: true,
        label: "Best Discography Deep Dive",
        meaning: `Artists whose back catalogs took over my listening in ${yr}`,
        icon: "bx-layer",
        tone: "indigo",
        enabled: true,
        placements: [],
        honorableMentions: []
      },

      // ACT III — YYYY IN LISTENING (ARCHIVAL, RELISTENS & ROTATION)
      {
        key: "first_time_classic",
        act: "act3",
        kind: "album",
        releaseYearOnly: false,
        archivalOnly: true,
        label: "First-Time Classic / Catalog Discovery",
        meaning: `Pre-${yr} albums heard for the first time this year`,
        icon: "bx-time-five",
        tone: "amber",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "apology_award",
        act: "act3",
        kind: "album",
        releaseYearOnly: false,
        label: 'The "I Owe You an Apology" Award',
        meaning: `Biggest relisten and recalibration turnarounds logged in ${yr}`,
        icon: "bx-revision",
        tone: "violet",
        enabled: true,
        placements: [],
        honorableMentions: []
      },
      {
        key: "replay_magnet",
        act: "act3",
        kind: "mixed",
        releaseYearOnly: false,
        label: "The Replay Magnet",
        meaning: `Albums or tracks kept in heaviest rotation all year`,
        icon: "bx-repeat",
        tone: "sky",
        enabled: true,
        placements: [],
        honorableMentions: []
      }
    ];
  }

  function normKey(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function stripTrackBrackets(raw) {
    return String(raw || "")
      .trim()
      .replace(/^["“]|["”]$/g, "")
      .replace(/\[([^\[\]]{1,80})\]/g, (f, i) => (/^\d+(?::\d{2})?$/.test(i.trim()) ? f : i.trim()));
  }

  function defaultEsc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseLogYear(logDate) {
    const s = String(logDate || "").trim();
    if (!s) return null;
    // ISO YYYY-MM-DD or YYYY/MM/DD
    let m = /^(\d{4})[-/]/.exec(s);
    if (m) return parseInt(m[1], 10);
    // MM/DD/YYYY or M/D/YYYY
    m = /^\d{1,2}\/\d{1,2}\/(\d{4})$/.exec(s);
    if (m) return parseInt(m[1], 10);
    // MM/DD/YY or M/D/YY
    m = /^\d{1,2}\/\d{1,2}\/(\d{2})$/.exec(s);
    if (m) {
      const yy = parseInt(m[1], 10);
      return yy >= 70 ? 1900 + yy : 2000 + yy;
    }
    const parsed = new Date(s);
    return Number.isFinite(parsed.getTime()) ? parsed.getUTCFullYear() : null;
  }

  function parseRuntimeMinutes(runtimeStr) {
    const s = String(runtimeStr || "").trim().toLowerCase();
    if (!s) return 0;
    let mins = 0;
    const h = /(\d+)\s*h/.exec(s);
    const m = /(\d+)\s*m/.exec(s);
    const sec = /(\d+)\s*s/.exec(s);
    if (h) mins += parseInt(h[1], 10) * 60;
    if (m) mins += parseInt(m[1], 10);
    if (sec) mins += parseInt(sec[1], 10) / 60;
    if (!h && !m && !sec) {
      const colon = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(s);
      if (colon) {
        if (colon[3] !== undefined) {
          mins = parseInt(colon[1], 10) * 60 + parseInt(colon[2], 10) + parseInt(colon[3], 10) / 60;
        } else {
          mins = parseInt(colon[1], 10) + parseInt(colon[2], 10) / 60;
        }
      }
    }
    return mins;
  }

  function filterSpinsForYear(spins, year) {
    const yr = Number(year);
    if (!Array.isArray(spins) || !Number.isFinite(yr)) return [];
    return spins.filter((s) => parseLogYear(s && s.log_date) === yr);
  }

  function computeYearlyStats(allSpins, year) {
    const yr = Number(year) || new Date().getFullYear();
    const yearSpins = filterSpinsForYear(allSpins, yr);
    const totalSpins = yearSpins.length;

    let releasesCount = 0;
    let archivalCount = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    let fiveStarCount = 0;
    let totalMinutes = 0;
    const artistSet = new Set();

    yearSpins.forEach((s) => {
      const relYr = Number(s.year);
      if (relYr === yr) releasesCount++;
      else archivalCount++;

      const aKey = normKey(s.artist);
      if (aKey) artistSet.add(aKey);

      const r = s.rating !== null && s.rating !== undefined && s.rating !== "" ? Number(s.rating) : NaN;
      if (Number.isFinite(r)) {
        ratingSum += r;
        ratingCount++;
        if (r >= 4.99) fiveStarCount++;
      }

      totalMinutes += parseRuntimeMinutes(s.runtime);
    });

    const releasesPct = totalSpins > 0 ? Math.round((releasesCount / totalSpins) * 100) : 0;
    const archivalPct = totalSpins > 0 ? Math.max(0, 100 - releasesPct) : 0;

    return {
      year: yr,
      totalSpins,
      releasesCount,
      archivalCount,
      releasesPct,
      archivalPct,
      uniqueArtists: artistSet.size,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      fiveStarCount,
      totalHours: Math.round(totalMinutes / 60)
    };
  }

  function extractYearTrackPool(spins, year, { releaseYearOnly = true, singlesOnly = false } = {}) {
    const yr = Number(year);
    const yearSpins = filterSpinsForYear(spins, yr);
    let filtered = releaseYearOnly
      ? yearSpins.filter((s) => Number(s.year) === yr)
      : yearSpins;
    if (singlesOnly) {
      filtered = filtered.filter((s) => String(s.type || "").trim().toLowerCase() === "single");
    }

    const pool = [];
    const seen = new Set();

    const push = (entry) => {
      if (!entry.trackTitle || !entry.artist) return;
      const key = `${normKey(entry.artist)}::${normKey(entry.trackTitle)}`;
      if (seen.has(key)) {
        const existing = pool.find((p) => `${normKey(p.artist)}::${normKey(p.trackTitle)}` === key);
        if (existing) {
          if (!existing.trackUrl && entry.trackUrl) existing.trackUrl = entry.trackUrl;
          if (existing.trackRating == null && entry.trackRating != null) existing.trackRating = entry.trackRating;
          if (entry.isFav) existing.isFav = true;
          if (entry.isOpener) existing.isOpener = true;
          if (entry.isCloser) existing.isCloser = true;
        }
        return;
      }
      seen.add(key);
      pool.push(entry);
    };

    filtered.forEach((s) => {
      const artist = String(s.artist || "").trim();
      const album = String(s.title || "").trim();
      const coverUrl = String(s.cover_url || "").trim();
      const relYear = s.year || null;
      const albumRating = s.rating !== null && s.rating !== undefined ? Number(s.rating) : null;
      const isSingle = String(s.type || "").trim().toLowerCase() === "single";

      const trList = Array.isArray(s.track_ratings) ? s.track_ratings : [];
      trList.forEach((tr, idx) => {
        if (!tr || !tr.title) return;
        const cleanTitle = stripTrackBrackets(tr.title);
        if (!cleanTitle || cleanTitle.startsWith("http")) return;
        const rNum = tr.rating !== null && tr.rating !== undefined && tr.rating !== "" ? Number(tr.rating) : null;
        push({
          spinId: s.id,
          artist,
          album,
          year: relYear,
          coverUrl,
          trackTitle: cleanTitle,
          trackUrl: tr.url ? String(tr.url).trim() : "",
          trackRating: Number.isFinite(rNum) ? rNum : null,
          albumRating: Number.isFinite(albumRating) ? albumRating : null,
          isFav: false,
          isSingle,
          isOpener: trList.length > 1 && idx === 0,
          isCloser: trList.length > 1 && idx === trList.length - 1
        });
      });

      const rawFavs = Array.isArray(s.fav_tracks)
        ? s.fav_tracks
        : (typeof s.fav_tracks === "string" && s.fav_tracks.trim() ? s.fav_tracks.split(/\s*;\s*/) : []);
      rawFavs.forEach((raw) => {
        const parts = String(raw || "").split("|");
        const cleanTitle = stripTrackBrackets(parts[0] || "");
        const url = parts[1] ? parts[1].trim() : (isSingle && String(raw).startsWith("http") ? String(raw).trim() : "");
        if (!cleanTitle || cleanTitle.startsWith("http")) return;
        push({
          spinId: s.id,
          artist,
          album: isSingle ? "" : album,
          year: relYear,
          coverUrl,
          trackTitle: cleanTitle,
          trackUrl: url,
          trackRating: null,
          albumRating: Number.isFinite(albumRating) ? albumRating : null,
          isFav: true,
          isSingle,
          isOpener: false,
          isCloser: false
        });
      });

      if (isSingle && album) {
        const firstUrl = rawFavs.length && String(rawFavs[0]).includes("|")
          ? String(rawFavs[0]).split("|")[1].trim()
          : (rawFavs.length && String(rawFavs[0]).startsWith("http") ? String(rawFavs[0]).trim() : "");
        push({
          spinId: s.id,
          artist,
          album: "",
          year: relYear,
          coverUrl,
          trackTitle: album,
          trackUrl: firstUrl,
          trackRating: Number.isFinite(albumRating) ? albumRating : null,
          albumRating: Number.isFinite(albumRating) ? albumRating : null,
          isFav: true,
          isSingle: true,
          isOpener: false,
          isCloser: false
        });
      }
    });

    return pool;
  }

  function computeArtistSummaries(allSpins, year, artistProfiles = [], topArtists = []) {
    const yr = Number(year);
    const earliestYearByArtist = new Map();
    const portraitByArtist = new Map();

    (artistProfiles || []).forEach((p) => {
      if (!p) return;
      const img = String(p.portrait_url || p.custom_image || p.image_url || p.avatar_url || p.photo_url || "").trim();
      if (!img) return;
      const names = [p.canonical_artist, p.artist_name, p.artist, p.name]
        .concat(Array.isArray(p.aliases) ? p.aliases : []);
      names.forEach((n) => {
        const k = normKey(n);
        if (k) portraitByArtist.set(k, img);
      });
    });
    (topArtists || []).forEach((t) => {
      if (!t) return;
      const k = normKey(t.artist || t.artist_name || t.canonical_artist || t.name);
      const img = String(t.custom_image || t.portrait_url || t.image_url || t.avatar_url || "").trim();
      if (k && img && !portraitByArtist.has(k)) portraitByArtist.set(k, img);
    });

    (allSpins || []).forEach((s) => {
      const k = normKey(s && s.artist);
      const lyr = parseLogYear(s && s.log_date);
      if (!k || !Number.isFinite(lyr)) return;
      const prev = earliestYearByArtist.get(k);
      if (prev === undefined || lyr < prev) earliestYearByArtist.set(k, lyr);
    });

    const yearSpins = filterSpinsForYear(allSpins, yr);
    const byArtist = new Map();

    yearSpins.forEach((s) => {
      const name = String(s.artist || "").trim();
      const k = normKey(name);
      if (!k) return;
      let entry = byArtist.get(k);
      if (!entry) {
        entry = {
          artist: name,
          key: k,
          spinCount: 0,
          ratingSum: 0,
          ratingCount: 0,
          fiveStarCount: 0,
          portraitUrl: portraitByArtist.get(k) || "",
          fallbackCoverUrl: "",
          isFreshman: earliestYearByArtist.get(k) === yr,
          bestSpin: null,
          spins: []
        };
        byArtist.set(k, entry);
      }
      entry.spinCount++;
      entry.spins.push(s);
      if (!entry.fallbackCoverUrl && s.cover_url) entry.fallbackCoverUrl = s.cover_url;
      const r = s.rating !== null && s.rating !== undefined && s.rating !== "" ? Number(s.rating) : NaN;
      if (Number.isFinite(r)) {
        entry.ratingSum += r;
        entry.ratingCount++;
        if (r >= 4.99) entry.fiveStarCount++;
        if (!entry.bestSpin || r > (Number(entry.bestSpin.rating) || 0)) {
          entry.bestSpin = s;
        }
      } else if (!entry.bestSpin) {
        entry.bestSpin = s;
      }
    });

    return Array.from(byArtist.values()).map((e) => ({
      artist: e.artist,
      key: e.key,
      spinCount: e.spinCount,
      avgRating: e.ratingCount > 0 ? Number((e.ratingSum / e.ratingCount).toFixed(2)) : null,
      fiveStarCount: e.fiveStarCount,
      portraitUrl: e.portraitUrl || e.fallbackCoverUrl || "",
      hasRealPortrait: Boolean(e.portraitUrl),
      isFreshman: e.isFreshman,
      gatewayAlbum: e.bestSpin ? String(e.bestSpin.title || "").trim() : "",
      gatewaySpinId: e.bestSpin ? e.bestSpin.id : null
    }));
  }

  function parseRatingShiftDelta(spin) {
    if (!spin) return null;
    const raw = String(spin.rating_shift || "").trim();
    const m = /([0-9]+(?:\.[0-9]+)?)\s*(?:->|→)\s*([0-9]+(?:\.[0-9]+)?)/.exec(raw);
    if (m) {
      const prev = parseFloat(m[1]);
      const curr = parseFloat(m[2]);
      if (Number.isFinite(prev) && Number.isFinite(curr)) {
        return { prev, curr, delta: Number((curr - prev).toFixed(2)), label: `${prev.toFixed(1)} → ${curr.toFixed(1)}` };
      }
    }
    return null;
  }

  function spinToPlacement(spin, rank, extra = {}) {
    return Object.assign(
      {
        rank,
        spinId: spin.id ?? null,
        artist: String(spin.artist || "").trim(),
        title: String(spin.title || "").trim(),
        year: spin.year || null,
        coverUrl: String(spin.cover_url || "").trim(),
        rating: spin.rating !== null && spin.rating !== undefined && spin.rating !== "" ? Number(spin.rating) : null,
        note: ""
      },
      extra
    );
  }

  function trackToPlacement(track, rank, extra = {}) {
    return Object.assign(
      {
        rank,
        spinId: track.spinId ?? null,
        artist: track.artist,
        title: track.album || "",
        trackTitle: track.trackTitle,
        trackUrl: track.trackUrl || "",
        year: track.year || null,
        coverUrl: track.coverUrl || "",
        rating: track.trackRating ?? track.albumRating ?? null,
        roleTag: track.isOpener ? "Opener" : track.isCloser ? "Closer" : "",
        note: ""
      },
      extra
    );
  }

  const YEARBOOK_OFFICER_ROLES = ["Valedictorian", "Salutatorian", "Class President"];

  function isYearbookCategory(category) {
    if (!category) return false;
    return category.kind === "yearbook" || category.layout === "yearbook";
  }

  function artistToPlacement(summary, rank, extra = {}) {
    return Object.assign(
      {
        rank,
        artist: summary.artist,
        title: summary.artist,
        coverUrl: summary.portraitUrl || "",
        customImage: "",
        roleTitle: "",
        spinCount: summary.spinCount,
        avgRating: summary.avgRating,
        gatewayAlbum: summary.gatewayAlbum || "",
        gatewaySpinId: summary.gatewaySpinId ?? null,
        note: ""
      },
      extra
    );
  }

  function artistToRosterEntry(summary, extra = {}) {
    return Object.assign(
      {
        artist: summary.artist,
        coverUrl: summary.portraitUrl || "",
        customImage: "",
        spinCount: summary.spinCount,
        avgRating: summary.avgRating,
        gatewayAlbum: summary.gatewayAlbum || "",
        gatewaySpinId: summary.gatewaySpinId ?? null,
        note: ""
      },
      extra
    );
  }

  function autoSuggestYearbookRoster(category, { allSpins = [], artistProfiles = [], topArtists = [], year } = {}) {
    const yr = Number(year) || new Date().getFullYear();
    const summaries = computeArtistSummaries(allSpins, yr, artistProfiles, topArtists);
    const key = String((category && category.key) || "").toLowerCase();
    const freshmenOnly = key.includes("freshman") || !(category && category.includeReturning);
    const pool = freshmenOnly ? summaries.filter((a) => a.isFreshman) : summaries;
    const sorted = pool
      .slice()
      .sort((a, b) => (b.spinCount * 0.6 + (b.avgRating || 0)) - (a.spinCount * 0.6 + (a.avgRating || 0)));
    return sorted.map((a) => artistToRosterEntry(a));
  }

  function autoSuggestPlacements(category, { allSpins = [], artistProfiles = [], topArtists = [], year }) {
    const yr = Number(year) || new Date().getFullYear();
    const yearSpins = filterSpinsForYear(allSpins, yr);
    const dedupeSpins = (list) => {
      const seen = new Set();
      const out = [];
      for (const s of list) {
        const k = `${normKey(s.artist)}::${normKey(s.title)}`;
        if (!k || seen.has(k)) continue;
        seen.add(k);
        out.push(s);
      }
      return out;
    };

    const scopeSpins = dedupeSpins(
      category.releaseYearOnly
        ? yearSpins.filter((s) => Number(s.year) === yr)
        : category.archivalOnly
          ? yearSpins.filter((s) => Number(s.year) > 0 && Number(s.year) < yr && !s.relisten)
          : yearSpins
    );

    const key = String(category.key || "").toLowerCase();

    if (category.kind === "artist" || category.kind === "yearbook") {
      const summaries = computeArtistSummaries(allSpins, yr, artistProfiles, topArtists);
      if (category.kind === "yearbook" || key.includes("freshman")) {
        const freshmen = summaries
          .filter((a) => a.isFreshman)
          .sort((a, b) => (b.spinCount * 0.6 + (b.avgRating || 0)) - (a.spinCount * 0.6 + (a.avgRating || 0)));
        return freshmen.slice(0, 3).map((a, idx) =>
          artistToPlacement(a, idx + 1, {
            roleTitle: YEARBOOK_OFFICER_ROLES[idx] || ""
          })
        );
      }
      if (key.includes("discography") || key.includes("dive")) {
        const dives = summaries
          .slice()
          .sort((a, b) => b.spinCount - a.spinCount || (b.avgRating || 0) - (a.avgRating || 0));
        return dives.slice(0, 3).map((a, idx) => artistToPlacement(a, idx + 1));
      }
      // Artist of the Year: weighted blend of avg rating + spin count + 5-star hits
      const mvps = summaries
        .slice()
        .sort((a, b) => ((b.avgRating || 0) * 1.4 + Math.min(b.spinCount, 8) * 0.45 + b.fiveStarCount * 0.8) - ((a.avgRating || 0) * 1.4 + Math.min(a.spinCount, 8) * 0.45 + a.fiveStarCount * 0.8));
      return mvps.slice(0, 3).map((a, idx) => artistToPlacement(a, idx + 1));
    }

    if (category.kind === "video") {
      const pool = extractYearTrackPool(allSpins, yr, { releaseYearOnly: !!category.releaseYearOnly })
        .filter((t) => extractYouTubeId(t.trackUrl));
      return pool.slice(0, 3).map((t, idx) =>
        trackToPlacement(t, idx + 1, {
          videoUrl: t.trackUrl || "",
          director: "",
          coverUrl: getYouTubeThumbUrl(t.trackUrl) || t.coverUrl || ""
        })
      );
    }

    if (category.kind === "track") {
      const isSinglesOnly = Boolean(category.singlesOnly) || key.includes("single");
      const pool = extractYearTrackPool(allSpins, yr, {
        releaseYearOnly: !!category.releaseYearOnly,
        singlesOnly: isSinglesOnly
      });
      let candidates = pool;
      if (isSinglesOnly) {
        candidates = pool.filter((t) => t.isSingle);
      } else if (key.includes("opener") || key.includes("closer")) {
        const bookends = pool.filter((t) => t.isOpener || t.isCloser);
        if (bookends.length) candidates = bookends;
      }
      const sorted = candidates
        .slice()
        .sort((a, b) => {
          const scoreA = (a.trackRating ?? a.albumRating ?? 0) + (a.isFav ? 0.45 : 0) + (a.trackUrl ? 0.1 : 0);
          const scoreB = (b.trackRating ?? b.albumRating ?? 0) + (b.isFav ? 0.45 : 0) + (b.trackUrl ? 0.1 : 0);
          return scoreB - scoreA;
        });
      return sorted.slice(0, 3).map((t, idx) => trackToPlacement(t, idx + 1));
    }

    // Album / Mixed categories
    if (key.includes("apology")) {
      const shifted = yearSpins
        .map((s) => ({ s, info: parseRatingShiftDelta(s) }))
        .filter((x) => x.info && x.info.delta > 0)
        .sort((a, b) => b.info.delta - a.info.delta || b.info.curr - a.info.curr);
      return dedupeSpins(shifted.map((x) => x.s))
        .slice(0, 3)
        .map((s, idx) => {
          const info = parseRatingShiftDelta(s);
          return spinToPlacement(s, idx + 1, {
            ratingShift: info ? info.label : "",
            delta: info ? info.delta : null
          });
        });
    }

    if (key.includes("best_ep") || key.includes("ep")) {
      const eps = scopeSpins.filter((s) => {
        const t = String(s.type || "").toLowerCase();
        const mins = parseRuntimeMinutes(s.runtime);
        return t === "ep" || (mins > 0 && mins <= 26 && t !== "single");
      });
      const ranked = (eps.length ? eps : scopeSpins)
        .slice()
        .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
      return ranked.slice(0, 3).map((s, idx) => spinToPlacement(s, idx + 1));
    }

    if (key.includes("sleeper")) {
      const sleepers = scopeSpins
        .filter((s) => Number(s.rating) >= 3.5)
        .slice()
        .sort((a, b) => {
          const diffA = Number.isFinite(Number(a.rym_rating)) ? Number(a.rating) - Number(a.rym_rating) : (Number(a.rating) || 0) - 3.3;
          const diffB = Number.isFinite(Number(b.rym_rating)) ? Number(b.rating) - Number(b.rym_rating) : (Number(b.rating) || 0) - 3.3;
          return diffB - diffA;
        });
      return sleepers.slice(0, 3).map((s, idx) => spinToPlacement(s, idx + 1));
    }

    if (key.includes("letdown")) {
      const letdowns = scopeSpins
        .filter((s) => Number.isFinite(Number(s.rating)))
        .slice()
        .sort((a, b) => {
          const diffA = Number.isFinite(Number(a.rym_rating)) ? Number(a.rym_rating) - Number(a.rating) : 3.5 - Number(a.rating);
          const diffB = Number.isFinite(Number(b.rym_rating)) ? Number(b.rym_rating) - Number(b.rating) : 3.5 - Number(b.rating);
          return diffB - diffA;
        });
      return letdowns.slice(0, 3).map((s, idx) => spinToPlacement(s, idx + 1));
    }

    // Default album ranker: highest rated (excluding singles for Album of the Year)
    const filteredAlbums = key === "album_of_the_year"
      ? scopeSpins.filter((s) => {
          const t = String(s.type || "").toLowerCase();
          return t !== "single" && t !== "ep";
        })
      : scopeSpins;
    const ranked = (filteredAlbums.length ? filteredAlbums : scopeSpins)
      .slice()
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
    return ranked.slice(0, 3).map((s, idx) => spinToPlacement(s, idx + 1));
  }

  function normalizeWrapupRecord(raw, year) {
    const yr = Number((raw && raw.year) || year) || new Date().getFullYear();
    const defaults = buildDefaultCategories(yr);
    let categories = [];

    if (raw && Array.isArray(raw.categories) && raw.categories.length > 0) {
      categories = raw.categories.map((c, idx) => {
        const key = String(c.key || `custom_${idx + 1}`).trim();
        let kind = ["album", "artist", "yearbook", "track", "mixed", "video"].includes(c.kind) ? c.kind : "album";
        // Seamless upgrade for saved Freshman Class categories into Yearbook layout unless explicitly switched
        if (key === "freshman_class" && kind === "artist" && !c.kindExplicit) {
          kind = "yearbook";
        }
        return {
          key,
          act: ACT_ORDER.includes(c.act) ? c.act : "act1",
          kind,
          kindExplicit: Boolean(c.kindExplicit),
          releaseYearOnly: Boolean(c.releaseYearOnly),
          archivalOnly: Boolean(c.archivalOnly),
          singlesOnly: Boolean(c.singlesOnly) || key.toLowerCase().includes("single"),
          allowRoleTag: Boolean(c.allowRoleTag),
          allowGateway: Boolean(c.allowGateway) || kind === "artist" || kind === "yearbook",
          label: String(c.label || "Untitled Award").trim(),
          meaning: String(c.meaning || "").trim(),
          icon: String(c.icon || "bxs-award").trim(),
          tone: String(c.tone || "emerald").trim(),
          enabled: c.enabled !== false,
          rosterEdited: Boolean(c.rosterEdited),
          placements: Array.isArray(c.placements)
            ? c.placements.slice(0, 3).map((p, pIdx) => ({
                rank: p.rank || pIdx + 1,
                spinId: p.spinId ?? null,
                artist: String(p.artist || "").trim(),
                title: String(p.title || "").trim(),
                trackTitle: String(p.trackTitle || "").trim(),
                trackUrl: String(p.trackUrl || "").trim(),
                videoUrl: String(p.videoUrl || p.trackUrl || "").trim(),
                director: String(p.director || "").trim(),
                year: p.year || null,
                coverUrl: String(p.coverUrl || "").trim(),
                customImage: String(p.customImage || "").trim(),
                roleTitle: String(p.roleTitle || "").trim(),
                rating: p.rating !== null && p.rating !== undefined && p.rating !== "" ? Number(p.rating) : null,
                ratingShift: String(p.ratingShift || "").trim(),
                delta: p.delta ?? null,
                roleTag: String(p.roleTag || "").trim(),
                spinCount: p.spinCount ?? null,
                avgRating: p.avgRating ?? null,
                gatewayAlbum: String(p.gatewayAlbum || "").trim(),
                gatewaySpinId: p.gatewaySpinId ?? null,
                note: String(p.note || "").trim()
              }))
            : [],
          roster: Array.isArray(c.roster)
            ? c.roster
                .map((r) => ({
                  artist: String((r && (r.artist || r.title)) || "").trim(),
                  coverUrl: String((r && r.coverUrl) || "").trim(),
                  customImage: String((r && r.customImage) || "").trim(),
                  spinCount: r && r.spinCount != null && r.spinCount !== "" ? Number(r.spinCount) : null,
                  avgRating: r && r.avgRating != null && r.avgRating !== "" ? Number(r.avgRating) : null,
                  gatewayAlbum: String((r && r.gatewayAlbum) || "").trim(),
                  gatewaySpinId: (r && r.gatewaySpinId) ?? null,
                  note: String((r && r.note) || "").trim()
                }))
                .filter((r) => r.artist)
            : [],
          honorableMentions: Array.isArray(c.honorableMentions)
            ? c.honorableMentions.map((h) => (typeof h === "string" ? { label: h.trim() } : h)).filter((h) => h && (h.label || h.title || h.artist))
            : []
        };
      });
    } else {
      categories = defaults;
    }

    return {
      year: yr,
      title: String((raw && raw.title) || `The ${yr} SosaSpins Year-End Awards`).trim(),
      subtitle: String((raw && raw.subtitle) || `The albums, songs, and artists that defined my ${yr} in listening.`).trim(),
      status: raw && raw.status === "published" ? "published" : "draft",
      article_slug: raw && raw.article_slug ? String(raw.article_slug).trim() : `yearend-wrapup-${yr}`,
      categories,
      stats_override: raw && raw.stats_override ? raw.stats_override : null
    };
  }

  function parseYearEndShortcodes(html) {
    const src = String(html || "");
    const summaries = [];
    const awards = [];
    const sumRe = /\[\[yearend-summary:(\d{4})\]\]/gi;
    const awRe = /\[\[yearend-award:(\d{4}):([a-z0-9_-]+)\]\]/gi;
    let m;
    while ((m = sumRe.exec(src)) !== null) {
      summaries.push({ raw: m[0], year: parseInt(m[1], 10) });
    }
    while ((m = awRe.exec(src)) !== null) {
      awards.push({ raw: m[0], year: parseInt(m[1], 10), key: m[2] });
    }
    return { summaries, awards };
  }

  function scaffoldYearEndArticleHtml(wrapup) {
    const norm = normalizeWrapupRecord(wrapup, wrapup && wrapup.year);
    const yr = norm.year;
    const enabled = norm.categories.filter((c) => c.enabled !== false);
    const lines = [];

    lines.push(`[[yearend-summary:${yr}]]`);
    lines.push("");
    lines.push(`<p class="post-text">Write your intro for ${yr} in listening here — set the stage before diving into the three acts of awards.</p>`);

    ACT_ORDER.forEach((actId) => {
      const actCats = enabled.filter((c) => c.act === actId);
      if (!actCats.length) return;
      const meta = getActMeta(actId, yr);
      lines.push("");
      lines.push(`<h2 class="sub-heading">${meta.label}</h2>`);
      actCats.forEach((cat) => {
        lines.push("");
        lines.push(`[[yearend-award:${yr}:${cat.key}]]`);
        lines.push(`<p class="post-text"><!-- Optional deeper commentary on ${cat.label} --></p>`);
      });
    });

    return lines.join("\n").trim() + "\n";
  }

  function extractYouTubeId(rawUrl) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "";
    try {
      const u = new URL(clean);
      const host = u.hostname.toLowerCase().replace(/^www\./, "");
      if (host === "youtu.be") {
        const seg = u.pathname.replace(/^\/+/, "").split("/")[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : "";
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
        const v = u.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = /^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/.exec(u.pathname);
        if (m) return m[1];
      }
    } catch (_) {}
    return "";
  }

  function getYouTubeThumbUrl(rawUrl) {
    const id = extractYouTubeId(rawUrl);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  }

  function getYouTubeEmbedUrl(rawUrl) {
    const id = extractYouTubeId(rawUrl);
    return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : "";
  }

  function renderStarsGlyphs(rating) {
    const val = Number(rating);
    if (!Number.isFinite(val)) return "";
    const rounded = Math.round(val * 2) / 2;
    let out = "";
    for (let i = 1; i <= 5; i++) {
      if (rounded >= i) out += `<i class="bx bxs-star" aria-hidden="true"></i>`;
      else if (rounded >= i - 0.5) out += `<i class="bx bxs-star-half" aria-hidden="true"></i>`;
      else out += `<i class="bx bx-star" aria-hidden="true"></i>`;
    }
    return `<span class="ye-stars" aria-hidden="true">${out}</span>`;
  }

  function renderMarginTocHtml(wrapup, { esc = defaultEsc } = {}) {
    const norm = normalizeWrapupRecord(wrapup, wrapup && wrapup.year);
    const yr = norm.year;
    const enabled = norm.categories.filter((c) => c.enabled !== false);
    if (!enabled.length) return "";

    const groupsHtml = ACT_ORDER.map((actId) => {
      const cats = enabled.filter((c) => c.act === actId);
      if (!cats.length) return "";
      const meta = getActMeta(actId, yr);
      const links = cats
        .map((c) => {
          const targetId = `ye-award-${yr}-${c.key}`;
          const isGold = c.tone === "gold" || c.key === "album_of_the_year";
          return `<a href="#${esc(targetId)}" class="ye-toc-link${isGold ? " is-gold" : ""}" data-ye-toc-target="${esc(targetId)}"><span class="ye-toc-dot" aria-hidden="true"></span><span>${esc(c.label)}</span></a>`;
        })
        .join("");
      return `
        <div class="ye-toc-group">
          <div class="ye-toc-act">${esc(meta.shortTag)}</div>
          ${links}
        </div>
      `;
    }).filter(Boolean).join("");

    if (!groupsHtml) return "";
    return `
      <aside class="ye-margin-toc" id="yeMarginToc" aria-label="${esc(yr)} Year-End Awards Contents">
        <div class="ye-toc-kicker">On This Page</div>
        ${groupsHtml}
      </aside>
    `;
  }

  function renderSummaryBannerHtml(wrapup, stats, { esc = defaultEsc } = {}) {
    const norm = normalizeWrapupRecord(wrapup, (stats && stats.year) || (wrapup && wrapup.year));
    const yr = norm.year;
    const yy = String(yr).slice(-2);
    const st = Object.assign(
      {
        totalSpins: 0,
        releasesCount: 0,
        archivalCount: 0,
        releasesPct: 0,
        archivalPct: 0,
        uniqueArtists: 0,
        avgRating: null,
        fiveStarCount: 0,
        totalHours: 0
      },
      stats || {},
      norm.stats_override || {}
    );

    const enabled = norm.categories.filter((c) => c.enabled !== false);
    const mobileGroups = ACT_ORDER.map((actId) => {
      const cats = enabled.filter((c) => c.act === actId);
      if (!cats.length) return "";
      const meta = getActMeta(actId, yr);
      const links = cats
        .map((c) => {
          const isGold = c.tone === "gold" || c.key === "album_of_the_year";
          return `<a href="#ye-award-${esc(yr)}-${esc(c.key)}" class="ye-mobile-toc-link${isGold ? " is-gold" : ""}">${esc(c.label)}</a>`;
        })
        .join("");
      return `
        <div class="ye-mobile-toc-group">
          <div class="ye-mobile-toc-act">${esc(meta.label)}</div>
          <div class="ye-mobile-toc-links">${links}</div>
        </div>
      `;
    }).filter(Boolean).join("");

    return `
      <section class="ye-summary-s1" aria-label="${esc(yr)} Year-End Listening Summary">
        <div class="ye-s1-ribbon">
          <div class="ye-s1-cell is-split">
            <div class="ye-s1-top-row">
              <span class="ye-s1-num is-green">${esc(st.totalSpins)}</span>
              <span class="ye-s1-inline-lbl">Spins Logged</span>
            </div>
            <div class="ye-split-bar" aria-hidden="true">
              <span class="ye-split-new" style="width:${esc(st.releasesPct)}%;"></span>
              <span class="ye-split-arch" style="width:${esc(st.archivalPct)}%;"></span>
            </div>
            <div class="ye-split-legend">${esc(st.releasesCount)} from '${esc(yy)} (${esc(st.releasesPct)}%) · ${esc(st.archivalCount)} Backlog</div>
          </div>
          <div class="ye-s1-cell">
            <div class="ye-s1-num">${esc(st.uniqueArtists)}</div>
            <div class="ye-s1-lbl">Unique Artists</div>
          </div>
          <div class="ye-s1-cell">
            <div class="ye-s1-num is-gold">${st.avgRating !== null ? `${esc(st.avgRating.toFixed(2))}★` : "—"}</div>
            <div class="ye-s1-lbl">Avg Rating</div>
          </div>
          <div class="ye-s1-cell">
            <div class="ye-s1-num is-gold">${esc(st.fiveStarCount)}</div>
            <div class="ye-s1-lbl">5.0★ Classics</div>
          </div>
          <div class="ye-s1-cell">
            <div class="ye-s1-num">${esc(st.totalHours)}h</div>
            <div class="ye-s1-lbl">Logged Time</div>
          </div>
        </div>
        ${mobileGroups ? `
          <details class="ye-mobile-toc">
            <summary class="ye-mobile-toc-summary">
              <span><i class="bx bx-list-ul" aria-hidden="true"></i> Jump to an Award (${esc(enabled.length)} Categories)</span>
              <i class="bx bx-chevron-down ye-mobile-toc-caret" aria-hidden="true"></i>
            </summary>
            <div class="ye-mobile-toc-body">${mobileGroups}</div>
          </details>
        ` : ""}
      </section>
    `;
  }

  function formatAh2Title(label, esc = defaultEsc) {
    const clean = String(label || "Award").trim();
    const parts = clean.split(/\s+/);
    if (parts.length <= 1) return esc(clean);
    const last = parts.pop();
    return `${esc(parts.join(" "))} <em>${esc(last)}</em>`;
  }

  function renderAh2HeaderHtml(category, { year, kickerText, watermarkText, esc = defaultEsc } = {}) {
    const yr = Number(year) || new Date().getFullYear();
    const tone = (category && category.tone) || "emerald";
    const icon = (category && category.icon) || "bxs-award";
    const wm = watermarkText || String(yr);
    return `
      <header class="ye-ah2-head tone-${esc(tone)}">
        <div class="ye-ah2-watermark" aria-hidden="true">${esc(wm)}</div>
        <div class="ye-ah2-head-inner">
          <span class="ye-ah2-kicker"><i class="bx ${esc(icon)}" aria-hidden="true"></i> ${esc(kickerText)}</span>
          <h3 class="ye-ah2-title">${formatAh2Title(category && category.label, esc)}</h3>
          ${category && category.meaning ? `<div class="ye-ah2-meaning">${esc(category.meaning)}</div>` : ""}
        </div>
      </header>
    `;
  }

  function resolveArtistPortraitUrl(entry, artistInfo, normAsset = (u) => u) {
    // 1. Per-wrap-up / per-yearbook custom image override ALWAYS wins and never mutates universal profiles
    if (entry && entry.customImage && String(entry.customImage).trim()) {
      return normAsset(String(entry.customImage).trim());
    }
    const savedCover = (entry && entry.coverUrl && String(entry.coverUrl).trim()) || "";
    const savedIsCoverFallback = Boolean(savedCover) && /\/covers\//i.test(savedCover);
    if (artistInfo && artistInfo.hasRealPortrait && (!savedCover || savedIsCoverFallback)) {
      return normAsset(artistInfo.portraitUrl);
    }
    return normAsset(savedCover || (artistInfo && artistInfo.portraitUrl) || "assets/images/spins/placeholder.png");
  }

  function renderHonorableMentionsHtml(category, { isArtist = false, esc = defaultEsc } = {}) {
    const hmList = (category && category.honorableMentions ? category.honorableMentions : [])
      .map((h) => (typeof h === "string" ? h : (h.label || [h.title, h.artist ? `(${h.artist})` : ""].filter(Boolean).join(" "))))
      .filter(Boolean);
    if (!hmList.length) return "";
    return `
      <div class="ye-fg-hm">
        <span class="ye-hm-kicker">${isArtist ? "Also Discovered:" : "Honorable Mentions:"}</span>
        <span class="ye-hm-items">${hmList.map(esc).join(" · ")}</span>
      </div>
    `;
  }

  function buildActKicker(category, year, suffix) {
    const yr = Number(year) || new Date().getFullYear();
    const yy = String(yr).slice(-2);
    const actPrefix = category.act === "act2"
      ? `ACT II · ARTISTS OF ${yr}`
      : category.act === "act3"
        ? `ACT III · ALL '${yy} LOGS`
        : category.releaseYearOnly
          ? `ACT I · ${yr} RELEASES`
          : `ACT I · ALL '${yy} LOGS`;
    return suffix ? `${actPrefix} · ${suffix}` : actPrefix;
  }

  function renderYb3bYearbookHtml(category, { year, artistMap, esc = defaultEsc, normAsset = (u) => u } = {}) {
    const yr = Number(year) || new Date().getFullYear();
    const yy = String(yr).slice(-2);
    const tone = category.tone || "emerald";
    const anchorId = `ye-award-${yr}-${category.key}`;

    const rawOfficers = (category.placements || [])
      .filter((p) => p && (p.artist || p.title))
      .slice(0, 3);

    const hydrateEntry = (entry, rank = null) => {
      const name = String(entry.artist || entry.title || "").trim();
      const artistInfo = artistMap ? artistMap.get(normKey(name)) : null;
      const portrait = resolveArtistPortraitUrl(entry, artistInfo, normAsset);
      const spinCount = entry.spinCount != null ? entry.spinCount : (artistInfo ? artistInfo.spinCount : null);
      const avgRating = entry.avgRating != null ? entry.avgRating : (artistInfo ? artistInfo.avgRating : null);
      const gatewayAlbum = entry.gatewayAlbum || (artistInfo && artistInfo.gatewayAlbum) || "";
      const defaultRole = rank != null ? (YEARBOOK_OFFICER_ROLES[rank - 1] || "") : "";
      const roleTitle = (entry.roleTitle && String(entry.roleTitle).trim()) || defaultRole;
      return {
        rank,
        key: normKey(name),
        artist: name,
        portrait,
        spinCount,
        avgRating,
        gatewayAlbum,
        roleTitle,
        note: entry.note || ""
      };
    };

    const officers = rawOfficers.map((p, idx) => hydrateEntry(p, idx + 1));
    const officerKeys = new Set(officers.map((o) => o.key).filter(Boolean));

    // Build Rest of the Class directory (explicitly excluding Top 3 officers so zero portraits repeat)
    let sourceRoster = Array.isArray(category.roster) ? category.roster : [];
    if (!sourceRoster.length && !category.rosterEdited && artistMap && artistMap.size > 0) {
      sourceRoster = Array.from(artistMap.values())
        .filter((a) => a && a.isFreshman)
        .sort((a, b) => (b.spinCount * 0.6 + (b.avgRating || 0)) - (a.spinCount * 0.6 + (a.avgRating || 0)))
        .map((a) => artistToRosterEntry(a));
    }

    const seenRest = new Set();
    const restOfClass = [];
    for (const r of sourceRoster) {
      const h = hydrateEntry(r, null);
      if (!h.artist || !h.key) continue;
      if (officerKeys.has(h.key) || seenRest.has(h.key)) continue;
      seenRest.add(h.key);
      restOfClass.push(h);
    }

    const totalClassCount = officers.length + restOfClass.length;
    const kickerText = `ACT II · CLASS DIRECTORY${totalClassCount ? ` · ${totalClassCount} ARTIST${totalClassCount === 1 ? "" : "S"}` : ""}`;
    const headerHtml = renderAh2HeaderHtml(category, { year: yr, kickerText, watermarkText: `'${yy}`, esc });

    if (!officers.length && !restOfClass.length) {
      return `
        <section id="${esc(anchorId)}" class="ye-award-section ye-yearbook-section tone-${esc(tone)}" aria-label="${esc(category.label)}">
          ${headerHtml}
          <div class="ye-award-empty">No freshmen added yet — open the Year-End Builder in Writing Studio to pick your Class Officers and auto-fill your ${esc(yr)} discoveries.</div>
        </section>
      `;
    }

    const officersHtml = officers.length
      ? `
        <div class="ye-yb-rule"><span>Class Officers · Top of the Class</span></div>
        <div class="ye-yb3b-stage">
          <div class="ye-yb3b-trio" data-count="${officers.length}">
            ${officers.map((o) => {
              const statParts = [
                o.spinCount != null ? `<span>${esc(o.spinCount)} ${o.spinCount === 1 ? "spin" : "spins"}</span>` : "",
                o.avgRating != null ? `<span class="ye-yb-star">${esc(Number(o.avgRating).toFixed(1))}★ avg</span>` : ""
              ].filter(Boolean).join(`<span aria-hidden="true">·</span>`);
              return `
                <article class="ye-yb3b-col is-rank-${o.rank}${o.rank === 1 ? " is-lead" : ""}">
                  <div class="ye-matte-frame">
                    <img src="${esc(o.portrait)}" alt="${esc(o.artist)}" loading="lazy">
                  </div>
                  <div class="ye-yb3b-meta">
                    ${o.roleTitle ? `<span class="ye-yb-role-pill is-r${o.rank}">★ ${esc(o.roleTitle)}</span>` : ""}
                    <div class="ye-yb-name">${esc(o.artist)}</div>
                    ${statParts ? `<div class="ye-yb-stats">${statParts}</div>` : ""}
                    ${o.gatewayAlbum ? `<div class="ye-yb-gw">via <strong>${esc(o.gatewayAlbum)}</strong></div>` : ""}
                    ${o.note ? `<div class="ye-yb-quote">&ldquo;${esc(o.note)}&rdquo;</div>` : ""}
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </div>
      `
      : "";

    const restHtml = restOfClass.length
      ? `
        <div class="ye-yb-rule"><span>${officers.length ? `The Rest of the Class · ${restOfClass.length} Artist${restOfClass.length === 1 ? "" : "s"}` : `Class of '${yy} · ${restOfClass.length} Artist${restOfClass.length === 1 ? "" : "s"}`}</span></div>
        <div class="ye-yb3-roster-grid">
          ${restOfClass.map((a) => {
            const metaLine = [
              a.spinCount != null ? `${a.spinCount} ${a.spinCount === 1 ? "spin" : "spins"}` : "",
              a.avgRating != null ? `${Number(a.avgRating).toFixed(1)}★` : ""
            ].filter(Boolean).join(" · ");
            return `
              <article class="ye-yb3-mini-card"${a.note ? ` title="${esc(a.note)}"` : ""}>
                <div class="ye-yb3-mini-frame">
                  <img src="${esc(a.portrait)}" alt="${esc(a.artist)}" loading="lazy">
                </div>
                <div class="ye-yb3-mini-name">${esc(a.artist)}</div>
                ${metaLine ? `<div class="ye-yb3-mini-meta">${esc(metaLine)}</div>` : ""}
                ${a.gatewayAlbum ? `<div class="ye-yb3-mini-gw" title="${esc(a.gatewayAlbum)}">${esc(a.gatewayAlbum)}</div>` : ""}
              </article>
            `;
          }).join("")}
        </div>
      `
      : "";

    const hmHtml = renderHonorableMentionsHtml(category, { isArtist: true, esc });

    return `
      <section id="${esc(anchorId)}" class="ye-award-section ye-yearbook-section tone-${esc(tone)}" aria-label="${esc(category.label)}">
        ${headerHtml}
        ${officersHtml}
        ${restHtml}
        ${hmHtml}
      </section>
    `;
  }

  function renderY1VideoCardHtml(category, { year, esc = defaultEsc, normAsset = (u) => u } = {}) {
    const yr = Number(year) || new Date().getFullYear();
    const tone = category.tone || "rose";
    const anchorId = `ye-award-${yr}-${category.key}`;
    const placements = (category.placements || []).filter((p) => p && (p.trackTitle || p.title || p.artist || p.videoUrl || p.trackUrl)).slice(0, 3);
    const kickerText = buildActKicker(category, yr, `TOP ${Math.max(1, placements.length)}`);
    const headerHtml = renderAh2HeaderHtml(category, { year: yr, kickerText, esc });

    if (!placements.length) {
      return `
        <section id="${esc(anchorId)}" class="ye-award-section ye-mv-section is-video-award tone-${esc(tone)}" aria-label="${esc(category.label)}">
          ${headerHtml}
          <div class="ye-award-empty">No music videos selected yet — open the Year-End Builder in Writing Studio to add your Top 3.</div>
        </section>
      `;
    }

    const hydrateVid = (p) => {
      const videoUrl = String(p.videoUrl || p.trackUrl || "").trim();
      const embedUrl = getYouTubeEmbedUrl(videoUrl);
      const ytThumb = getYouTubeThumbUrl(videoUrl);
      const rawThumb = p.customImage || p.coverUrl || ytThumb || "assets/images/spins/placeholder.png";
      const thumb = normAsset(rawThumb);
      const title = p.trackTitle || p.title || "Untitled Video";
      const artist = p.artist || "";
      const director = p.director || "";
      const relYear = p.year || yr;
      return { title, artist, director, relYear, videoUrl, embedUrl, thumb, note: p.note || "" };
    };

    const first = hydrateVid(placements[0]);
    const runners = placements.slice(1, 3).map(hydrateVid);

    const runnersHtml = runners.length
      ? `
        <div class="ye-mv-runners${runners.length === 1 ? " is-single" : ""}">
          ${runners.map((r, idx) => {
            const medalNum = idx + 2;
            const stageAttrs = r.embedUrl
              ? ` data-ye-mv-inline="${esc(r.embedUrl)}" data-ye-mv-title="${esc(r.title)}"`
              : (r.videoUrl ? ` data-ye-play-url="${esc(r.videoUrl)}" data-ye-play-track="${esc(r.title)}" data-ye-play-artist="${esc(r.artist)}" data-ye-play-album="${esc(r.director ? `Dir. ${r.director}` : String(r.relYear))}" data-ye-play-cover="${esc(r.thumb)}"` : "");
            return `
              <article class="ye-mv-runner-card">
                <div class="ye-mv-runner-stage${stageAttrs ? " is-playable" : ""}"${stageAttrs}>
                  <img src="${esc(r.thumb)}" alt="${esc(r.title)}" loading="lazy">
                  <div class="ye-mv-scrim" aria-hidden="true"></div>
                  <div class="ye-mv-top-badges"><span class="ye-medal is-${medalNum}">#${medalNum}</span></div>
                  ${stageAttrs ? `<button type="button" class="ye-mv-runner-orb" aria-label="Play ${esc(r.title)} inline"><i class="bx bx-play" aria-hidden="true"></i></button>` : ""}
                </div>
                <div class="ye-mv-runner-body">
                  <div class="ye-mv-runner-headrow">
                    <div class="ye-mv-runner-title">${esc(r.title)}</div>
                    ${r.videoUrl ? `
                      <button type="button" class="ye-chip is-play ye-mv-mini-btn"
                        data-ye-play-url="${esc(r.videoUrl)}"
                        data-ye-play-track="${esc(r.title)}"
                        data-ye-play-artist="${esc(r.artist)}"
                        data-ye-play-album="${esc(r.director ? `Dir. ${r.director}` : String(r.relYear))}"
                        data-ye-play-cover="${esc(r.thumb)}"
                        title="Open in floating Aero Miniplayer">
                        <i class="bx bx-window-open" aria-hidden="true"></i> Miniplayer
                      </button>
                    ` : ""}
                  </div>
                  <div class="ye-mv-runner-sub">${esc([r.artist, r.director ? `Dir. ${r.director}` : "", r.relYear].filter(Boolean).join(" · "))}</div>
                  ${r.note ? `<div class="ye-fg-note">&ldquo;${esc(r.note)}&rdquo;</div>` : ""}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `
      : "";

    const hmHtml = renderHonorableMentionsHtml(category, { isArtist: false, esc });
    const firstInlineAttrs = first.embedUrl
      ? ` data-ye-mv-inline="${esc(first.embedUrl)}" data-ye-mv-title="${esc(first.title)}"`
      : "";

    return `
      <section id="${esc(anchorId)}" class="ye-award-section ye-mv-section is-video-award tone-${esc(tone)}" aria-label="${esc(category.label)}">
        ${headerHtml}
        <div class="ye-mv-cinema-wrap">
          <div class="ye-mv-stage${first.embedUrl ? " is-playable" : ""}"${firstInlineAttrs}>
            <img src="${esc(first.thumb)}" alt="${esc(first.title)}" class="ye-mv-poster" loading="lazy">
            <div class="ye-mv-scrim" aria-hidden="true"></div>
            <div class="ye-mv-top-badges">
              <span class="ye-medal is-1">#1</span>
              ${first.embedUrl ? `<span class="ye-mv-yt-pill"><i class="bx bx-play" aria-hidden="true"></i> PLAY INLINE</span>` : ""}
            </div>
            ${first.embedUrl ? `<button type="button" class="ye-mv-big-play" aria-label="Play ${esc(first.title)} inline"><i class="bx bx-play" aria-hidden="true"></i></button>` : ""}
          </div>
          <div class="ye-mv-hero-meta">
            <div class="ye-mv-hero-copy">
              <div class="ye-mv-hero-title">${esc(first.title)}</div>
              <div class="ye-mv-hero-sub">${esc([first.artist, first.director ? `Dir. ${first.director}` : "", first.relYear].filter(Boolean).join(" · "))}</div>
              ${first.note ? `<div class="ye-fg-note">&ldquo;${esc(first.note)}&rdquo;</div>` : ""}
            </div>
            ${first.videoUrl ? `
              <button type="button" class="ye-chip is-play ye-mv-mini-btn"
                data-ye-play-url="${esc(first.videoUrl)}"
                data-ye-play-track="${esc(first.title)}"
                data-ye-play-artist="${esc(first.artist)}"
                data-ye-play-album="${esc(first.director ? `Dir. ${first.director}` : String(first.relYear))}"
                data-ye-play-cover="${esc(first.thumb)}"
                title="Open in floating Aero Miniplayer">
                <i class="bx bx-window-open" aria-hidden="true"></i> Miniplayer
              </button>
            ` : ""}
          </div>
        </div>
        ${runnersHtml}
        ${hmHtml}
      </section>
    `;
  }

  function renderY1AwardCardHtml(category, { year, spinMap, artistMap, esc = defaultEsc, normAsset = (u) => u } = {}) {
    if (!category) return "";
    if (category.kind === "video") {
      return renderY1VideoCardHtml(category, { year, esc, normAsset });
    }
    if (isYearbookCategory(category)) {
      return renderYb3bYearbookHtml(category, { year, artistMap, esc, normAsset });
    }
    const yr = Number(year) || new Date().getFullYear();
    const yy = String(yr).slice(-2);
    const tone = category.tone || "emerald";
    const isGold = tone === "gold" || category.key === "album_of_the_year";
    const isArtist = category.kind === "artist";
    const isTrack = category.kind === "track";
    const anchorId = `ye-award-${yr}-${category.key}`;
    const placements = (category.placements || []).filter((p) => p && (p.title || p.artist || p.trackTitle)).slice(0, 3);
    const kickerText = buildActKicker(category, yr, `TOP ${Math.max(1, placements.length)}`);
    const headerHtml = renderAh2HeaderHtml(category, { year: yr, kickerText, esc });

    const hydratePlacement = (p, idx) => {
      const spin = (p.spinId != null && spinMap && spinMap.get(String(p.spinId))) ||
        (spinMap && spinMap.get(`${normKey(p.artist)}::${normKey(p.title)}`)) ||
        null;
      const artistInfo = isArtist && artistMap ? artistMap.get(normKey(p.artist || p.title)) : null;

      const cover = isArtist
        ? resolveArtistPortraitUrl(p, artistInfo, normAsset)
        : normAsset(p.customImage || p.coverUrl || (spin && spin.cover_url) || "assets/images/spins/placeholder.png");
      const artist = p.artist || (spin && spin.artist) || (artistInfo && artistInfo.artist) || "";
      const albumTitle = p.title || (spin && spin.title) || "";
      const displayTitle = isArtist
        ? (artist || albumTitle)
        : (p.trackTitle || albumTitle || artist);
      const rating = p.rating !== null && p.rating !== undefined && Number.isFinite(Number(p.rating))
        ? Number(p.rating)
        : (spin && spin.rating !== null && spin.rating !== undefined ? Number(spin.rating) : null);
      const spinCount = p.spinCount != null ? p.spinCount : (artistInfo ? artistInfo.spinCount : null);
      const avgRating = p.avgRating != null ? p.avgRating : (artistInfo ? artistInfo.avgRating : null);
      const gatewayAlbum = p.gatewayAlbum || (artistInfo && artistInfo.gatewayAlbum) || "";
      const runtime = spin && spin.runtime ? spin.runtime : "";
      const relYear = p.year || (spin && spin.year) || "";
      const parseGenreList = (val) => {
        if (Array.isArray(val)) return val.map((g) => String(g || "").trim()).filter(Boolean);
        if (typeof val === "string") return val.split(/[,;]+/).map((g) => g.trim()).filter(Boolean);
        return [];
      };
      const genres = spin ? parseGenreList(spin.genres) : [];
      const primaryNorm = new Set(genres.map((g) => g.toLowerCase()));
      const secondaryGenres = spin
        ? parseGenreList(spin.secondary_genres).filter((g) => !primaryNorm.has(g.toLowerCase()))
        : [];

      // Playable track URL
      let playUrl = p.trackUrl || "";
      let playTrack = p.trackTitle || "";
      if (!playUrl && spin) {
        const rawFavs = Array.isArray(spin.fav_tracks)
          ? spin.fav_tracks
          : (typeof spin.fav_tracks === "string" && spin.fav_tracks.trim() ? spin.fav_tracks.split(/\s*;\s*/) : []);
        for (const f of rawFavs) {
          const pts = String(f || "").split("|");
          if (pts[1] && /^https?:\/\//i.test(pts[1].trim())) {
            playTrack = playTrack || stripTrackBrackets(pts[0]);
            playUrl = pts[1].trim();
            break;
          }
        }
        if (!playUrl && Array.isArray(spin.track_ratings)) {
          const found = spin.track_ratings.find((tr) => tr && tr.url && /^https?:\/\//i.test(String(tr.url).trim()));
          if (found) {
            playTrack = playTrack || stripTrackBrackets(found.title || "");
            playUrl = String(found.url).trim();
          }
        }
      }

      const shiftLabel = p.ratingShift || (spin && parseRatingShiftDelta(spin)?.label) || "";
      const spinModalAttrs = (!isArtist && (spin || (artist && albumTitle)))
        ? ` data-ye-spin-id="${esc(spin ? spin.id : (p.spinId || ""))}" data-ye-spin-artist="${esc(artist)}" data-ye-spin-album="${esc(albumTitle)}" data-ye-spin-note="${esc(p.note || "")}"`
        : "";

      return {
        rank: idx + 1,
        cover,
        artist,
        albumTitle,
        displayTitle,
        rating,
        spinCount,
        avgRating,
        gatewayAlbum,
        runtime,
        relYear,
        genres,
        secondaryGenres,
        playUrl,
        playTrack,
        roleTag: p.roleTag || "",
        shiftLabel,
        note: p.note || "",
        spinModalAttrs
      };
    };

    if (!placements.length) {
      return `
        <section id="${esc(anchorId)}" class="ye-award-section ye-fg1-award tone-${esc(tone)}${isGold ? " is-gold" : ""}${isArtist ? " is-artist-award" : ""}" aria-label="${esc(category.label)}">
          ${headerHtml}
          <div class="ye-award-empty">No placements selected yet — open the Year-End Builder in Writing Studio to pick your Top 3.</div>
        </section>
      `;
    }

    const items = placements.map((p, idx) => hydratePlacement(p, idx));

    const slotsHtml = items.map((item) => {
      const subLine = isArtist
        ? ""
        : isTrack || (item.playTrack && item.displayTitle === item.playTrack)
          ? [item.artist ? esc(item.artist) : "", item.albumTitle ? `from <em>${esc(item.albumTitle)}</em>` : "", item.relYear ? esc(item.relYear) : ""].filter(Boolean).join(" · ")
          : [item.artist, item.relYear, item.runtime].filter(Boolean).map(esc).join(" · ");

      const titleHtml = item.playUrl && isTrack
        ? `<button type="button" class="ye-fg-title-btn" data-ye-play-url="${esc(item.playUrl)}" data-ye-play-track="${esc(item.displayTitle)}" data-ye-play-artist="${esc(item.artist)}" data-ye-play-album="${esc(item.albumTitle)}" data-ye-play-cover="${esc(item.cover)}"><i class="bx bx-play" aria-hidden="true"></i> ${esc(item.displayTitle)}</button>`
        : item.spinModalAttrs
          ? `<button type="button" class="ye-fg-title-btn"${item.spinModalAttrs}>${esc(item.displayTitle)}</button>`
          : `<span>${esc(item.displayTitle)}</span>`;

      const ratingRowHtml = isArtist
        ? [
            item.spinCount != null ? `<span class="ye-chip is-stat">${esc(item.spinCount)} Spin${item.spinCount === 1 ? "" : "s"} in '${esc(yy)}</span>` : "",
            item.avgRating != null ? `<span class="ye-score is-badge">Avg ${esc(Number(item.avgRating).toFixed(1))}★</span>` : ""
          ].filter(Boolean).join("")
        : [
            item.rating !== null ? `${renderStarsGlyphs(item.rating)}<span class="ye-score is-badge">${esc(item.rating.toFixed(1))}</span>` : "",
            item.roleTag ? `<span class="ye-chip is-role">${esc(item.roleTag.toUpperCase())}</span>` : "",
            item.shiftLabel ? `<span class="ye-chip is-delta">↺ ${esc(item.shiftLabel)}</span>` : ""
          ].filter(Boolean).join("");

      const chipsHtml = !isArtist
        ? [
            ...item.genres.map((g) => `<span class="ye-chip is-primary-genre">${esc(g)}</span>`),
            ...item.secondaryGenres.map((g) => `<span class="ye-chip is-secondary-genre">${esc(g)}</span>`),
            item.playUrl
              ? `<button type="button" class="ye-chip is-play" data-ye-play-url="${esc(item.playUrl)}" data-ye-play-track="${esc(item.playTrack || item.displayTitle)}" data-ye-play-artist="${esc(item.artist)}" data-ye-play-album="${esc(item.albumTitle)}" data-ye-play-cover="${esc(item.cover)}"><i class="bx bx-play" aria-hidden="true"></i> ${esc(isTrack ? "Play Track" : (item.playTrack || "Listen"))}</button>`
              : ""
          ].filter(Boolean).join("")
        : "";

      return `
        <article class="ye-fg-slot is-rank-${item.rank}">
          <div class="ye-fg-art-stage">
            <img src="${esc(item.cover)}" alt="${esc(item.displayTitle)}" class="ye-fg-art${isArtist ? " is-portrait" : ""}" loading="lazy"${item.spinModalAttrs}>
          </div>
          <div class="ye-plinth-cap is-p${item.rank}">
            <span class="ye-medal is-${item.rank}">#${item.rank}</span>
          </div>
          <div class="ye-fg-meta">
            <div class="ye-fg-title">${titleHtml}</div>
            ${subLine ? `<div class="ye-fg-sub">${subLine}</div>` : ""}
            ${ratingRowHtml ? `<div class="ye-fg-rating-row">${ratingRowHtml}</div>` : ""}
            ${isArtist && item.gatewayAlbum ? `<div class="ye-fg-gw">Gateway: <strong>${esc(item.gatewayAlbum)}</strong></div>` : ""}
            ${chipsHtml ? `<div class="ye-fg-chips">${chipsHtml}</div>` : ""}
            ${item.note ? `<div class="ye-fg-note">&ldquo;${esc(item.note)}&rdquo;</div>` : ""}
          </div>
        </article>
      `;
    }).join("");

    const hmHtml = renderHonorableMentionsHtml(category, { isArtist, esc });

    return `
      <section id="${esc(anchorId)}" class="ye-award-section ye-fg1-award tone-${esc(tone)}${isGold ? " is-gold" : ""}${isArtist ? " is-artist-award" : ""}" aria-label="${esc(category.label)}">
        ${headerHtml}
        <div class="ye-fg1-stage">
          <div class="ye-fg1-grid" data-count="${items.length}">
            ${slotsHtml}
          </div>
        </div>
        ${hmHtml}
      </section>
    `;
  }

  return Object.freeze({
    ACT_ORDER,
    YEARBOOK_OFFICER_ROLES,
    getActMeta,
    isYearbookCategory,
    normKey,
    buildDefaultCategories,
    normalizeWrapupRecord,
    parseLogYear,
    parseRuntimeMinutes,
    filterSpinsForYear,
    computeYearlyStats,
    extractYearTrackPool,
    computeArtistSummaries,
    parseRatingShiftDelta,
    autoSuggestPlacements,
    autoSuggestYearbookRoster,
    parseYearEndShortcodes,
    scaffoldYearEndArticleHtml,
    extractYouTubeId,
    getYouTubeThumbUrl,
    getYouTubeEmbedUrl,
    renderMarginTocHtml,
    renderSummaryBannerHtml,
    renderY1AwardCardHtml
  });
});
