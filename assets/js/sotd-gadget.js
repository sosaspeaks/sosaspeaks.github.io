/**
 * SosaSpeaks Homepage — Song of the Day Windows 7 Aero Desktop Gadget
 * - Desktop: starts expanded (bottom-right), lifts cleanly above .to-top, collapsible (saved in localStorage)
 * - Mobile (<= 680px): starts collapsed as bottom-left Aero pill, expands into centered bottom sheet
 * - Play button lazy-loads miniplayer.css + miniplayer.js + miniplayer-drag.js on first click
 * - Zero CLS, tiny 10-row Supabase query cached in sessionStorage (5 min TTL)
 */
(function initHomeSotdGadget() {
  "use strict";

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const LEGACY_STORAGE_PREFIX =
    "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
  const FALLBACK_COVER = "assets/images/spins/placeholder.png";
  const CACHE_KEY = "sosa_home_sotd_v1";
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const MIN_PREF_KEY = "sosa_home_sotd_minimized_v1";
  const MOBILE_BP = 680;
  const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  let entriesByDate = new Map();
  let latestList = [];
  let selectedDateIso = "";
  let isAdminUser = false;
  let isMinimized = false;
  let isMiniplayerOpen = false;
  let miniplayerLoadPromise = null;
  let miniplayerObserver = null;

  let backdropEl = null;
  let gadgetEl = null;
  let pillEl = null;

  function pageUrl(u) {
    return typeof window.sosaPageUrl === "function" ? window.sosaPageUrl(u) : u;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isMobileViewport() {
    return window.innerWidth <= MOBILE_BP;
  }

  function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function normalizeCoverUrl(url) {
    if (!url) return "";
    let raw = String(url).trim();
    if (raw.startsWith(LEGACY_STORAGE_PREFIX)) {
      const rest = raw.slice(LEGACY_STORAGE_PREFIX.length);
      if (
        rest.startsWith("covers/") ||
        rest.startsWith("artists/") ||
        rest.startsWith("article-images/")
      ) {
        raw = `${R2_PUBLIC_BASE}/${rest}`;
      }
    }
    if (raw.startsWith("../assets/")) raw = raw.replace(/^\.\.\//, "");
    return raw;
  }

  function getCoverThumbUrl(url) {
    const normalized = normalizeCoverUrl(url);
    if (!normalized) return FALLBACK_COVER;
    if (window.SosaShared && typeof window.SosaShared.getCoverThumbUrl === "function") {
      return window.SosaShared.getCoverThumbUrl(normalized);
    }
    const m = normalized.match(/^https:\/\/assets\.sosaspeaks\.org\/covers\/([^/?#]+)$/i);
    if (!m) return normalized;
    const filename = m[1];
    const dotIdx = filename.lastIndexOf(".");
    const ext = dotIdx > 0 ? filename.slice(dotIdx + 1).toLowerCase() : "";
    if (ext === "gif") return normalized;
    const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
    return stem ? `${R2_PUBLIC_BASE}/covers/thumbs/${stem}.webp` : normalized;
  }

  function formatDateLabel(iso, todayIso) {
    if (!iso) return "Latest Pick";
    if (iso === todayIso) return "Today · Latest Pick";
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const short = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${short} · Latest Pick`;
  }

  function formatShortDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function safeStorageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(storage, key, val) {
    try {
      storage.setItem(key, val);
    } catch (_) {}
  }

  function loadStylesheetOnce(href) {
    if (window.SosaShared && typeof window.SosaShared.loadStylesheetOnce === "function") {
      return window.SosaShared.loadStylesheetOnce(href);
    }
    return new Promise((resolve, reject) => {
      if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) return resolve();
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error(`Failed to load ${href}`));
      document.head.appendChild(link);
    });
  }

  function loadScriptOnce(src) {
    if (window.SosaShared && typeof window.SosaShared.loadScriptOnce === "function") {
      return window.SosaShared.loadScriptOnce(src);
    }
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.body.appendChild(s);
    });
  }

  function ensureMiniplayerLoaded() {
    if (typeof window.playAudioTrack === "function" && document.querySelector('link[href*="miniplayer.css"]')) {
      return Promise.resolve();
    }
    if (miniplayerLoadPromise) return miniplayerLoadPromise;
    miniplayerLoadPromise = Promise.all([
      loadStylesheetOnce("assets/css/miniplayer.css?v=20261129d"),
      loadScriptOnce("assets/js/miniplayer.js?v=20261208a")
    ])
      .then(() => loadScriptOnce("assets/js/miniplayer-drag.js?v=20261123a").catch(() => {}))
      .then(() => {
        bindMiniplayerVisibilityObserver();
      })
      .catch((err) => {
        miniplayerLoadPromise = null;
        throw err;
      });
    return miniplayerLoadPromise;
  }

  function syncMiniplayerOverlapState() {
    const dock = document.getElementById("miniPlayerDock");
    const openNow = !!(
      dock &&
      dock.style.display !== "none" &&
      (dock.classList.contains("is-open") || dock.style.display === "flex" || dock.style.display === "block")
    );
    if (openNow !== isMiniplayerOpen) {
      isMiniplayerOpen = openNow;
      applyVisibilityState();
    }
  }

  function bindMiniplayerVisibilityObserver() {
    if (miniplayerObserver) return;
    const dock = document.getElementById("miniPlayerDock");
    if (!dock || typeof MutationObserver !== "function") return;
    miniplayerObserver = new MutationObserver(() => syncMiniplayerOverlapState());
    miniplayerObserver.observe(dock, { attributes: true, attributeFilter: ["style", "class"] });
    syncMiniplayerOverlapState();
  }

  function ensureShellDom() {
    if (gadgetEl && pillEl && backdropEl) return;

    backdropEl = document.createElement("div");
    backdropEl.className = "sotd-gadget-backdrop";
    backdropEl.setAttribute("aria-hidden", "true");
    backdropEl.addEventListener("click", () => setMinimized(true));

    gadgetEl = document.createElement("aside");
    gadgetEl.id = "homeSotdGadget";
    gadgetEl.className = "sotd-gadget is-hidden";
    gadgetEl.setAttribute("aria-label", "Song of the Day");

    pillEl = document.createElement("div");
    pillEl.id = "homeSotdPill";
    pillEl.className = "sotd-pill is-hidden";
    pillEl.setAttribute("role", "region");
    pillEl.setAttribute("aria-label", "Song of the Day (minimized)");

    document.body.appendChild(backdropEl);
    document.body.appendChild(gadgetEl);
    document.body.appendChild(pillEl);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMobileViewport() && !isMinimized) {
        setMinimized(true);
      }
    });

    bindToTopObserver();
  }

  function syncToTopClearance() {
    const tt = document.querySelector(".to-top");
    const active = !!(tt && tt.classList.contains("active"));
    if (gadgetEl) gadgetEl.classList.toggle("has-totop-clearance", active);
    if (pillEl) pillEl.classList.toggle("has-totop-clearance", active);
  }

  function bindToTopObserver() {
    const tt = document.querySelector(".to-top");
    if (!tt) return;
    syncToTopClearance();
    if (typeof MutationObserver === "function") {
      const obs = new MutationObserver(syncToTopClearance);
      obs.observe(tt, { attributes: true, attributeFilter: ["class"] });
    }
  }

  function applyVisibilityState() {
    if (!gadgetEl || !pillEl || !backdropEl) return;

    if (isMiniplayerOpen) {
      gadgetEl.classList.add("is-hidden");
      pillEl.classList.add("is-hidden");
      backdropEl.classList.remove("is-open");
      return;
    }

    const mobile = isMobileViewport();
    if (isMinimized) {
      gadgetEl.classList.add("is-hidden");
      pillEl.classList.remove("is-hidden");
      backdropEl.classList.remove("is-open");
    } else {
      gadgetEl.classList.remove("is-hidden");
      pillEl.classList.add("is-hidden");
      backdropEl.classList.toggle("is-open", mobile);
    }
    syncToTopClearance();
  }

  function setMinimized(nextMinimized, persistDesktop = true) {
    isMinimized = Boolean(nextMinimized);
    if (persistDesktop && !isMobileViewport()) {
      safeStorageSet(localStorage, MIN_PREF_KEY, isMinimized ? "1" : "0");
    }
    applyVisibilityState();
  }

  async function handlePlayClick(entry, btnEl) {
    if (!entry || !entry.audio_url || !entry.audio_url.trim()) return;
    if (btnEl) btnEl.classList.add("is-loading");
    try {
      await ensureMiniplayerLoaded();
      if (typeof window.playAudioTrack === "function") {
        const fullCover = normalizeCoverUrl(entry.cover_url) || FALLBACK_COVER;
        const playable = latestList
          .filter((r) => r && r.audio_url && r.audio_url.trim())
          .map((r) => ({
            url: r.audio_url.trim(),
            title: r.title || "Track",
            artist: r.artist || "",
            album: r.album || formatShortDate(r.entry_date),
            coverUrl: normalizeCoverUrl(r.cover_url) || FALLBACK_COVER
          }));
        const activeIdx = playable.findIndex(
          (p) => p.url === entry.audio_url.trim() && p.title === (entry.title || "Track")
        );
        if (isMobileViewport()) {
          setMinimized(true, false);
        }
        window.playAudioTrack(
          entry.audio_url.trim(),
          entry.title || "Track",
          entry.artist || "",
          entry.album || formatShortDate(entry.entry_date),
          fullCover,
          playable.length > 1 ? { queue: playable, index: Math.max(0, activeIdx) } : null
        );
        bindMiniplayerVisibilityObserver();
        setTimeout(syncMiniplayerOverlapState, 50);
      }
    } catch (err) {
      console.warn("Could not start SOTD miniplayer:", err);
      window.location.href = pageUrl("/sotd");
    } finally {
      if (btnEl) btnEl.classList.remove("is-loading");
    }
  }

  function buildStripCells(todayIso) {
    const cells = [];
    const base = new Date();
    for (let offset = 4; offset >= 0; offset--) {
      const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
        dt.getDate()
      ).padStart(2, "0")}`;
      const dow = DOW_SHORT[dt.getDay()];
      const dayEntry = entriesByDate.get(iso);
      const isSelected = iso === selectedDateIso;

      if (dayEntry) {
        const fullSrc = normalizeCoverUrl(dayEntry.cover_url) || FALLBACK_COVER;
        const thumbSrc = getCoverThumbUrl(fullSrc);
        cells.push(`
          <button type="button" class="sotd-g-day ${isSelected ? "is-active" : ""}" data-sotd-date="${iso}" title="${escapeHtml(formatShortDate(iso))}: ${escapeHtml(dayEntry.artist)} — ${escapeHtml(dayEntry.title)}">
            <span class="sotd-g-dow">${dow}</span>
            <img class="sotd-g-thumb" src="${escapeHtml(thumbSrc)}" data-full-src="${escapeHtml(fullSrc)}" alt="${escapeHtml(dayEntry.title)}" loading="lazy" decoding="async" onerror="if(this.dataset.fullSrc&&this.src!==this.dataset.fullSrc){var f=this.dataset.fullSrc;delete this.dataset.fullSrc;this.src=f;return;}this.onerror=null;this.src='${FALLBACK_COVER}';">
          </button>
        `);
      } else {
        cells.push(`
          <div class="sotd-g-day is-empty" title="${escapeHtml(formatShortDate(iso))} — No song logged">
            <span class="sotd-g-dow">${dow}</span>
            <div class="sotd-g-empty" aria-hidden="true"></div>
          </div>
        `);
      }
    }
    return cells.join("");
  }

  function renderWidget() {
    const todayIso = getLocalTodayIso();
    const hasToday = entriesByDate.has(todayIso);
    const activeEntry =
      entriesByDate.get(selectedDateIso) ||
      entriesByDate.get(todayIso) ||
      latestList[0] ||
      null;

    if (!activeEntry && !isAdminUser) {
      if (gadgetEl) gadgetEl.classList.add("is-hidden");
      if (pillEl) pillEl.classList.add("is-hidden");
      return;
    }

    ensureShellDom();
    const sotdHref = pageUrl("/sotd");
    const logTodayHref = pageUrl("/sotd?log=today");
    const adminAddHtml =
      isAdminUser && !hasToday
        ? `<a href="${escapeHtml(logTodayHref)}" class="sotd-gadget-add" title="Log today's Song of the Day">+ Today</a>`
        : "";
    const closeGlyph = isMobileViewport() ? "×" : "–";

    if (!activeEntry) {
      gadgetEl.innerHTML = `
        <div class="sotd-gadget-bar">
          <span class="sotd-gadget-brand">
            <img src="assets/icons/aero/wmp.png" alt="">
            <span>Song of the Day</span>
          </span>
          <div class="sotd-gadget-ctrls">
            <a href="${escapeHtml(sotdHref)}" class="sotd-gadget-cal">Calendar ↗</a>
            <button type="button" class="sotd-gadget-min" data-sotd-min aria-label="Minimize Song of the Day">${closeGlyph}</button>
          </div>
        </div>
        <div class="sotd-gadget-body">
          <div class="sotd-gadget-empty-admin">
            <span>No songs logged yet.</span>
            <a href="${escapeHtml(logTodayHref)}" class="sotd-gadget-add">+ Log Today</a>
          </div>
        </div>
      `;
      pillEl.innerHTML = `
        <div class="sotd-pill-copy">
          <span class="sotd-pill-kicker">♪ Song of the Day</span>
          <span class="sotd-pill-track">Log today's pick</span>
        </div>
        <button type="button" class="sotd-pill-expand" data-sotd-expand aria-label="Expand Song of the Day">▲</button>
      `;
      bindRenderedHandlers(null);
      applyVisibilityState();
      return;
    }

    selectedDateIso = activeEntry.entry_date;
    const fullCover = normalizeCoverUrl(activeEntry.cover_url) || FALLBACK_COVER;
    const thumbCover = getCoverThumbUrl(fullCover);
    const hasAudio = Boolean(activeEntry.audio_url && activeEntry.audio_url.trim());
    const dateLabel = formatDateLabel(activeEntry.entry_date, todayIso);
    const noteText = String(activeEntry.note || "").trim();

    gadgetEl.innerHTML = `
      <div class="sotd-gadget-bar">
        <span class="sotd-gadget-brand">
          <img src="assets/icons/aero/wmp.png" alt="">
          <span>Song of the Day</span>
        </span>
        <div class="sotd-gadget-ctrls">
          ${adminAddHtml}
          <a href="${escapeHtml(sotdHref)}" class="sotd-gadget-cal">Calendar ↗</a>
          <button type="button" class="sotd-gadget-min" data-sotd-min title="Minimize" aria-label="Minimize Song of the Day">${closeGlyph}</button>
        </div>
      </div>
      <div class="sotd-gadget-body">
        <div class="sotd-gadget-main">
          <a href="${escapeHtml(sotdHref)}" class="sotd-gadget-art-link" title="Open Song of the Day Calendar">
            <img src="${escapeHtml(thumbCover)}" data-full-src="${escapeHtml(fullCover)}" alt="${escapeHtml(activeEntry.title)}" decoding="async" onerror="if(this.dataset.fullSrc&&this.src!==this.dataset.fullSrc){var f=this.dataset.fullSrc;delete this.dataset.fullSrc;this.src=f;return;}this.onerror=null;this.src='${FALLBACK_COVER}';">
          </a>
          <div class="sotd-gadget-meta">
            <div class="sotd-gadget-date">${escapeHtml(dateLabel)}</div>
            <div class="sotd-gadget-song" title="${escapeHtml(activeEntry.title)}">${escapeHtml(activeEntry.title)}</div>
            <div class="sotd-gadget-artist" title="${escapeHtml(activeEntry.artist)}">${escapeHtml(activeEntry.artist)}</div>
          </div>
          ${
            hasAudio
              ? `<button type="button" class="sotd-gadget-play" data-sotd-play title="Play ${escapeHtml(activeEntry.title)}" aria-label="Play ${escapeHtml(activeEntry.title)}">
                   <img src="assets/icons/aero/play.png" alt="Play">
                 </button>`
              : ""
          }
        </div>
        ${noteText ? `<div class="sotd-gadget-note"><span class="sotd-gadget-note-text">“${escapeHtml(noteText)}”</span></div>` : ""}
        <div class="sotd-gadget-strip">${buildStripCells(todayIso)}</div>
      </div>
    `;

    pillEl.innerHTML = `
      <div class="sotd-pill-art">
        <img src="${escapeHtml(thumbCover)}" data-full-src="${escapeHtml(fullCover)}" alt="${escapeHtml(activeEntry.title)}" decoding="async" onerror="if(this.dataset.fullSrc&&this.src!==this.dataset.fullSrc){var f=this.dataset.fullSrc;delete this.dataset.fullSrc;this.src=f;return;}this.onerror=null;this.src='${FALLBACK_COVER}';">
      </div>
      <div class="sotd-pill-copy">
        <span class="sotd-pill-kicker">♪ Song of the Day</span>
        <span class="sotd-pill-track">${escapeHtml(activeEntry.title)} <span>— ${escapeHtml(activeEntry.artist)}</span></span>
      </div>
      ${
        hasAudio
          ? `<button type="button" class="sotd-pill-play" data-sotd-play title="Play ${escapeHtml(activeEntry.title)}" aria-label="Play ${escapeHtml(activeEntry.title)}">
               <img src="assets/icons/aero/play.png" alt="Play">
             </button>`
          : ""
      }
      <button type="button" class="sotd-pill-expand" data-sotd-expand title="Expand Song of the Day" aria-label="Expand Song of the Day">▲</button>
    `;

    bindRenderedHandlers(activeEntry);
    applyVisibilityState();
  }

  function bindRenderedHandlers(activeEntry) {
    const minBtn = gadgetEl.querySelector("[data-sotd-min]");
    if (minBtn) {
      minBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setMinimized(true);
      });
    }

    const gadgetPlayBtn = gadgetEl.querySelector("[data-sotd-play]");
    if (gadgetPlayBtn && activeEntry) {
      gadgetPlayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        handlePlayClick(activeEntry, gadgetPlayBtn);
      });
    }

    gadgetEl.querySelectorAll("button.sotd-g-day[data-sotd-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-sotd-date");
        if (!picked || picked === selectedDateIso) return;
        selectedDateIso = picked;
        renderWidget();
      });
    });

    const pillPlayBtn = pillEl.querySelector("[data-sotd-play]");
    if (pillPlayBtn && activeEntry) {
      pillPlayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        handlePlayClick(activeEntry, pillPlayBtn);
      });
    }

    const pillExpandBtn = pillEl.querySelector("[data-sotd-expand]");
    if (pillExpandBtn) {
      pillExpandBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setMinimized(false);
      });
    }

    pillEl.onclick = (e) => {
      if (e.target.closest("[data-sotd-play]")) return;
      setMinimized(false);
    };
  }

  function ingestRows(rows) {
    latestList = (Array.isArray(rows) ? rows : []).map((r) => ({
      ...r,
      entry_date: String(r.entry_date || "").slice(0, 10)
    }));
    entriesByDate = new Map(latestList.map((r) => [r.entry_date, r]));
  }

  function getSotdInvalidatedAt() {
    try {
      const raw = localStorage.getItem("sosa_data_cache_inv_v1");
      if (!raw) return 0;
      const map = JSON.parse(raw);
      return Number((map && map.song_of_the_day) || 0) || 0;
    } catch (_) {
      return 0;
    }
  }

  async function fetchRecentSotd() {
    // 1. Try 5-min sessionStorage cache (honoring cross-tab SosaDataCache invalidation)
    const invAt = getSotdInvalidatedAt();
    const cachedRaw = safeStorageGet(sessionStorage, CACHE_KEY);
    if (cachedRaw) {
      try {
        const parsed = JSON.parse(cachedRaw);
        const ts = Number(parsed && parsed.ts) || 0;
        if (parsed && Array.isArray(parsed.rows) && ts >= invAt && Date.now() - ts < CACHE_TTL_MS) {
          ingestRows(parsed.rows);
          return;
        }
      } catch (_) {}
    }

    // 2. Narrow 10-row public REST query (zero dependency on Supabase JS bundle timing)
    const url = `${SUPABASE_URL}/rest/v1/song_of_the_day?select=entry_date,title,artist,album,release_year,cover_url,audio_url,note&order=entry_date.desc&limit=10`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows)) return;
    ingestRows(rows);
    safeStorageSet(sessionStorage, CACHE_KEY, JSON.stringify({ ts: Date.now(), rows: latestList }));
  }

  async function detectAdminState() {
    try {
      if (document.body && document.body.classList.contains("is-admin")) {
        isAdminUser = true;
        return;
      }
      if (typeof window.createSosaSupabaseClient === "function" && typeof window.sosaIsFullAdminSession === "function") {
        const client = window.supabaseClient || window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        if (client && client.auth && typeof client.auth.getSession === "function") {
          const { data } = await client.auth.getSession();
          isAdminUser = Boolean(data && data.session && window.sosaIsFullAdminSession(data.session));
          return;
        }
      }
    } catch (_) {
      isAdminUser = false;
    }
  }

  async function boot() {
    // Initial state: collapsed as compact Aero pill on both desktop & mobile so it never
    // occludes essay cards; desktop auto-expands only if the user explicitly expanded it ("0").
    if (isMobileViewport()) {
      isMinimized = true;
    } else {
      isMinimized = safeStorageGet(localStorage, MIN_PREF_KEY) !== "0";
    }

    await Promise.all([fetchRecentSotd().catch(() => {}), detectAdminState()]);
    renderWidget();

    // Update close glyph ("×" vs "–") cleanly when crossing the 680px mobile breakpoint
    let wasMobile = isMobileViewport();
    window.addEventListener("resize", () => {
      const nowMobile = isMobileViewport();
      if (nowMobile !== wasMobile) {
        wasMobile = nowMobile;
        if (nowMobile) {
          isMinimized = true;
        } else {
          isMinimized = safeStorageGet(localStorage, MIN_PREF_KEY) !== "0";
        }
        if (gadgetEl) renderWidget();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
