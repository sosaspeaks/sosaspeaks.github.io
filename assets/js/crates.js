/**
 * ============================================================================
 * SosaSpins — 7" Crates (crates.html) Main Controller
 * Translucent Windows Vista/7 Aero Glass Record Crates, 45 RPM Vinyl Sleeves,
 * Jukebox Randomizer, Triage Flow (Keep 45 / Promote to LP / Pass),
 * R2 Cover Upload/Mirror, Audio Resolution, and RYM Genre Hierarchy integration.
 * ============================================================================
 */
document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const R2_UPLOAD_ENDPOINT =
    localStorage.getItem("r2_upload_endpoint") || "https://upload.sosaspeaks.org/upload";
  const RESOLVE_TRACKS_ENDPOINT = "https://upload.sosaspeaks.org/resolve-tracks";
  const FALLBACK_PLACEHOLDER = "assets/images/spins/placeholder.png";
  const ICON_LOCKED = "assets/icons/aero/lock_closed.png";
  const ICON_UNLOCKED = "assets/icons/aero/lock_open.png";
  const LOCAL_SINGLES_KEY = "sosa_crate_singles_local_v1";

  const Core = window.CratesCore;
  const Shared = window.SosaShared || {};
  const escapeHtml =
    Shared.escapeHtml ||
    ((s) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;"));

  function normalizeCoverUrl(url) {
    if (!url) return "";
    if (typeof Shared.normalizeLegacyStorageUrl === "function") {
      return Shared.normalizeLegacyStorageUrl(url);
    }
    return String(url).trim();
  }

  function getCoverThumbUrl(url) {
    if (typeof Shared.getCoverThumbUrl === "function") {
      return Shared.getCoverThumbUrl(url);
    }
    return normalizeCoverUrl(url);
  }

  function r2CrossOriginAttr(url) {
    return typeof Shared.r2CrossOriginAttr === "function" ? Shared.r2CrossOriginAttr(url) : "";
  }

  function isHostedAssetUrl(url) {
    return typeof Shared.isHostedAssetUrl === "function"
      ? Shared.isHostedAssetUrl(url)
      : String(url || "").includes("assets.sosaspeaks.org");
  }

  function sanitizeHttpUrl(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") return clean;
    } catch (_) {}
    return "";
  }

  // Supabase Client
  let sb = window.supabaseClient;
  if (!sb && typeof window.createSosaSupabaseClient === "function") {
    sb = window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else if (!sb && window.supabase) {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    window.supabaseClient = sb;
  }

  // ============================================================
  // DOM REFERENCES
  // ============================================================
  const header = document.getElementById("siteHeader");
  const adminTriggerBtn = document.getElementById("adminTriggerBtn");
  const adminLockIcon = document.getElementById("adminLockIcon");
  const themeToggleBtn = document.querySelector(".theme-toggle");

  const cratesWindowTitleText = document.getElementById("cratesWindowTitleText");
  const cratesShelfViewBtn = document.getElementById("cratesShelfViewBtn");
  const cratesAllViewBtn = document.getElementById("cratesAllViewBtn");
  const jukeboxSpinBtn = document.getElementById("jukeboxSpinBtn");
  const toggleEmptyCratesBtn = document.getElementById("toggleEmptyCratesBtn");
  const toggleEmptyCratesLabel = document.getElementById("toggleEmptyCratesLabel");
  const togglePrimaryOnlyBtn = document.getElementById("togglePrimaryOnlyBtn");
  const togglePrimaryOnlyLabel = document.getElementById("togglePrimaryOnlyLabel");
  const crateSearchInput = document.getElementById("crateSearchInput");
  const crateSearchClearBtn = document.getElementById("crateSearchClearBtn");
  const openGenreMapBtn = document.getElementById("openGenreMapBtn");
  const unmappedGenreBadge = document.getElementById("unmappedGenreBadge");
  const openAddSingleBtn = document.getElementById("openAddSingleBtn");

  const cratesSetupNotice = document.getElementById("cratesSetupNotice");
  const cratesStatusCapsule = document.getElementById("cratesStatusCapsule");
  const doubleSidedFilterBtn = document.getElementById("doubleSidedFilterBtn");
  const cratesSortBtn = document.getElementById("cratesSortBtn");
  const cratesSortLabel = document.getElementById("cratesSortLabel");
  const cratesSortMenu = document.getElementById("cratesSortMenu");

  const crateTurntableDeck = document.getElementById("crateTurntableDeck");
  const crateShelfSection = document.getElementById("crateShelfSection");
  const crateShelfGrid = document.getElementById("crateShelfGrid");
  const crateDetailSection = document.getElementById("crateDetailSection");
  const crateDetailHeader = document.getElementById("crateDetailHeader");
  const crateSubgenreBar = document.getElementById("crateSubgenreBar");
  const records45Grid = document.getElementById("records45Grid");
  const cratesStatusLeft = document.getElementById("cratesStatusLeft");
  const cratesStatusRight = document.getElementById("cratesStatusRight");
  const cratesAeroToast = document.getElementById("cratesAeroToast");

  // Auth Modal
  const adminAuthModal = document.getElementById("adminAuthModal");
  const adminAuthForm = document.getElementById("adminAuthForm");
  const closeAdminAuthModalBtn = document.getElementById("closeAdminAuthModalBtn");
  const cancelAuthBtn = document.getElementById("cancelAuthBtn");
  const authEmailInput = document.getElementById("authEmailInput");
  const authPasswordInput = document.getElementById("authPasswordInput");
  const togglePassVisibilityBtn = document.getElementById("togglePassVisibilityBtn");
  const togglePassEyeIcon = document.getElementById("togglePassEyeIcon");
  const authErrorMessage = document.getElementById("authErrorMessage");
  const submitAuthBtn = document.getElementById("submitAuthBtn");

  // Single Form Modal
  const singleFormModal = document.getElementById("singleFormModal");
  const singleFormModalTitleText = document.getElementById("singleFormModalTitleText");
  const closeSingleFormModalBtn = document.getElementById("closeSingleFormModalBtn");
  const cancelSingleFormBtn = document.getElementById("cancelSingleFormBtn");
  const singleForm = document.getElementById("singleForm");
  const singleEditId = document.getElementById("singleEditId");
  const singleSpinId = document.getElementById("singleSpinId");
  const singlePromotedBacklogId = document.getElementById("singlePromotedBacklogId");
  const singleQuickPickInput = document.getElementById("singleQuickPickInput");
  const singleQuickPickDropdown = document.getElementById("singleQuickPickDropdown");
  const singleLinkSpinInput = document.getElementById("singleLinkSpinInput");
  const singleLinkSpinDropdown = document.getElementById("singleLinkSpinDropdown");
  const singleLinkedSpinBadge = document.getElementById("singleLinkedSpinBadge");
  const singleLinkedSpinText = document.getElementById("singleLinkedSpinText");
  const singleLinkedSpinViewLink = document.getElementById("singleLinkedSpinViewLink");
  const unlinkSpinBtn = document.getElementById("unlinkSpinBtn");
  const singlePasteRymBtn = document.getElementById("singlePasteRymBtn");
  const singlePreviewImg = document.getElementById("singlePreviewImg");
  const singleCoverFileInput = document.getElementById("singleCoverFileInput");
  const singleUploadCoverBtn = document.getElementById("singleUploadCoverBtn");
  const singleArtistInput = document.getElementById("singleArtistInput");
  const singleTitleInput = document.getElementById("singleTitleInput");
  const singleYearInput = document.getElementById("singleYearInput");
  const singleRuntimeInput = document.getElementById("singleRuntimeInput");
  const singleAlbumInput = document.getElementById("singleAlbumInput");
  const singleCoverUrlInput = document.getElementById("singleCoverUrlInput");
  const singleAudioUrlInput = document.getElementById("singleAudioUrlInput");
  const singleBSideTitleInput = document.getElementById("singleBSideTitleInput");
  const singleBSideAudioUrlInput = document.getElementById("singleBSideAudioUrlInput");
  const singlePrimaryGenresBox = document.getElementById("singlePrimaryGenresBox");
  const singlePrimaryGenreText = document.getElementById("singlePrimaryGenreText");
  const singlePrimaryGenresDropdown = document.getElementById("singlePrimaryGenresDropdown");
  const singleSecondaryGenresBox = document.getElementById("singleSecondaryGenresBox");
  const singleSecondaryGenreText = document.getElementById("singleSecondaryGenreText");
  const singleSecondaryGenresDropdown = document.getElementById("singleSecondaryGenresDropdown");
  const singleDescriptorsBox = document.getElementById("singleDescriptorsBox");
  const singleDescriptorText = document.getElementById("singleDescriptorText");
  const singleDescriptorsDropdown = document.getElementById("singleDescriptorsDropdown");
  const singleScenesBox = document.getElementById("singleScenesBox");
  const singleSceneText = document.getElementById("singleSceneText");
  const singleMovementsBox = document.getElementById("singleMovementsBox");
  const singleMovementText = document.getElementById("singleMovementText");
  const inlineUnmappedAssignBox = document.getElementById("inlineUnmappedAssignBox");
  const singleStatusPicker = document.getElementById("singleStatusPicker");
  const singleLabelSwatches = document.getElementById("singleLabelSwatches");
  const singleCustomLabelColor = document.getElementById("singleCustomLabelColor");
  const singleRymRatingInput = document.getElementById("singleRymRatingInput");
  const singleNotesInput = document.getElementById("singleNotesInput");
  const singleFormStatusMsg = document.getElementById("singleFormStatusMsg");
  const deleteSingleBtn = document.getElementById("deleteSingleBtn");
  const saveAndSpinSingleBtn = document.getElementById("saveAndSpinSingleBtn");
  const saveSingleBtn = document.getElementById("saveSingleBtn");

  // Promote to LP Modal
  const promoteLpModal = document.getElementById("promoteLpModal");
  const closePromoteLpBtn = document.getElementById("closePromoteLpBtn");
  const cancelPromoteLpBtn = document.getElementById("cancelPromoteLpBtn");
  const promoteLpForm = document.getElementById("promoteLpForm");
  const promoteSingleId = document.getElementById("promoteSingleId");
  const promotePreviewImg = document.getElementById("promotePreviewImg");
  const promoteFetchCoverBtn = document.getElementById("promoteFetchCoverBtn");
  const promoteArtistInput = document.getElementById("promoteArtistInput");
  const promoteAlbumTitleInput = document.getElementById("promoteAlbumTitleInput");
  const promoteYearInput = document.getElementById("promoteYearInput");
  const promoteCoverUrlInput = document.getElementById("promoteCoverUrlInput");
  const promoteMonthPickerBtn = document.getElementById("promoteMonthPickerBtn");
  const promoteMonthPickerLabel = document.getElementById("promoteMonthPickerLabel");
  const promoteMonthPickerMenu = document.getElementById("promoteMonthPickerMenu");
  const promoteMarkOnlyBtn = document.getElementById("promoteMarkOnlyBtn");
  const confirmPromoteLpBtn = document.getElementById("confirmPromoteLpBtn");
  const promoteStatusMsg = document.getElementById("promoteStatusMsg");

  // ============================================================
  // APPLICATION STATE
  // ============================================================
  let isAdmin = false;
  let remoteTablesReady = true;
  let allSingles = [];
  let genreParentMap = Core.buildGenreParentMap([], { includeDefaults: true });
  let knownDbGenres = [];
  let knownDbDescriptors = [];
  let genreUsageCounts = new Map();
  let spinTypeById = new Map();
  let spinRatingById = new Map();
  let spinByArtistTitle = new Map();
  const linkedSpinDetailCache = new Map();
  const linkedSpinModal = document.getElementById("linkedSpinModal");
  const linkedSpinModalTitle = document.getElementById("linkedSpinModalTitle");
  const linkedSpinModalBody = document.getElementById("linkedSpinModalBody");
  const closeLinkedSpinModalBtn = document.getElementById("closeLinkedSpinModalBtn");
  let adminSpinsPool = null; // Lazy-loaded on admin modal open
  let backlogMonthsCache = null;

  let viewMode = "shelf"; // "shelf" | "crate" | "all"
  let activeCrateId = null;
  let activeSubgenre = null;
  let statusFilter = "all";
  let onlyDoubleSided = false;
  let sortBy = "newest";
  let searchQuery = "";
  let showEmptyCrates = false;
  // Global 1-crate-only default for all public visitors (admins can optionally toggle)
  let primaryCrateOnly = true;

  let selectedSingleId = null;
  let selectedSide = "A"; // "A" | "B"
  let selectedFromJukebox = false;
  let turntablePaused = false;

  // Form state
  let formPrimaryGenres = [];
  let formSecondaryGenres = [];
  let formDescriptors = [];
  let formScenes = [];
  let formMovements = [];
  let formStatusValue = "unplayed";
  let formLabelColor = "";
  let isSavingSingle = false;
  let spinOnSave = false;

  // Promote modal state
  let promoteTargetMonth = { month: "recalibrate", year: new Date().getFullYear(), label: "Recalibrate Queue", count: 0 };

  let toastTimer = null;
  let lastShelfCols = 5;

  function getListeningWallCols() {
    const w = window.innerWidth || 1280;
    if (w >= 1120) return 5;
    if (w >= 840) return 4;
    if (w >= 560) return 3;
    return 2;
  }

  window.addEventListener("resize", () => {
    if (viewMode === "shelf") return;
    const nextCols = getListeningWallCols();
    if (nextCols !== lastShelfCols) {
      renderCrateDetailView();
    }
  }, { passive: true });

  // ============================================================
  // UI UTILITIES (Toast, Theme, Scroll, 45 RPM Spider SVG)
  // ============================================================
  function showToast(msg) {
    if (!cratesAeroToast) return;
    clearTimeout(toastTimer);
    cratesAeroToast.innerHTML = `<i class='bx bx-disc' style="color:#10b981;font-size:1rem;"></i> <span>${escapeHtml(msg)}</span>`;
    cratesAeroToast.style.display = "flex";
    toastTimer = setTimeout(() => {
      cratesAeroToast.style.display = "none";
    }, 3200);
  }

  function buildVinylDiscHtml(labelColor, sideLabel = "SIDE A", yearText = "45 RPM", coverUrl = "") {
    const cleanCover = normalizeCoverUrl(coverUrl);
    const hasCover = cleanCover && !cleanCover.includes("placeholder.png");
    const thumbCover = hasCover ? (getCoverThumbUrl(cleanCover) || cleanCover) : "";
    const coverBgHtml = hasCover
      ? `<img class="vinyl-label-cover-bg" src="${escapeHtml(thumbCover)}" data-full-src="${escapeHtml(cleanCover)}" alt="" loading="lazy" decoding="async"${r2CrossOriginAttr(thumbCover)} onerror="if(this.dataset.fullSrc&&this.src!==this.dataset.fullSrc){this.src=this.dataset.fullSrc;this.removeAttribute('data-full-src');}else{this.style.display='none';}">`
      : "";
    return `
      <div class="vinyl-disc-45" style="--vinyl-label: ${escapeHtml(labelColor)};" aria-hidden="true">
        <div class="vinyl-disc-rotor">
          <div class="vinyl-deadwax-ring"></div>
          <div class="vinyl-center-label${hasCover ? " has-cover-label" : ""}">
            ${coverBgHtml}
            <span class="vinyl-label-ring"></span>
            <span class="vinyl-label-top">${escapeHtml(sideLabel)}</span>
            <span class="vinyl-spindle-hole"></span>
            <span class="vinyl-label-bot">${escapeHtml(yearText || "45 RPM")}</span>
          </div>
        </div>
      </div>
    `;
  }

  function buildTonearmSvg() {
    return `
      <svg class="turntable-tonearm-svg" viewBox="0 0 72 132" aria-hidden="true">
        <defs>
          <linearGradient id="aeroArmChrome" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="45%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
          <radialGradient id="aeroGimbal" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#334155"/>
          </radialGradient>
        </defs>
        <!-- Counterweight -->
        <rect x="40" y="6" width="12" height="14" rx="3" fill="#475569" stroke="#cbd5e1" stroke-width="1"/>
        <!-- Gimbal Pivot Base -->
        <circle cx="46" cy="28" r="13" fill="url(#aeroGimbal)" stroke="rgba(255,255,255,0.75)" stroke-width="1.2"/>
        <circle cx="46" cy="28" r="5.5" fill="#1e293b" stroke="#e2e8f0" stroke-width="1"/>
        <!-- S-Curved Chrome Tonearm Tube -->
        <path d="M46 32 L46 72 Q46 88 33 102 L22 114" fill="none" stroke="url(#aeroArmChrome)" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M46 32 L46 72 Q46 88 33 102 L22 114" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.1" stroke-linecap="round"/>
        <!-- Headshell & Stylus Cartridge -->
        <g transform="translate(21,115) rotate(42)">
          <rect x="-5" y="-4" width="10" height="16" rx="2" fill="#0f172a" stroke="#94a3b8" stroke-width="1"/>
          <rect x="-3" y="8" width="6" height="4" rx="1" fill="#10b981"/>
        </g>
      </svg>
    `;
  }

  function makeSingleSpinLookupKey(artist, title) {
    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    const a = norm(artist);
    const t = norm(title);
    return a && t ? `${a}::${t}` : "";
  }

  function resolveLinkedSpinId(single) {
    if (!single) return null;
    if (single.spin_id !== null && single.spin_id !== undefined && single.spin_id !== "") {
      return single.spin_id;
    }
    const key = makeSingleSpinLookupKey(single.artist, single.title);
    if (!key) return null;
    const hit = spinByArtistTitle.get(key);
    return hit ? hit.id : null;
  }

  function isSingleLogged(single) {
    const resolvedSpinId = resolveLinkedSpinId(single);
    if (!resolvedSpinId) return false;
    const hasBSide = !!String(single.b_side_title || "").trim();
    if (!hasBSide) return true; // A-side-only single (album single) counts as logged even when linked to parent album
    const linkedType = String(spinTypeById.get(String(resolvedSpinId)) || "").trim().toLowerCase();
    if (linkedType && linkedType !== "single") return false;
    return true;
  }

  function syncModalBodyClass() {
    const anyOpen =
      (singleFormModal && singleFormModal.style.display === "flex") ||
      (promoteLpModal && promoteLpModal.style.display === "flex") ||
      (adminAuthModal && adminAuthModal.style.display === "flex") ||
      (linkedSpinModal && linkedSpinModal.style.display === "flex");
    document.body.classList.toggle("crates-modal-open", !!anyOpen);
  }

  function closeLinkedSpinModal() {
    if (!linkedSpinModal) return;
    linkedSpinModal.style.display = "none";
    syncModalBodyClass();
  }

  function renderSpinStarsPlain(rating) {
    const num = Number(rating);
    if (!Number.isFinite(num) || num <= 0) return "";
    const full = Math.floor(num);
    const half = num - full >= 0.5 ? 1 : 0;
    const empty = Math.max(0, 5 - full - half);
    return `${"★".repeat(full)}${half ? "½" : ""}${"☆".repeat(empty)} ${num.toFixed(1)}`;
  }

  async function openLinkedSpinModal(spinId) {
    if (!spinId || !linkedSpinModal || !linkedSpinModalBody) return;
    const key = String(spinId);
    linkedSpinModal.style.display = "flex";
    syncModalBodyClass();
    linkedSpinModalBody.innerHTML = `<div style="padding: 24px; text-align: center; font-size: 0.84rem; color: #64748b; display: flex; align-items: center; justify-content: center; gap: 9px;"><span class="w7-spinner"></span><span>Loading spin details…</span></div>`;

    let spin = linkedSpinDetailCache.get(key) || null;
    if (!spin && sb) {
      try {
        const { data, error } = await sb
          .from("spins")
          .select("id,artist,title,year,type,cover_url,log_date,rating,rym_rating,runtime,genres,secondary_genres,descriptors,scenes,movements,fav_tracks,memo,relisten")
          .eq("id", Number(spinId))
          .single();
        if (error) throw error;
        if (data) {
          spin = { ...data, cover_url: normalizeCoverUrl(data.cover_url) };
          linkedSpinDetailCache.set(key, spin);
        }
      } catch (err) {
        console.error("Failed to fetch linked spin:", err);
        linkedSpinModalBody.innerHTML = `<div style="padding: 18px; color: #e11d48; font-size: 0.84rem;">Could not load spin #${escapeHtml(key)}.</div>`;
        return;
      }
    }

    if (!spin) {
      linkedSpinModalBody.innerHTML = `<div style="padding: 18px; color: #64748b; font-size: 0.84rem;">Spin #${escapeHtml(key)} not found.</div>`;
      return;
    }

    if (linkedSpinModalTitle) {
      linkedSpinModalTitle.innerHTML = `<i class='bx bx-disc' style="color:#10b981; margin-right:4px;"></i> ${escapeHtml(spin.artist || "Spin")} &mdash; ${escapeHtml(spin.title || "")}`;
    }

    const cover = spin.cover_url || FALLBACK_PLACEHOLDER;
    const primGenres = Core.toStringArray(spin.genres);
    const secGenres = Core.toStringArray(spin.secondary_genres);
    const descs = Core.toStringArray(spin.descriptors);
    const scenes = Core.toStringArray(spin.scenes);
    const movements = Core.toStringArray(spin.movements);
    const starsStr = renderSpinStarsPlain(spin.rating);
    const rymNum = Number(spin.rym_rating);
    const hasRym = Number.isFinite(rymNum) && rymNum > 0;
    const cleanMemo = String(spin.memo || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim();

    linkedSpinModalBody.innerHTML = `
      <div class="linked-spin-header">
        <img src="${escapeHtml(cover)}" alt="${escapeHtml(spin.title || "")}" class="linked-spin-cover" onerror="this.onerror=null;this.src='${FALLBACK_PLACEHOLDER}';">
        <div class="linked-spin-meta">
          <div class="linked-spin-title">${escapeHtml(spin.title || "")}</div>
          <div class="linked-spin-artist">${escapeHtml(spin.artist || "")}</div>
          <div class="linked-spin-sub">
            ${spin.year ? `<span>${escapeHtml(spin.year)}</span>` : ""}
            ${spin.type ? `<span>${escapeHtml(spin.type)}</span>` : ""}
            ${spin.runtime ? `<span>${escapeHtml(spin.runtime)}</span>` : ""}
            ${spin.log_date ? `<span>Logged ${escapeHtml(spin.log_date)}</span>` : ""}
            ${spin.relisten ? `<span class="linked-spin-relisten">↻ Relisten</span>` : ""}
          </div>
          ${(starsStr || hasRym) ? `
            <div class="linked-spin-rating-row">
              ${starsStr ? `<span class="linked-spin-stars">${escapeHtml(starsStr)}</span>` : ""}
              ${hasRym ? `<span class="linked-spin-rym">RYM ★ ${rymNum.toFixed(2)}</span>` : ""}
            </div>
          ` : ""}
          ${(primGenres.length || secGenres.length) ? `
            <div class="linked-spin-pills">
              ${primGenres.map(g => `<span class="linked-spin-pill is-primary">${escapeHtml(g)}</span>`).join("")}
              ${secGenres.map(g => `<span class="linked-spin-pill is-secondary">${escapeHtml(g)}</span>`).join("")}
            </div>
          ` : ""}
          ${descs.length ? `
            <div class="linked-spin-pills is-meta-line">
              <span class="linked-spin-kicker">descriptors:</span>
              ${descs.slice(0, 8).map(d => `<span class="linked-spin-pill is-desc">${escapeHtml(d)}</span>`).join("")}
            </div>
          ` : ""}
          ${(scenes.length || movements.length) ? `
            <div class="linked-spin-pills is-meta-line">
              ${scenes.length ? `<span class="linked-spin-kicker">scene:</span>${scenes.map(s => `<span class="linked-spin-pill is-scene">${escapeHtml(s)}</span>`).join("")}` : ""}
              ${movements.length ? `<span class="linked-spin-kicker">movement:</span>${movements.map(m => `<span class="linked-spin-pill is-movement">${escapeHtml(m)}</span>`).join("")}` : ""}
            </div>
          ` : ""}
        </div>
      </div>
      ${cleanMemo ? `<div class="linked-spin-memo">${escapeHtml(cleanMemo)}</div>` : ""}
      <div class="linked-spin-footer">
        <a href="/sosaspins#spin-row-${encodeURIComponent(spin.id)}" class="aero-command-btn"><i class='bx bx-link-external'></i> View in SosaSpins</a>
        <button type="button" class="aero-command-btn" id="linkedSpinModalDoneBtn">Close</button>
      </div>
    `;

    document.getElementById("linkedSpinModalDoneBtn")?.addEventListener("click", closeLinkedSpinModal);
  }

  closeLinkedSpinModalBtn?.addEventListener("click", closeLinkedSpinModal);
  linkedSpinModal?.addEventListener("click", (e) => {
    if (e.target === linkedSpinModal) closeLinkedSpinModal();
  });
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open-spin-id]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const sid = btn.getAttribute("data-open-spin-id");
    if (sid) openLinkedSpinModal(sid);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && linkedSpinModal && linkedSpinModal.style.display === "flex") {
      closeLinkedSpinModal();
    }
  });

  function getStatusLabel(status) {
    const hit = Core.TRIAGE_STATUSES.find((s) => s.id === status);
    return hit ? hit.shortLabel : "Unplayed";
  }

  // Header scroll shadow
  if (header) {
    const syncHeaderShadow = () => {
      header.classList.toggle("shadow", window.scrollY > 18);
    };
    window.addEventListener("scroll", syncHeaderShadow, { passive: true });
    syncHeaderShadow();
  }

  // Theme toggle
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextDark = !document.body.classList.contains("dark-mode");
      document.body.classList.toggle("dark-mode", nextDark);
      try {
        if (nextDark) localStorage.setItem("darkMode", "enabled");
        else localStorage.removeItem("darkMode");
      } catch (_) {}
    });
  }

  // ============================================================
  // ADMIN AUTHENTICATION (Matches SosaSpins Native Auth)
  // ============================================================
  function updateAdminVisibility() {
    document.body.classList.toggle("is-admin", isAdmin);
    if (adminLockIcon) {
      adminLockIcon.src = isAdmin ? ICON_UNLOCKED : ICON_LOCKED;
    }
    if (adminTriggerBtn) {
      adminTriggerBtn.setAttribute("data-nav-tooltip", isAdmin ? "Sign Out (Admin)" : "Admin Mode");
    }
    document.querySelectorAll(".admin-only").forEach((el) => {
      if (el.id === "unmappedGenreBadge") {
        updateUnmappedBadge();
      } else {
        el.style.display = isAdmin ? "" : "none";
      }
    });
    if (!isAdmin && !primaryCrateOnly) {
      primaryCrateOnly = true;
      renderAll();
    } else if (selectedSingleId !== null) {
      renderTurntableDeck();
    }
  }

  function openAuthModal() {
    if (!adminAuthModal) return;
    if (authErrorMessage) authErrorMessage.style.display = "none";
    adminAuthModal.style.display = "flex";
    setTimeout(() => authEmailInput && authEmailInput.focus(), 60);
  }

  function closeAuthModal() {
    if (adminAuthModal) adminAuthModal.style.display = "none";
  }

  async function handleAdminTrigger() {
    if (!sb) return;
    if (isAdmin) {
      if (confirm("Sign out of SosaSpins Admin Mode?")) {
        await sb.auth.signOut();
      }
      return;
    }
    openAuthModal();
  }

  if (adminTriggerBtn) adminTriggerBtn.addEventListener("click", handleAdminTrigger);
  if (closeAdminAuthModalBtn) closeAdminAuthModalBtn.addEventListener("click", closeAuthModal);
  if (cancelAuthBtn) cancelAuthBtn.addEventListener("click", closeAuthModal);
  if (adminAuthModal) {
    adminAuthModal.addEventListener("click", (e) => {
      if (e.target === adminAuthModal) closeAuthModal();
    });
  }

  if (togglePassVisibilityBtn && authPasswordInput && togglePassEyeIcon) {
    togglePassVisibilityBtn.addEventListener("click", () => {
      const show = authPasswordInput.type === "password";
      authPasswordInput.type = show ? "text" : "password";
      togglePassEyeIcon.className = show ? "bx bx-show" : "bx bx-hide";
    });
  }

  if (adminAuthForm) {
    adminAuthForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) return;
      const email = String(authEmailInput?.value || "").trim();
      const password = String(authPasswordInput?.value || "");
      if (!email || !password) return;
      if (submitAuthBtn) {
        submitAuthBtn.disabled = true;
        submitAuthBtn.textContent = "Verifying...";
      }
      if (authErrorMessage) authErrorMessage.style.display = "none";
      try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const fullAdmin =
          typeof window.sosaIsFullAdminSession === "function"
            ? window.sosaIsFullAdminSession(data.session)
            : !!data.session;
        if (!fullAdmin) {
          await sb.auth.signOut();
          throw new Error("This account does not have full SosaSpins admin access.");
        }
        closeAuthModal();
        if (authPasswordInput) authPasswordInput.value = "";
        showToast("Admin Mode unlocked.");
      } catch (err) {
        if (authErrorMessage) {
          const span = authErrorMessage.querySelector(".auth-error-text");
          if (span) span.textContent = err.message || "Invalid credentials.";
          authErrorMessage.style.display = "flex";
        }
      } finally {
        if (submitAuthBtn) {
          submitAuthBtn.disabled = false;
          submitAuthBtn.textContent = "Log On";
        }
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      handleAdminTrigger();
    } else if (e.key === "Escape") {
      closeSortMenu();
      if (singleFormModal && singleFormModal.style.display === "flex") closeSingleFormModal();
      if (promoteLpModal && promoteLpModal.style.display === "flex") closePromoteLpModal();
      if (adminAuthModal && adminAuthModal.style.display === "flex") closeAuthModal();
    }
  });

  async function getAdminAccessToken() {
    if (!sb) return "";
    const { data } = await sb.auth.getSession();
    return data && data.session ? data.session.access_token || "" : "";
  }

  // Initialize auth session
  if (sb) {
    try {
      const { data } = await sb.auth.getSession();
      isAdmin =
        typeof window.sosaIsFullAdminSession === "function"
          ? window.sosaIsFullAdminSession(data && data.session)
          : !!(data && data.session);
      updateAdminVisibility();

      sb.auth.onAuthStateChange((_event, session) => {
        const nextAdmin =
          typeof window.sosaIsFullAdminSession === "function"
            ? window.sosaIsFullAdminSession(session)
            : !!session;
        if (nextAdmin === isAdmin) return;
        isAdmin = nextAdmin;
        updateAdminVisibility();
      });
    } catch (_) {}
  }

  // ============================================================
  // LOCAL STORAGE FALLBACK & SAMPLE PREVIEW (PRE-MIGRATION)
  // ============================================================
  function readLocalSingles() {
    try {
      const raw = localStorage.getItem(LOCAL_SINGLES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalSingles(list) {
    try {
      localStorage.setItem(LOCAL_SINGLES_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function buildSamplePreviewSingles() {
    const now = Date.now();
    return [
      {
        id: "demo-1",
        artist: "Burial",
        title: "Archangel",
        b_side_title: "Ghost Hardware",
        b_side_audio_url: "",
        album_title: "Untrue",
        release_year: 2007,
        runtime: "3m 58s",
        cover_url: FALLBACK_PLACEHOLDER,
        audio_url: "",
        genres: ["UK Garage", "Future Garage", "Post-Dubstep"],
        secondary_genres: ["Ambient"],
        status: "unplayed",
        label_color: "#0ea5e9",
        notes: "Sample 7\" preview — run sql/023_seven_inch_crates.sql to persist live singles in Supabase.",
        queued_at: new Date(now - 10000).toISOString()
      },
      {
        id: "demo-2",
        artist: "Fugazi",
        title: "Waiting Room",
        b_side_title: "Bulldog Front",
        b_side_audio_url: "",
        album_title: "13 Songs",
        release_year: 1988,
        runtime: "2m 53s",
        cover_url: FALLBACK_PLACEHOLDER,
        audio_url: "",
        genres: ["Post-Hardcore"],
        secondary_genres: ["Punk Rock"],
        status: "keep",
        label_color: "#dc2626",
        notes: "Essential 45 bassline intro.",
        queued_at: new Date(now - 20000).toISOString()
      },
      {
        id: "demo-3",
        artist: "Joy Division",
        title: "Transmission",
        b_side_title: "Novelty",
        b_side_audio_url: "",
        album_title: "",
        release_year: 1979,
        runtime: "3m 36s",
        cover_url: FALLBACK_PLACEHOLDER,
        audio_url: "",
        genres: ["Post-Punk"],
        secondary_genres: ["Gothic Rock"],
        status: "keep",
        label_color: "#6366f1",
        notes: "Standalone Factory 7\" classic.",
        queued_at: new Date(now - 30000).toISOString()
      },
      {
        id: "demo-4",
        artist: "Mobb Deep",
        title: "Shook Ones, Pt. II",
        b_side_title: "Shook Ones, Pt. I",
        b_side_audio_url: "",
        album_title: "The Infamous",
        release_year: 1995,
        runtime: "5m 26s",
        cover_url: FALLBACK_PLACEHOLDER,
        audio_url: "",
        genres: ["Boom Bap", "Hardcore Hip Hop"],
        secondary_genres: ["East Coast Hip Hop"],
        status: "promote_lp",
        label_color: "#d97706",
        notes: "Queued to revisit the full LP.",
        queued_at: new Date(now - 40000).toISOString()
      },
      {
        id: "demo-5",
        artist: "Erykah Badu",
        title: "On & On",
        b_side_title: "",
        b_side_audio_url: "",
        album_title: "Baduizm",
        release_year: 1997,
        runtime: "3m 45s",
        cover_url: FALLBACK_PLACEHOLDER,
        audio_url: "",
        genres: ["Neo-Soul"],
        secondary_genres: ["Contemporary R&B"],
        status: "unplayed",
        label_color: "#b45309",
        notes: "Warm analog 45 groove.",
        queued_at: new Date(now - 50000).toISOString()
      }
    ];
  }

  function renderSetupNotice(errorDetail = "") {
    if (!cratesSetupNotice) return;
    if (remoteTablesReady) {
      cratesSetupNotice.style.display = "none";
      return;
    }
    const hasLocal = allSingles.length > 0;
    cratesSetupNotice.style.display = "flex";
    cratesSetupNotice.innerHTML = `
      <div>
        <strong>7&quot; Crates Setup Pending:</strong> Run <code>sql/023_seven_inch_crates.sql</code> once in Supabase SQL Editor to create <code>crate_singles</code> and <code>genre_parents</code>.
        ${errorDetail ? `<span style="opacity:0.8;">(${escapeHtml(errorDetail)})</span>` : ""}
        Local browser preview storage is active until migrated.
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${
          !hasLocal
            ? `<button type="button" id="loadDemoCratesBtn" class="aero-command-btn">Load Sample 7&quot; Crates</button>`
            : `<button type="button" id="clearDemoCratesBtn" class="aero-command-btn">Clear Local Preview</button>`
        }
      </div>
    `;

    document.getElementById("loadDemoCratesBtn")?.addEventListener("click", () => {
      allSingles = buildSamplePreviewSingles();
      writeLocalSingles(allSingles);
      renderSetupNotice();
      renderAll();
      showToast("Loaded sample 7\" crates for local preview.");
    });

    document.getElementById("clearDemoCratesBtn")?.addEventListener("click", () => {
      allSingles = [];
      writeLocalSingles([]);
      selectedSingleId = null;
      renderSetupNotice();
      renderAll();
    });
  }

  // ============================================================
  // DATA LOADING (Supabase + SosaDataCache Reuse)
  // ============================================================
  async function loadExistingDbGenres() {
    const counts = new Map();
    const seenCanon = new Map();
    const descCounts = new Map();
    const seenDescCanon = new Map();

    const ingestRows = (rows, isSpins = false) => {
      if (!Array.isArray(rows)) return;
      for (const r of rows) {
        if (isSpins && r && r.id !== undefined && r.id !== null) {
          spinTypeById.set(String(r.id), String(r.type || ""));
          if (r.rating !== null && r.rating !== undefined && r.rating !== "") {
            const rn = Number(r.rating);
            if (Number.isFinite(rn) && rn > 0) spinRatingById.set(String(r.id), rn);
          }
          const k = makeSingleSpinLookupKey(r.artist, r.title);
          if (k) {
            const existing = spinByArtistTitle.get(k);
            const isSingleType = String(r.type || "").trim().toLowerCase() === "single";
            const existingIsSingle = existing && String(existing.type || "").trim().toLowerCase() === "single";
            if (!existing || (isSingleType && !existingIsSingle) || (isSingleType === existingIsSingle && Number(r.id) > Number(existing.id))) {
              spinByArtistTitle.set(k, { id: r.id, type: r.type || "" });
            }
          }
        }
        const gs = [...Core.toStringArray(r && r.genres), ...Core.toStringArray(r && r.secondary_genres)];
        for (const g of gs) {
          const key = Core.normalizeGenreKey(g);
          if (!key) continue;
          if (!seenCanon.has(key)) seenCanon.set(key, g);
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        for (const d of Core.toStringArray(r && r.descriptors)) {
          const dk = Core.normalizeGenreKey(d);
          if (!dk) continue;
          if (!seenDescCanon.has(dk)) seenDescCanon.set(dk, d);
          descCounts.set(dk, (descCounts.get(dk) || 0) + 1);
        }
      }
    };

    // 1. Reuse cross-portal SosaDataCache when already warm (0 DB egress!)
    let gotSpins = false;
    let gotBacklog = false;
    if (window.SosaDataCache && typeof window.SosaDataCache.getTable === "function") {
      try {
        const [cachedSpins, cachedBacklog] = await Promise.all([
          window.SosaDataCache.getTable("spins", { minTier: "lite" }),
          window.SosaDataCache.getTable("challenge_backlog", { minTier: "lite" })
        ]);
        if (Array.isArray(cachedSpins) && cachedSpins.length) {
          ingestRows(cachedSpins, true);
          gotSpins = true;
        }
        if (Array.isArray(cachedBacklog) && cachedBacklog.length) {
          ingestRows(cachedBacklog, false);
          gotBacklog = true;
        }
      } catch (_) {}
    }

    // 2. Otherwise query narrow genre-only columns
    if (sb && (!gotSpins || !gotBacklog)) {
      const tasks = [];
      if (!gotSpins) {
        tasks.push(
          sb.from("spins").select("id,artist,title,type,rating,genres,secondary_genres,descriptors").limit(1000).then((r) => ingestRows(r.data, true))
        );
      }
      if (!gotBacklog) {
        tasks.push(
          sb.from("challenge_backlog").select("genres,secondary_genres,descriptors").limit(1000).then((r) => ingestRows(r.data, false))
        );
      }
      await Promise.allSettled(tasks);
    }

    // Include any genres present in crate_singles & seeded map
    ingestRows(allSingles);
    for (const entry of genreParentMap.values()) {
      const k = Core.normalizeGenreKey(entry.genre);
      if (k && !seenCanon.has(k)) seenCanon.set(k, entry.genre);
    }

    genreUsageCounts = counts;
    knownDbGenres = Array.from(seenCanon.values()).sort((a, b) => {
      const ca = counts.get(Core.normalizeGenreKey(a)) || 0;
      const cb = counts.get(Core.normalizeGenreKey(b)) || 0;
      if (cb !== ca) return cb - ca;
      return a.localeCompare(b);
    });
    knownDbDescriptors = Array.from(seenDescCanon.values()).sort((a, b) => {
      const ca = descCounts.get(Core.normalizeGenreKey(a)) || 0;
      const cb = descCounts.get(Core.normalizeGenreKey(b)) || 0;
      if (cb !== ca) return cb - ca;
      return a.localeCompare(b);
    });
  }

  async function loadData(forceRefresh = false) {
    let remoteGenreRows = [];
    let remoteSingles = [];
    remoteTablesReady = true;
    let setupErrorMsg = "";

    if (sb) {
      const fetchGenres = async () => {
        const { data, error } = await sb.from("genre_parents").select("genre,parent_crate");
        if (error) throw error;
        return data || [];
      };
      const fetchSingles = async () => {
        const { data, error } = await sb
          .from("crate_singles")
          .select("*")
          .order("queued_at", { ascending: false });
        if (error) throw error;
        return data || [];
      };

      const [gRes, sRes] = await Promise.allSettled([
        window.SosaDataCache
          ? window.SosaDataCache.getOrFetch("genre_parents", fetchGenres, {
              minTier: "full",
              tier: "full",
              force: forceRefresh,
              allowEmpty: true
            }).then((r) => r.data)
          : fetchGenres(),
        window.SosaDataCache
          ? window.SosaDataCache.getOrFetch("crate_singles", fetchSingles, {
              minTier: "full",
              tier: "full",
              force: forceRefresh,
              allowEmpty: true
            }).then((r) => r.data)
          : fetchSingles()
      ]);

      if (gRes.status === "fulfilled") {
        remoteGenreRows = gRes.value || [];
      }
      if (sRes.status === "fulfilled") {
        remoteSingles = (sRes.value || []).map((row) => ({
          ...row,
          cover_url: normalizeCoverUrl(row.cover_url),
          genres: Core.toStringArray(row.genres),
          secondary_genres: Core.toStringArray(row.secondary_genres)
        }));
      } else {
        remoteTablesReady = false;
        setupErrorMsg = String(sRes.reason && sRes.reason.message ? sRes.reason.message : "Tables not found");
      }
    } else {
      remoteTablesReady = false;
    }

    const localGenreOverrides =
      window.SosaGenreHierarchyModal && typeof window.SosaGenreHierarchyModal.readLocalOverrides === "function"
        ? window.SosaGenreHierarchyModal.readLocalOverrides()
        : [];
    genreParentMap = Core.buildGenreParentMap([...remoteGenreRows, ...localGenreOverrides], {
      includeDefaults: true
    });

    if (remoteTablesReady) {
      allSingles = remoteSingles;
    } else {
      allSingles = readLocalSingles();
    }

    await loadExistingDbGenres();
    applyUrlDeepLink();
    renderSetupNotice(setupErrorMsg);
    updateUnmappedBadge();
    renderAll();
  }

  function applyUrlDeepLink() {
    try {
      const params = new URLSearchParams(window.location.search);
      const crateSlug = String(params.get("crate") || "").trim().toLowerCase();
      if (crateSlug) {
        const hit = Core.RYM_PARENT_CRATES.find((c) => c.slug === crateSlug || c.id.toLowerCase() === crateSlug);
        if (hit) {
          viewMode = "crate";
          activeCrateId = hit.id;
        }
      }
    } catch (_) {}
  }

  function updateUnmappedBadge() {
    if (!unmappedGenreBadge) return;
    const allUsedGenres = [];
    for (const s of allSingles) {
      allUsedGenres.push(...Core.toStringArray(s.genres), ...Core.toStringArray(s.secondary_genres));
    }
    const unmapped = Core.findUnmappedGenres([...allUsedGenres, ...knownDbGenres], genreParentMap);
    if (isAdmin && unmapped.length > 0) {
      unmappedGenreBadge.textContent = String(unmapped.length);
      unmappedGenreBadge.style.display = "inline-flex";
    } else {
      unmappedGenreBadge.style.display = "none";
    }
  }

  // ============================================================
  // RENDERING: STATUS COUNTS, SHELF, CRATE VIEW & TURNTABLE DECK
  // ============================================================
  function updateStatusCounts() {
    const scopeList =
      viewMode === "crate" && activeCrateId
        ? Core.filterCrateSingles(allSingles, { crateId: activeCrateId, search: searchQuery, onlyDoubleSided, primaryCrateOnly }, genreParentMap)
        : Core.filterCrateSingles(allSingles, { search: searchQuery, onlyDoubleSided }, genreParentMap);

    let queued = 0, logged = 0;
    for (const s of scopeList) {
      if (isSingleLogged(s)) logged++;
      else queued++;
    }

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setTxt("countStatusAll", scopeList.length);
    setTxt("countStatusQueued", queued);
    setTxt("countStatusLogged", logged);
  }

  function renderCrateShelf() {
    if (!crateShelfGrid) return;

    const crates = Core.buildCrateShelfSummary(allSingles, genreParentMap, {
      showEmpty: showEmptyCrates,
      statusFilter,
      searchQuery,
      primaryCrateOnly,
      isLogged: isSingleLogged
    });

    if (!crates.length) {
      crateShelfGrid.innerHTML = `
        <div class="crates-empty-state">
          <i class='bx bx-box'></i>
          <strong>${allSingles.length === 0 ? 'No 7" singles queued yet.' : "No crates match your active filter."}</strong>
          <span style="font-size:0.8rem;">
            ${
              allSingles.length === 0
                ? 'Toggle <b>Empty Crates</b> to preview the RYM-style parent genre shelf, or sign in as Admin to queue your first 45 RPM single.'
                : "Try switching the status filter to All, clearing search, or toggling Empty Crates."
            }
          </span>
        </div>
      `;
      return;
    }

    crateShelfGrid.innerHTML = crates
      .map((crate) => {
        const isEmpty = crate.totalCount === 0;
        const sleevesHtml = crate.previewSingles.length
          ? crate.previewSingles
              .map((s, idx) => {
                const full = normalizeCoverUrl(s.cover_url) || FALLBACK_PLACEHOLDER;
                const thumb = getCoverThumbUrl(full) || FALLBACK_PLACEHOLDER;
                return `
                  <div class="crate-peek-sleeve slot-${idx}">
                    <img src="${escapeHtml(thumb)}" data-full-src="${escapeHtml(full)}" alt="" loading="lazy" decoding="async"${r2CrossOriginAttr(thumb)} onerror="window.sosaCoverFallback && window.sosaCoverFallback(this)">
                  </div>
                `;
              })
              .join("")
          : `<div class="crate-peek-empty"><i class='bx bx-disc' style="font-size:1.4rem;"></i><span>Empty</span></div>`;

        const subText = crate.topSubgenres.length
          ? crate.topSubgenres.slice(0, 3).map((sg) => sg.name).join(" · ")
          : (isEmpty ? "No 45s yet" : crate.id);

        const metaParts = [];
        if (crate.avgRating) metaParts.push(`★ ${Number(crate.avgRating).toFixed(2)}`);
        if (!isEmpty) metaParts.push(`${crate.loggedCount || 0}/${crate.totalCount}`);
        const linerMeta = metaParts.join(" · ");

        return `
          <button type="button" class="aero-record-crate${isEmpty ? " is-empty" : ""}" data-open-crate="${escapeHtml(crate.id)}" style="--crate-accent:${escapeHtml(crate.accent)}; --crate-tint:${escapeHtml(crate.tint)};">
            <div class="crate-sleeves-well">${sleevesHtml}</div>
            <div class="crate-glass-box crate-slatted-box">
              <div class="crate-shop-tag">
                <span class="crate-shop-tag-dot" aria-hidden="true"></span>
                <span class="crate-shop-tag-name">${escapeHtml(crate.id)}</span>
                <span class="crate-shop-tag-count">${crate.totalCount}</span>
              </div>

              <span class="crate-corner-post is-left" aria-hidden="true"></span>
              <span class="crate-corner-post is-right" aria-hidden="true"></span>

              <div class="crate-plank crate-plank-top">
                <div class="crate-handle-slot" aria-hidden="true"></div>
              </div>

              <div class="crate-plank-gap" aria-hidden="true"></div>

              <div class="crate-plank crate-plank-mid"></div>

              <div class="crate-plank-gap" aria-hidden="true"></div>

              <div class="crate-plank crate-plank-bot"></div>
            </div>
            <div class="crate-liner-strip" aria-hidden="true">
              <span class="crate-liner-subs">${escapeHtml(subText)}</span>
              ${linerMeta ? `<span class="crate-liner-meta">${escapeHtml(linerMeta)}</span>` : ""}
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderCrateDetailView() {
    if (!crateDetailHeader || !crateSubgenreBar || !records45Grid) return;

    const isAllView = viewMode === "all" || !activeCrateId;
    const crateMeta = isAllView ? null : Core.getCrateMeta(activeCrateId);

    const list = Core.filterCrateSingles(
      allSingles,
      {
        crateId: isAllView ? null : activeCrateId,
        subgenre: activeSubgenre,
        status: statusFilter,
        search: searchQuery,
        onlyDoubleSided,
        primaryCrateOnly,
        sortBy,
        isLogged: isSingleLogged
      },
      genreParentMap
    );

    // Header
    crateDetailHeader.innerHTML = `
      <div class="crate-detail-title-wrap">
        <button type="button" id="backToShelfBtn" class="aero-command-btn">
          <i class='bx bx-arrow-back'></i> Crate Shelf
        </button>
        <h2 class="crate-detail-title">
          ${
            crateMeta
              ? `<span class="crate-tab-code" style="background:${escapeHtml(crateMeta.accent)};font-size:0.74rem;">${escapeHtml(crateMeta.code)}</span> ${escapeHtml(crateMeta.id)}`
              : `<i class='bx bx-disc' style="color:#f97316;"></i> All 7&quot; Singles`
          }
        </h2>
        <span class="crate-detail-count-pill">${list.length} ${list.length === 1 ? "45 RPM" : "45 RPMs"}</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        ${
          crateMeta
            ? `<button type="button" id="inspectCrateTreeBtn" class="aero-command-btn" title="View ${escapeHtml(crateMeta.id)} lineage chart"><i class='bx bx-sitemap'></i> Lineage Tree</button>`
            : ""
        }
      </div>
    `;

    document.getElementById("backToShelfBtn")?.addEventListener("click", () => {
      viewMode = "shelf";
      activeCrateId = null;
      activeSubgenre = null;
      renderAll();
    });

    document.getElementById("inspectCrateTreeBtn")?.addEventListener("click", () => {
      openGenreHierarchyModal(activeCrateId || "__ALL__");
    });

    // Subgenre Filter Bar
    const subgenres = Core.getSubgenresForCrate(allSingles, isAllView ? null : activeCrateId, genreParentMap, {
      primaryCrateOnly
    });
    if (subgenres.length > 0) {
      crateSubgenreBar.style.display = "flex";
      const allActive = !activeSubgenre;
      crateSubgenreBar.innerHTML =
        `<button type="button" class="crate-subgenre-chip${allActive ? " is-active" : ""}" data-subgenre="">All Subgenres</button>` +
        subgenres
          .slice(0, 36)
          .map((sg) => {
            const isAct = activeSubgenre && Core.normalizeGenreKey(activeSubgenre) === Core.normalizeGenreKey(sg.name);
            return `<button type="button" class="crate-subgenre-chip${isAct ? " is-active" : ""}" data-subgenre="${escapeHtml(sg.name)}">${escapeHtml(sg.name)} <span class="sub-cnt">${sg.count}</span></button>`;
          })
          .join("");
    } else {
      crateSubgenreBar.style.display = "none";
      crateSubgenreBar.innerHTML = "";
    }

    // 7" 45 RPM Listening Wall — Oak Rail Ledges (Concept 2)
    if (!list.length) {
      records45Grid.innerHTML = `
        <div class="crates-empty-state">
          <i class='bx bx-disc'></i>
          <strong>No 7&quot; singles match these filters.</strong>
          <span style="font-size:0.8rem;">Try clearing subgenre/status filters or queue a new single into this crate.</span>
        </div>
      `;
      return;
    }

    const shelfCols = getListeningWallCols();
    lastShelfCols = shelfCols;

    const buildCardHtml = (single) => {
      const isSel = String(single.id) === String(selectedSingleId);
      const labelColor = Core.getSingleLabelColor(single, genreParentMap);
      const full = normalizeCoverUrl(single.cover_url) || FALLBACK_PLACEHOLDER;
      const thumb = getCoverThumbUrl(full) || FALLBACK_PLACEHOLDER;
      const hasBSide = !!String(single.b_side_title || "").trim();
      const genres = Core.toStringArray(single.genres);
      const descriptors = Core.toStringArray(single.descriptors);
      const avgRatingNum = single.rym_rating !== null && single.rym_rating !== undefined && Number(single.rym_rating) > 0
        ? Number(single.rym_rating)
        : null;
      const sideLabel = isSel && selectedSide === "B" && hasBSide ? "SIDE B" : "SIDE A";
      const subMetaLine = descriptors.length
        ? descriptors.slice(0, 3).join(" · ")
        : genres.slice(0, 2).join(" · ");

      const loggedSelf = isSingleLogged(single);
      const effectiveSpinId = resolveLinkedSpinId(single);
      const linkedSpinRating = effectiveSpinId ? spinRatingById.get(String(effectiveSpinId)) : null;
      const hasLinkedRating = Number.isFinite(linkedSpinRating) && linkedSpinRating > 0;
      const spunBadgeHtml = effectiveSpinId
        ? `<span class="ledge-sticker-spun${loggedSelf ? "" : " is-lp"}" title="${loggedSelf ? "Spun in SosaSpins" : "Parent LP spun in SosaSpins"}${hasLinkedRating ? ` (${linkedSpinRating.toFixed(1)}★)` : ""}"><span class="ledge-spun-tag">${loggedSelf ? "SPUN" : "LP"}</span><span class="ledge-spun-val">${hasLinkedRating ? `${linkedSpinRating.toFixed(1)}<span class="ledge-spun-star">★</span>` : "<i class='bx bx-check' aria-hidden='true'></i>"}</span></span>`
        : "";

      return `
        <article class="record-45-card is-wall-ledge${isSel ? " is-selected" : ""}${loggedSelf ? " is-spun-7" : ""}" data-select-single="${escapeHtml(single.id)}" tabindex="0" role="button" aria-pressed="${isSel}">
          <div class="record-45-stage">
            <div class="record-45-sleeve">
              <img src="${escapeHtml(thumb)}" data-full-src="${escapeHtml(full)}" alt="${escapeHtml(single.artist)} — ${escapeHtml(single.title)}" loading="lazy" decoding="async"${r2CrossOriginAttr(thumb)} onerror="window.sosaCoverFallback && window.sosaCoverFallback(this)">
              ${avgRatingNum ? `<span class="ledge-sticker-rating" title="RYM Avg Rating">★ ${avgRatingNum.toFixed(2)}</span>` : ""}
              ${spunBadgeHtml}
            </div>
            ${buildVinylDiscHtml(labelColor, sideLabel, single.release_year ? String(single.release_year) : "45 RPM", full)}
          </div>

          <div class="record-45-meta">
            <div class="record-45-title" title="${escapeHtml(single.title)}">${escapeHtml(single.title)}</div>
            <div class="record-45-artist" title="${escapeHtml(single.artist)}">
              <span class="record-45-artist-name">${escapeHtml(single.artist)}${single.release_year ? ` · ${escapeHtml(single.release_year)}` : ""}</span>
              <span class="record-45-artist-tags">
                ${hasBSide ? `<span class="ledge-ab-tag" title="B-Side: ${escapeHtml(single.b_side_title)}">A/B</span>` : ""}
              </span>
            </div>
            ${subMetaLine ? `<div class="record-45-descriptors" title="${escapeHtml(subMetaLine)}">${escapeHtml(subMetaLine)}</div>` : ""}
          </div>
        </article>
      `;
    };

    const rowHtml = [];
    for (let i = 0; i < list.length; i += shelfCols) {
      const slice = list.slice(i, i + shelfCols);
      rowHtml.push(`
        <div class="records-wall-row" style="--wall-cols: ${shelfCols};">
          <div class="records-wall-items">
            ${slice.map(buildCardHtml).join("")}
          </div>
          <div class="records-oak-ledge" aria-hidden="true"></div>
        </div>
      `);
    }

    records45Grid.innerHTML = rowHtml.join("");
  }

  function renderTurntableDeck() {
    if (!crateTurntableDeck) return;
    const single = allSingles.find((s) => String(s.id) === String(selectedSingleId));
    if (!single) {
      crateTurntableDeck.style.display = "none";
      crateTurntableDeck.innerHTML = "";
      return;
    }

    const hasBSide = !!String(single.b_side_title || "").trim();
    if (!hasBSide) selectedSide = "A";
    const showingB = hasBSide && selectedSide === "B";

    const activeTitle = showingB ? single.b_side_title : single.title;
    const activeAudio = sanitizeHttpUrl(showingB ? single.b_side_audio_url || single.audio_url : single.audio_url);
    const labelColor = Core.getSingleLabelColor(single, genreParentMap);
    const fullCover = normalizeCoverUrl(single.cover_url) || FALLBACK_PLACEHOLDER;
    const status = Core.normalizeTriageStatus(single.status);
    const resolved = Core.resolveSingleParentCrates(single, genreParentMap);
    const primaryGenres = Core.toStringArray(single.genres);
    const secondaryGenres = Core.toStringArray(single.secondary_genres);
    const descriptors = Core.toStringArray(single.descriptors);
    const avgRatingNum = single.rym_rating !== null && single.rym_rating !== undefined && Number(single.rym_rating) > 0
      ? Number(single.rym_rating)
      : null;

    const loggedSelf = isSingleLogged(single);

    crateTurntableDeck.style.display = "grid";
    crateTurntableDeck.innerHTML = `
      <button type="button" class="turntable-close-btn" id="closeTurntableBtn" title="Put 45 back in crate" aria-label="Close turntable">&times;</button>

      <div class="turntable-player-unit">
        <div class="turntable-sleeve-thumb">
          <img src="${escapeHtml(fullCover)}" alt="${escapeHtml(single.artist)} — ${escapeHtml(single.title)}" onerror="this.onerror=null;this.src='${FALLBACK_PLACEHOLDER}';">
          ${loggedSelf ? `<span class="sleeve-status-pill status-keep"><i class='bx bx-check'></i> Logged</span>` : ""}
          ${hasBSide ? `<span class="sleeve-ab-pill">${showingB ? "SIDE B" : "SIDE A"}</span>` : ""}
        </div>

        <div class="turntable-plinth${turntablePaused ? " is-paused" : " is-spinning"}" id="turntablePlinth">
          <div class="turntable-platter-rim">
            ${buildVinylDiscHtml(labelColor, showingB ? "SIDE B" : "SIDE A", single.release_year ? String(single.release_year) : "45 RPM", fullCover)}
          </div>
          <div class="turntable-tonearm-wrap" aria-hidden="true">${buildTonearmSvg()}</div>
          <div class="turntable-plinth-bar">
            <span class="turntable-strobe-led" aria-hidden="true"></span>
            <span class="turntable-rpm-readout">45 RPM</span>
            <button type="button" id="turntableSpinToggleBtn" class="turntable-spin-toggle" title="${turntablePaused ? "Drop needle & spin platter" : "Lift tonearm & pause platter"}" aria-label="${turntablePaused ? "Resume turntable" : "Pause turntable"}">
              <i class='bx ${turntablePaused ? "bx-play" : "bx-pause"}'></i>
            </button>
          </div>
        </div>
      </div>

      <div class="turntable-info-col">
        <div class="turntable-eyebrow">
          <span>NOW SPINNING · 7&quot; 45 RPM</span>
          <span>· ${escapeHtml(resolved.crates.join(" / "))}</span>
          ${selectedFromJukebox ? `<span class="turntable-jukebox-tag">Jukebox Pick</span>` : ""}
        </div>

        <h2 class="turntable-title">${escapeHtml(activeTitle)}</h2>

        <div class="turntable-artist-line">
          <span>${escapeHtml(single.artist)}</span>
          ${single.release_year ? `<span>· ${escapeHtml(single.release_year)}</span>` : ""}
          ${single.runtime ? `<span>· ${escapeHtml(single.runtime)}</span>` : ""}
          ${avgRatingNum ? `<span class="turntable-rating-pill" title="RYM Average Rating">RYM ★ ${avgRatingNum.toFixed(2)}</span>` : ""}
          ${single.album_title ? `<span style="opacity:0.78;">· from <em>${escapeHtml(single.album_title)}</em></span>` : ""}
        </div>

        ${
          hasBSide
            ? `
              <div class="turntable-ab-switch">
                <button type="button" id="flip45SideBtn" class="turntable-flip-btn">
                  <i class='bx bx-transfer-alt'></i>
                  ${showingB ? `Flip to Side A: ${escapeHtml(single.title)}` : `Flip to Side B: ${escapeHtml(single.b_side_title)}`}
                </button>
              </div>
            `
            : ""
        }

        <div class="record-45-genres turntable-genre-row">
          ${primaryGenres
            .map((g) => `<button type="button" class="crate-subgenre-chip" data-deck-genre="${escapeHtml(g)}">${escapeHtml(g)}</button>`)
            .join("")}
          ${secondaryGenres
            .map((g) => `<span class="crate-subgenre-chip is-secondary">${escapeHtml(g)}</span>`)
            .join("")}
        </div>

        ${
          descriptors.length
            ? `<div class="turntable-descriptors-row" aria-label="Descriptors">
                ${descriptors
                  .slice(0, 8)
                  .map((d) => `<span class="turntable-descriptor-chip">${escapeHtml(d)}</span>`)
                  .join("")}
              </div>`
            : ""
        }

        ${single.notes ? `<p class="turntable-notes">${escapeHtml(single.notes)}</p>` : ""}

        <div class="turntable-play-row">
          ${
            activeAudio
              ? `<button type="button" id="playTurntableSingleBtn" class="turntable-play-btn"><img src="assets/icons/aero/play.png" alt=""> Play ${showingB ? "Side B" : "Side A"}${hasBSide && single.b_side_audio_url && single.audio_url ? " (Queues A+B)" : ""}</button>`
              : `<span style="font-size:0.74rem;opacity:0.72;"><i class='bx bx-volume-mute'></i> No audio URL attached yet</span>`
          }
          ${
            single.promoted_backlog_id
              ? `<a href="/challenge" class="turntable-source-link" style="color:#059669;"><i class='bx bx-check-circle'></i> Queued in Challenge Backlog →</a>`
              : ""
          }
        </div>
      </div>

      <div class="turntable-triage-col">
        ${
          (() => {
            const effId = resolveLinkedSpinId(single);
            return effId
              ? `<button type="button" data-open-spin-id="${escapeHtml(effId)}" class="triage-action-btn ${loggedSelf ? "is-keep" : "is-promote"}">
                <i class='bx bx-disc'></i> ${loggedSelf ? "View Linked Spin" : "View Parent LP"}
              </button>`
              : "";
          })()
        }
        ${
          isAdmin
            ? `
              ${
                !loggedSelf
                  ? `<button type="button" class="triage-action-btn is-log-spin" id="deckLogSpinBtn">
                      <i class='bx bx-check-double'></i> Log Spin
                    </button>
                    ${
                      !single.spin_id
                        ? `<button type="button" class="triage-action-btn is-promote" id="deckLinkSpinBtn">
                            <i class='bx bx-link'></i> Link to Record
                          </button>`
                        : ""
                    }`
                  : ""
              }
              <div class="turntable-sub-actions">
                <button type="button" class="aero-command-btn" id="deckEditSingleBtn" title="Edit single"><i class='bx bx-edit-alt'></i> Edit</button>
                <button type="button" class="aero-command-btn" id="deckNextJukeboxBtn" title="Pull next 45"><i class='bx bx-shuffle'></i> Next</button>
              </div>
            `
            : `
              <button type="button" class="aero-command-btn" id="deckNextJukeboxBtn" style="justify-content:center;">
                <i class='bx bx-shuffle'></i> Spin Another 45
              </button>
            `
        }
      </div>
    `;

    document.getElementById("closeTurntableBtn")?.addEventListener("click", () => {
      selectedSingleId = null;
      selectedFromJukebox = false;
      renderAll();
    });

    document.getElementById("turntableSpinToggleBtn")?.addEventListener("click", () => {
      turntablePaused = !turntablePaused;
      renderTurntableDeck();
    });

    document.getElementById("flip45SideBtn")?.addEventListener("click", () => {
      selectedSide = selectedSide === "A" ? "B" : "A";
      turntablePaused = false;
      renderTurntableDeck();
      const plinth = document.getElementById("turntablePlinth");
      if (plinth) {
        plinth.classList.add("is-flipping");
        setTimeout(() => plinth.classList.remove("is-flipping"), 460);
      }
      if (viewMode !== "shelf") renderCrateDetailView();
    });

    document.getElementById("playTurntableSingleBtn")?.addEventListener("click", () => {
      playSingleInMiniPlayer(single, selectedSide);
    });

    document.getElementById("deckEditSingleBtn")?.addEventListener("click", () => {
      openSingleFormModal(single);
    });

    document.getElementById("deckLogSpinBtn")?.addEventListener("click", () => {
      handoffSingleToSosaSpinsModal(single);
    });

    document.getElementById("deckNextJukeboxBtn")?.addEventListener("click", triggerJukebox);

    crateTurntableDeck.querySelectorAll("[data-deck-genre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.getAttribute("data-deck-genre");
        const parent = Core.getParentCrateForGenre(g, genreParentMap);
        if (parent) {
          viewMode = "crate";
          activeCrateId = parent;
        } else {
          viewMode = "all";
          activeCrateId = null;
        }
        activeSubgenre = g;
        renderAll();
      });
    });

    document.getElementById("deckLinkSpinBtn")?.addEventListener("click", () => {
      openSingleFormModal(single, { focusLinkSpin: true });
    });

    crateTurntableDeck.querySelectorAll("[data-triage-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const action = btn.getAttribute("data-triage-action");
        if (action === "promote_lp") {
          openPromoteLpModal(single);
        } else {
          await updateSingleTriageStatus(single, action);
        }
      });
    });
  }

  function playSingleInMiniPlayer(single, side = "A") {
    if (!single || !window.SosaMiniPlayer) return;
    const urlA = sanitizeHttpUrl(single.audio_url);
    const urlB = sanitizeHttpUrl(single.b_side_audio_url);
    const cover = normalizeCoverUrl(single.cover_url) || FALLBACK_PLACEHOLDER;
    const albumLabel = single.album_title ? `${single.album_title} (7" Single)` : '7" Single (45 RPM)';

    const queue = [];
    if (urlA) {
      queue.push({
        url: urlA,
        title: `${single.title} (Side A)`,
        artist: single.artist,
        album: albumLabel,
        coverUrl: cover,
        duration: single.runtime || ""
      });
    }
    if (urlB && single.b_side_title) {
      queue.push({
        url: urlB,
        title: `${single.b_side_title} (Side B)`,
        artist: single.artist,
        album: albumLabel,
        coverUrl: cover,
        duration: ""
      });
    }

    if (queue.length > 1) {
      const startIdx = side === "B" ? 1 : 0;
      window.SosaMiniPlayer.playQueue(queue, startIdx);
    } else if (queue.length === 1) {
      const t = queue[0];
      window.SosaMiniPlayer.play(t.url, t.title, t.artist, t.album, t.coverUrl);
    }
  }

  function renderAll() {
    // Sync view mode buttons
    const onShelf = viewMode === "shelf";
    if (cratesShelfViewBtn) {
      cratesShelfViewBtn.classList.toggle("active", onShelf);
      cratesShelfViewBtn.setAttribute("aria-pressed", String(onShelf));
    }
    if (cratesAllViewBtn) {
      cratesAllViewBtn.classList.toggle("active", !onShelf);
      cratesAllViewBtn.setAttribute("aria-pressed", String(!onShelf));
    }
    if (toggleEmptyCratesBtn) {
      toggleEmptyCratesBtn.style.display = onShelf ? "" : "none";
      toggleEmptyCratesBtn.setAttribute("aria-pressed", String(showEmptyCrates));
    }
    if (togglePrimaryOnlyBtn) {
      togglePrimaryOnlyBtn.setAttribute("aria-pressed", String(primaryCrateOnly));
      if (togglePrimaryOnlyLabel) {
        togglePrimaryOnlyLabel.textContent = primaryCrateOnly ? "1 Crate Only" : "Hide Duplicates";
      }
    }
    if (cratesWindowTitleText) {
      cratesWindowTitleText.textContent =
        viewMode === "crate" && activeCrateId
          ? `SosaSpins — 7" Crates › ${activeCrateId}`
          : viewMode === "all"
          ? 'SosaSpins — All 7" Singles (45 RPM)'
          : 'SosaSpins — 7" Crates (45 RPM)';
    }

    if (crateShelfSection) crateShelfSection.style.display = onShelf ? "block" : "none";
    if (crateDetailSection) crateDetailSection.style.display = onShelf ? "none" : "block";

    updateStatusCounts();
    renderTurntableDeck();
    if (onShelf) renderCrateShelf();
    else renderCrateDetailView();

    // Update status bar telemetry
    const populatedCrates = Core.buildCrateShelfSummary(allSingles, genreParentMap, {
      showEmpty: false,
      primaryCrateOnly
    });
    const loggedTotal = allSingles.filter((s) => isSingleLogged(s)).length;
    const queuedTotal = allSingles.length - loggedTotal;

    if (cratesStatusLeft) {
      cratesStatusLeft.textContent = `${allSingles.length} ${allSingles.length === 1 ? "single" : "singles"} across ${populatedCrates.length} active ${populatedCrates.length === 1 ? "crate" : "crates"}`;
    }
    if (cratesStatusRight) {
      cratesStatusRight.textContent = `Queued: ${queuedTotal} · Logged: ${loggedTotal}`;
    }
  }

  // ============================================================
  // TRIAGE & JUKEBOX ACTIONS
  // ============================================================
  async function updateSingleTriageStatus(single, nextStatus, extraPatch = {}) {
    if (!single || !isAdmin) return;
    const cleanStatus = Core.normalizeTriageStatus(nextStatus);
    const patch = {
      status: cleanStatus,
      triaged_at: cleanStatus === "unplayed" ? null : new Date().toISOString(),
      ...extraPatch
    };

    if (remoteTablesReady && sb && !String(single.id).startsWith("demo-")) {
      const { error } = await sb.from("crate_singles").update(patch).eq("id", single.id);
      if (error) {
        showToast("Failed to update status: " + (error.message || "DB error"));
        return;
      }
    }

    Object.assign(single, patch);
    if (!remoteTablesReady) writeLocalSingles(allSingles);

    showToast(`Marked "${single.title}" as ${getStatusLabel(cleanStatus)}.`);
    renderAll();
  }

  function triggerJukebox() {
    if (jukeboxSpinBtn) {
      jukeboxSpinBtn.classList.remove("is-shuffling");
      void jukeboxSpinBtn.offsetWidth;
      jukeboxSpinBtn.classList.add("is-shuffling");
    }

    const pick = Core.pickJukeboxSingle(allSingles, {
      crateId: viewMode === "crate" ? activeCrateId : null,
      excludeId: selectedSingleId,
      preferUnplayed: true,
      primaryCrateOnly,
      genreParentMap
    });

    if (!pick || !pick.single) {
      showToast("No 7\" singles available for the Jukebox yet.");
      return;
    }

    selectedSingleId = pick.single.id;
    selectedSide = "A";
    selectedFromJukebox = true;
    turntablePaused = false;
    renderAll();

    if (crateTurntableDeck) {
      crateTurntableDeck.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    showToast(
      pick.wasUnplayed
        ? `Jukebox pulled unplayed 45: ${pick.single.artist} — ${pick.single.title}`
        : `Jukebox spin: ${pick.single.artist} — ${pick.single.title}`
    );
  }

  // ============================================================
  // GENRE HIERARCHY MODAL LAUNCHER
  // ============================================================
  function openGenreHierarchyModal(initialParent = "__ALL__") {
    if (!window.SosaGenreHierarchyModal) return;

    const crateCounts = new Map();
    const shelfAll = Core.buildCrateShelfSummary(allSingles, genreParentMap, { showEmpty: false });
    for (const c of shelfAll) {
      crateCounts.set(c.id, c.totalCount);
    }

    const allUsedGenres = new Set(knownDbGenres);
    for (const s of allSingles) {
      for (const g of [...Core.toStringArray(s.genres), ...Core.toStringArray(s.secondary_genres)]) {
        allUsedGenres.add(g);
      }
    }
    for (const g of [...formPrimaryGenres, ...formSecondaryGenres]) {
      allUsedGenres.add(g);
    }

    const unmapped = Core.findUnmappedGenres(Array.from(allUsedGenres), genreParentMap);
    window.SosaGenreHierarchyModal.open({
      sb,
      isAdmin,
      genreParentMap,
      knownGenres: Array.from(allUsedGenres),
      usageCounts: genreUsageCounts,
      crateCounts,
      remoteAvailable: remoteTablesReady,
      selectedParent: initialParent,
      initialTab: initialParent === "__ALL__" && isAdmin && unmapped.length > 0 ? "unmapped" : "chart",
      onMapUpdated: (updatedMap, info) => {
        genreParentMap = updatedMap;
        updateUnmappedBadge();
        renderFormGenreChips();
        renderAll();
        if (info && info.genre) {
          const path = Array.isArray(info.lineage) && info.lineage.length ? info.lineage.join(" › ") : `${info.parent_crate} › ${info.genre}`;
          showToast(`Mapped ${path}`);
        }
      },
      onSelectSubgenre: (parentId, subgenre) => {
        viewMode = "crate";
        activeCrateId = parentId;
        activeSubgenre = subgenre;
        renderAll();
      }
    });
  }

  // ============================================================
  // ADMIN ADD / EDIT 7" SINGLE MODAL + TAG INPUTS + R2 UPLOAD
  // ============================================================
  function setSingleFormStatus(msg, isInfo = false) {
    if (!singleFormStatusMsg) return;
    if (!msg) {
      singleFormStatusMsg.style.display = "none";
      singleFormStatusMsg.textContent = "";
      return;
    }
    singleFormStatusMsg.textContent = msg;
    singleFormStatusMsg.classList.toggle("is-info", isInfo);
    singleFormStatusMsg.style.display = "block";
  }

  function renderFormGenreChips() {
    const renderBox = (boxEl, inputEl, list, isSecondary) => {
      if (!boxEl || !inputEl) return;
      boxEl.querySelectorAll(".crates-tag-chip").forEach((n) => n.remove());
      list.forEach((genre, idx) => {
        const parent = Core.getParentCrateForGenre(genre, genreParentMap);
        const chip = document.createElement("span");
        chip.className = `crates-tag-chip${isSecondary ? " is-secondary" : ""}${!parent ? " is-unmapped" : ""}`;
        chip.innerHTML = `
          <span>${escapeHtml(genre)}</span>
          ${!parent ? `<i class='bx bx-error-circle' title="Unmapped genre — assign below"></i>` : ""}
          <button type="button" aria-label="Remove ${escapeHtml(genre)}">&times;</button>
        `;
        chip.querySelector("button").addEventListener("click", () => {
          list.splice(idx, 1);
          renderFormGenreChips();
        });
        boxEl.insertBefore(chip, inputEl);
      });
      inputEl.placeholder = list.length ? "" : isSecondary ? "Optional secondary influences..." : "Type genre and press Enter...";
    };

    renderBox(singlePrimaryGenresBox, singlePrimaryGenreText, formPrimaryGenres, false);
    renderBox(singleSecondaryGenresBox, singleSecondaryGenreText, formSecondaryGenres, true);

    if (singleDescriptorsBox && singleDescriptorText) {
      singleDescriptorsBox.querySelectorAll(".crates-tag-chip").forEach((n) => n.remove());
      formDescriptors.forEach((desc, idx) => {
        const chip = document.createElement("span");
        chip.className = "crates-tag-chip is-secondary";
        chip.innerHTML = `
          <span>${escapeHtml(desc)}</span>
          <button type="button" aria-label="Remove ${escapeHtml(desc)}">&times;</button>
        `;
        chip.querySelector("button").addEventListener("click", () => {
          formDescriptors.splice(idx, 1);
          renderFormGenreChips();
        });
        singleDescriptorsBox.insertBefore(chip, singleDescriptorText);
      });
      singleDescriptorText.placeholder = formDescriptors.length
        ? ""
        : "Add descriptor and press Enter (e.g. atmospheric, nocturnal)...";
    }
    const renderSimpleTagBox = (boxEl, inputEl, list, placeholderText) => {
      if (!boxEl || !inputEl) return;
      boxEl.querySelectorAll(".crates-tag-chip").forEach((n) => n.remove());
      list.forEach((val, idx) => {
        const chip = document.createElement("span");
        chip.className = "crates-tag-chip is-secondary";
        chip.innerHTML = `
          <span>${escapeHtml(val)}</span>
          <button type="button" aria-label="Remove ${escapeHtml(val)}">&times;</button>
        `;
        chip.querySelector("button").addEventListener("click", () => {
          list.splice(idx, 1);
          renderFormGenreChips();
        });
        boxEl.insertBefore(chip, inputEl);
      });
      inputEl.placeholder = list.length ? "" : placeholderText;
    };
    renderSimpleTagBox(singleScenesBox, singleSceneText, formScenes, "e.g. Bloghouse, Madchester...");
    renderSimpleTagBox(singleMovementsBox, singleMovementText, formMovements, "e.g. Afrofuturism, No Wave...");
    renderInlineUnmappedAssigner();
  }

  function renderInlineUnmappedAssigner() {
    if (!inlineUnmappedAssignBox) return;
    const unmapped = Core.findUnmappedGenres([...formPrimaryGenres, ...formSecondaryGenres], genreParentMap);
    if (!unmapped.length) {
      inlineUnmappedAssignBox.style.display = "none";
      inlineUnmappedAssignBox.innerHTML = "";
      return;
    }

    const topCrates = Core.getAllParentCrateIds(genreParentMap);
    const allParentCandidates = [
      ...topCrates.map((p) => ({ name: p, lineage: "Top-Level Crate", isTop: true })),
      ...Array.from(genreParentMap.values())
        .filter((e) => e && e.genre && !topCrates.some((t) => Core.normalizeGenreKey(t) === Core.normalizeGenreKey(e.genre)))
        .map((e) => ({
          name: e.genre,
          lineage: Core.resolveGenreLineage(e.genre, genreParentMap).slice(0, -1).join(" › ") || e.parent_crate,
          isTop: false
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
    ];

    const findSmartSuggestions = (genreName) => {
      const lower = String(genreName || "").toLowerCase();
      const words = lower.split(/[\s/-]+/).filter((w) => w.length >= 3);
      const scored = [];
      for (const cand of allParentCandidates) {
        const cLow = cand.name.toLowerCase();
        if (cLow === lower) continue;
        let score = 0;
        if (lower.includes(cLow)) score += 10 + cLow.length;
        else if (words.some((w) => cLow.includes(w))) score += 4;
        if (score > 0) scored.push({ cand, score });
      }
      scored.sort((a, b) => b.score - a.score || (b.cand.isTop ? 1 : 0) - (a.cand.isTop ? 1 : 0));
      return scored.slice(0, 5).map((x) => x.cand.name);
    };

    inlineUnmappedAssignBox.style.display = "flex";
    inlineUnmappedAssignBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <span><strong>New unmapped ${unmapped.length === 1 ? "genre" : "genres"} detected:</strong> Assign under any top-level crate or parent subgenre.</span>
        <button type="button" class="aero-command-btn crates-mini-btn" id="inlineOpenFullTreeBtn"><i class='bx bx-sitemap'></i> Open Genre Tree</button>
      </div>
      ${unmapped
        .map((g, idx) => {
          const suggestions = findSmartSuggestions(g);
          return `
            <div class="crates-inline-unmapped-row" data-inline-genre="${escapeHtml(g)}" style="flex-direction:column;align-items:stretch;gap:6px;padding-top:4px;border-top:1px dashed rgba(217,119,6,0.28);">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span><strong>${escapeHtml(g)}</strong> →</span>
                ${
                  suggestions.length
                    ? suggestions
                        .map(
                          (p) =>
                            `<button type="button" class="aero-command-btn crates-mini-btn" data-quick-assign-genre="${escapeHtml(g)}" data-quick-assign-parent="${escapeHtml(p)}">${escapeHtml(p)}</button>`
                        )
                        .join("")
                    : ""
                }
              </div>
              <div style="position:relative;display:flex;gap:6px;align-items:center;">
                <input
                  type="text"
                  class="sosa-search-input crates-inline-parent-input"
                  data-inline-idx="${idx}"
                  data-inline-target-genre="${escapeHtml(g)}"
                  placeholder="Type any parent crate or subgenre (e.g. Gospel, Black Gospel, Trap, House)..."
                  autocomplete="off"
                  style="height:30px;font-size:0.78rem;flex:1;"
                >
                <button type="button" class="aero-btn-action primary-save-btn crates-mini-btn" data-inline-commit-idx="${idx}">Map</button>
                <div class="aero-autocomplete-menu crates-genre-dropdown crates-inline-parent-menu" data-inline-menu-idx="${idx}" style="display:none;"></div>
              </div>
            </div>
          `;
        })
        .join("")}
    `;

    inlineUnmappedAssignBox.querySelector("#inlineOpenFullTreeBtn")?.addEventListener("click", () => {
      openGenreHierarchyModal("__ALL__");
    });

    inlineUnmappedAssignBox.querySelectorAll("[data-quick-assign-genre]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const g = btn.getAttribute("data-quick-assign-genre");
        const p = btn.getAttribute("data-quick-assign-parent");
        await saveQuickGenreMapping(g, p);
      });
    });

    inlineUnmappedAssignBox.querySelectorAll(".crates-inline-parent-input").forEach((inputEl) => {
      const idx = inputEl.getAttribute("data-inline-idx");
      const targetGenre = inputEl.getAttribute("data-inline-target-genre");
      const menuEl = inlineUnmappedAssignBox.querySelector(`[data-inline-menu-idx="${idx}"]`);
      const commitBtn = inlineUnmappedAssignBox.querySelector(`[data-inline-commit-idx="${idx}"]`);

      const renderMenu = () => {
        if (!menuEl) return;
        const q = String(inputEl.value || "").trim().toLowerCase();
        const hits = (q
          ? allParentCandidates.filter(
              (c) => c.name.toLowerCase().includes(q) || c.lineage.toLowerCase().includes(q)
            )
          : allParentCandidates
        ).slice(0, 18);

        if (!hits.length) {
          menuEl.style.display = "none";
          return;
        }

        menuEl.innerHTML = hits
          .map(
            (c) => `
              <button type="button" class="crates-ac-item" data-pick-inline-parent="${escapeHtml(c.name)}">
                <span>${escapeHtml(c.name)}</span>
                <span class="crates-ac-parent">${escapeHtml(c.lineage)}</span>
              </button>
            `
          )
          .join("");
        menuEl.style.display = "block";
      };

      const doCommit = async (explicitParent = "") => {
        const raw = String(explicitParent || inputEl.value || "").trim();
        if (!raw) return;
        const exact = allParentCandidates.find(
          (c) => Core.normalizeGenreKey(c.name) === Core.normalizeGenreKey(raw)
        );
        const chosen = exact ? exact.name : raw;
        if (menuEl) menuEl.style.display = "none";
        await saveQuickGenreMapping(targetGenre, chosen);
      };

      inputEl.addEventListener("focus", renderMenu);
      inputEl.addEventListener("input", renderMenu);
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const firstOpt = menuEl && menuEl.style.display !== "none"
            ? menuEl.querySelector("[data-pick-inline-parent]")
            : null;
          doCommit(firstOpt ? firstOpt.getAttribute("data-pick-inline-parent") : inputEl.value);
        } else if (e.key === "Escape" && menuEl) {
          menuEl.style.display = "none";
        }
      });
      inputEl.addEventListener("blur", () => {
        setTimeout(() => {
          if (menuEl) menuEl.style.display = "none";
        }, 160);
      });
      menuEl?.addEventListener("mousedown", (e) => {
        const btn = e.target.closest("[data-pick-inline-parent]");
        if (!btn) return;
        e.preventDefault();
        doCommit(btn.getAttribute("data-pick-inline-parent"));
      });
      commitBtn?.addEventListener("click", () => doCommit(inputEl.value));
    });
  }

  async function saveQuickGenreMapping(genre, parentCrate) {
    const cleanG = String(genre || "").trim();
    const cleanP = String(parentCrate || "").trim();
    if (!cleanG || !cleanP) return;
    let savedToDb = false;
    if (sb && isAdmin && remoteTablesReady) {
      try {
        const { error } = await sb
          .from("genre_parents")
          .upsert([{ genre: cleanG, parent_crate: cleanP }], { onConflict: "genre" });
        if (!error) savedToDb = true;
      } catch (_) {}
    }
    if (!savedToDb && window.SosaGenreHierarchyModal) {
      window.SosaGenreHierarchyModal.saveLocalOverride(cleanG, cleanP);
    }
    genreParentMap.set(Core.normalizeGenreKey(cleanG), {
      genre: cleanG,
      parent_crate: cleanP,
      source: savedToDb ? "db" : "local"
    });
    if (!knownDbGenres.some((x) => Core.normalizeGenreKey(x) === Core.normalizeGenreKey(cleanG))) {
      knownDbGenres.push(cleanG);
    }
    renderFormGenreChips();
    updateUnmappedBadge();
    renderAll();
    showToast(`Mapped "${cleanG}" → ${cleanP}`);
  }

  function wireGenreTagInput(inputEl, dropdownEl, targetList) {
    if (!inputEl || !dropdownEl) return;
    let acIndex = -1;

    const commitTag = (val) => {
      const clean = String(val || "").trim();
      if (!clean) return;
      const key = Core.normalizeGenreKey(clean);
      if (!targetList.some((x) => Core.normalizeGenreKey(x) === key)) {
        targetList.push(clean);
      }
      inputEl.value = "";
      dropdownEl.style.display = "none";
      acIndex = -1;
      renderFormGenreChips();
    };

    const renderSuggestions = () => {
      const q = String(inputEl.value || "").trim().toLowerCase();
      if (!q) {
        dropdownEl.style.display = "none";
        return;
      }
      const matches = knownDbGenres
        .filter((g) => g.toLowerCase().includes(q) && !targetList.some((x) => Core.normalizeGenreKey(x) === Core.normalizeGenreKey(g)))
        .slice(0, 14);

      if (!matches.length) {
        dropdownEl.style.display = "none";
        return;
      }
      acIndex = 0;
      dropdownEl.innerHTML = matches
        .map((g, idx) => {
          const parent = Core.getParentCrateForGenre(g, genreParentMap) || "Unmapped";
          return `
            <button type="button" class="crates-ac-item${idx === 0 ? " is-active" : ""}" data-ac-val="${escapeHtml(g)}">
              <span>${escapeHtml(g)}</span>
              <span class="crates-ac-parent">${escapeHtml(parent)}</span>
            </button>
          `;
        })
        .join("");
      dropdownEl.style.display = "block";
    };

    inputEl.addEventListener("input", renderSuggestions);
    inputEl.addEventListener("focus", renderSuggestions);
    inputEl.addEventListener("keydown", (e) => {
      const items = Array.from(dropdownEl.querySelectorAll(".crates-ac-item"));
      if (e.key === "ArrowDown" && items.length) {
        e.preventDefault();
        acIndex = (acIndex + 1) % items.length;
        items.forEach((el, i) => el.classList.toggle("is-active", i === acIndex));
      } else if (e.key === "ArrowUp" && items.length) {
        e.preventDefault();
        acIndex = (acIndex - 1 + items.length) % items.length;
        items.forEach((el, i) => el.classList.toggle("is-active", i === acIndex));
      } else if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        if (dropdownEl.style.display !== "none" && items[acIndex]) {
          commitTag(items[acIndex].getAttribute("data-ac-val"));
        } else {
          commitTag(inputEl.value.replace(/,$/, ""));
        }
      } else if (e.key === "Backspace" && !inputEl.value && targetList.length) {
        targetList.pop();
        renderFormGenreChips();
      } else if (e.key === "Escape") {
        dropdownEl.style.display = "none";
      }
    });

    dropdownEl.addEventListener("mousedown", (e) => {
      const btn = e.target.closest("[data-ac-val]");
      if (!btn) return;
      e.preventDefault();
      commitTag(btn.getAttribute("data-ac-val"));
    });

    inputEl.addEventListener("blur", () => {
      setTimeout(() => {
        dropdownEl.style.display = "none";
      }, 150);
    });
  }

  wireGenreTagInput(singlePrimaryGenreText, singlePrimaryGenresDropdown, formPrimaryGenres);
  wireGenreTagInput(singleSecondaryGenreText, singleSecondaryGenresDropdown, formSecondaryGenres);

  // Wire Descriptor Tag Box (matching SosaSpins modal)
    const bindSimpleTagInput = (inputEl, list) => {
      if (!inputEl) return;
      const commitVal = (raw) => {
        const parts = String(raw || "").split(",").map((s) => s.trim()).filter(Boolean);
        let added = false;
        for (const p of parts) {
          const k = Core.normalizeGenreKey(p);
          if (!list.some((x) => Core.normalizeGenreKey(x) === k)) {
            list.push(p);
            added = true;
          }
        }
        inputEl.value = "";
        if (added) renderFormGenreChips();
      };
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === ",") {
          e.preventDefault();
          if (inputEl.value.trim()) commitVal(inputEl.value);
        } else if (e.key === "Backspace" && !inputEl.value && list.length) {
          list.pop();
          renderFormGenreChips();
        }
      });
      inputEl.addEventListener("blur", () => {
        if (inputEl.value.trim()) commitVal(inputEl.value);
      });
    };
    bindSimpleTagInput(singleSceneText, formScenes);
    bindSimpleTagInput(singleMovementText, formMovements);

    if (singleDescriptorText && singleDescriptorsDropdown) {
    let descAcIndex = -1;
    const commitDescriptors = (raw) => {
      const parts = String(raw || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const p of parts) {
        const k = Core.normalizeGenreKey(p);
        if (!formDescriptors.some((x) => Core.normalizeGenreKey(x) === k)) {
          formDescriptors.push(p);
        }
      }
      singleDescriptorText.value = "";
      singleDescriptorsDropdown.style.display = "none";
      descAcIndex = -1;
      renderFormGenreChips();
    };

    const renderDescSuggestions = () => {
      const q = String(singleDescriptorText.value || "").trim().toLowerCase();
      if (!q) {
        singleDescriptorsDropdown.style.display = "none";
        return;
      }
      const matches = knownDbDescriptors
        .filter((d) => d.toLowerCase().includes(q) && !formDescriptors.some((x) => Core.normalizeGenreKey(x) === Core.normalizeGenreKey(d)))
        .slice(0, 14);
      if (!matches.length) {
        singleDescriptorsDropdown.style.display = "none";
        return;
      }
      descAcIndex = -1;
      singleDescriptorsDropdown.innerHTML = matches
        .map(
          (d) => `
            <button type="button" class="crates-ac-item" data-desc-ac-val="${escapeHtml(d)}">
              <span>${escapeHtml(d)}</span>
              <span class="crates-ac-parent">Descriptor</span>
            </button>
          `
        )
        .join("");
      singleDescriptorsDropdown.style.display = "block";
    };

    singleDescriptorText.addEventListener("input", renderDescSuggestions);
    singleDescriptorText.addEventListener("focus", renderDescSuggestions);
    singleDescriptorText.addEventListener("keydown", (e) => {
      const items = singleDescriptorsDropdown.querySelectorAll(".crates-ac-item");
      if (e.key === "ArrowDown" && items.length) {
        e.preventDefault();
        descAcIndex = (descAcIndex + 1) % items.length;
        items.forEach((it, idx) => it.classList.toggle("is-highlighted", idx === descAcIndex));
      } else if (e.key === "ArrowUp" && items.length) {
        e.preventDefault();
        descAcIndex = (descAcIndex - 1 + items.length) % items.length;
        items.forEach((it, idx) => it.classList.toggle("is-highlighted", idx === descAcIndex));
      } else if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        if (descAcIndex >= 0 && items[descAcIndex]) {
          commitDescriptors(items[descAcIndex].getAttribute("data-desc-ac-val"));
        } else if (singleDescriptorText.value.trim()) {
          commitDescriptors(singleDescriptorText.value);
        }
      } else if (e.key === "Backspace" && !singleDescriptorText.value && formDescriptors.length) {
        formDescriptors.pop();
        renderFormGenreChips();
      } else if (e.key === "Escape") {
        singleDescriptorsDropdown.style.display = "none";
      }
    });
    singleDescriptorsDropdown.addEventListener("mousedown", (e) => {
      const btn = e.target.closest("[data-desc-ac-val]");
      if (!btn) return;
      e.preventDefault();
      commitDescriptors(btn.getAttribute("data-desc-ac-val"));
    });
    singleDescriptorText.addEventListener("blur", () => {
      setTimeout(() => {
        singleDescriptorsDropdown.style.display = "none";
      }, 150);
    });
  }

  // Lazy-load logged spins for Quick-Pick (prefers type === "Single")
  async function ensureAdminSpinsPool() {
    if (Array.isArray(adminSpinsPool)) return adminSpinsPool;
    if (window.SosaDataCache) {
      const cached = await window.SosaDataCache.getTable("spins", { minTier: "full" });
      if (Array.isArray(cached) && cached.length) {
        adminSpinsPool = cached;
        return adminSpinsPool;
      }
    }
    if (!sb) {
      adminSpinsPool = [];
      return adminSpinsPool;
    }
    try {
      const { data } = await sb
        .from("spins")
        .select("id,artist,title,year,cover_url,runtime,genres,secondary_genres,type,rating,fav_tracks")
        .order("id", { ascending: false })
        .limit(800);
      adminSpinsPool = Array.isArray(data) ? data : [];
      adminSpinsPool.forEach((sp) => {
        if (sp && sp.id !== undefined && sp.id !== null) {
          spinTypeById.set(String(sp.id), String(sp.type || ""));
          if (sp.rating !== null && sp.rating !== undefined && sp.rating !== "") {
            const rn = Number(sp.rating);
            if (Number.isFinite(rn) && rn > 0) spinRatingById.set(String(sp.id), rn);
          }
        }
      });
    } catch (_) {
      adminSpinsPool = [];
    }
    return adminSpinsPool;
  }

  function renderQuickPickResults(query) {
    if (!singleQuickPickDropdown) return;
    const pool = Array.isArray(adminSpinsPool) ? adminSpinsPool : [];
    const q = String(query || "").trim().toLowerCase();
    const matches = pool
      .filter((sp) => {
        if (!q) return String(sp.type || "").toLowerCase() === "single";
        return `${sp.artist || ""} ${sp.title || ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aIsS = String(a.type || "").toLowerCase() === "single" ? 0 : 1;
        const bIsS = String(b.type || "").toLowerCase() === "single" ? 0 : 1;
        return aIsS - bIsS;
      })
      .slice(0, 12);

    if (!matches.length) {
      singleQuickPickDropdown.style.display = "none";
      return;
    }

    singleQuickPickDropdown.innerHTML = matches
      .map(
        (sp) => `
          <button type="button" class="crates-ac-item" data-qp-id="${escapeHtml(sp.id)}">
            <span><strong>${escapeHtml(sp.artist)}</strong> — ${escapeHtml(sp.title)} ${sp.year ? `(${escapeHtml(sp.year)})` : ""}</span>
            <span class="crates-ac-parent">${escapeHtml(sp.type || "Spin")}</span>
          </button>
        `
      )
      .join("");
    singleQuickPickDropdown.style.display = "block";
  }

  if (singleQuickPickInput && singleQuickPickDropdown) {
    singleQuickPickInput.addEventListener("focus", async () => {
      await ensureAdminSpinsPool();
      renderQuickPickResults(singleQuickPickInput.value);
    });
    singleQuickPickInput.addEventListener("input", async () => {
      await ensureAdminSpinsPool();
      renderQuickPickResults(singleQuickPickInput.value);
    });
    singleQuickPickDropdown.addEventListener("mousedown", (e) => {
      const btn = e.target.closest("[data-qp-id]");
      if (!btn) return;
      e.preventDefault();
      const hit = (adminSpinsPool || []).find((s) => String(s.id) === btn.getAttribute("data-qp-id"));
      if (!hit) return;
      singleSpinId.value = String(hit.id);
      singleArtistInput.value = hit.artist || "";
      singleTitleInput.value = hit.title || "";
      singleYearInput.value = hit.year || "";
      singleRuntimeInput.value = hit.runtime || "";
      const normCover = normalizeCoverUrl(hit.cover_url || "");
      singleCoverUrlInput.value = normCover;
      if (singlePreviewImg) singlePreviewImg.src = normCover || FALLBACK_PLACEHOLDER;

      // Extract audio URL from fav_tracks if present ("Title | https://...")
      const favs = Core.toStringArray(hit.fav_tracks);
      for (const line of favs) {
        const parts = line.split("|").map((p) => p.trim());
        if (parts[1] && /^https?:\/\//i.test(parts[1])) {
          singleAudioUrlInput.value = parts[1];
          break;
        }
      }

      formPrimaryGenres.length = 0;
      formPrimaryGenres.push(...Core.toStringArray(hit.genres));
      formSecondaryGenres.length = 0;
      formSecondaryGenres.push(...Core.toStringArray(hit.secondary_genres));
      renderFormGenreChips();

      singleQuickPickInput.value = "";
      singleQuickPickDropdown.style.display = "none";
      syncLinkedSpinBadge();
      setSingleFormStatus(`Prefilled & linked to SosaSpins (${hit.type || "Spin"}).`, true);
    });
    singleQuickPickInput.addEventListener("blur", () => {
      setTimeout(() => {
        singleQuickPickDropdown.style.display = "none";
      }, 150);
    });
  }

  function syncLinkedSpinBadge() {
    if (!singleLinkedSpinBadge || !singleSpinId) return;
    const rawId = String(singleSpinId.value || "").trim();
    if (!rawId) {
      singleLinkedSpinBadge.style.display = "none";
      return;
    }
    const hit = Array.isArray(adminSpinsPool)
      ? adminSpinsPool.find((s) => String(s.id) === rawId)
      : null;
    if (singleLinkedSpinText) {
      singleLinkedSpinText.textContent = hit
        ? `${hit.artist} — ${hit.title}${hit.year ? ` (${hit.year})` : ""}`
        : `Linked Spin #${rawId}`;
    }
    if (singleLinkedSpinViewLink) {
      singleLinkedSpinViewLink.href = `/sosaspins?highlight=${encodeURIComponent(rawId)}`;
    }
    singleLinkedSpinBadge.style.display = "flex";
  }

  function renderLinkSpinResults(query) {
    if (!singleLinkSpinDropdown) return;
    const pool = Array.isArray(adminSpinsPool) ? adminSpinsPool : [];
    const q = String(query || "").trim().toLowerCase();
    const matches = pool
      .filter((sp) => {
        if (!q) return true;
        return `${sp.artist || ""} ${sp.title || ""} ${sp.year || ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aIsS = String(a.type || "").toLowerCase() === "single" ? 0 : 1;
        const bIsS = String(b.type || "").toLowerCase() === "single" ? 0 : 1;
        return aIsS - bIsS;
      })
      .slice(0, 12);

    if (!matches.length) {
      singleLinkSpinDropdown.style.display = "none";
      return;
    }

    singleLinkSpinDropdown.innerHTML = matches
      .map(
        (sp) => `
          <button type="button" class="crates-ac-item" data-link-spin-id="${escapeHtml(sp.id)}">
            <span><strong>${escapeHtml(sp.artist)}</strong> — ${escapeHtml(sp.title)} ${sp.year ? `(${escapeHtml(sp.year)})` : ""}</span>
            <span class="crates-ac-parent">${escapeHtml(sp.type || "Spin")}</span>
          </button>
        `
      )
      .join("");
    singleLinkSpinDropdown.style.display = "block";
  }

  if (singleLinkSpinInput && singleLinkSpinDropdown) {
    singleLinkSpinInput.addEventListener("focus", async () => {
      await ensureAdminSpinsPool();
      renderLinkSpinResults(singleLinkSpinInput.value);
    });
    singleLinkSpinInput.addEventListener("input", async () => {
      await ensureAdminSpinsPool();
      renderLinkSpinResults(singleLinkSpinInput.value);
    });
    singleLinkSpinDropdown.addEventListener("mousedown", (e) => {
      const btn = e.target.closest("[data-link-spin-id]");
      if (!btn) return;
      e.preventDefault();
      const id = btn.getAttribute("data-link-spin-id") || "";
      singleSpinId.value = id;
      singleLinkSpinInput.value = "";
      singleLinkSpinDropdown.style.display = "none";
      syncLinkedSpinBadge();
      setSingleFormStatus("Linked to SosaSpins record — click Save to Crate to apply.", true);
    });
    singleLinkSpinInput.addEventListener("blur", () => {
      setTimeout(() => {
        singleLinkSpinDropdown.style.display = "none";
      }, 150);
    });
  }

  unlinkSpinBtn?.addEventListener("click", () => {
    if (singleSpinId) singleSpinId.value = "";
    syncLinkedSpinBadge();
  });

  // Paste RYM Userscript JSON (supports both v2.1 Copy 7" and standard Copy Release)
  singlePasteRymBtn?.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = JSON.parse(text);
      const mapped = Core.parseRymSinglePayload(parsed);
      if (!mapped) throw new Error("Invalid JSON payload");

      if (mapped.artist) singleArtistInput.value = mapped.artist;
      if (mapped.title) singleTitleInput.value = mapped.title;
      singleBSideTitleInput.value = mapped.b_side_title || "";
      if (mapped.release_year) singleYearInput.value = String(mapped.release_year);
      if (mapped.runtime) singleRuntimeInput.value = mapped.runtime;
      if (mapped.album_title) singleAlbumInput.value = mapped.album_title;
      if (mapped.cover_url) {
        singleCoverUrlInput.value = mapped.cover_url;
        if (singlePreviewImg) singlePreviewImg.src = mapped.cover_url;
      }
      if (mapped.audio_url) singleAudioUrlInput.value = mapped.audio_url;
      if (mapped.b_side_audio_url) singleBSideAudioUrlInput.value = mapped.b_side_audio_url;
      if (mapped.descriptors && mapped.descriptors.length) {
        formDescriptors.length = 0;
        formDescriptors.push(...mapped.descriptors);
      }
      if (Array.isArray(mapped.scenes) && mapped.scenes.length) {
        formScenes.length = 0;
        formScenes.push(...mapped.scenes);
      }
      if (Array.isArray(mapped.movements) && mapped.movements.length) {
        formMovements.length = 0;
        formMovements.push(...mapped.movements);
      }
      if (mapped.rym_rating !== null && mapped.rym_rating !== undefined && singleRymRatingInput) {
        singleRymRatingInput.value = String(mapped.rym_rating);
      }

      if (mapped.genres.length) {
        formPrimaryGenres.length = 0;
        formPrimaryGenres.push(...mapped.genres);
      }
      if (mapped.secondary_genres.length) {
        formSecondaryGenres.length = 0;
        formSecondaryGenres.push(...mapped.secondary_genres);
      }
      renderFormGenreChips();

      const linksGot = (mapped.audio_url ? 1 : 0) + (mapped.b_side_audio_url ? 1 : 0);
      const summary = [
        mapped.b_side_title ? `A/B sides imported` : `Side A imported`,
        linksGot > 0 ? `${linksGot} audio link${linksGot === 1 ? "" : "s"}` : "no audio links on RYM page",
        mapped.rym_rating ? `★ ${Number(mapped.rym_rating).toFixed(2)}` : ""
      ].filter(Boolean).join(" · ");
      setSingleFormStatus(`Imported from RYM (${summary}).`, true);
    } catch (err) {
      setSingleFormStatus('Could not parse RYM JSON from clipboard. Click "Copy 7\"" (Alt+7) or "Copy Release" (Alt+S) on RYM first.');
    }
  });

  // Sync cover URL input -> preview image
  singleCoverUrlInput?.addEventListener("input", () => {
    const val = String(singleCoverUrlInput.value || "").trim();
    if (singlePreviewImg) singlePreviewImg.src = val || FALLBACK_PLACEHOLDER;
  });

  // Upload Cover File Directly to R2
  singleUploadCoverBtn?.addEventListener("click", () => {
    if (!isAdmin) return;
    singleCoverFileInput && singleCoverFileInput.click();
  });

  singleCoverFileInput?.addEventListener("change", async () => {
    const file = singleCoverFileInput.files && singleCoverFileInput.files[0];
    singleCoverFileInput.value = "";
    if (!file) return;
    setSingleFormStatus("Uploading cover & 360px WebP thumb to R2...", true);
    try {
      const token = await getAdminAccessToken();
      const artistSlug = String(singleArtistInput.value || "single")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 28);
      const ext = typeof Shared.getImageExtFromMime === "function" ? Shared.getImageExtFromMime(file.type, file.name) : "jpg";
      const url = await Shared.r2UploadBlob({
        endpoint: R2_UPLOAD_ENDPOINT,
        token,
        blobOrFile: file,
        folder: "covers",
        filename: `crate_${artistSlug}_${Date.now()}.${ext}`
      });
      singleCoverUrlInput.value = url;
      if (singlePreviewImg) singlePreviewImg.src = url;
      setSingleFormStatus("Uploaded to assets.sosaspeaks.org!", true);
    } catch (err) {
      setSingleFormStatus("R2 upload failed: " + (err.message || "Unknown error"));
    }
  });

  // Status Picker + Label Swatches in Form
  singleStatusPicker?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-value]");
    if (!btn) return;
    formStatusValue = btn.getAttribute("data-value") || "unplayed";
    singleStatusPicker.querySelectorAll(".crates-status-opt").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
  });

  singleLabelSwatches?.addEventListener("click", (e) => {
    const btn = e.target.closest(".crates-swatch-btn");
    if (!btn) return;
    formLabelColor = btn.getAttribute("data-color") || "";
    singleLabelSwatches.querySelectorAll(".crates-swatch-btn").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
  });

  singleCustomLabelColor?.addEventListener("input", () => {
    formLabelColor = singleCustomLabelColor.value;
    singleLabelSwatches?.querySelectorAll(".crates-swatch-btn").forEach((b) => b.classList.remove("is-active"));
  });

  function openSingleFormModal(existing = null, opts = {}) {
    if (!singleFormModal || !isAdmin) return;
    setSingleFormStatus("");
    spinOnSave = false;
    const isEdit = !!existing;
    if (singleFormModalTitleText) {
      singleFormModalTitleText.querySelector("span").textContent = isEdit
        ? `Edit 7" Single — ${existing.title}`
        : 'Add 7" Single';
    }

    singleEditId.value = isEdit ? String(existing.id) : "";
    singleSpinId.value = isEdit && existing.spin_id ? String(existing.spin_id) : "";
    singlePromotedBacklogId.value = isEdit && existing.promoted_backlog_id ? String(existing.promoted_backlog_id) : "";
    singleQuickPickInput.value = "";
    singleArtistInput.value = isEdit ? existing.artist || "" : "";
    singleTitleInput.value = isEdit ? existing.title || "" : "";
    singleYearInput.value = isEdit && existing.release_year ? String(existing.release_year) : "";
    singleRuntimeInput.value = isEdit ? existing.runtime || "" : "";
    singleAlbumInput.value = isEdit ? existing.album_title || "" : "";
    const normCover = isEdit ? normalizeCoverUrl(existing.cover_url || "") : "";
    singleCoverUrlInput.value = normCover;
    if (singlePreviewImg) singlePreviewImg.src = normCover || FALLBACK_PLACEHOLDER;
    singleAudioUrlInput.value = isEdit ? existing.audio_url || "" : "";
    singleBSideTitleInput.value = isEdit ? existing.b_side_title || "" : "";
    singleBSideAudioUrlInput.value = isEdit ? existing.b_side_audio_url || "" : "";
    if (singleDescriptorText) singleDescriptorText.value = "";
    if (singleSceneText) singleSceneText.value = "";
    if (singleMovementText) singleMovementText.value = "";
    if (singleRymRatingInput) {
      singleRymRatingInput.value =
        isEdit && existing.rym_rating !== null && existing.rym_rating !== undefined && Number(existing.rym_rating) > 0
          ? String(existing.rym_rating)
          : "";
    }
    singleNotesInput.value = isEdit ? existing.notes || "" : "";

    formPrimaryGenres.length = 0;
    if (isEdit) formPrimaryGenres.push(...Core.toStringArray(existing.genres));
    else if (viewMode === "crate" && activeCrateId && activeCrateId !== "Unfiled") {
      // Conveniently pre-seed active subgenre if currently filtered inside a crate
      if (activeSubgenre) formPrimaryGenres.push(activeSubgenre);
    }

    formSecondaryGenres.length = 0;
    if (isEdit) formSecondaryGenres.push(...Core.toStringArray(existing.secondary_genres));

    formDescriptors.length = 0;
    if (isEdit) formDescriptors.push(...Core.toStringArray(existing.descriptors));
    formScenes.length = 0;
    if (isEdit) formScenes.push(...Core.toStringArray(existing.scenes));
    formMovements.length = 0;
    if (isEdit) formMovements.push(...Core.toStringArray(existing.movements));
    renderFormGenreChips();

    formStatusValue = isEdit ? Core.normalizeTriageStatus(existing.status) : "unplayed";
    singleStatusPicker?.querySelectorAll(".crates-status-opt").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-value") === formStatusValue);
    });

    formLabelColor = isEdit ? existing.label_color || "" : "";
    let matchedSwatch = false;
    singleLabelSwatches?.querySelectorAll(".crates-swatch-btn").forEach((b) => {
      const match = (b.getAttribute("data-color") || "") === formLabelColor;
      if (match) matchedSwatch = true;
      b.classList.toggle("is-active", match);
    });
    if (formLabelColor && !matchedSwatch && singleCustomLabelColor) {
      singleCustomLabelColor.value = formLabelColor;
    }

    if (singleLinkSpinInput) singleLinkSpinInput.value = "";
    syncLinkedSpinBadge();
    if (isEdit && existing.spin_id && !Array.isArray(adminSpinsPool)) {
      ensureAdminSpinsPool().then(() => syncLinkedSpinBadge());
    }

    if (deleteSingleBtn) deleteSingleBtn.style.display = isEdit ? "inline-flex" : "none";
    if (saveAndSpinSingleBtn) saveAndSpinSingleBtn.style.display = isEdit ? "none" : "inline-flex";
    singleFormModal.style.display = "flex";
    syncModalBodyClass();
    setTimeout(() => {
      if (opts && opts.focusLinkSpin && singleLinkSpinInput) {
        singleLinkSpinInput.focus();
      } else if (singleArtistInput) {
        singleArtistInput.focus();
      }
    }, 50);
  }

  saveAndSpinSingleBtn?.addEventListener("click", () => {
    spinOnSave = true;
    if (singleForm && typeof singleForm.requestSubmit === "function") {
      singleForm.requestSubmit(saveSingleBtn);
    } else if (singleForm) {
      singleForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    }
  });

  function closeSingleFormModal() {
    if (singleFormModal) singleFormModal.style.display = "none";
    syncModalBodyClass();
  }

  closeSingleFormModalBtn?.addEventListener("click", closeSingleFormModal);
  cancelSingleFormBtn?.addEventListener("click", closeSingleFormModal);
  singleFormModal?.addEventListener("click", (e) => {
    if (e.target === singleFormModal) closeSingleFormModal();
  });

  // Save Single (Auto-Mirrors external cover URLs to R2!)
  singleForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin || isSavingSingle) return;

    // Commit any un-entered text inside genre boxes
    if (singlePrimaryGenreText && singlePrimaryGenreText.value.trim()) {
      const extra = singlePrimaryGenreText.value.trim();
      if (!formPrimaryGenres.some((g) => Core.normalizeGenreKey(g) === Core.normalizeGenreKey(extra))) {
        formPrimaryGenres.push(extra);
      }
      singlePrimaryGenreText.value = "";
    }
    if (singleSecondaryGenreText && singleSecondaryGenreText.value.trim()) {
      const extra = singleSecondaryGenreText.value.trim();
      if (!formSecondaryGenres.some((g) => Core.normalizeGenreKey(g) === Core.normalizeGenreKey(extra))) {
        formSecondaryGenres.push(extra);
      }
      singleSecondaryGenreText.value = "";
    }
    if (singleDescriptorText && singleDescriptorText.value.trim()) {
      const extras = singleDescriptorText.value.split(",").map((s) => s.trim()).filter(Boolean);
      for (const extra of extras) {
        if (!formDescriptors.some((d) => Core.normalizeGenreKey(d) === Core.normalizeGenreKey(extra))) {
          formDescriptors.push(extra);
        }
      }
      singleDescriptorText.value = "";
    }
    const flushSimpleTagInput = (inputEl, list) => {
      if (inputEl && inputEl.value.trim()) {
        const extras = inputEl.value.split(",").map((s) => s.trim()).filter(Boolean);
        for (const extra of extras) {
          if (!list.some((d) => Core.normalizeGenreKey(d) === Core.normalizeGenreKey(extra))) {
            list.push(extra);
          }
        }
        inputEl.value = "";
      }
    };
    flushSimpleTagInput(singleSceneText, formScenes);
    flushSimpleTagInput(singleMovementText, formMovements);

    const artist = String(singleArtistInput.value || "").trim();
    const title = String(singleTitleInput.value || "").trim();
    if (!artist || !title) {
      setSingleFormStatus("Artist and A-Side Title are required.");
      return;
    }

    isSavingSingle = true;
    if (saveSingleBtn) {
      saveSingleBtn.disabled = true;
      saveSingleBtn.textContent = "Saving...";
    }

    try {
      let coverUrl = normalizeCoverUrl(singleCoverUrlInput.value || "");
      // Auto-mirror external cover URL to Cloudflare R2
      if (coverUrl && /^https?:\/\//i.test(coverUrl) && !isHostedAssetUrl(coverUrl) && typeof Shared.r2MirrorUrl === "function") {
        setSingleFormStatus("Mirroring cover art to R2 CDN (assets.sosaspeaks.org)...", true);
        try {
          const token = await getAdminAccessToken();
          if (token) {
            const slug = `${artist}_${title}`.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 42);
            const ext = typeof Shared.getImageExtFromMime === "function" ? Shared.getImageExtFromMime("", coverUrl) : "jpg";
            coverUrl = await Shared.r2MirrorUrl({
              endpoint: R2_UPLOAD_ENDPOINT,
              token,
              sourceUrl: coverUrl,
              folder: "covers",
              filename: `crate_${slug}_${Date.now()}.${ext}`
            });
          }
        } catch (mirrorErr) {
          console.warn("R2 mirror fallback:", mirrorErr);
        }
      }

      const yearRaw = String(singleYearInput.value || "").trim();
      const releaseYear = yearRaw && Number.isFinite(Number(yearRaw)) ? parseInt(yearRaw, 10) : null;
      const editId = String(singleEditId.value || "").trim();

      const descriptorsArr = formDescriptors.slice();
      const ratingRaw = singleRymRatingInput ? String(singleRymRatingInput.value || "").trim() : "";
      const rymRating =
        ratingRaw && Number.isFinite(Number(ratingRaw))
          ? Math.max(0, Math.min(5, Math.round(Number(ratingRaw) * 100) / 100))
          : null;

      const payload = {
        artist,
        title,
        b_side_title: String(singleBSideTitleInput.value || "").trim() || null,
        b_side_audio_url: sanitizeHttpUrl(singleBSideAudioUrlInput.value) || null,
        album_title: String(singleAlbumInput.value || "").trim() || null,
        release_year: releaseYear,
        runtime: String(singleRuntimeInput.value || "").trim() || null,
        cover_url: coverUrl || null,
        audio_url: sanitizeHttpUrl(singleAudioUrlInput.value) || null,
        genres: formPrimaryGenres.slice(),
        secondary_genres: formSecondaryGenres.slice(),
        descriptors: descriptorsArr,
        scenes: formScenes.slice(),
        movements: formMovements.slice(),
        rym_rating: rymRating,
        status: Core.normalizeTriageStatus(formStatusValue),
        label_color: formLabelColor || null,
        notes: String(singleNotesInput.value || "").trim() || null,
        spin_id: singleSpinId.value ? Number(singleSpinId.value) : null,
        promoted_backlog_id: singlePromotedBacklogId.value ? Number(singlePromotedBacklogId.value) : null
      };

      if (payload.status !== "unplayed") {
        payload.triaged_at = new Date().toISOString();
      }

      let savedRow = null;
      if (remoteTablesReady && sb && !editId.startsWith("demo-")) {
        const writeRemote = async (body) =>
          editId
            ? sb.from("crate_singles").update(body).eq("id", editId).select().single()
            : sb.from("crate_singles").insert([body]).select().single();

        let res = await writeRemote(payload);
        if (res.error && /descriptors|rym_rating|column/i.test(String(res.error.message || ""))) {
          const fallbackPayload = { ...payload };
          delete fallbackPayload.descriptors;
          delete fallbackPayload.rym_rating;
          res = await writeRemote(fallbackPayload);
          if (!res.error) {
            showToast("Saved! Run sql/024_crates_descriptors_rating.sql to persist descriptors & avg rating.");
          }
        }
        if (res.error) throw res.error;
        savedRow = res.data;
      } else {
        // Local pre-migration fallback
        if (editId) {
          const idx = allSingles.findIndex((s) => String(s.id) === editId);
          if (idx >= 0) {
            savedRow = { ...allSingles[idx], ...payload };
            allSingles[idx] = savedRow;
          }
        } else {
          savedRow = { ...payload, id: `local-${Date.now()}`, queued_at: new Date().toISOString() };
          allSingles.unshift(savedRow);
        }
        writeLocalSingles(allSingles);
      }

      if (remoteTablesReady && savedRow) {
        savedRow.cover_url = normalizeCoverUrl(savedRow.cover_url);
        savedRow.genres = Core.toStringArray(savedRow.genres);
        savedRow.secondary_genres = Core.toStringArray(savedRow.secondary_genres);
        if (editId) {
          const idx = allSingles.findIndex((s) => String(s.id) === String(editId));
          if (idx >= 0) allSingles[idx] = savedRow;
          else allSingles.unshift(savedRow);
        } else {
          allSingles.unshift(savedRow);
        }
      }

      // Add any newly entered genres into local known pool
      for (const g of [...payload.genres, ...payload.secondary_genres]) {
        if (!knownDbGenres.some((x) => Core.normalizeGenreKey(x) === Core.normalizeGenreKey(g))) {
          knownDbGenres.push(g);
        }
      }

      if (savedRow && (spinOnSave || (editId && String(selectedSingleId) === String(editId)))) {
        selectedSingleId = savedRow.id;
        selectedSide = "A";
        selectedFromJukebox = false;
      }

      const wasSpinOnSave = spinOnSave;
      spinOnSave = false;
      closeSingleFormModal();
      updateUnmappedBadge();
      renderAll();
      showToast(
        editId
          ? `Updated "${title}".`
          : wasSpinOnSave
          ? `Added "${title}" & loaded onto turntable!`
          : `Added 7" single "${title}" to crate!`
      );
    } catch (err) {
      spinOnSave = false;
      setSingleFormStatus("Save failed: " + (err.message || "Unknown error"));
    } finally {
      isSavingSingle = false;
      if (saveSingleBtn) {
        saveSingleBtn.disabled = false;
        saveSingleBtn.textContent = "Save to Crate";
      }
    }
  });

  // Delete Single
  deleteSingleBtn?.addEventListener("click", async () => {
    const id = String(singleEditId.value || "").trim();
    if (!id || !isAdmin) return;
    if (!confirm('Remove this 7" single from your crates?')) return;
    try {
      if (remoteTablesReady && sb && !id.startsWith("demo-") && !id.startsWith("local-")) {
        const { error } = await sb.from("crate_singles").delete().eq("id", id);
        if (error) throw error;
      }
      allSingles = allSingles.filter((s) => String(s.id) !== id);
      if (!remoteTablesReady) writeLocalSingles(allSingles);
      if (String(selectedSingleId) === id) selectedSingleId = null;
      closeSingleFormModal();
      renderAll();
      showToast('Removed 7" single.');
    } catch (err) {
      setSingleFormStatus("Delete failed: " + (err.message || "Unknown error"));
    }
  });

  // ============================================================
  // PROMOTE TO LP MODAL -> INSERT INTO challenge_backlog
  // ============================================================
  async function loadBacklogMonths() {
    if (Array.isArray(backlogMonthsCache)) return backlogMonthsCache;
    let rows = [];
    if (window.SosaDataCache) {
      const cached = await window.SosaDataCache.getTable("challenge_backlog", { minTier: "lite" });
      if (Array.isArray(cached) && cached.length) rows = cached;
    }
    if (!rows.length && sb) {
      try {
        const { data } = await sb.from("challenge_backlog").select("month,year,position").limit(1000);
        if (Array.isArray(data)) rows = data;
      } catch (_) {}
    }

    const bucketMap = new Map();
    for (const r of rows) {
      const m = String(r.month || "").trim().toLowerCase();
      const y = Number(r.year) || new Date().getFullYear();
      if (!m) continue;
      const key = `${m}::${y}`;
      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          month: m,
          year: y,
          label: Core.formatBacklogMonthLabel(m, y),
          count: 0,
          maxPos: -1
        });
      }
      const b = bucketMap.get(key);
      b.count += 1;
      if (Number.isFinite(Number(r.position)) && Number(r.position) > b.maxPos) {
        b.maxPos = Number(r.position);
      }
    }

    // Ensure at least the next 3 calendar months & Recalibrate are available
    const now = new Date();
    const MONTH_NAMES = [
      "january", "february", "march", "april", "may", "june",
      "july", "august", "september", "october", "november", "december"
    ];
    for (let offset = 0; offset < 4; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const m = MONTH_NAMES[d.getMonth()];
      const y = d.getFullYear();
      const hasAny = Array.from(bucketMap.values()).some((b) => b.month.startsWith(m) && b.year === y);
      if (!hasAny) {
        bucketMap.set(`${m}::${y}`, {
          month: m,
          year: y,
          label: Core.formatBacklogMonthLabel(m, y),
          count: 0,
          maxPos: -1
        });
      }
    }

    backlogMonthsCache = Array.from(bucketMap.values()).sort(
      (a, b) => Core.getMonthSortKey(a.month, a.year) - Core.getMonthSortKey(b.month, b.year)
    );
    return backlogMonthsCache;
  }

  function renderPromoteMonthMenu(months) {
    if (!promoteMonthPickerMenu) return;
    promoteMonthPickerMenu.innerHTML = months
      .map(
        (m, idx) => `
          <button type="button" class="aero-menu-item${m.month === promoteTargetMonth.month && m.year === promoteTargetMonth.year ? " is-selected" : ""}" data-pm-idx="${idx}" role="option">
            <span>${escapeHtml(m.label)}</span>
            <span class="crates-ac-parent">${m.count}</span>
          </button>
        `
      )
      .join("");
  }

  async function openPromoteLpModal(single) {
    if (!promoteLpModal || !single || !isAdmin) return;
    if (promoteStatusMsg) promoteStatusMsg.style.display = "none";
    promoteSingleId.value = String(single.id);
    promoteArtistInput.value = single.artist || "";
    promoteAlbumTitleInput.value = single.album_title || single.title || "";
    promoteYearInput.value = single.release_year || "";
    const normCover = normalizeCoverUrl(single.cover_url || "");
    promoteCoverUrlInput.value = normCover;
    if (promotePreviewImg) promotePreviewImg.src = normCover || FALLBACK_PLACEHOLDER;

    const months = await loadBacklogMonths();
    const now = new Date();
    const currKey = now.getFullYear() * 100 + now.getMonth();
    const defaultMonth =
      months.find((m) => m.month !== "recalibrate" && Core.getMonthSortKey(m.month, m.year) >= currKey && m.count < 36) ||
      months[months.length - 1] ||
      promoteTargetMonth;
    promoteTargetMonth = defaultMonth;
    if (promoteMonthPickerLabel) {
      promoteMonthPickerLabel.textContent = `${defaultMonth.label} (${defaultMonth.count})`;
    }
    renderPromoteMonthMenu(months);
    promoteLpModal.style.display = "flex";
  }

  function closePromoteLpModal() {
    if (promoteLpModal) promoteLpModal.style.display = "none";
    if (promoteMonthPickerMenu) promoteMonthPickerMenu.style.display = "none";
  }

  closePromoteLpBtn?.addEventListener("click", closePromoteLpModal);
  cancelPromoteLpBtn?.addEventListener("click", closePromoteLpModal);
  promoteLpModal?.addEventListener("click", (e) => {
    if (e.target === promoteLpModal) closePromoteLpModal();
  });

  promoteMonthPickerBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!promoteMonthPickerMenu) return;
    const isOpen = promoteMonthPickerMenu.style.display === "block";
    promoteMonthPickerMenu.style.display = isOpen ? "none" : "block";
    promoteMonthPickerBtn.setAttribute("aria-expanded", String(!isOpen));
  });

  promoteMonthPickerMenu?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pm-idx]");
    if (!btn || !backlogMonthsCache) return;
    const picked = backlogMonthsCache[Number(btn.getAttribute("data-pm-idx"))];
    if (!picked) return;
    promoteTargetMonth = picked;
    if (promoteMonthPickerLabel) promoteMonthPickerLabel.textContent = `${picked.label} (${picked.count})`;
    renderPromoteMonthMenu(backlogMonthsCache);
    promoteMonthPickerMenu.style.display = "none";
  });

  promoteCoverUrlInput?.addEventListener("input", () => {
    if (promotePreviewImg) promotePreviewImg.src = promoteCoverUrlInput.value.trim() || FALLBACK_PLACEHOLDER;
  });

  promoteFetchCoverBtn?.addEventListener("click", async () => {
    const hit = await fetchItunesMetadata(promoteArtistInput.value.trim(), promoteAlbumTitleInput.value.trim(), "album");
    if (hit && hit.coverUrl) {
      promoteCoverUrlInput.value = hit.coverUrl;
      if (promotePreviewImg) promotePreviewImg.src = hit.coverUrl;
      if (!promoteYearInput.value && hit.year) promoteYearInput.value = hit.year;
    }
  });

  promoteMarkOnlyBtn?.addEventListener("click", async () => {
    const single = allSingles.find((s) => String(s.id) === String(promoteSingleId.value));
    if (single) {
      await updateSingleTriageStatus(single, "promote_lp", {
        album_title: promoteAlbumTitleInput.value.trim() || single.album_title || null
      });
    }
    closePromoteLpModal();
  });

  promoteLpForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const single = allSingles.find((s) => String(s.id) === String(promoteSingleId.value));
    if (!single || !isAdmin || !sb) return;

    if (confirmPromoteLpBtn) {
      confirmPromoteLpBtn.disabled = true;
      confirmPromoteLpBtn.textContent = "Sending...";
    }

    try {
      let lpCover = normalizeCoverUrl(promoteCoverUrlInput.value.trim());
      if (lpCover && /^https?:\/\//i.test(lpCover) && !isHostedAssetUrl(lpCover) && typeof Shared.r2MirrorUrl === "function") {
        try {
          const token = await getAdminAccessToken();
          if (token) {
            const slug = `${promoteArtistInput.value}_${promoteAlbumTitleInput.value}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .slice(0, 42);
            lpCover = await Shared.r2MirrorUrl({
              endpoint: R2_UPLOAD_ENDPOINT,
              token,
              sourceUrl: lpCover,
              folder: "covers",
              filename: `lp_${slug}_${Date.now()}.jpg`
            });
          }
        } catch (_) {}
      }

      const backlogRow = Core.buildPromoteToBacklogPayload(single, {
        artist: promoteArtistInput.value.trim(),
        albumTitle: promoteAlbumTitleInput.value.trim(),
        releaseYear: promoteYearInput.value ? parseInt(promoteYearInput.value, 10) : single.release_year,
        coverUrl: lpCover || FALLBACK_PLACEHOLDER,
        month: promoteTargetMonth.month,
        year: promoteTargetMonth.year,
        position: Math.max(0, (promoteTargetMonth.maxPos ?? -1) + 1)
      });

      const { data: inserted, error } = await sb.from("challenge_backlog").insert([backlogRow]).select().single();
      if (error) throw error;

      backlogMonthsCache = null; // refresh next time
      await updateSingleTriageStatus(single, "promote_lp", {
        album_title: backlogRow.title,
        promoted_backlog_id: inserted && inserted.id ? inserted.id : null
      });

      closePromoteLpModal();
      showToast(`Promoted "${backlogRow.title}" to ${promoteTargetMonth.label} in Challenge Backlog!`);
    } catch (err) {
      if (promoteStatusMsg) {
        promoteStatusMsg.textContent = "Failed to add LP to Challenge Backlog: " + (err.message || "DB error");
        promoteStatusMsg.style.display = "block";
      }
    } finally {
      if (confirmPromoteLpBtn) {
        confirmPromoteLpBtn.disabled = false;
        confirmPromoteLpBtn.textContent = "Send LP to Backlog";
      }
    }
  });

  // ============================================================
  // EVENT LISTENERS (COMMAND BAR, FILTERS, DELEGATED CLICKS)
  // ============================================================
  cratesShelfViewBtn?.addEventListener("click", () => {
    viewMode = "shelf";
    activeCrateId = null;
    activeSubgenre = null;
    renderAll();
  });

  cratesAllViewBtn?.addEventListener("click", () => {
    viewMode = "all";
    activeCrateId = null;
    activeSubgenre = null;
    renderAll();
  });

  jukeboxSpinBtn?.addEventListener("click", triggerJukebox);

  toggleEmptyCratesBtn?.addEventListener("click", () => {
    showEmptyCrates = !showEmptyCrates;
    if (toggleEmptyCratesLabel) {
      toggleEmptyCratesLabel.textContent = showEmptyCrates ? "Hide Empty" : "Empty Crates";
    }
    renderAll();
  });

  togglePrimaryOnlyBtn?.addEventListener("click", () => {
    if (!isAdmin) return;
    primaryCrateOnly = !primaryCrateOnly;
    renderAll();
    showToast(
      primaryCrateOnly
        ? "1 Crate Only — each 7\" sits in its first genre's top crate."
        : "Showing each 7\" in every matching parent crate."
    );
  });

  openGenreMapBtn?.addEventListener("click", () => {
    openGenreHierarchyModal(viewMode === "crate" && activeCrateId ? activeCrateId : "__ALL__");
  });

  openAddSingleBtn?.addEventListener("click", () => openSingleFormModal(null));

  // Search input
  let searchTimer = null;
  crateSearchInput?.addEventListener("input", () => {
    const val = crateSearchInput.value || "";
    if (crateSearchClearBtn) crateSearchClearBtn.style.display = val ? "block" : "none";
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = val;
      renderAll();
    }, 80);
  });

  crateSearchClearBtn?.addEventListener("click", () => {
    if (crateSearchInput) crateSearchInput.value = "";
    crateSearchClearBtn.style.display = "none";
    searchQuery = "";
    renderAll();
  });

  // Triage Status Filter Capsule
  cratesStatusCapsule?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-status]");
    if (!btn) return;
    statusFilter = btn.getAttribute("data-status") || "all";
    cratesStatusCapsule.querySelectorAll(".filter-item").forEach((b) => {
      const act = b === btn;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", String(act));
    });
    renderAll();
  });

  // Double-sided A/B Filter
  doubleSidedFilterBtn?.addEventListener("click", () => {
    onlyDoubleSided = !onlyDoubleSided;
    doubleSidedFilterBtn.setAttribute("aria-pressed", String(onlyDoubleSided));
    if (onlyDoubleSided && viewMode === "shelf") {
      viewMode = "all";
    }
    renderAll();
  });

  // Custom Aero Sort Menu
  function closeSortMenu() {
    if (cratesSortMenu) cratesSortMenu.style.display = "none";
    if (cratesSortBtn) cratesSortBtn.setAttribute("aria-expanded", "false");
  }

  cratesSortBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!cratesSortMenu) return;
    const isOpen = cratesSortMenu.style.display === "block";
    cratesSortMenu.style.display = isOpen ? "none" : "block";
    cratesSortBtn.setAttribute("aria-expanded", String(!isOpen));
  });

  cratesSortMenu?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sort]");
    if (!btn) return;
    sortBy = btn.getAttribute("data-sort") || "newest";
    if (cratesSortLabel) cratesSortLabel.textContent = btn.textContent.trim();
    cratesSortMenu.querySelectorAll(".aero-menu-item").forEach((b) => {
      b.classList.toggle("is-selected", b === btn);
    });
    closeSortMenu();
    if (viewMode === "shelf") viewMode = "all";
    renderAll();
  });

  document.addEventListener("click", (e) => {
    if (cratesSortMenu && cratesSortMenu.style.display === "block" && !cratesSortMenu.contains(e.target) && e.target !== cratesSortBtn) {
      closeSortMenu();
    }
    if (promoteMonthPickerMenu && promoteMonthPickerMenu.style.display === "block" && !promoteMonthPickerMenu.contains(e.target) && e.target !== promoteMonthPickerBtn) {
      promoteMonthPickerMenu.style.display = "none";
    }
  });

  // Delegated Crate Shelf Clicks
  crateShelfGrid?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-open-crate]");
    if (!card) return;
    const cid = card.getAttribute("data-open-crate");
    if (!cid) return;
    viewMode = "crate";
    activeCrateId = cid;
    activeSubgenre = null;
    renderAll();
  });

  // Delegated Subgenre Filter Bar Clicks
  crateSubgenreBar?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-subgenre]");
    if (!chip) return;
    const val = chip.getAttribute("data-subgenre") || "";
    activeSubgenre = val || null;
    renderAll();
  });

  // Delegated 7" 45 RPM Record Card Selection (click + Enter/Space)
  function selectRecordCardByEl(el) {
    const card = el && el.closest ? el.closest("[data-select-single]") : null;
    if (!card) return;
    const id = card.getAttribute("data-select-single");
    if (!id) return;
    if (String(selectedSingleId) === String(id)) {
      selectedSingleId = null;
      selectedFromJukebox = false;
    } else {
      selectedSingleId = id;
      selectedSide = "A";
      selectedFromJukebox = false;
      turntablePaused = false;
    }
    renderAll();
    if (selectedSingleId && crateTurntableDeck) {
      crateTurntableDeck.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  records45Grid?.addEventListener("click", (e) => selectRecordCardByEl(e.target));
  records45Grid?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const card = e.target.closest("[data-select-single]");
      if (card) {
        e.preventDefault();
        selectRecordCardByEl(card);
      }
    }
  });

  // ============================================================
  // HANDOFF 7" SINGLE -> SOSASPINS LOG MODAL (/sosaspins)
  // ============================================================
  function handoffSingleToSosaSpinsModal(single) {
    if (!single || !isAdmin) return;
    const audioA = sanitizeHttpUrl(single.audio_url) || "";
    const audioB = sanitizeHttpUrl(single.b_side_audio_url) || "";
    const bSideTitle = String(single.b_side_title || "").trim();
    const hasBSide = !!(bSideTitle || audioB);
    const favTracks = [];
    if (single.title) {
      favTracks.push(audioA ? `${single.title} | ${audioA}` : single.title);
    }
    if (hasBSide) {
      const bLabel = bSideTitle || "Side B";
      favTracks.push(audioB ? `${bLabel} | ${audioB}` : bLabel);
    }
    const trackRatings = hasBSide
      ? [
          {
            title: single.title || "Side A",
            url: audioA,
            duration: single.runtime || ""
          },
          {
            title: bSideTitle || "Side B",
            url: audioB,
            duration: ""
          }
        ]
      : [
          {
            title: single.title || "Side A",
            url: audioA,
            duration: single.runtime || ""
          }
        ];

    try {
      sessionStorage.setItem(
        "sosaspins_prefill_spin",
        JSON.stringify({
          artist: single.artist || "",
          title: single.title || "",
          release_year: single.release_year || "",
          type: "Single",
          cover_url: normalizeCoverUrl(single.cover_url || ""),
          genres: Core.toStringArray(single.genres).join(", "),
          secondary_genres: Core.toStringArray(single.secondary_genres).join(", "),
          descriptors: Core.toStringArray(single.descriptors).join(", "),
          scenes: Core.toStringArray(single.scenes).join(", "),
          movements: Core.toStringArray(single.movements).join(", "),
          rym_rating: single.rym_rating ?? "",
          runtime: single.runtime || "",
          audio_url: audioA,
          b_side_title: bSideTitle,
          b_side_audio_url: audioB,
          fav_tracks: favTracks,
          track_ratings: trackRatings,
          memo: single.notes || "",
          crate_single_id: single.id,
          crate_single_status: Core.normalizeTriageStatus(single.status)
        })
      );
    } catch (err) {
      console.warn("Could not store prefill spin in sessionStorage:", err);
    }
    const targetUrl =
      typeof window.sosaPageUrl === "function"
        ? window.sosaPageUrl("/sosaspins?action=logSpin")
        : "/sosaspins?action=logSpin";
    window.location.href = targetUrl;
  }

  // Boot!
  await loadData(false);
});
