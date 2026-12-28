/* ==========================================================================
   SosaSpins — Monthly Wrap-Up Superlatives Core Module
   Shared between challenge.html, article.html, and Node unit tests
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaChallengeWrapups = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const WRAPUP_CATEGORIES = [
    {
      key: "album_of_the_month",
      group: "hero",
      label: "Album of the Month",
      shortLabel: "Album of the Month",
      meaning: "Highest-rated or standout overall project of the month",
      icon: "bxs-crown",
      tone: "gold",
      autoLabel: "Auto: Top Rating",
      hideRymBadge: true,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "sleeper_pick",
      group: "core",
      label: "Sleeper Pick / Biggest Surprise",
      shortLabel: "Sleeper Pick",
      meaning: "Low-expectation listen that overdelivered",
      icon: "bxs-bolt",
      tone: "emerald",
      autoLabel: "Auto: Highest Me − RYM",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "apology_award",
      group: "core",
      label: 'The "I Owe You an Apology" Award',
      shortLabel: "Apology Award",
      meaning: "Relisten or recalibration that significantly improved on its prior score",
      icon: "bx-revision",
      tone: "violet",
      autoLabel: "Auto: Largest +Δ Relisten",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "late_night_spin",
      group: "core",
      label: "Best Late Night Spin",
      shortLabel: "Late Night",
      meaning: "Standout atmospheric or late-hour listen",
      icon: "bxs-moon",
      tone: "indigo",
      autoLabel: "Auto: Nocturnal Mood",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "time_capsule",
      group: "core",
      label: "Best Time Capsule",
      shortLabel: "Time Capsule",
      meaning: "Favorite throwback or nostalgic revisit",
      icon: "bx-time-five",
      tone: "amber",
      autoLabel: "Auto: Classic Vintage",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "best_production",
      group: "core",
      label: "Best Production",
      shortLabel: "Production",
      meaning: "Strongest beatwork, mixing, or sonic textures",
      icon: "bx-slider-alt",
      tone: "teal",
      autoLabel: "Auto: Sonic Craft",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "biggest_letdown",
      group: "core",
      label: "Biggest Letdown",
      shortLabel: "Letdown",
      meaning: "Hyped or anticipated project that fell flat",
      icon: "bx-trending-down",
      tone: "rose",
      autoLabel: "Auto: Largest RYM − Me",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: false
    },
    {
      key: "replay_magnet",
      group: "replay",
      label: "The Replay Magnet",
      shortLabel: "Replay Magnet",
      meaning: "Project or track kept in heaviest rotation all month",
      icon: "bx-repeat",
      tone: "sky",
      autoLabel: "Album or Track",
      hideRymBadge: false,
      supportsTrack: true,
      singlesOnly: false
    },
    {
      key: "single_of_the_month",
      group: "singles",
      label: "Single of the Month",
      shortLabel: "Single of the Month",
      meaning: "Standout standalone single or 45 RPM A-side spun this month",
      icon: "bxs-disc",
      tone: "amber-single",
      autoLabel: "Auto: Top Single / 7\"",
      hideRymBadge: false,
      supportsTrack: false,
      singlesOnly: true
    },
    {
      key: "best_crate_pull",
      group: "singles",
      label: "Best Crate Pull / B-Side Gem",
      shortLabel: "Crate Pull",
      meaning: "Favorite deep-cut single or flip-side discovery from the 7\" crate",
      icon: "bx-album",
      tone: "orange",
      autoLabel: "Auto: 7\" Crate Pull",
      hideRymBadge: false,
      supportsTrack: true,
      singlesOnly: true
    }
  ];

  const WRAPUP_CATEGORY_MAP = Object.freeze(
    WRAPUP_CATEGORIES.reduce((acc, cat) => {
      acc[cat.key] = cat;
      return acc;
    }, {})
  );

  const LATE_NIGHT_DESCRIPTORS = new Set([
    "nocturnal", "atmospheric", "hypnotic", "ambient", "dark", "ethereal",
    "mysterious", "dreamy", "urban", "lush", "sombre", "somber", "melancholic",
    "spacey", "psychedelic", "midnight", "rainy", "sensual", "intimate",
    "introspective", "lonely", "haunting", "chill", "mellow", "downtempo"
  ]);

  const PRODUCTION_SIGNALS = new Set([
    "sampling", "dense", "lush", "psychedelic", "futuristic", "progressive",
    "avant-garde", "glitch", "electronic", "experimental", "atmospheric",
    "warm", "lofi", "lo-fi", "complex", "rhythmic", "groovy", "funky",
    "hip hop", "jazz rap", "boom bap", "idm", "dub", "trip hop", "indietronica",
    "neo-soul", "house", "uk garage", "future garage", "plunderphonics"
  ]);

  const NOSTALGIC_SIGNALS = new Set([
    "nostalgic", "warm", "sentimental", "bittersweet", "pastoral", "romantic",
    "sunny", "mellow", "vintage", "retro", "soulful", "smooth"
  ]);

  function escapeHtml(str) {
    if (typeof window !== "undefined" && window.SosaShared && typeof window.SosaShared.escapeHtml === "function") {
      return window.SosaShared.escapeHtml(str);
    }
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function makeReleaseKey(artist, title) {
    const a = normText(artist);
    const t = normText(title);
    return a && t ? `${a}::${t}` : "";
  }

  function normalizeMonthKey(monthLower, yearNum) {
    const m = String(monthLower || "").trim().toLowerCase();
    const y = Number(yearNum) || new Date().getFullYear();
    return `${m}-${y}`;
  }

  function parseMonthYearToken(token) {
    const raw = String(token || "").trim().toLowerCase();
    const match = raw.match(/^([a-z]+)-(\d{4})$/);
    if (!match) return null;
    const month = match[1];
    const year = parseInt(match[2], 10);
    if (!MONTH_NAMES.some((n) => n.toLowerCase() === month)) return null;
    if (!Number.isFinite(year) || year < 2000 || year > 2100) return null;
    return { month, year, key: `${month}-${year}` };
  }

  function formatMonthLabel(monthLower, yearNum) {
    const m = String(monthLower || "").trim().toLowerCase();
    const cap = m ? m.charAt(0).toUpperCase() + m.slice(1) : "";
    return yearNum ? `${cap} ${yearNum}` : cap;
  }

  function parseDateToMonthYear(dateInput) {
    if (!dateInput) return null;
    const str = String(dateInput).trim();
    const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      const y = parseInt(iso[1], 10);
      const m = parseInt(iso[2], 10) - 1;
      if (m >= 0 && m < 12) return { month: MONTH_NAMES[m].toLowerCase(), year: y };
    }
    const slash = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (slash) {
      const m = parseInt(slash[1], 10) - 1;
      let y = parseInt(slash[3], 10);
      if (y < 100) y += 2000;
      if (m >= 0 && m < 12) return { month: MONTH_NAMES[m].toLowerCase(), year: y };
    }
    const ts = Date.parse(str);
    if (!Number.isNaN(ts)) {
      const d = new Date(ts);
      return { month: MONTH_NAMES[d.getMonth()].toLowerCase(), year: d.getFullYear() };
    }
    return null;
  }

  function parseRuntimeMinutes(runtimeStr) {
    if (!runtimeStr) return 0;
    const s = String(runtimeStr).trim().toLowerCase();
    if (!s) return 0;
    let total = 0;
    const hr = s.match(/(\d+)\s*h/);
    const mn = s.match(/(\d+)\s*m/);
    if (hr || mn) {
      if (hr) total += parseInt(hr[1], 10) * 60;
      if (mn) total += parseInt(mn[1], 10);
      return total;
    }
    const colon = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if (colon) {
      if (colon[3] !== undefined) {
        return parseInt(colon[1], 10) * 60 + parseInt(colon[2], 10);
      }
      return parseInt(colon[1], 10) + (parseInt(colon[2], 10) >= 30 ? 1 : 0);
    }
    const num = parseInt(s, 10);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }

  function formatTotalDuration(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    if (!mins) return "—";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  function toNum(v) {
    if (v === null || v === undefined || v === "") return null;
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  }

  function toStrArr(val) {
    if (Array.isArray(val)) return val.map((x) => String(x || "").trim()).filter(Boolean);
    if (typeof val === "string" && val.trim()) {
      return val.split(",").map((x) => x.trim()).filter(Boolean);
    }
    return [];
  }

  function parseTrackTitleInput(rawTrack) {
    const str = String(rawTrack || "").trim();
    if (!str) return { title: "", url: "" };

    // Markdown link: ["Track Title"](https://...) or [Track Title](https://...)
    const mdMatch = str.match(/^\[(?:"|“)?(.+?)(?:"|”)?\]\((https?:\/\/[^\s)]+)\)$/i);
    if (mdMatch) {
      return { title: mdMatch[1].trim(), url: mdMatch[2].trim() };
    }

    // Pipe syntax (canonical SosaSpins fav_tracks): Track Title | https://...
    const pipeIdx = str.indexOf("|");
    if (pipeIdx !== -1) {
      const left = str.slice(0, pipeIdx).trim().replace(/^["“]|["”]$/g, "").trim();
      const right = str.slice(pipeIdx + 1).trim();
      const url = /^https?:\/\//i.test(right) ? right : "";
      return { title: left || right, url };
    }

    // Bare URL fallback
    if (/^https?:\/\//i.test(str)) {
      return { title: str, url: str };
    }

    return { title: str.replace(/^["“]|["”]$/g, "").trim(), url: "" };
  }

  /**
   * Parse SosaSpins fav_tracks (semicolon-separated; optional `Title | url` or `["Title"](url)` syntax).
   * Returns structured `{ title, url }` entries, enriching missing URLs from `trackRatings` when matched.
   */
  function parseFavTracks(favRaw, trackRatings = []) {
    if (!favRaw) return [];
    const rawList = Array.isArray(favRaw) ? favRaw : [String(favRaw)];
    const trackUrlMap = new Map();
    if (Array.isArray(trackRatings)) {
      trackRatings.forEach((tr) => {
        if (!tr || !tr.title || !tr.url) return;
        const parsed = parseTrackTitleInput(tr.title);
        const k = normText(parsed.title || tr.title);
        if (k && /^https?:\/\//i.test(String(tr.url).trim())) {
          trackUrlMap.set(k, String(tr.url).trim());
        }
      });
    }

    const out = [];
    const seen = new Set();
    rawList.forEach((item) => {
      const str = String(item || "").trim();
      if (!str) return;
      // Semicolon (or newline) separates favorite tracks so track titles can contain commas
      const segments = str.split(/\s*(?:;|\r?\n)\s*/);
      segments.forEach((seg) => {
        const cleanedSeg = seg.replace(/^[\s•\-*]+/, "").trim();
        if (!cleanedSeg) return;
        const parsed = parseTrackTitleInput(cleanedSeg);
        const title = parsed.title;
        if (!title) return;
        const normKey = normText(title);
        const url = parsed.url || (normKey ? (trackUrlMap.get(normKey) || "") : "");
        const dedupeKey = `${normKey || title.toLowerCase()}::${url}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);
        out.push({ title, url });
      });
    });
    return out;
  }

  function formatStarsGlyphs(ratingVal) {
    const n = toNum(ratingVal);
    if (n === null || n <= 0) return "";
    const clamped = Math.max(0, Math.min(5, Math.round(n * 2) / 2));
    const full = Math.floor(clamped);
    const half = clamped - full >= 0.5;
    return "★".repeat(full) + (half ? "½" : "");
  }

  function formatRatingNumber(ratingVal) {
    const n = toNum(ratingVal);
    if (n === null) return "";
    return Number.isInteger(n) ? `${n}.0` : String(Math.round(n * 10) / 10);
  }

  function isTruthyRelisten(spin) {
    if (!spin) return false;
    return spin.relisten === true || spin.relisten === "true" || spin.relisten === 1;
  }

  /**
   * Build the unified candidate pool for a given (month, year):
   *  - Completed challenge_backlog items for this month (including its monthly Recalibrate row)
   *  - Any additional spins logged in `spins` whose `log_date` falls in this (month, year)
   *  - Any `crate_singles` spun/triaged during this (month, year)
   */
  function buildMonthCandidatePool({
    month,
    year,
    backlogEntries = [],
    loggedSpins = [],
    crateSingles = [],
    getMatchingSpin = null,
    getPrevRating = null
  }) {
    const targetMonth = String(month || "").trim().toLowerCase();
    const targetYear = Number(year) || new Date().getFullYear();

    const spinsById = new Map();
    const spinsByKey = new Map();
    for (const sp of loggedSpins || []) {
      if (!sp) continue;
      if (sp.id !== undefined && sp.id !== null) spinsById.set(String(sp.id), sp);
      const k = makeReleaseKey(sp.artist, sp.title);
      if (k) {
        if (!spinsByKey.has(k)) spinsByKey.set(k, []);
        spinsByKey.get(k).push(sp);
      }
    }

    const candidates = [];
    const seenKeys = new Map(); // releaseKey -> candidate index
    const allBacklogByKey = new Map();
    for (const entry of backlogEntries || []) {
      if (!entry) continue;
      const bk = makeReleaseKey(entry.artist, entry.title);
      if (bk && !allBacklogByKey.has(bk)) allBacklogByKey.set(bk, entry);
    }

    const mergeTrackRatings = (entry, spin) => {
      const src = (spin && Array.isArray(spin.track_ratings) && spin.track_ratings.length)
        ? spin.track_ratings
        : (entry && Array.isArray(entry.track_ratings) ? entry.track_ratings : []);
      return src
        .filter((t) => t && typeof t === "object" && String(t.title || "").trim())
        .map((t) => ({
          title: String(t.title).trim(),
          rating: toNum(t.rating),
          url: t.url ? String(t.url).trim() : "",
          duration: t.duration ? String(t.duration).trim() : ""
        }));
    };

    const isSpinInTargetMonth = (sp) => {
      if (!sp || !sp.log_date) return false;
      const my = parseDateToMonthYear(sp.log_date);
      return !!(my && my.month === targetMonth && my.year === targetYear);
    };

    // 1. Challenge Backlog entries for this month (completed spins)
    const monthBacklog = (backlogEntries || []).filter((entry) => {
      if (!entry) return false;
      const em = String(entry.month || "").trim().toLowerCase();
      const ey = Number(entry.year) || targetYear;
      return em === targetMonth && ey === targetYear;
    });

    monthBacklog.forEach((entry, idx) => {
      const k = makeReleaseKey(entry.artist, entry.title);
      const spinList = k ? (spinsByKey.get(k) || []) : [];
      const isRecal = !!entry.relisten_reason;

      let matchedSpin = null;
      if (isRecal) {
        // Relisten slot: must match a relisten logged in this month (or undated), never steal another month's relisten
        matchedSpin = spinList.find((s) => isTruthyRelisten(s) && isSpinInTargetMonth(s)) || null;
        if (!matchedSpin) {
          const fallbackRecal = typeof getMatchingSpin === "function"
            ? getMatchingSpin(entry, true)
            : (spinList.find((s) => isTruthyRelisten(s)) || null);
          if (fallbackRecal && (!fallbackRecal.log_date || isSpinInTargetMonth(fallbackRecal))) {
            matchedSpin = fallbackRecal;
          }
        }
      } else {
        // First-listen challenge slot: prefer non-relisten spin from this month so a future month's relisten never leaks backward
        matchedSpin =
          spinList.find((s) => !isTruthyRelisten(s) && isSpinInTargetMonth(s)) ||
          spinList.find((s) => isSpinInTargetMonth(s)) ||
          spinList.find((s) => !isTruthyRelisten(s)) ||
          (typeof getMatchingSpin === "function" ? getMatchingSpin(entry, false) : spinList[0]) ||
          null;
      }

      if (!matchedSpin) return; // only completed listens are award candidates

      const matchedInMonth = isSpinInTargetMonth(matchedSpin);
      const isRelisten = isRecal
        ? (matchedInMonth || !matchedSpin.log_date)
        : (isTruthyRelisten(matchedSpin) && matchedInMonth);

      const rating = toNum(matchedSpin.rating);
      const rymRating = toNum(matchedSpin.rym_rating) ?? toNum(entry.rym_rating);
      let prevRating = null;
      if (isRelisten) {
        prevRating = typeof getPrevRating === "function" ? toNum(getPrevRating(entry)) : toNum(entry.prev_rating);
        if (prevRating === null) {
          const prior = spinList.find((s) => s !== matchedSpin && toNum(s.rating) !== null);
          if (prior) prevRating = toNum(prior.rating);
        }
      }

      const ratingDelta = (isRelisten && rating !== null && prevRating !== null)
        ? Math.round((rating - prevRating) * 10) / 10
        : null;
      const rymDelta = (rating !== null && rymRating !== null)
        ? Math.round((rating - rymRating) * 100) / 100
        : null;

      const tracks = mergeTrackRatings(entry, matchedSpin);
      const favTracks = parseFavTracks(matchedSpin.fav_tracks, tracks);
      const genres = toStrArr(matchedSpin.genres).length ? toStrArr(matchedSpin.genres) : toStrArr(entry.genres);
      const secondaryGenres = toStrArr(matchedSpin.secondary_genres).length
        ? toStrArr(matchedSpin.secondary_genres)
        : toStrArr(entry.secondary_genres);
      const descriptors = toStrArr(matchedSpin.descriptors).length
        ? toStrArr(matchedSpin.descriptors)
        : toStrArr(entry.descriptors);

      const cand = {
        uid: `challenge:${entry.id != null ? entry.id : idx}`,
        source: "challenge",
        onBacklog: true,
        isSingle: String(matchedSpin.type || entry.type || "").trim().toLowerCase() === "single",
        backlogId: entry.id != null ? entry.id : null,
        spinId: matchedSpin.id != null ? matchedSpin.id : null,
        crateSingleId: null,
        slotNumber: idx + 1,
        artist: String(entry.artist || matchedSpin.artist || "").trim(),
        title: String(entry.title || matchedSpin.title || "").trim(),
        releaseYear: toNum(entry.release_year) ?? toNum(matchedSpin.year),
        type: String(matchedSpin.type || entry.type || "Album").trim() || "Album",
        runtime: String(matchedSpin.runtime || entry.runtime || "").trim(),
        coverUrl: matchedSpin.cover_url || entry.cover_url || "",
        logDate: matchedSpin.log_date || "",
        rating,
        rymRating,
        prevRating,
        ratingDelta,
        rymDelta,
        isRelisten,
        relistenReason: isRelisten ? (entry.relisten_reason || matchedSpin.relisten_reason || "") : "",
        genres,
        secondaryGenres,
        descriptors,
        favTracks,
        tracks,
        audioUrl: "",
        bSideTitle: "",
        bSideAudioUrl: "",
        labelColor: "",
        backlogEntry: entry,
        spin: matchedSpin,
        crateSingle: null
      };

      if (k) seenKeys.set(k, candidates.length);
      candidates.push(cand);
    });

    // 2. Off-backlog spins logged during this calendar month
    for (const sp of loggedSpins || []) {
      if (!sp || !sp.log_date) continue;
      const my = parseDateToMonthYear(sp.log_date);
      if (!my || my.month !== targetMonth || my.year !== targetYear) continue;

      const k = makeReleaseKey(sp.artist, sp.title);
      const spIsRelisten = isTruthyRelisten(sp);
      const existingSameMonth = (k && seenKeys.has(k)) ? candidates[seenKeys.get(k)] : null;
      if (existingSameMonth) {
        // Allow a same-month relisten spin alongside a first-listen challenge entry, otherwise dedupe
        if (!spIsRelisten || existingSameMonth.isRelisten) continue;
      }

      const matchingBacklogEntry = (existingSameMonth && existingSameMonth.backlogEntry)
        || (k ? (allBacklogByKey.get(k) || null) : null);
      const isOnThisMonthBacklog = !!(existingSameMonth && existingSameMonth.source === "challenge");

      const rating = toNum(sp.rating);
      const rymRating = toNum(sp.rym_rating);
      let prevRating = null;
      if (spIsRelisten && k) {
        const history = spinsByKey.get(k) || [];
        const prior = history.find((other) => other !== sp && toNum(other.rating) !== null);
        if (prior) prevRating = toNum(prior.rating);
      }
      const ratingDelta = (rating !== null && prevRating !== null)
        ? Math.round((rating - prevRating) * 10) / 10
        : null;
      const rymDelta = (rating !== null && rymRating !== null)
        ? Math.round((rating - rymRating) * 100) / 100
        : null;

      const tracks = mergeTrackRatings(matchingBacklogEntry, sp);
      const favTracks = parseFavTracks(sp.fav_tracks, tracks);
      const isSingle = String(sp.type || "").trim().toLowerCase() === "single";

      const cand = {
        uid: `spin:${sp.id != null ? sp.id : candidates.length}`,
        source: isOnThisMonthBacklog ? "challenge" : "spin",
        onBacklog: !!matchingBacklogEntry,
        isSingle,
        backlogId: matchingBacklogEntry && matchingBacklogEntry.id != null ? matchingBacklogEntry.id : null,
        spinId: sp.id != null ? sp.id : null,
        crateSingleId: null,
        slotNumber: existingSameMonth ? existingSameMonth.slotNumber : null,
        artist: String(sp.artist || "").trim(),
        title: String(sp.title || "").trim(),
        releaseYear: toNum(sp.year),
        type: String(sp.type || "Album").trim() || "Album",
        runtime: String(sp.runtime || "").trim(),
        coverUrl: sp.cover_url || (matchingBacklogEntry && matchingBacklogEntry.cover_url) || "",
        logDate: sp.log_date || "",
        rating,
        rymRating,
        prevRating,
        ratingDelta,
        rymDelta,
        isRelisten: spIsRelisten,
        relistenReason: sp.relisten_reason || "",
        genres: toStrArr(sp.genres),
        secondaryGenres: toStrArr(sp.secondary_genres),
        descriptors: toStrArr(sp.descriptors),
        favTracks,
        tracks,
        audioUrl: tracks.find((t) => t.url)?.url || "",
        bSideTitle: "",
        bSideAudioUrl: "",
        labelColor: "",
        backlogEntry: matchingBacklogEntry,
        spin: sp,
        crateSingle: null
      };

      if (k && !seenKeys.has(k)) seenKeys.set(k, candidates.length);
      candidates.push(cand);
    }

    // 3. 7" Crate Singles spun or triaged during this calendar month
    for (const single of crateSingles || []) {
      if (!single) continue;
      let linkedSpin = null;
      if (single.spin_id !== null && single.spin_id !== undefined && single.spin_id !== "") {
        linkedSpin = spinsById.get(String(single.spin_id)) || null;
      }
      const k = makeReleaseKey(single.artist, single.title);
      if (!linkedSpin && k && spinsByKey.has(k)) {
        const list = spinsByKey.get(k);
        linkedSpin = list.find((s) => String(s.type || "").toLowerCase() === "single") || list[0] || null;
      }

      let inMonth = false;
      if (single.status && single.status !== "unplayed" && single.triaged_at) {
        const my = parseDateToMonthYear(single.triaged_at);
        if (my && my.month === targetMonth && my.year === targetYear) inMonth = true;
      }
      if (!inMonth && linkedSpin && linkedSpin.log_date) {
        const my = parseDateToMonthYear(linkedSpin.log_date);
        if (my && my.month === targetMonth && my.year === targetYear) inMonth = true;
      }
      if (!inMonth) continue;

      // If this single was already added as a spin candidate, enrich it with 7" crate metadata
      if (k && seenKeys.has(k)) {
        const existing = candidates[seenKeys.get(k)];
        existing.isSingle = true;
        existing.crateSingleId = single.id != null ? single.id : existing.crateSingleId;
        existing.crateSingle = single;
        if (!existing.audioUrl && single.audio_url) existing.audioUrl = single.audio_url;
        if (single.b_side_title) existing.bSideTitle = single.b_side_title;
        if (single.b_side_audio_url) existing.bSideAudioUrl = single.b_side_audio_url;
        if (single.label_color) existing.labelColor = single.label_color;
        if (!existing.coverUrl && single.cover_url) existing.coverUrl = single.cover_url;
        continue;
      }

      const rating = linkedSpin ? toNum(linkedSpin.rating) : null;
      const rymRating = (linkedSpin ? toNum(linkedSpin.rym_rating) : null) ?? toNum(single.rym_rating);
      const cand = {
        uid: `crate:${single.id != null ? single.id : candidates.length}`,
        source: "crate_single",
        isSingle: true,
        backlogId: null,
        spinId: linkedSpin && linkedSpin.id != null ? linkedSpin.id : null,
        crateSingleId: single.id != null ? single.id : null,
        slotNumber: null,
        artist: String(single.artist || "").trim(),
        title: String(single.title || "").trim(),
        releaseYear: toNum(single.release_year) ?? (linkedSpin ? toNum(linkedSpin.year) : null),
        type: '7" Single',
        runtime: String((linkedSpin && linkedSpin.runtime) || single.runtime || "").trim(),
        coverUrl: single.cover_url || (linkedSpin && linkedSpin.cover_url) || "",
        logDate: (linkedSpin && linkedSpin.log_date) || "",
        rating,
        rymRating,
        prevRating: null,
        ratingDelta: null,
        rymDelta: (rating !== null && rymRating !== null) ? Math.round((rating - rymRating) * 100) / 100 : null,
        isRelisten: false,
        relistenReason: "",
        genres: toStrArr(single.genres).length ? toStrArr(single.genres) : (linkedSpin ? toStrArr(linkedSpin.genres) : []),
        secondaryGenres: toStrArr(single.secondary_genres),
        descriptors: toStrArr(single.descriptors).length ? toStrArr(single.descriptors) : (linkedSpin ? toStrArr(linkedSpin.descriptors) : []),
        favTracks: linkedSpin ? parseFavTracks(linkedSpin.fav_tracks, linkedSpin.track_ratings) : [],
        tracks: linkedSpin ? mergeTrackRatings(null, linkedSpin) : [],
        audioUrl: single.audio_url || "",
        bSideTitle: single.b_side_title || "",
        bSideAudioUrl: single.b_side_audio_url || "",
        labelColor: single.label_color || "",
        backlogEntry: null,
        spin: linkedSpin,
        crateSingle: single
      };

      if (k) seenKeys.set(k, candidates.length);
      candidates.push(cand);
    }

    return candidates;
  }

  /**
   * Compute top auto-suggested candidates (up to 3 per category) from the month's pool.
   */
  function computeAutoSuggestions(candidates = [], { currentYear = new Date().getFullYear() } = {}) {
    const out = {};
    WRAPUP_CATEGORIES.forEach((c) => { out[c.key] = []; });
    if (!Array.isArray(candidates) || !candidates.length) return out;

    const albumPool = candidates.filter((c) => !c.isSingle);
    const primaryPool = albumPool.length ? albumPool : candidates;
    const singlesPool = candidates.filter((c) => c.isSingle || c.source === "crate_single");

    const avgTrackRating = (c) => {
      const rated = (c.tracks || []).filter((t) => t.rating !== null);
      if (!rated.length) return 0;
      return rated.reduce((s, t) => s + t.rating, 0) / rated.length;
    };

    // 1. Album of the Month — top personal rating
    out.album_of_the_month = primaryPool
      .filter((c) => c.rating !== null)
      .slice()
      .sort((a, b) =>
        (b.rating - a.rating) ||
        (avgTrackRating(b) - avgTrackRating(a)) ||
        ((b.rymRating || 0) - (a.rymRating || 0))
      )
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: `★ ${formatRatingNumber(c.rating)}`,
        trackTitle: ""
      }));

    // 2. I Owe You an Apology — relistens with largest positive rating delta
    out.apology_award = candidates
      .filter((c) => c.isRelisten && c.ratingDelta !== null && c.ratingDelta > 0)
      .slice()
      .sort((a, b) => (b.ratingDelta - a.ratingDelta) || ((b.rating || 0) - (a.rating || 0)))
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: `+${c.ratingDelta}★ (${formatRatingNumber(c.prevRating)}→${formatRatingNumber(c.rating)})`,
        trackTitle: ""
      }));

    // 3. Sleeper Pick — largest positive (Me - RYM) delta, min rating 3.5
    out.sleeper_pick = primaryPool
      .filter((c) => c.rymDelta !== null && c.rymDelta > 0 && (c.rating || 0) >= 3.5)
      .slice()
      .sort((a, b) => (b.rymDelta - a.rymDelta) || ((b.rating || 0) - (a.rating || 0)))
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: `+${c.rymDelta.toFixed(2)} vs RYM`,
        trackTitle: ""
      }));

    // 4. Biggest Letdown — largest negative (Me - RYM) delta on hyped project (RYM >= 3.5)
    out.biggest_letdown = primaryPool
      .filter((c) => c.rymDelta !== null && c.rymDelta < 0 && (c.rymRating || 0) >= 3.4)
      .slice()
      .sort((a, b) => (a.rymDelta - b.rymDelta) || ((a.rating || 5) - (b.rating || 5)))
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: `${c.rymDelta.toFixed(2)} vs RYM`,
        trackTitle: ""
      }));

    // 5. Best Late Night Spin — nocturnal/atmospheric descriptor matches
    out.late_night_spin = candidates
      .map((c) => {
        const matches = c.descriptors.filter((d) => LATE_NIGHT_DESCRIPTORS.has(d.toLowerCase()));
        return { c, matches, score: matches.length * 1.2 + (c.rating || 0) * 0.8 };
      })
      .filter((x) => x.matches.length > 0 && (x.c.rating === null || x.c.rating >= 3.0))
      .sort((a, b) => (b.score - a.score) || ((b.c.rating || 0) - (a.c.rating || 0)))
      .slice(0, 3)
      .map((x) => ({
        candidate: x.c,
        reason: x.matches.slice(0, 2).join(", "),
        trackTitle: ""
      }));

    // 6. Best Time Capsule — classic vintage (>= 15 years old) + well rated
    out.time_capsule = primaryPool
      .filter((c) => c.releaseYear && c.releaseYear <= currentYear - 15 && (c.rating === null || c.rating >= 3.5))
      .map((c) => {
        const nostHits = c.descriptors.filter((d) => NOSTALGIC_SIGNALS.has(d.toLowerCase())).length;
        const ageBonus = Math.min(45, currentYear - c.releaseYear) * 0.05;
        return { c, score: (c.rating || 3.5) * 1.4 + ageBonus + nostHits * 0.4 };
      })
      .sort((a, b) => (b.score - a.score) || (a.c.releaseYear - b.c.releaseYear))
      .slice(0, 3)
      .map((x) => ({
        candidate: x.c,
        reason: `${x.c.releaseYear}${x.c.rating !== null ? ` · ★${formatRatingNumber(x.c.rating)}` : ""}`,
        trackTitle: ""
      }));

    // 7. Best Production — production-forward genres/descriptors + high rating
    out.best_production = primaryPool
      .map((c) => {
        const tokens = [...c.genres, ...c.secondaryGenres, ...c.descriptors].map((s) => s.toLowerCase());
        const hits = tokens.filter((t) => PRODUCTION_SIGNALS.has(t)).length;
        return { c, hits, score: (c.rating || 0) * 1.6 + hits * 0.65 };
      })
      .filter((x) => (x.c.rating || 0) >= 3.5)
      .sort((a, b) => (b.score - a.score) || ((b.c.rating || 0) - (a.c.rating || 0)))
      .slice(0, 3)
      .map((x) => ({
        candidate: x.c,
        reason: `★ ${formatRatingNumber(x.c.rating)}`,
        trackTitle: ""
      }));

    // 8. The Replay Magnet — highest-rated individual tracks or fav tracks
    const trackPicks = [];
    for (const c of candidates) {
      const topTrack = (c.tracks || [])
        .filter((t) => t.rating !== null && t.rating >= 4.5)
        .sort((a, b) => b.rating - a.rating)[0];
      if (topTrack) {
        trackPicks.push({
          candidate: c,
          trackTitle: topTrack.title,
          score: topTrack.rating * 2 + (c.rating || 0) * 0.5,
          reason: `“${topTrack.title}” (★${formatRatingNumber(topTrack.rating)})`
        });
      } else if (c.favTracks.length && (c.rating || 0) >= 4.0) {
        const firstFav = typeof c.favTracks[0] === "string" ? c.favTracks[0] : c.favTracks[0].title;
        if (firstFav) {
          trackPicks.push({
            candidate: c,
            trackTitle: firstFav,
            score: (c.rating || 4.0) * 1.8,
            reason: `“${firstFav}”`
          });
        }
      }
    }
    out.replay_magnet = trackPicks
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ candidate, trackTitle, reason }) => ({ candidate, trackTitle, reason }));

    // 9. Single of the Month — top-rated standalone single / 7" crate single
    out.single_of_the_month = singlesPool
      .slice()
      .sort((a, b) => ((b.rating || 0) - (a.rating || 0)) || ((b.rymRating || 0) - (a.rymRating || 0)))
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: c.rating !== null ? `★ ${formatRatingNumber(c.rating)}` : '7" Single',
        trackTitle: ""
      }));

    // 10. Best Crate Pull / B-Side Gem — 7" crate singles (prioritizing entries with B-side)
    out.best_crate_pull = singlesPool
      .filter((c) => c.source === "crate_single" || c.crateSingleId !== null || c.bSideTitle)
      .slice()
      .sort((a, b) => {
        const aB = a.bSideTitle ? 1 : 0;
        const bB = b.bSideTitle ? 1 : 0;
        return (bB - aB) || ((b.rating || 0) - (a.rating || 0));
      })
      .slice(0, 3)
      .map((c) => ({
        candidate: c,
        reason: c.bSideTitle ? `B-Side: ${c.bSideTitle}` : (c.rating !== null ? `★ ${formatRatingNumber(c.rating)}` : '7" Crate'),
        trackTitle: c.bSideTitle || ""
      }));

    return out;
  }

  /**
   * Compute month-level telemetry metrics shown in the Wrap-Up header & Article summary embed.
   */
  function computeMonthTelemetry({
    candidates = [],
    challengeTotal = 0,
    challengeCompleted = 0,
    crateSpunCount = 0,
    crateQuota = 10
  }) {
    const rated = candidates.filter((c) => c.rating !== null);
    const avgRating = rated.length
      ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length)
      : null;

    const totalMinutes = candidates.reduce((s, c) => s + parseRuntimeMinutes(c.runtime), 0);
    const topShift = candidates.reduce((best, c) => {
      if (c.isRelisten && c.ratingDelta !== null && c.ratingDelta > best) return c.ratingDelta;
      return best;
    }, 0);

    return {
      totalSpins: candidates.length,
      challengeCompleted,
      challengeTotal,
      avgRatingText: avgRating !== null ? `★ ${avgRating.toFixed(2)}` : "—",
      totalTimeText: formatTotalDuration(totalMinutes),
      crateSummaryText: `${crateSpunCount} / ${crateQuota}`,
      topShiftText: topShift > 0 ? `+${topShift} ★` : "—"
    };
  }

  /**
   * Resolve a saved award object against live month candidates (or full spins/crate arrays).
   */
  function resolveAwardEntry(rawAward, candidates = [], { allSpins = [], allCrateSingles = [], _skipHonorableMentions = false } = {}) {
    if (!rawAward || typeof rawAward !== "object") return null;
    const hasRef = rawAward.backlog_id != null || rawAward.spin_id != null || rawAward.crate_single_id != null || (rawAward.artist && rawAward.title);
    if (!hasRef) return null;

    let cand = null;
    if (rawAward.backlog_id != null) {
      cand = candidates.find((c) => String(c.backlogId) === String(rawAward.backlog_id)) || null;
    }
    if (!cand && rawAward.crate_single_id != null) {
      cand = candidates.find((c) => String(c.crateSingleId) === String(rawAward.crate_single_id)) || null;
    }
    if (!cand && rawAward.spin_id != null) {
      cand = candidates.find((c) => String(c.spinId) === String(rawAward.spin_id)) || null;
    }
    const targetKey = makeReleaseKey(rawAward.artist, rawAward.title);
    if (!cand && targetKey) {
      cand = candidates.find((c) => makeReleaseKey(c.artist, c.title) === targetKey) || null;
    }

    // Fallback lookup across allSpins / allCrateSingles (useful for article.html embeds)
    let fallbackSpin = null;
    let fallbackCrate = null;
    if (!cand) {
      if (rawAward.spin_id != null) {
        fallbackSpin = (allSpins || []).find((s) => String(s.id) === String(rawAward.spin_id)) || null;
      }
      if (!fallbackSpin && targetKey) {
        fallbackSpin = (allSpins || []).find((s) => makeReleaseKey(s.artist, s.title) === targetKey) || null;
      }
      if (rawAward.crate_single_id != null) {
        fallbackCrate = (allCrateSingles || []).find((s) => String(s.id) === String(rawAward.crate_single_id)) || null;
      }
      if (!fallbackCrate && targetKey) {
        fallbackCrate = (allCrateSingles || []).find((s) => makeReleaseKey(s.artist, s.title) === targetKey) || null;
      }
    }

    const fallbackTracks = (fallbackSpin && Array.isArray(fallbackSpin.track_ratings)) ? fallbackSpin.track_ratings : [];
    const base = cand || {
      source: rawAward.source || (fallbackCrate ? "crate_single" : "spin"),
      isSingle: !!(fallbackCrate || (fallbackSpin && String(fallbackSpin.type || "").toLowerCase() === "single")),
      backlogId: rawAward.backlog_id ?? null,
      spinId: rawAward.spin_id ?? (fallbackSpin ? fallbackSpin.id : null),
      crateSingleId: rawAward.crate_single_id ?? (fallbackCrate ? fallbackCrate.id : null),
      slotNumber: null,
      artist: rawAward.artist || (fallbackSpin && fallbackSpin.artist) || (fallbackCrate && fallbackCrate.artist) || "",
      title: rawAward.title || (fallbackSpin && fallbackSpin.title) || (fallbackCrate && fallbackCrate.title) || "",
      releaseYear: (fallbackSpin && toNum(fallbackSpin.year)) ?? (fallbackCrate && toNum(fallbackCrate.release_year)) ?? null,
      type: (fallbackSpin && fallbackSpin.type) || (fallbackCrate ? '7" Single' : "Album"),
      runtime: (fallbackSpin && fallbackSpin.runtime) || (fallbackCrate && fallbackCrate.runtime) || "",
      coverUrl: (fallbackSpin && fallbackSpin.cover_url) || (fallbackCrate && fallbackCrate.cover_url) || "",
      logDate: (fallbackSpin && fallbackSpin.log_date) || "",
      rating: fallbackSpin ? toNum(fallbackSpin.rating) : null,
      rymRating: (fallbackSpin && toNum(fallbackSpin.rym_rating)) ?? (fallbackCrate && toNum(fallbackCrate.rym_rating)) ?? null,
      prevRating: toNum(rawAward.prev_rating),
      ratingDelta: null,
      rymDelta: null,
      isRelisten: !!(fallbackSpin && isTruthyRelisten(fallbackSpin)),
      relistenReason: (fallbackSpin && fallbackSpin.relisten_reason) || "",
      genres: fallbackSpin ? toStrArr(fallbackSpin.genres) : (fallbackCrate ? toStrArr(fallbackCrate.genres) : []),
      secondaryGenres: fallbackSpin ? toStrArr(fallbackSpin.secondary_genres) : [],
      descriptors: fallbackSpin ? toStrArr(fallbackSpin.descriptors) : (fallbackCrate ? toStrArr(fallbackCrate.descriptors) : []),
      favTracks: fallbackSpin ? parseFavTracks(fallbackSpin.fav_tracks, fallbackTracks) : [],
      tracks: fallbackTracks,
      audioUrl: (fallbackCrate && fallbackCrate.audio_url) || "",
      bSideTitle: (fallbackCrate && fallbackCrate.b_side_title) || "",
      bSideAudioUrl: (fallbackCrate && fallbackCrate.b_side_audio_url) || "",
      labelColor: (fallbackCrate && fallbackCrate.label_color) || "",
      backlogEntry: null,
      spin: fallbackSpin,
      crateSingle: fallbackCrate
    };

    const parsedTrackInput = parseTrackTitleInput(rawAward.track_title || "");
    const resolvedTrackTitle = parsedTrackInput.title;
    let resolvedTrackUrl = parsedTrackInput.url || base.audioUrl || "";
    let resolvedTrackDuration = "";
    if (resolvedTrackTitle) {
      const normTrack = normText(resolvedTrackTitle);
      if (Array.isArray(base.tracks)) {
        const tMatch = base.tracks.find((t) => normText(parseTrackTitleInput(t.title).title || t.title) === normTrack);
        if (tMatch) {
          if (!parsedTrackInput.url && tMatch.url) resolvedTrackUrl = tMatch.url;
          if (tMatch.duration) resolvedTrackDuration = tMatch.duration;
        }
      }
      if (!resolvedTrackUrl && Array.isArray(base.favTracks)) {
        const favMatch = base.favTracks.find((ft) => ft && normText(ft.title) === normTrack && ft.url);
        if (favMatch) resolvedTrackUrl = favMatch.url;
      }
      if (!resolvedTrackUrl && base.bSideTitle && normTrack === normText(base.bSideTitle) && base.bSideAudioUrl) {
        resolvedTrackUrl = base.bSideAudioUrl;
      }
    }

    const rymDelta = base.rymDelta !== null
      ? base.rymDelta
      : (base.rating !== null && base.rymRating !== null ? Math.round((base.rating - base.rymRating) * 100) / 100 : null);
    const prevRating = base.prevRating !== null ? base.prevRating : toNum(rawAward.prev_rating);
    const ratingDelta = base.ratingDelta !== null
      ? base.ratingDelta
      : (base.rating !== null && prevRating !== null ? Math.round((base.rating - prevRating) * 10) / 10 : null);

    let honorableMentions = [];
    if (!_skipHonorableMentions && Array.isArray(rawAward.honorable_mentions) && rawAward.honorable_mentions.length) {
      honorableMentions = rawAward.honorable_mentions
        .map((hm) => resolveAwardEntry(hm, candidates, { allSpins, allCrateSingles, _skipHonorableMentions: true }))
        .filter(Boolean);
    }

    return {
      ...base,
      prevRating,
      ratingDelta,
      rymDelta,
      trackTitle: resolvedTrackTitle,
      trackUrl: resolvedTrackUrl,
      trackDuration: resolvedTrackDuration,
      note: String(rawAward.note || "").trim(),
      honorableMentions
    };
  }

  /**
   * Build the contextual telemetry pill for an award card (never shows RYM on Album of the Month).
   */
  function getAwardHeaderPill(categoryKey, resolved, { monthLabel = "" } = {}) {
    if (!resolved) return { text: "", variant: "" };
    if (categoryKey === "album_of_the_month") {
      const slotTxt = resolved.slotNumber ? `CHALLENGE #${resolved.slotNumber}` : (resolved.source === "spin" ? "OFF-BACKLOG" : "WINNER");
      return { text: `${String(monthLabel || "").toUpperCase()} · ${slotTxt}`.replace(/^\s*·\s*/, ""), variant: "gold" };
    }
    if (categoryKey === "apology_award") {
      if (resolved.prevRating !== null && resolved.rating !== null) {
        return { text: `${formatRatingNumber(resolved.prevRating)} → ${formatRatingNumber(resolved.rating)} ★`, variant: "pos" };
      }
      if (resolved.ratingDelta !== null && resolved.ratingDelta > 0) {
        return { text: `+${resolved.ratingDelta} ★`, variant: "pos" };
      }
    }
    if (categoryKey === "sleeper_pick") {
      if (resolved.rymDelta !== null && resolved.rymDelta > 0) {
        return { text: `+${resolved.rymDelta.toFixed(2)} vs RYM`, variant: "pos" };
      }
      if (resolved.isRelisten) {
        return { text: `↻ Relisten${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
      }
      if (resolved.source === "spin" && !resolved.onBacklog && resolved.backlogId == null) {
        return { text: "Off-Backlog Spin", variant: "off" };
      }
    }
    if (categoryKey === "biggest_letdown") {
      if (resolved.rymDelta !== null && resolved.rymDelta < 0) {
        return { text: `${resolved.rymDelta.toFixed(2)} vs RYM`, variant: "neg" };
      }
    }
    if (categoryKey === "time_capsule" && resolved.releaseYear) {
      return { text: `${resolved.releaseYear}${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
    }
    if (categoryKey === "replay_magnet") {
      if (resolved.trackTitle) {
        return { text: `Track Pick${resolved.trackDuration ? ` · ${resolved.trackDuration}` : ""}`, variant: "" };
      }
      return { text: resolved.runtime ? `Heavy Rotation · ${resolved.runtime}` : "Heavy Rotation", variant: "" };
    }
    if (categoryKey === "single_of_the_month") {
      return { text: `7" Single${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
    }
    if (categoryKey === "best_crate_pull") {
      if (resolved.bSideTitle || resolved.trackTitle) {
        return { text: `B-Side${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
      }
      return { text: '7" Crate Pull', variant: "" };
    }
    if (resolved.isRelisten) {
      return { text: `↻ Relisten${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
    }
    if (resolved.source === "spin" && !resolved.onBacklog && resolved.backlogId == null) {
      return { text: "Off-Backlog Spin", variant: "off" };
    }
    if (resolved.rating !== null) {
      return { text: `★ ${formatRatingNumber(resolved.rating)}${resolved.runtime ? ` · ${resolved.runtime}` : ""}`, variant: "" };
    }
    return { text: resolved.runtime || "", variant: "" };
  }

  /**
   * Generate a ready-to-edit Studio draft article payload for a monthly wrap-up.
   */
  function buildWrapupArticleDraft({ month, year, awards = {} }) {
    const mLower = String(month || "").trim().toLowerCase();
    const yNum = Number(year) || new Date().getFullYear();
    const monthTitle = formatMonthLabel(mLower, yNum);
    const tokenKey = `${mLower}-${yNum}`;
    const slug = `${mLower}-${yNum}-listening-wrap-up`;

    const filledCats = WRAPUP_CATEGORIES.filter((cat) => {
      const item = awards && awards[cat.key];
      return item && (item.artist || item.title || item.spin_id != null || item.backlog_id != null || item.crate_single_id != null);
    });

    const parts = [
      `<p class="post-text">Another month of spins in the books. Here is a closer look at the records, recalibrations, and 7&quot; pulls that defined ${escapeHtml(monthTitle)}.</p>`,
      `<p>[[wrapup-summary:${tokenKey}]]</p>`
    ];

    const listToScaffold = filledCats.length ? filledCats : WRAPUP_CATEGORIES.slice(0, 8);
    for (const cat of listToScaffold) {
      const item = awards && awards[cat.key];
      const noteText = item && item.note ? String(item.note).trim() : "";
      parts.push(`<h2 class="sub-heading">${escapeHtml(cat.label)}</h2>`);
      parts.push(`<p>[[wrapup-award:${tokenKey}:${cat.key}]]</p>`);
      if (noteText) {
        parts.push(`<p class="post-text">${escapeHtml(noteText)}</p>`);
      } else {
        parts.push(`<p class="post-text"><em>Write your deeper notes on why this pick earned ${escapeHtml(cat.label)}...</em></p>`);
      }
    }

    return {
      slug,
      title: `${monthTitle} Listening Wrap-Up`,
      title_subtitle: "Monthly superlatives, standout listens, and the records that stuck",
      subtitle: `Superlatives and highlights from the ${monthTitle} Listening Challenge on SosaSpins.`,
      categories: ["Music", "SosaSpins", "Wrap-Up"],
      read_time: `${Math.max(3, Math.ceil(listToScaffold.length * 0.75))} min read`,
      authors: ["Sosa"],
      post_type: "standard",
      body_html: parts.join("\n\n"),
      published: false,
      unlisted: false,
      published_at: null
    };
  }

  /**
   * Parse `[[wrapup-summary:month-year]]` and `[[wrapup-award:month-year:category_key]]` tokens.
   */
  function parseWrapupShortcodes(htmlString) {
    const str = String(htmlString || "");
    const found = [];
    const re = /\[\[wrapup-(summary|award):([a-z]+-\d{4})(?::([a-z0-9_]+))?\]\]/gi;
    let m;
    while ((m = re.exec(str)) !== null) {
      const kind = m[1].toLowerCase();
      const parsedMY = parseMonthYearToken(m[2]);
      const categoryKey = m[3] ? m[3].toLowerCase() : null;
      if (!parsedMY) continue;
      if (kind === "award" && (!categoryKey || !WRAPUP_CATEGORY_MAP[categoryKey])) continue;
      found.push({
        raw: m[0],
        kind,
        month: parsedMY.month,
        year: parsedMY.year,
        monthKey: parsedMY.key,
        categoryKey
      });
    }
    return found;
  }

  return {
    MONTH_NAMES,
    WRAPUP_CATEGORIES,
    WRAPUP_CATEGORY_MAP,
    escapeHtml,
    normText,
    makeReleaseKey,
    normalizeMonthKey,
    parseMonthYearToken,
    formatMonthLabel,
    parseDateToMonthYear,
    parseRuntimeMinutes,
    formatTotalDuration,
    formatStarsGlyphs,
    formatRatingNumber,
    parseTrackTitleInput,
    parseFavTracks,
    buildMonthCandidatePool,
    computeAutoSuggestions,
    computeMonthTelemetry,
    resolveAwardEntry,
    getAwardHeaderPill,
    buildWrapupArticleDraft,
    parseWrapupShortcodes
  };
});
