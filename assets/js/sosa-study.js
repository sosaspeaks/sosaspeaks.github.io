// ============================================================
// SOSA STUDY <-> SOSASPIN INTEGRATOR
// ============================================================
(async function initSosaStudyBridge() {
  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";

  const sb =
    window.supabaseClient ||
    (typeof window.createSosaSupabaseClient === "function"
      ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase && window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
  if (!sb) return;

  // 1. Parse Artist & Title from #studySubheadingArtist + #studySubheadingAlbum, or legacy #studySubheading ("Artist - Album")
  let artist = "";
  let album = "";

  const artistEl = document.getElementById("studySubheadingArtist");
  const albumEl = document.getElementById("studySubheadingAlbum");

  if (artistEl && albumEl) {
    artist = artistEl.textContent.trim();
    album = albumEl.textContent.trim().replace(/\s*\(\d{4}\)$/, "").trim();
  } else {
    const subEl = document.getElementById("studySubheading");
    if (subEl) {
      const rawSub = subEl.textContent.trim();
      const splitMatch = rawSub.match(/^(.*?)\s*[-–—]\s*(.*)$/);
      if (splitMatch) {
        artist = splitMatch[1].trim();
        album = splitMatch[2].trim();
      }
    }
  }

  function normalizeStudyMatch(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s*\(\d{4}\)\s*$/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  // Helper: Large Gold Stars Renderer
  function renderLargeStars(rating) {
    if (rating === null || rating === undefined || rating === "") return "";
    const num = parseFloat(rating);
    let stars = "";
    for (let i = 1; i <= 5; i++) {
      if (num >= i) stars += "<i class='bx bxs-star'></i>";
      else if (num >= i - 0.5) stars += "<i class='bx bxs-star-half'></i>";
      else stars += "<i class='bx bx-star'></i>";
    }
    return `
      <span class="study-stars">${stars}</span>
      <span class="rating-number">(${num.toFixed(1)})</span>
    `;
  }

  function toList(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(s => String(s || "").trim()).filter(Boolean);
    if (typeof val === "string") return val.split(",").map(s => s.trim()).filter(Boolean);
    return [];
  }

  function escapeStudyHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderTrackStars(rating) {
    const num = parseFloat(rating);
    const val = Number.isFinite(num) ? num : 0;
    let stars = "";
    for (let i = 1; i <= 5; i++) {
      if (val >= i) stars += "<i class='bx bxs-star'></i>";
      else if (val >= i - 0.5) stars += "<i class='bx bxs-star-half'></i>";
      else stars += "<i class='bx bx-star'></i>";
    }
    return stars;
  }

  function parseTrackRatings(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {}
    }
    return [];
  }

  function buildContextGroupHtml(kind, items) {
    if (!items.length) return "";
    const labelText = kind === "scene"
      ? (items.length === 1 ? "scene:" : "scenes:")
      : (items.length === 1 ? "movement:" : "movements:");
    const kindClass = kind === "scene" ? "is-scene" : "is-movement";
    const pillsHtml = items
      .map(val => `<span class="context-meta-pill ${kindClass}">${escapeStudyHtml(val)}</span>`)
      .join("");
    return `<span class="context-meta-group"><span class="desc-label context-meta-label">${labelText}</span>${pillsHtml}</span>`;
  }

  // Helper: Format review date into "Month <day>, <year>" (e.g. "May 25, 2026")
  function formatReviewDate(dateStr) {
    if (!dateStr) return null;
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    // Case 1: "MM/DD/YY" or "MM/DD/YYYY" (e.g. from SosaSpins log_date)
    if (typeof dateStr === "string" && dateStr.includes("/")) {
      const parts = dateStr.trim().split("/");
      if (parts.length === 3) {
        const monthIdx = parseInt(parts[0], 10) - 1;
        const day = parseInt(parts[1], 10);
        let year = parseInt(parts[2], 10);
        if (year < 100) year += 2000;
        if (monthIdx >= 0 && monthIdx < 12 && !isNaN(day) && !isNaN(year)) {
          return `${monthNames[monthIdx]} ${day}, ${year}`;
        }
      }
    }

    // Case 2: ISO string or standard date
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return `${monthNames[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    }

    return null;
  }

  // Cover fallback via iTunes API
  async function fetchItunesCover(art, alb) {
    try {
      const q = encodeURIComponent(`${art} ${alb}`);
      const res = await fetch(`https://itunes.apple.com/search?term=${q}&entity=album&limit=3`);
      const data = await res.json();
      if (data.results && data.results.length > 0 && data.results[0].artworkUrl100) {
        return data.results[0].artworkUrl100.replace("100x100bb.jpg", "600x600bb.jpg");
      }
    } catch (e) {
      console.warn("iTunes fallback failed:", e);
    }
    return null;
  }

  try {
    const currentPath = (window.location.pathname.replace(/^\//, "") + window.location.search).trim();
    const cleanSlug =
      /^\/article(?:\.html)?$/i.test(window.location.pathname)
        ? (new URLSearchParams(window.location.search).get("slug") || "").trim()
        : "";
    const reviewLookupPattern = cleanSlug ? `slug=${cleanSlug}` : currentPath;
    if (!reviewLookupPattern && (!artist || !album)) return;

    const STUDY_SPIN_COLS =
      "id, artist, title, year, cover_url, rating, rating_shift, relisten, log_date, created_at, genres, secondary_genres, descriptors, scenes, movements, fav_tracks, track_ratings, review_url";
    const sanitizePostgrestFilterVal = (val) =>
      String(val || "").replace(/[,()\\"]/g, " ").trim();

    let spin = null;

    if (reviewLookupPattern && artist && album) {
      const safeUrlPat = sanitizePostgrestFilterVal(reviewLookupPattern);
      const safeArtist = sanitizePostgrestFilterVal(artist);
      const safeAlbum = sanitizePostgrestFilterVal(album);
      const { data: combined } = await sb
        .from("spins")
        .select(STUDY_SPIN_COLS)
        .or(`review_url.ilike.*${safeUrlPat}*,and(artist.ilike.${safeArtist},title.ilike.${safeAlbum})`)
        .order("id", { ascending: false })
        .limit(5);
      if (Array.isArray(combined) && combined.length > 0) {
        const lowerPat = reviewLookupPattern.toLowerCase();
        spin =
          combined.find((r) => String(r.review_url || "").toLowerCase().includes(lowerPat)) ||
          combined[0];
      }
    } else if (reviewLookupPattern) {
      const { data: urlMatches } = await sb
        .from("spins")
        .select(STUDY_SPIN_COLS)
        .ilike("review_url", `%${reviewLookupPattern}%`)
        .order("id", { ascending: false })
        .limit(1);
      if (urlMatches && urlMatches.length > 0) {
        spin = urlMatches[0];
      }
    } else if (artist && album) {
      const { data: exactMatches } = await sb
        .from("spins")
        .select(STUDY_SPIN_COLS)
        .ilike("artist", artist)
        .ilike("title", album)
        .order("id", { ascending: false })
        .limit(1);
      if (exactMatches && exactMatches.length > 0) {
        spin = exactMatches[0];
      }
    }

    if (!spin && (artist || album)) {
      const cleanToken = (album || artist).replace(/[%_]/g, "").trim();
      if (cleanToken) {
        let q = sb.from("spins").select(STUDY_SPIN_COLS).order("id", { ascending: false }).limit(20);
        q = album ? q.ilike("title", `%${cleanToken}%`) : q.ilike("artist", `%${cleanToken}%`);
        const { data: fuzzyList } = await q;
        if (fuzzyList && fuzzyList.length > 0) {
          const targetArtist = normalizeStudyMatch(artist);
          const targetAlbum = normalizeStudyMatch(album);
          spin =
            fuzzyList.find((row) => {
              const rArtist = normalizeStudyMatch(row.artist);
              const rAlbum = normalizeStudyMatch(row.title);
              if (targetArtist && targetAlbum) {
                return rArtist === targetArtist && rAlbum === targetAlbum;
              }
              return targetAlbum ? rAlbum === targetAlbum : rArtist === targetArtist;
            }) || null;
        }
      }
    }

    if (!spin) return;
    if (!artist && spin.artist) artist = spin.artist;
    if (!album && spin.title) album = spin.title;

    // --- 0. ALBUM YEAR & REVIEW DATE ---
    const yearEl = document.getElementById("studyAlbumYear");
    if (yearEl && spin.year) {
      yearEl.textContent = `(${spin.year})`;
    }

    const reviewDateEl = document.getElementById("studyReviewDate") || document.querySelector(".review-date");
    const rawDate = spin.review_date || spin.log_date || spin.created_at;
    if (reviewDateEl && rawDate) {
      const formattedDate = formatReviewDate(rawDate);
      if (formattedDate) {
        const hasPrefix = !reviewDateEl.textContent || /reviewed on/i.test(reviewDateEl.textContent);
        const prefix = hasPrefix ? "Reviewed on " : "";
        reviewDateEl.innerHTML = `<i class='bx bx-calendar-event'></i> ${prefix}${formattedDate}`;
      }
    }

    // --- A. COVER ART ---
    const coverImg = document.getElementById("studyCoverImg");
    const caption = document.getElementById("studyCoverCaption");
    const normalizeStudyCoverUrl = (url) => {
      if (!url) return "";
      if (window.SosaShared && typeof window.SosaShared.normalizeLegacyStorageUrl === "function") {
        return window.SosaShared.normalizeLegacyStorageUrl(url);
      }
      const raw = String(url).trim();
      const prefix = "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
      if (raw.startsWith(prefix)) {
        const rest = raw.slice(prefix.length);
        if (rest.startsWith("covers/") || rest.startsWith("artists/") || rest.startsWith("article-images/")) {
          return `https://assets.sosaspeaks.org/${rest}`;
        }
      }
      return raw;
    };
    let finalCover = normalizeStudyCoverUrl(spin.cover_url);

    if (finalCover && finalCover.startsWith("assets/")) {
      finalCover = "/" + finalCover;
    }

    if (!finalCover || finalCover.includes("placeholder")) {
      const remote = await fetchItunesCover(artist, album);
      if (remote) finalCover = remote;
    }

    if (coverImg && finalCover) {
      const origin = window.location ? window.location.origin : "";
      const isR2CorsAllowed =
        origin === "https://sosaspeaks.org" || origin === "https://sosaspeaks.github.io";
      if (isR2CorsAllowed && /^https:\/\/assets\.sosaspeaks\.org\//i.test(finalCover)) {
        coverImg.crossOrigin = "anonymous";
      } else {
        coverImg.removeAttribute("crossorigin");
      }
      coverImg.src = finalCover;
      coverImg.alt = `${spin.artist} — ${spin.title}`;

      let reflectEl = document.getElementById("studyCoverReflection");
      if (!reflectEl) {
        if (!coverImg.parentElement.classList.contains("study-cover-sleeve")) {
          const sleeve = document.createElement("div");
          sleeve.className = "study-cover-sleeve";
          coverImg.parentNode.insertBefore(sleeve, coverImg);
          sleeve.appendChild(coverImg);
          const gloss = document.createElement("div");
          gloss.className = "study-cover-gloss";
          sleeve.appendChild(gloss);
        }
        const container = coverImg.closest(".study-cover-stage") || coverImg.closest(".study-cover-frame");
        reflectEl = document.createElement("div");
        reflectEl.id = "studyCoverReflection";
        reflectEl.className = "study-cover-reflection";
        if (container) container.appendChild(reflectEl);
      }
      if (reflectEl) {
        reflectEl.style.backgroundImage = `url('${finalCover}')`;
      }
    }

    if (
      finalCover &&
      document.body.dataset.heroTintEnabled === "1" &&
      !document.body.dataset.heroTintColor &&
      !document.body.classList.contains("has-hero-tint") &&
      typeof window.__extractHeroAccentColor === "function" &&
      typeof window.__applyHeroColorTint === "function"
    ) {
      const sampledCoverHex = await window.__extractHeroAccentColor(finalCover);
      if (sampledCoverHex) {
        window.__applyHeroColorTint(document, true, sampledCoverHex);
      }
    }

    if (caption) {
      caption.innerHTML = `${spin.artist} — <em>${spin.title}</em> ${spin.year ? `(${spin.year})` : ""}`;
    }

    // --- B. RATING / RELISTEN CHECKER ---
    const ratingSlot = document.getElementById("studyRatingSlot");
    if (ratingSlot) {
      if (spin.relisten || spin.rating_shift) {
        if (spin.rating_shift && spin.rating_shift.from !== undefined) {
          ratingSlot.innerHTML = `
            <div class="study-rating-shift">
              <span style="opacity: 0.65;">${renderLargeStars(spin.rating_shift.from)}</span>
              <span class="shift-arrow">➔</span>
              <span>${renderLargeStars(spin.rating_shift.to || spin.rating)}</span>
              <span class="relisten-icon" title="Relisten: This symbol signifies that this spin is a relisten" aria-label="Relisten: This symbol signifies that this spin is a relisten"><i class='bx bx-rotate-left'></i></span>
            </div>
          `;
        } else {
          ratingSlot.innerHTML = `
            <div class="study-rating-shift">
              ${spin.rating ? renderLargeStars(spin.rating) : ""}
              <span class="relisten-icon" title="Relisten: This symbol signifies that this spin is a relisten" aria-label="Relisten: This symbol signifies that this spin is a relisten"><i class='bx bx-rotate-left'></i></span>
            </div>
          `;
        }
      } else if (spin.rating !== null && spin.rating !== undefined && spin.rating !== "") {
        ratingSlot.innerHTML = renderLargeStars(spin.rating);
      }
    }

    // --- C. PRIMARY & SECONDARY GENRES ---
    const primSlot = document.getElementById("studyPrimaryGenres");
    if (primSlot) {
      const primary = toList(spin.genres);
      primSlot.innerHTML = primary.map(g => `<span class="genre-pill genre-primary">${g}</span>`).join("");
    }

    const secSlot = document.getElementById("studySecondaryGenres");
    if (secSlot) {
      const secondary = toList(spin.secondary_genres);
      secSlot.innerHTML = secondary.map(g => `<span class="genre-pill genre-secondary">${g}</span>`).join("");
    }

    // --- D. DESCRIPTORS ---
    const descSlot = document.getElementById("studyDescriptors");
    if (descSlot) {
      const descriptors = toList(spin.descriptors);
      if (descriptors.length) {
        descSlot.innerHTML = `
        <div class="descriptors-wrapper">
          <span class="desc-label">descriptors:</span>
          ${descriptors.map(d => `<span class="descriptor-pill">${escapeStudyHtml(d)}</span>`).join("")}
        </div>
        `;
      }
    }

    // --- D2. SCENES & MOVEMENTS ---
    const scenesList = toList(spin.scenes);
    const movementsList = toList(spin.movements);
    let contextSlot = document.getElementById("studyContextSlot");
    if (!contextSlot && (scenesList.length || movementsList.length) && descSlot && descSlot.parentNode) {
      contextSlot = document.createElement("div");
      contextSlot.id = "studyContextSlot";
      contextSlot.className = "study-context-row";
      descSlot.insertAdjacentElement("afterend", contextSlot);
    }
    if (contextSlot && (scenesList.length || movementsList.length)) {
      contextSlot.innerHTML = `
        <div class="context-meta-wrapper in-study">
          ${buildContextGroupHtml("scene", scenesList)}
          ${buildContextGroupHtml("movement", movementsList)}
        </div>
      `;
    }

    // --- E. FAVORITE TRACKS (With Mini-Player Hook + Auto Track-Rating URL Fallback + Clickable [Artist] Links) ---
    const stripStudyArtistBrackets = (rawText) =>
      String(rawText || "").replace(/\[([^\[\]]{1,80})\]/g, (full, inner) => {
        const t = String(inner || "").trim();
        if (!t || /^\d+(?::\d{2})?$/.test(t)) return full;
        return t;
      });

    const renderStudyTrackTitleHtml = (rawTitle, trackCtx = {}) => {
      const str = String(rawTitle || "");
      if (!str.includes("[")) return escapeStudyHtml(str);
      let out = "";
      let lastIdx = 0;
      const re = /\[([^\[\]]{1,80})\]/g;
      let m;
      const cleanTrack = stripStudyArtistBrackets(str).trim();
      const ctxUrl = trackCtx.url ? String(trackCtx.url).trim() : "";
      const ctxRating = trackCtx.rating !== null && trackCtx.rating !== undefined && trackCtx.rating !== ""
        ? String(trackCtx.rating)
        : "";
      while ((m = re.exec(str)) !== null) {
        out += escapeStudyHtml(str.slice(lastIdx, m.index));
        const inner = String(m[1] || "").trim();
        if (!inner || /^\d+(?::\d{2})?$/.test(inner)) {
          out += escapeStudyHtml(m[0]);
        } else {
          const href = `/sosaspins?artist=${encodeURIComponent(inner)}`;
          out += `<a href="${href}" class="track-feat-artist-link" data-study-artist="${escapeStudyHtml(inner)}" data-study-track="${escapeStudyHtml(cleanTrack)}" data-study-track-url="${escapeStudyHtml(ctxUrl)}" data-study-track-rating="${escapeStudyHtml(ctxRating)}" title="Inspect ${escapeStudyHtml(inner)}">${escapeStudyHtml(inner)}</a>`;
        }
        lastIdx = m.index + m[0].length;
      }
      out += escapeStudyHtml(str.slice(lastIdx));
      return out;
    };

    const trackRatings = parseTrackRatings(spin.track_ratings);
    const normalizeStudyTrackKey = (raw) => stripStudyArtistBrackets(String(raw || ""))
      .toLowerCase()
      .replace(/[“”"'`’‘]/g, "")
      .replace(/…|\.{2,}/g, "")
      .replace(/[.,;:!?]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const extractStudyTrackAliases = (title) => {
      const raw = stripStudyArtistBrackets(String(title || "")).trim();
      if (!raw) return [];
      const keys = new Set();
      const full = normalizeStudyTrackKey(raw);
      if (full) keys.add(full);
      const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (m) {
        const o = normalizeStudyTrackKey(m[1]);
        const i = normalizeStudyTrackKey(m[2]);
        if (o) keys.add(o);
        if (i) keys.add(i);
        if (o && i) keys.add(`${o} (${i})`);
      }
      return Array.from(keys);
    };
    const findStudyTrackRatingMatch = (trackName) => {
      const qAliases = extractStudyTrackAliases(trackName);
      if (!qAliases.length) return null;
      for (const tr of trackRatings) {
        if (!tr || !tr.title) continue;
        const trAliases = extractStudyTrackAliases(tr.title);
        if (qAliases.some(qa => trAliases.includes(qa))) return tr;
      }
      return null;
    };
    const resolveStudyFavUrl = (trackName, explicitUrl) => {
      const cleanExplicit = String(explicitUrl || "").trim();
      if (/^https?:\/\//i.test(cleanExplicit)) return cleanExplicit;
      const matched = findStudyTrackRatingMatch(trackName);
      const candidate = matched && matched.url ? String(matched.url).trim() : "";
      if (/^https?:\/\//i.test(candidate)) return candidate;
      return "";
    };

    // --- A1 COMPACT AERO DOSSIER: FEATURED ARTIST MODAL ---
    const studyArtistCache = new Map();
    let studyAliasesCache = null;
    let studyProfilesCache = null;
    let studyTopArtistsCache = null;

    const normalizeStudyMediaUrl = (raw) => {
      if (!raw) return "";
      let s = String(raw).trim();
      const pubMatch = s.match(/\/storage\/v1\/object\/public\/(.+)$/i);
      if (pubMatch) {
        const rest = pubMatch[1];
        if (rest.startsWith("covers/") || rest.startsWith("artists/") || rest.startsWith("article-images/")) {
          s = "https://assets.sosaspeaks.org/" + rest;
        }
      }
      if (s.startsWith("assets/")) s = "/" + s;
      return s;
    };

    async function ensureStudyArtistDirectoryLoaded() {
      const tasks = [];
      if (!studyAliasesCache) {
        tasks.push(
          sb.from("artist_aliases").select("primary_artist, alias_name").then((r) => {
            studyAliasesCache = Array.isArray(r?.data) ? r.data : [];
          }).catch(() => { studyAliasesCache = []; })
        );
      }
      if (!studyProfilesCache) {
        tasks.push(
          sb.from("artist_profiles").select("canonical_artist, native_name, avatar_url, active_years, city, state_province, country").then((r) => {
            const map = new Map();
            (Array.isArray(r?.data) ? r.data : []).forEach((p) => {
              if (p && p.canonical_artist) map.set(p.canonical_artist.trim().toLowerCase(), p);
            });
            studyProfilesCache = map;
          }).catch(() => { studyProfilesCache = new Map(); })
        );
      }
      if (!studyTopArtistsCache) {
        tasks.push(
          sb.from("top_artists").select("rank, artist, custom_image_url").order("rank", { ascending: true }).then((r) => {
            studyTopArtistsCache = Array.isArray(r?.data) ? r.data : [];
          }).catch(() => { studyTopArtistsCache = []; })
        );
      }
      if (tasks.length) await Promise.all(tasks);
    }

    function resolveStudyCanonicalArtist(rawName) {
      const trimmed = String(rawName || "").trim();
      if (!trimmed) return { canonical: "", groupNames: [] };
      const low = trimmed.toLowerCase();
      let canonical = trimmed;
      const aliases = new Set([trimmed]);
      if (Array.isArray(studyAliasesCache)) {
        const hit = studyAliasesCache.find(
          (row) =>
            String(row.primary_artist || "").trim().toLowerCase() === low ||
            String(row.alias_name || "").trim().toLowerCase() === low
        );
        if (hit && hit.primary_artist) {
          canonical = String(hit.primary_artist).trim();
        }
        const canonLow = canonical.toLowerCase();
        studyAliasesCache.forEach((row) => {
          if (String(row.primary_artist || "").trim().toLowerCase() === canonLow) {
            if (row.primary_artist) aliases.add(String(row.primary_artist).trim());
            if (row.alias_name) aliases.add(String(row.alias_name).trim());
          }
        });
      }
      return { canonical, groupNames: Array.from(aliases) };
    }

    function splitStudyArtistCredits(rawArtist) {
      const raw = String(rawArtist || "").trim();
      if (!raw) return [];
      if (/^Tyler,\s*The Creator$/i.test(raw)) return [raw];
      return raw.split(/(?:,|\s+(?:&|feat\.?|ft\.?|with|x)\s+)/i).map((s) => s.trim()).filter(Boolean);
    }

    function spinHasFeaturedArtist(s, groupSetLow) {
      const checkText = (txt) => {
        const str = String(txt || "");
        if (!str.includes("[")) return false;
        const re = /\[([^\[\]]{1,80})\]/g;
        let m;
        while ((m = re.exec(str)) !== null) {
          const inner = String(m[1] || "").trim().toLowerCase();
          if (inner && groupSetLow.has(inner)) return true;
        }
        return false;
      };
      if (Array.isArray(s.track_ratings) && s.track_ratings.some((tr) => tr && checkText(tr.title))) return true;
      if (Array.isArray(s.fav_tracks) && s.fav_tracks.some(checkText)) return true;
      if (typeof s.fav_tracks === "string" && checkText(s.fav_tracks)) return true;
      return false;
    }

    async function fetchStudyArtistDossier(rawArtistName) {
      await ensureStudyArtistDirectoryLoaded();
      const { canonical, groupNames } = resolveStudyCanonicalArtist(rawArtistName);
      const cacheKey = canonical.toLowerCase();
      if (studyArtistCache.has(cacheKey)) return studyArtistCache.get(cacheKey);

      const groupSetLow = new Set(groupNames.map((n) => n.toLowerCase()));
      const profile = studyProfilesCache?.get(cacheKey) || {};
      const topEntry = (studyTopArtistsCache || []).find(
        (ta) => ta && ta.artist && groupSetLow.has(String(ta.artist).trim().toLowerCase())
      ) || null;

      // Query spins where artist matches OR featured in track_ratings/fav_tracks
      const escapePat = (v) => String(v || "").replace(/[%_\\]/g, "\\$&").replace(/[,()"]/g, " ").trim();
      const primaryFilters = groupNames
        .map((n) => escapePat(n))
        .filter(Boolean)
        .map((n) => `artist.ilike.%${n}%`);

      let primaryRows = [];
      try {
        if (primaryFilters.length) {
          const { data } = await sb
            .from("spins")
            .select("id, artist, title, year, type, cover_url, rating, genres, review_url, log_date")
            .or(primaryFilters.join(","))
            .order("rating", { ascending: false, nullsFirst: false })
            .limit(80);
          primaryRows = Array.isArray(data) ? data : [];
        }
      } catch (_) {}

      const exactPrimarySpins = primaryRows.filter((row) => {
        if (!row || !row.artist) return false;
        const low = String(row.artist).trim().toLowerCase();
        if (groupSetLow.has(low)) return true;
        return splitStudyArtistCredits(row.artist).some((c) => groupSetLow.has(c.toLowerCase()));
      });

      // Count guest feature appearances in other artists' spins
      let featureCount = 0;
      try {
        const needle = escapePat(canonical);
        if (needle) {
          const { data: featRows } = await sb
            .from("spins")
            .select("id, artist, title, fav_tracks, track_ratings")
            .or(`fav_tracks.ilike.%[${needle}]%,track_ratings.cs.[{"title":"${needle}"}]`)
            .limit(40);
          const counted = new Set();
          (Array.isArray(featRows) ? featRows : []).forEach((fr) => {
            if (!fr || counted.has(fr.id)) return;
            if (spinHasFeaturedArtist(fr, groupSetLow)) {
              counted.add(fr.id);
              featureCount++;
            }
          });
          // Ensure current study spin itself counts if featured here
          if (spin && !counted.has(spin.id) && spinHasFeaturedArtist(spin, groupSetLow)) {
            featureCount++;
          }
        }
      } catch (_) {
        if (spin && spinHasFeaturedArtist(spin, groupSetLow)) featureCount = 1;
      }

      // Deduplicate projects by normalized title (keeping highest/latest rating)
      const projMap = new Map();
      const genreCounts = new Map();
      let ratingSum = 0;
      let ratingCount = 0;

      exactPrimarySpins.forEach((s) => {
        const r = parseFloat(s.rating);
        if (Number.isFinite(r) && r > 0) {
          ratingSum += r;
          ratingCount++;
        }
        toList(s.genres).forEach((g) => {
          genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
        });
        const pKey = String(s.title || "").trim().toLowerCase();
        if (!pKey) return;
        const prev = projMap.get(pKey);
        const prevR = prev ? (parseFloat(prev.rating) || 0) : -1;
        const curR = Number.isFinite(r) ? r : 0;
        if (!prev || curR > prevR || (curR === prevR && Number(s.id) > Number(prev.id))) {
          projMap.set(pKey, s);
        }
      });

      const projects = Array.from(projMap.values()).sort((a, b) => {
        const ra = parseFloat(a.rating) || 0;
        const rb = parseFloat(b.rating) || 0;
        if (rb !== ra) return rb - ra;
        return (Number(b.year) || 0) - (Number(a.year) || 0);
      });

      const topGenres = Array.from(genreCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5);

      const portraitUrl = normalizeStudyMediaUrl(
        topEntry?.custom_image_url ||
        profile.avatar_url ||
        projects[0]?.cover_url ||
        ""
      );

      const originParts = [];
      [profile.city, profile.state_province, profile.country].forEach((part) => {
        const clean = String(part || "").trim();
        if (clean && !originParts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
          originParts.push(clean);
        }
      });

      const dossier = {
        canonical,
        nativeName: profile.native_name ? String(profile.native_name).trim() : "",
        activeYears: profile.active_years ? String(profile.active_years).trim() : "",
        origin: originParts.join(", "),
        rank: topEntry && Number.isFinite(Number(topEntry.rank)) ? Number(topEntry.rank) : null,
        portraitUrl,
        spinsCount: exactPrimarySpins.length,
        avgRating: ratingCount > 0 ? (ratingSum / ratingCount) : null,
        featureCount,
        topGenres,
        projects: projects.slice(0, 5),
        totalProjects: projects.length
      };
      studyArtistCache.set(cacheKey, dossier);
      return dossier;
    }

    function ensureStudyArtistModalShell() {
      let backdrop = document.getElementById("studyArtistModalBackdrop");
      if (backdrop) return backdrop;
      backdrop = document.createElement("div");
      backdrop.id = "studyArtistModalBackdrop";
      backdrop.className = "study-artist-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-labelledby", "studyArtistModalTitle");
      backdrop.innerHTML = `
        <div class="study-artist-modal" id="studyArtistModal">
          <div class="study-artist-titlebar">
            <span class="study-artist-titlebar-left">
              <i class='bx bxs-user-badge' aria-hidden="true"></i>
              <span id="studyArtistModalTitle">Artist Profile</span>
            </span>
            <button type="button" class="study-artist-close-x" id="studyArtistCloseX" aria-label="Close artist profile">&times;</button>
          </div>
          <div class="study-artist-body" id="studyArtistModalBody"></div>
          <div class="study-artist-footer">
            <button type="button" class="study-artist-btn-sec" id="studyArtistCloseBtn">Close</button>
            <a href="/sosaspins" class="study-artist-btn-prim" id="studyArtistArchiveLink">
              <span>View All in SosaSpins</span>
              <i class='bx bx-link-external' aria-hidden="true"></i>
            </a>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const closeModal = () => {
        backdrop.classList.remove("is-open");
        document.body.classList.remove("study-artist-modal-open");
      };
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
      });
      backdrop.querySelector("#studyArtistCloseX")?.addEventListener("click", closeModal);
      backdrop.querySelector("#studyArtistCloseBtn")?.addEventListener("click", closeModal);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backdrop.classList.contains("is-open")) closeModal();
      });
      return backdrop;
    }

    async function openStudyArtistModal(rawArtistName, trackCtx = {}) {
      const cleanReq = String(rawArtistName || "").trim();
      if (!cleanReq) return;
      const backdrop = ensureStudyArtistModalShell();
      const titleEl = backdrop.querySelector("#studyArtistModalTitle");
      const bodyEl = backdrop.querySelector("#studyArtistModalBody");
      const archiveLink = backdrop.querySelector("#studyArtistArchiveLink");

      if (titleEl) titleEl.textContent = `Artist Profile — ${cleanReq}`;
      if (archiveLink) archiveLink.href = `/sosaspins?artist=${encodeURIComponent(cleanReq)}`;
      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="study-artist-loading">
            <span class="study-artist-spinner" aria-hidden="true"></span>
            <span>Loading ${escapeStudyHtml(cleanReq)} from SosaSpins...</span>
          </div>
        `;
      }

      backdrop.classList.add("is-open");
      document.body.classList.add("study-artist-modal-open");

      const dossier = await fetchStudyArtistDossier(cleanReq);
      if (!backdrop.classList.contains("is-open")) return;

      if (titleEl) titleEl.textContent = `Artist Profile — ${dossier.canonical}`;
      if (archiveLink) archiveLink.href = `/sosaspins?artist=${encodeURIComponent(dossier.canonical)}`;

      const metaSub = [dossier.activeYears, dossier.origin].filter(Boolean).join(" · ");
      const rankHtml = dossier.rank
        ? `<span class="study-artist-rank-pill"><i class='bx bxs-star' aria-hidden="true"></i> #${dossier.rank}</span>`
        : "";
      const portraitHtml = dossier.portraitUrl
        ? `<img src="${escapeStudyHtml(dossier.portraitUrl)}" alt="${escapeStudyHtml(dossier.canonical)}" class="study-artist-portrait" onerror="this.onerror=null;this.src='/assets/images/spins/placeholder.png';">`
        : `<div class="study-artist-portrait is-placeholder"><i class='bx bxs-user' aria-hidden="true"></i></div>`;

      const ctxTrackTitle = trackCtx.track ? stripStudyArtistBrackets(trackCtx.track).trim() : "";
      const ctxTrackUrl = trackCtx.url ? String(trackCtx.url).trim() : "";
      const ctxRatingNum = trackCtx.rating ? parseFloat(trackCtx.rating) : NaN;
      const ctxRatingHtml = Number.isFinite(ctxRatingNum) && ctxRatingNum > 0
        ? ` · <span class="study-artist-ctx-score">★ ${ctxRatingNum.toFixed(1)}</span>`
        : "";
      const ctxPlayBtn = ctxTrackUrl
        ? `<button type="button" class="study-artist-ctx-play" data-ctx-play-url="${escapeStudyHtml(ctxTrackUrl)}" data-ctx-play-title="${escapeStudyHtml(ctxTrackTitle)}" title="Play ${escapeStudyHtml(ctxTrackTitle)}"><i class='bx bx-play' aria-hidden="true"></i></button>`
        : "";
      const featuredHereHtml = ctxTrackTitle ? `
        <div class="study-artist-ctx-banner">
          <div class="study-artist-ctx-copy">
            <div class="study-artist-ctx-eyebrow">Featured in this Sosa Study</div>
            <div class="study-artist-ctx-track">${escapeStudyHtml(ctxTrackTitle)}${ctxRatingHtml}</div>
          </div>
          ${ctxPlayBtn}
        </div>
      ` : "";

      const genresHtml = dossier.topGenres.length ? `
        <div class="study-artist-sec">
          <div class="study-artist-sec-label">Top Genres</div>
          <div class="study-artist-genre-pills">
            ${dossier.topGenres.map(([g, c]) => `<a href="/sosaspins?genre=${encodeURIComponent(g)}" class="genre-pill genre-primary study-artist-genre-link">${escapeStudyHtml(g)} <span class="study-artist-pill-cnt">(${c})</span></a>`).join("")}
          </div>
        </div>
      ` : "";

      const projectsHtml = dossier.projects.length ? `
        <div class="study-artist-sec">
          <div class="study-artist-sec-label">Top Rated in Archive (${dossier.totalProjects})</div>
          <div class="study-artist-projects">
            ${dossier.projects.map((p) => {
              const r = parseFloat(p.rating);
              const scoreTxt = Number.isFinite(r) && r > 0 ? `★ ${r.toFixed(1)}` : "—";
              const cov = normalizeStudyMediaUrl(p.cover_url) || "/assets/images/spins/placeholder.png";
              const cleanReview = p.review_url && typeof window.sosaResolvePageUrl === "function"
                ? window.sosaResolvePageUrl(p.review_url)
                : (p.review_url || "");
              const destHref = cleanReview || `/sosaspins?recordArtist=${encodeURIComponent(p.artist || dossier.canonical)}&recordTitle=${encodeURIComponent(p.title || "")}`;
              const subMeta = [p.year, p.type || "Album"].filter(Boolean).join(" · ");
              return `
                <a href="${escapeStudyHtml(destHref)}" class="study-artist-proj-row">
                  <div class="study-artist-proj-left">
                    <img src="${escapeStudyHtml(cov)}" alt="" class="study-artist-proj-cov" loading="lazy" onerror="this.onerror=null;this.src='/assets/images/spins/placeholder.png';">
                    <div class="study-artist-proj-info">
                      <div class="study-artist-proj-title">${escapeStudyHtml(p.title || "Untitled")}</div>
                      <div class="study-artist-proj-meta">${escapeStudyHtml(subMeta)}${cleanReview ? " · <span class='study-artist-review-flag'>Review</span>" : ""}</div>
                    </div>
                  </div>
                  <span class="study-artist-score-pill">${scoreTxt}</span>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      ` : `
        <div class="study-artist-empty-note">
          No solo projects logged for <strong>${escapeStudyHtml(dossier.canonical)}</strong> yet — check SosaSpins for guest appearances.
        </div>
      `;

      if (bodyEl) {
        bodyEl.innerHTML = `
          <div class="study-artist-head">
            ${portraitHtml}
            <div class="study-artist-identity">
              <div class="study-artist-name-row">
                <h3 class="study-artist-name">${escapeStudyHtml(dossier.canonical)}</h3>
                ${rankHtml}
              </div>
              ${dossier.nativeName ? `<div class="study-artist-native">${escapeStudyHtml(dossier.nativeName)}</div>` : ""}
              ${metaSub ? `<div class="study-artist-sub">${escapeStudyHtml(metaSub)}</div>` : ""}
              <div class="study-artist-stat-pills">
                <span class="study-artist-stat"><strong>${dossier.spinsCount}</strong> ${dossier.spinsCount === 1 ? "Spin" : "Spins"}</span>
                ${dossier.avgRating !== null ? `<span class="study-artist-stat">★ <strong>${dossier.avgRating.toFixed(2)}</strong> Avg</span>` : ""}
                ${dossier.featureCount > 0 ? `<span class="study-artist-stat"><strong>${dossier.featureCount}</strong> ${dossier.featureCount === 1 ? "Feature" : "Features"}</span>` : ""}
              </div>
            </div>
          </div>
          ${featuredHereHtml}
          ${genresHtml}
          ${projectsHtml}
        `;

        const ctxBtn = bodyEl.querySelector(".study-artist-ctx-play");
        if (ctxBtn) {
          ctxBtn.addEventListener("click", () => {
            const pUrl = ctxBtn.getAttribute("data-ctx-play-url") || "";
            const pTitle = ctxBtn.getAttribute("data-ctx-play-title") || "Track";
            if (pUrl && typeof window.playAudioTrack === "function") {
              window.playAudioTrack(pUrl, pTitle, spin.artist || artist, spin.title || album, finalCover || "");
            }
          });
        }
      }
    }

    window.openStudyArtistModal = openStudyArtistModal;

    const favSlot = document.getElementById("studyFavTracksSlot");
    const favList = toList(spin.fav_tracks);
    if (favSlot && favList.length) {
      const safeArt = (spin.artist || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const safeAlb = (spin.title || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const safeCov = (finalCover || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");

      const chipsHtml = favList.map(t => {
        const parts = t.includes("|") ? t.split("|").map(s => s.trim()) : [t.trim(), ""];
        const rawName = parts[0].replace(/^["“]|["”]$/g, "");
        const cleanName = stripStudyArtistBrackets(rawName).trim();
        const resolvedUrl = resolveStudyFavUrl(rawName, parts[1]);
        const matchedTr = findStudyTrackRatingMatch(rawName);
        const linkedHtml = renderStudyTrackTitleHtml(rawName, {
          url: resolvedUrl,
          rating: matchedTr && matchedTr.rating ? matchedTr.rating : ""
        });
        if (resolvedUrl) {
          const safeName = cleanName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
          const safeUrl = resolvedUrl.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
          return `
            <span class="fav-track-chip song-embed-link" onclick="playAudioTrack('${safeUrl}', '${safeName}', '${safeArt}', '${safeAlb}', '${safeCov}')">
              <span class="aero-play-wrap"><img src="assets/icons/aero/play.png" alt="Play" class="aero-play-icon"><span class="play-sheen-shine"></span></span> <span class="fav-track-text">${linkedHtml}</span>
            </span>`;
        }
        return `<span class="fav-track-chip"><img src="assets/icons/aero/favtrack.ico" alt="Track" class="aero-favtrack-icon"> <span class="fav-track-text">${linkedHtml}</span></span>`;
      }).join("");

      favSlot.innerHTML = `
        <div class="fav-tracks-row">
          <span class="fav-label">Fav Tracks:</span>
          <div class="fav-tracks-chips">
            ${chipsHtml}
          </div>
        </div>
      `;

      favSlot.addEventListener("click", (ev) => {
        const featLink = ev.target.closest(".track-feat-artist-link[data-study-artist]");
        if (!featLink) return;
        ev.preventDefault();
        ev.stopPropagation();
        openStudyArtistModal(featLink.getAttribute("data-study-artist"), {
          track: featLink.getAttribute("data-study-track") || "",
          url: featLink.getAttribute("data-study-track-url") || "",
          rating: featLink.getAttribute("data-study-track-rating") || ""
        });
      }, true);
    }

    // --- F. TRACK RATINGS (Clean Collapsible Explorer Accordion) ---
    let trackSlot = document.getElementById("studyTrackRatingsSlot");
    if (!trackSlot && trackRatings.length) {
      const anchor = favSlot || contextSlot || descSlot;
      if (anchor && anchor.parentNode) {
        trackSlot = document.createElement("div");
        trackSlot.id = "studyTrackRatingsSlot";
        trackSlot.className = "study-track-ratings-wrap";
        anchor.insertAdjacentElement("afterend", trackSlot);
      }
    }
    if (trackSlot && trackRatings.length) {
      const favTitleSet = new Set(
        favList.map(rawFav => {
          const part = String(rawFav || "").split("|")[0].trim().replace(/^["“']|["”']$/g, "");
          return stripStudyArtistBrackets(part).trim().toLowerCase();
        }).filter(Boolean)
      );
      const ratedVals = trackRatings
        .map(tr => parseFloat(tr && tr.rating))
        .filter(n => !isNaN(n) && n > 0);
      const avgNum = ratedVals.length
        ? (ratedVals.reduce((a, b) => a + b, 0) / ratedVals.length).toFixed(1)
        : "";
      const avgBadgeHtml = avgNum
        ? `<span class="track-ratings-avg">Avg <span class="track-avg-val">${avgNum}</span> ★</span>`
        : "";

      const rowsHtml = trackRatings.map((tr, tIdx) => {
        const rawUrl = tr && tr.url ? String(tr.url).trim() : "";
        const hasUrl = rawUrl.length > 0;
        const parsedRating = (tr && tr.rating !== null && tr.rating !== undefined && tr.rating !== "")
          ? parseFloat(tr.rating)
          : NaN;
        const hasTrRating = !isNaN(parsedRating) && parsedRating > 0;
        const rawTitle = String((tr && tr.title) || "");
        const cleanTitle = stripStudyArtistBrackets(rawTitle).trim();
        const linkedTitleHtml = renderStudyTrackTitleHtml(rawTitle, {
          url: rawUrl,
          rating: hasTrRating ? parsedRating.toFixed(1) : ""
        });
        const isFavTrack = favTitleSet.has(cleanTitle.toLowerCase());
        const durHtml = tr && tr.duration
          ? `<span class="track-duration">${escapeStudyHtml(tr.duration)}</span>`
          : "";
        const favGutterStarHtml = isFavTrack
          ? `<span class="track-fav-star" data-fav-tooltip="Favorite Track" title="Favorite Track" aria-label="Favorite Track"><i class='bx bxs-star'></i></span>`
          : "";
        const playSlotHtml = hasUrl
          ? `<button type="button" class="track-play-slot has-play" data-play-url="${escapeStudyHtml(rawUrl)}" data-play-title="${escapeStudyHtml(cleanTitle)}" title="Play ${escapeStudyHtml(cleanTitle)}"><span class="aero-play-wrap"><img src="assets/icons/aero/play.png" alt="Play" class="aero-play-icon track-play-icon"><span class="play-sheen-shine"></span></span></button>`
          : `<span class="track-play-slot is-empty" aria-hidden="true"></span>`;
        const titleHtml = hasUrl
          ? `<span class="track-name song-embed-link" data-play-url="${escapeStudyHtml(rawUrl)}" data-play-title="${escapeStudyHtml(cleanTitle)}">${linkedTitleHtml}</span>`
          : `<span class="track-name">${linkedTitleHtml}</span>`;

        return `
          <div class="track-rating-row ${isFavTrack ? "is-fav-track" : ""} ${parsedRating >= 5 ? "is-five-star" : ""}">
            <span class="track-num">${favGutterStarHtml}${tIdx + 1}.</span>
            ${playSlotHtml}
            ${titleHtml}
            <span class="track-leader" aria-hidden="true"></span>
            ${durHtml}
            ${hasTrRating ? `
              <span class="track-stars">${renderTrackStars(parsedRating)}</span>
              <small class="track-score">${parsedRating.toFixed(1)}</small>
            ` : `
              <span class="track-stars is-empty-stars">${renderTrackStars(0)}</span>
              <small class="track-score is-unrated">—</small>
            `}
          </div>
        `;
      }).join("");

      trackSlot.innerHTML = `
        <div class="track-ratings-wrapper study-track-ratings">
          <button type="button" class="track-ratings-toggle-btn" id="studyTrackRatingsToggleBtn" aria-expanded="false" aria-controls="studyTrackRatingsList">
            <span class="track-ratings-label"><i class='bx bx-list-ol'></i> Track Ratings (${trackRatings.length})</span>
            <span class="track-accordion-right">${avgBadgeHtml}<span class="ratings-arrow">▾</span></span>
          </button>
          <div class="track-ratings-list" id="studyTrackRatingsList" style="display: none;">
            <div class="track-ratings-list-head" aria-hidden="true">
              <span class="tr-col-num">#</span>
              <span class="tr-col-play"></span>
              <span class="tr-col-title">Track Title</span>
              <span class="tr-col-time">Time</span>
              <span class="tr-col-rate">Rating</span>
            </div>
            ${rowsHtml}
          </div>
        </div>
      `;

      const toggleBtn = document.getElementById("studyTrackRatingsToggleBtn");
      const listEl = document.getElementById("studyTrackRatingsList");
      if (toggleBtn && listEl) {
        toggleBtn.addEventListener("click", () => {
          const opening = listEl.style.display === "none";
          listEl.style.display = opening ? "flex" : "none";
          toggleBtn.classList.toggle("is-open", opening);
          toggleBtn.setAttribute("aria-expanded", String(opening));
          const arrow = toggleBtn.querySelector(".ratings-arrow");
          if (arrow) arrow.textContent = opening ? "▴" : "▾";
        });

        listEl.addEventListener("click", (ev) => {
          const featLink = ev.target.closest(".track-feat-artist-link[data-study-artist]");
          if (featLink) {
            ev.preventDefault();
            ev.stopPropagation();
            openStudyArtistModal(featLink.getAttribute("data-study-artist"), {
              track: featLink.getAttribute("data-study-track") || "",
              url: featLink.getAttribute("data-study-track-url") || "",
              rating: featLink.getAttribute("data-study-track-rating") || ""
            });
            return;
          }
          const trigger = ev.target.closest("[data-play-url]");
          if (!trigger || typeof window.playAudioTrack !== "function") return;
          const playUrl = trigger.getAttribute("data-play-url") || "";
          const playTitle = trigger.getAttribute("data-play-title") || "Track";
          if (!playUrl) return;
          window.playAudioTrack(playUrl, playTitle, spin.artist || artist, spin.title || album, finalCover || "");
        });
      }
    }

  } catch (err) {
    console.warn("Study bridge failed to populate:", err);
  }
})();

// ============================================================
// WINDOWS MEDIA PLAYER AERO GLASS CONTROLLER (From SosaSpins)
// ============================================================
function getDominantColorFromImg(imgUrl) {
  return new Promise((resolve) => {
    if (!imgUrl || imgUrl === "placeholder.png") {
      return resolve("10b981"); // Fallback to site emerald
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imgUrl;

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;

        // Convert RGB to 6-digit Hex (without the leading #)
        const hex = ((1 << 24) + (r << 16) + (g << 8) + b)
          .toString(16)
          .slice(1);
        resolve(hex);
      } catch (err) {
        // Fallback if canvas is tainted by external host CORS
        resolve("10b981");
      }
    };

    img.onerror = () => resolve("10b981");
  });
}

let wmpIsSeeking = false;

  function parseYouTubeStartSeconds(rawUrl) {
    try {
      const parsed = new URL(rawUrl, window.location.href);
      const t = parsed.searchParams.get("t") || parsed.searchParams.get("start") || "";
      if (!t) return 0;
      if (/^\d+$/.test(t)) return parseInt(t, 10);
      let secs = 0;
      const h = t.match(/(\d+)h/i);
      const m = t.match(/(\d+)m/i);
      const s = t.match(/(\d+)s/i);
      if (h) secs += parseInt(h[1], 10) * 3600;
      if (m) secs += parseInt(m[1], 10) * 60;
      if (s) secs += parseInt(s[1], 10);
      return secs;
    } catch (e) {
      return 0;
    }
  }

  function syncTitlebarYoutubeLink(ytUrl) {
    const titlebar = document.querySelector("#miniPlayerDock .aero-player-titlebar");
    if (!titlebar) return;
    let actions = titlebar.querySelector(".aero-titlebar-actions");
    const closeBtn = titlebar.querySelector(".aero-player-close");
    if (!actions && closeBtn) {
      actions = document.createElement("div");
      actions.className = "aero-titlebar-actions";
      titlebar.insertBefore(actions, closeBtn);
      actions.appendChild(closeBtn);
    }
    if (!actions) return;
    let extBtn = document.getElementById("wmpYtExternalBtn");
    if (ytUrl) {
      if (!extBtn) {
        extBtn = document.createElement("a");
        extBtn.id = "wmpYtExternalBtn";
        extBtn.className = "aero-yt-ext-btn";
        extBtn.target = "_blank";
        extBtn.rel = "noopener noreferrer";
        extBtn.title = "Open on YouTube";
        extBtn.setAttribute("aria-label", "Open on YouTube");
        extBtn.innerHTML = "<i class='bx bxl-youtube'></i>";
        actions.insertBefore(extBtn, actions.firstChild);
      }
      extBtn.href = ytUrl;
      extBtn.style.display = "inline-flex";
    } else if (extBtn) {
      extBtn.style.display = "none";
      extBtn.removeAttribute("href");
    }
  }

  window.formatWmpTime = function(seconds) {
    if (isNaN(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  window.wmpUpdatePlayPauseUI = function(isPlaying) {
    const playIcon = document.getElementById("wmpOrbPlayIcon");
    const pauseIcon = document.getElementById("wmpOrbPauseIcon");
    const orbBtn = document.getElementById("wmpPlayPauseBtn");
    const eq = document.getElementById("wmpEqualizer");
    if (playIcon) playIcon.style.display = isPlaying ? "none" : "block";
    if (pauseIcon) pauseIcon.style.display = isPlaying ? "block" : "none";
    if (orbBtn) {
      if (isPlaying) orbBtn.classList.add("is-playing");
      else orbBtn.classList.remove("is-playing");
    }
    if (eq) {
      eq.style.animationPlayState = isPlaying ? "running" : "paused";
      const spans = eq.querySelectorAll("span");
      spans.forEach(s => s.style.animationPlayState = isPlaying ? "running" : "paused");
    }
  };

  window.wmpTogglePlayPause = function() {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    if (media.paused) {
      media.play().catch(() => {});
    } else {
      media.pause();
    }
  };

  window.wmpStop = function() {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    media.pause();
    media.currentTime = 0;
    const progressFill = document.getElementById("wmpProgressFill");
    const currentTimeEl = document.getElementById("wmpCurrentTime");
    if (progressFill) progressFill.style.width = "0%";
    if (currentTimeEl) currentTimeEl.textContent = "0:00";
    wmpUpdatePlayPauseUI(false);
  };

  window.wmpSkip = function(delta) {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    media.currentTime = Math.max(0, Math.min(media.duration || 0, media.currentTime + delta));
  };

  window.wmpToggleLoop = function() {
    const media = document.getElementById("wmpActiveMedia");
    const loopBtn = document.getElementById("wmpLoopBtn");
    if (!media || !loopBtn) return;
    media.loop = !media.loop;
    if (media.loop) loopBtn.classList.add("is-active");
    else loopBtn.classList.remove("is-active");
  };

  window.wmpToggleMute = function() {
    const media = document.getElementById("wmpActiveMedia");
    const volIcon = document.getElementById("wmpVolIcon");
    if (!media) return;
    media.muted = !media.muted;
    if (volIcon) {
      if (media.muted || media.volume === 0) {
        volIcon.className = "bx bx-volume-mute";
      } else {
        volIcon.className = "bx bx-volume-full";
      }
    }
  };

  window.wmpSetVolume = function(val) {
    const media = document.getElementById("wmpActiveMedia");
    const volIcon = document.getElementById("wmpVolIcon");
    if (!media) return;
    media.volume = parseFloat(val);
    media.muted = false;
    if (volIcon) {
      if (media.volume === 0) volIcon.className = "bx bx-volume-mute";
      else if (media.volume < 0.5) volIcon.className = "bx bx-volume-low";
      else volIcon.className = "bx bx-volume-full";
    }
  };

  window.wmpToggleFullscreen = function() {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (media.requestFullscreen) {
      media.requestFullscreen().catch(() => {});
    } else if (media.webkitEnterFullscreen) {
      media.webkitEnterFullscreen();
    }
  };

  window.initWmpScrubber = function(media) {
    const track = document.getElementById("wmpScrubberTrack");
    const fill = document.getElementById("wmpProgressFill");
    const curTime = document.getElementById("wmpCurrentTime");
    const durEl = document.getElementById("wmpDuration");
    if (!track || !media) return;

    function seek(e) {
      const rect = track.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      if (media.duration) {
        media.currentTime = pos * media.duration;
      }
    }

    track.onmousedown = function(e) {
      wmpIsSeeking = true;
      seek(e);
      function onMove(ev) {
        if (wmpIsSeeking) seek(ev);
      }
      function onUp() {
        wmpIsSeeking = false;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      }
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };

    track.onkeydown = function(e) {
      if (!media.duration) return;
      if (e.key === "ArrowLeft") {
        media.currentTime = Math.max(0, media.currentTime - 5);
      } else if (e.key === "ArrowRight") {
        media.currentTime = Math.min(media.duration, media.currentTime + 5);
      }
    };

    media.ontimeupdate = function() {
      if (!wmpIsSeeking && media.duration) {
        const pct = (media.currentTime / media.duration) * 100;
        if (fill) fill.style.width = `${pct}%`;
        if (curTime) curTime.textContent = formatWmpTime(media.currentTime);
      }
    };

    media.onloadedmetadata = function() {
      if (durEl) durEl.textContent = formatWmpTime(media.duration);
    };

    media.ondurationchange = function() {
      if (durEl) durEl.textContent = formatWmpTime(media.duration);
    };

    media.onplay = function() {
      wmpUpdatePlayPauseUI(true);
    };

    media.onpause = function() {
      wmpUpdatePlayPauseUI(false);
    };

    media.onended = function() {
      wmpUpdatePlayPauseUI(false);
    };
  };

  window.playAudioTrack = async function(url, track = "Track", artist = "", album = "", coverUrl = "") {
    const dock = document.getElementById("miniPlayerDock");
    const trackEl = document.getElementById("miniPlayerTrack");
    const artistEl = document.getElementById("miniPlayerArtist");
    const albumEl = document.getElementById("miniPlayerAlbum");
    const sepEl = document.querySelector(".aero-meta-sep");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    const bgEl = document.getElementById("miniPlayerBg");
    const controlsBar = document.getElementById("wmpControlsBar");
    const fsBtn = document.getElementById("wmpFullscreenBtn");
    const statusEl = document.getElementById("wmpStatusText");
    if (!dock || !wrap) return;

    syncTitlebarYoutubeLink("");
    dock.classList.remove("is-video", "is-youtube", "is-embed-video");

    const cleanTrack = track.replace(/^["“]|["”]$/g, "");

    if (trackEl) trackEl.textContent = cleanTrack;
    if (artistEl) artistEl.textContent = artist || "Unknown Artist";
    if (albumEl) albumEl.textContent = album || "";
    if (sepEl) sepEl.style.display = album ? "inline" : "none";

    if (bgEl) {
      if (coverUrl) {
        bgEl.style.backgroundImage = `url('${coverUrl}')`;
        bgEl.style.opacity = "";
      } else {
        bgEl.style.backgroundImage = "none";
        bgEl.style.opacity = "0";
      }
    }

    wrap.innerHTML = "";

    // 1. Intercept Direct Video (.mp4 / .webm) — Option C: Inline Titlebar + Flush Bottom Glass Scrim
    if (url.match(/\.(mp4|webm)(\?.*)?$/i)) {
      dock.classList.add("is-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) {
        const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        const artistPart = artist ? `<span class="wmp-tb-sep">•</span><span class="wmp-tb-artist">${esc(artist)}</span>` : "";
        statusEl.innerHTML = `<span class="wmp-tb-track" title="${esc(cleanTrack)}">${esc(cleanTrack)}</span>${artistPart}`;
        statusEl.title = "SosaSpins Video Player";
      }

      wrap.innerHTML = `
        <div class="wmp-video-stage is-paused" id="wmpVideoStage">
          <video id="wmpActiveMedia" src="${url}" preload="metadata" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" class="wmp-video-element"></video>
          <div class="wmp-video-whisper" aria-hidden="true"><span id="wmpVideoWhisperFill"></span></div>
          <div class="wmp-video-scrim" id="wmpVideoScrim">
            <div class="wmp-scrubber-section">
              <span class="wmp-time-text" id="wmpVidCur">0:00</span>
              <div class="wmp-scrubber-track" id="wmpVidTrack" role="slider" aria-label="Video Scrubber" tabindex="0">
                <div class="wmp-progress-fill" id="wmpVidFill"><span class="wmp-scrubber-knob"></span></div>
              </div>
              <span class="wmp-time-text" id="wmpVidDur">0:00</span>
            </div>
            <div class="wmp-video-hud-row">
              <div class="wmp-video-hud-left">
                <div class="wmp-volume-wrap">
                  <button type="button" class="wmp-vol-btn" id="wmpVidMuteBtn" title="Mute / Unmute" aria-label="Mute or Unmute">
                    <i class='bx bx-volume-full' id="wmpVidVolIcon"></i>
                  </button>
                  <input type="range" id="wmpVidVolSlider" class="wmp-aero-slider" min="0" max="1" step="0.05" value="1" title="Volume" aria-label="Volume">
                </div>
              </div>
              <div class="wmp-video-hud-center">
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidRwBtn" title="Rewind 10s" aria-label="Rewind 10 seconds">
                  <i class='bx bx-rewind'></i>
                </button>
                <button type="button" class="wmp-vid-orb-btn" id="wmpVidPlayBtn" title="Play / Pause" aria-label="Play or Pause">
                  <img src="/assets/icons/aero/play.png" alt="Play" id="wmpVidPlayIcon">
                  <img src="/assets/icons/aero/pause.png" alt="Pause" id="wmpVidPauseIcon" style="display: none;">
                </button>
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidFfBtn" title="Forward 10s" aria-label="Forward 10 seconds">
                  <i class='bx bx-fast-forward'></i>
                </button>
              </div>
              <div class="wmp-video-hud-right">
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidLoopBtn" title="Loop Video" aria-label="Loop Video">
                  <i class='bx bx-repeat'></i>
                </button>
                <button type="button" class="wmp-sub-btn" id="wmpVidFsBtn" title="Fullscreen" aria-label="Fullscreen">
                  <i class='bx bx-fullscreen' id="wmpVidFsIcon"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      const stage = document.getElementById("wmpVideoStage");
      const video = document.getElementById("wmpActiveMedia");
      const scrim = document.getElementById("wmpVideoScrim");
      if (stage && video) {
        video.controls = false;
        video.disablePictureInPicture = true;

        const curEl = document.getElementById("wmpVidCur");
        const durEl = document.getElementById("wmpVidDur");
        const trackEl = document.getElementById("wmpVidTrack");
        const fillEl = document.getElementById("wmpVidFill");
        const whisperEl = document.getElementById("wmpVideoWhisperFill");
        const playBtn = document.getElementById("wmpVidPlayBtn");
        const playIcon = document.getElementById("wmpVidPlayIcon");
        const pauseIcon = document.getElementById("wmpVidPauseIcon");
        const rwBtn = document.getElementById("wmpVidRwBtn");
        const ffBtn = document.getElementById("wmpVidFfBtn");
        const loopBtn = document.getElementById("wmpVidLoopBtn");
        const muteBtn = document.getElementById("wmpVidMuteBtn");
        const volIcon = document.getElementById("wmpVidVolIcon");
        const volSlider = document.getElementById("wmpVidVolSlider");
        const fsToggleBtn = document.getElementById("wmpVidFsBtn");
        const fsIcon = document.getElementById("wmpVidFsIcon");

        let hudTimer = null;
        let isVidSeeking = false;

        const bumpHud = () => {
          stage.classList.add("is-hud-active");
          clearTimeout(hudTimer);
          if (!video.paused) {
            hudTimer = setTimeout(() => stage.classList.remove("is-hud-active"), 2200);
          }
        };

        const syncPlayUI = () => {
          const playing = !video.paused && !video.ended;
          stage.classList.toggle("is-playing", playing);
          stage.classList.toggle("is-paused", !playing);
          if (playIcon) playIcon.style.display = playing ? "none" : "block";
          if (pauseIcon) pauseIcon.style.display = playing ? "block" : "none";
          wmpUpdatePlayPauseUI(playing);
          if (playing) bumpHud();
          else {
            clearTimeout(hudTimer);
            stage.classList.add("is-hud-active");
          }
        };

        const togglePlay = () => {
          if (video.paused) video.play().catch(e => console.warn("Video playback was prevented:", e));
          else video.pause();
        };

        const toggleFs = () => {
          if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
          else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
          else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        };

        const syncVolIcon = () => {
          if (!volIcon) return;
          if (video.muted || video.volume === 0) volIcon.className = "bx bx-volume-mute";
          else if (video.volume < 0.5) volIcon.className = "bx bx-volume-low";
          else volIcon.className = "bx bx-volume-full";
        };

        if (scrim) scrim.addEventListener("click", (e) => e.stopPropagation());
        video.addEventListener("click", togglePlay);
        video.addEventListener("dblclick", toggleFs);
        if (playBtn) playBtn.addEventListener("click", togglePlay);
        if (rwBtn) rwBtn.addEventListener("click", () => { video.currentTime = Math.max(0, (video.currentTime || 0) - 10); bumpHud(); });
        if (ffBtn) ffBtn.addEventListener("click", () => { video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 10); bumpHud(); });
        if (loopBtn) loopBtn.addEventListener("click", () => { video.loop = !video.loop; loopBtn.classList.toggle("is-active", video.loop); bumpHud(); });
        if (muteBtn) muteBtn.addEventListener("click", () => {
          video.muted = !video.muted;
          if (volSlider) volSlider.value = video.muted ? 0 : video.volume;
          syncVolIcon();
          bumpHud();
        });
        if (volSlider) volSlider.addEventListener("input", () => {
          video.volume = parseFloat(volSlider.value);
          video.muted = video.volume === 0;
          syncVolIcon();
          bumpHud();
        });
        if (fsToggleBtn) fsToggleBtn.addEventListener("click", toggleFs);

        const onFsChange = () => {
          if (!stage.isConnected) {
            document.removeEventListener("fullscreenchange", onFsChange);
            return;
          }
          if (fsIcon) fsIcon.className = document.fullscreenElement === stage ? "bx bx-exit-fullscreen" : "bx bx-fullscreen";
        };
        document.addEventListener("fullscreenchange", onFsChange);

        const seekAtClientX = (clientX) => {
          if (!trackEl || !video.duration) return;
          const rect = trackEl.getBoundingClientRect();
          if (!rect.width) return;
          const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          video.currentTime = pct * video.duration;
          if (fillEl) fillEl.style.width = `${pct * 100}%`;
          if (whisperEl) whisperEl.style.width = `${pct * 100}%`;
          if (curEl) curEl.textContent = formatWmpTime(video.currentTime);
        };

        if (trackEl) {
          trackEl.addEventListener("mousedown", (e) => {
            isVidSeeking = true;
            seekAtClientX(e.clientX);
            const onMove = (ev) => { if (isVidSeeking) seekAtClientX(ev.clientX); };
            const onUp = () => {
              isVidSeeking = false;
              window.removeEventListener("mousemove", onMove);
              window.removeEventListener("mouseup", onUp);
            };
            window.addEventListener("mousemove", onMove);
            window.addEventListener("mouseup", onUp);
          });
          trackEl.addEventListener("touchstart", (e) => { if (e.touches.length) { isVidSeeking = true; seekAtClientX(e.touches[0].clientX); } }, { passive: true });
          trackEl.addEventListener("touchmove", (e) => { if (isVidSeeking && e.touches.length) seekAtClientX(e.touches[0].clientX); }, { passive: true });
          trackEl.addEventListener("touchend", () => { isVidSeeking = false; });
          trackEl.addEventListener("keydown", (e) => {
            if (!video.duration) return;
            if (e.key === "ArrowLeft") video.currentTime = Math.max(0, video.currentTime - 5);
            else if (e.key === "ArrowRight") video.currentTime = Math.min(video.duration, video.currentTime + 5);
          });
        }

        stage.addEventListener("mousemove", bumpHud, { passive: true });
        stage.addEventListener("touchstart", bumpHud, { passive: true });

        video.addEventListener("loadedmetadata", () => { if (durEl) durEl.textContent = formatWmpTime(video.duration); });
        video.addEventListener("durationchange", () => { if (durEl) durEl.textContent = formatWmpTime(video.duration); });
        video.addEventListener("timeupdate", () => {
          if (!isVidSeeking && video.duration) {
            const pct = Math.min(100, (video.currentTime / video.duration) * 100);
            if (fillEl) fillEl.style.width = `${pct}%`;
            if (whisperEl) whisperEl.style.width = `${pct}%`;
            if (curEl) curEl.textContent = formatWmpTime(video.currentTime);
          }
        });
        video.addEventListener("play", syncPlayUI);
        video.addEventListener("pause", syncPlayUI);
        video.addEventListener("ended", syncPlayUI);

        video.play().catch(e => console.warn("Video playback was prevented:", e));
      }
    }
    // 2. Intercept Direct HTML5 Audio (.mp3, .wav, .ogg, .m4a, .aac)
    else if (url.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i)) {
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "flex";
      if (statusEl) statusEl.textContent = "WINDOWS MEDIA PLAYER";

      wrap.innerHTML = `
        <div class="wmp-audio-stage">
          <div class="wmp-audio-art-wrap">
            <img src="${coverUrl || '/assets/images/spins/placeholder.png'}" alt="Cover" class="wmp-audio-art">
            <div class="wmp-audio-art-reflection" style="background-image: url('${coverUrl || '/assets/images/spins/placeholder.png'}');"></div>
          </div>
          <audio id="wmpActiveMedia" src="${url}" preload="metadata"></audio>
        </div>
      `;

      const audio = document.getElementById("wmpActiveMedia");
      if (audio) {
        initWmpScrubber(audio);
        audio.play().catch(e => console.warn("Audio playback was prevented:", e));
      }
    }
    // 3. YouTube Match (Direct 16:9 nocookie embed + customized params)
    else if (url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)) {
      dock.classList.add("is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "YOUTUBE PLAYER";

      const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
      const videoId = ytMatch[1];
      const startSeconds = parseYouTubeStartSeconds(url);
      const startParam = startSeconds > 0 ? `&start=${startSeconds}` : "";
      const watchUrl = `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ""}`;
      syncTitlebarYoutubeLink(watchUrl);

      wrap.innerHTML = `
        <div class="wmp-video-stage is-youtube-stage">
          <iframe
            src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&iv_load_policy=3&color=white&playsinline=1${startParam}"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen>
          </iframe>
        </div>
      `;
      wmpUpdatePlayPauseUI(true);
    }
    // 4. SoundCloud Match with Dynamic Accent Color
    else if (url.includes("soundcloud.com")) {
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "SOUNDCLOUD PLAYER";

      const dynamicHex = await getDominantColorFromImg(coverUrl);
      const encoded = encodeURIComponent(url);
      wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px; display: block;" src="https://w.soundcloud.com/player/?url=${encoded}&color=%23${dynamicHex}&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false"></iframe>`;
      wmpUpdatePlayPauseUI(true);
    }
    // 5. Bandcamp Match
    else if (url.includes("bandcamp.com/EmbeddedPlayer") || url.includes("bandcamp.com")) {
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "BANDCAMP PLAYER";

      const dynamicHex = await getDominantColorFromImg(coverUrl);
      if (url.includes("EmbeddedPlayer")) {
        let playerSrc = url;
        if (!playerSrc.includes("transparent=")) playerSrc += "/transparent=true";
        if (playerSrc.includes("linkcol=")) {
          playerSrc = playerSrc.replace(/linkcol=[^/&]+/, `linkcol=${dynamicHex}`);
        } else {
          playerSrc += `/linkcol=${dynamicHex}`;
        }
        wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px;" src="${playerSrc}" seamless></iframe>`;
        wmpUpdatePlayPauseUI(true);
      } else {
        window.open(url, "_blank");
        return;
      }
    }
    // 6. Vimeo Match
    else if (url.includes("vimeo.com")) {
      dock.classList.add("is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "VIMEO PLAYER";

      const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/);
      if (vimeoMatch && vimeoMatch[3]) {
        const vimeoId = vimeoMatch[3];
        const dynamicHex = await getDominantColorFromImg(coverUrl);
        wrap.innerHTML = `<iframe src="https://player.vimeo.com/video/${vimeoId}?autoplay=1&color=${dynamicHex}&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        wmpUpdatePlayPauseUI(true);
      } else {
        window.open(url, "_blank");
        return;
      }
    }
    // 7. Fallback
    else {
      window.open(url, "_blank");
      return;
    }

    dock.style.display = "block";
  };

  window.closeMiniPlayer = function() {
    syncTitlebarYoutubeLink("");
    const dock = document.getElementById("miniPlayerDock");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    const media = document.getElementById("wmpActiveMedia");
    if (media) {
      try {
        media.pause();
        media.src = "";
      } catch(e) {}
    }
    if (dock) {
      dock.style.display = "none";
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
    }
    if (wrap) wrap.innerHTML = "";
    wmpUpdatePlayPauseUI(false);
  };
