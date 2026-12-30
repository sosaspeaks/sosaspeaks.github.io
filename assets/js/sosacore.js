/**
 * ============================================================
 * Sosa-Core & Lyric Cards — Unified 3-Pane Hub Controller
 * Concept F2 (Core Albums + Framed XII Tarot)
 * + Concept G (Lyric Wall + Persistent Inspector)
 * + Maker Concept M2 (3-Column Darkroom Workbench)
 * ============================================================
 */
document.addEventListener("DOMContentLoaded", async () => {
  const H = window.SosaCoreHelpers;
  const LE = window.SosaLyricEngine;
  if (!H || !LE) {
    console.error("SosaCoreHelpers or SosaLyricEngine missing.");
    return;
  }

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const R2_UPLOAD_ENDPOINT = (function () {
    try {
      return localStorage.getItem("r2_upload_endpoint") || "https://upload.sosaspeaks.org/upload";
    } catch (_) {
      return "https://upload.sosaspeaks.org/upload";
    }
  })();
  const FALLBACK_COVER = "assets/images/spins/placeholder.png";
  const STARTER_LYRIC_TAGS = [
    "nostalgia",
    "yearning",
    "late-night",
    "bittersweet",
    "winter",
    "catharsis",
    "devotion",
    "quiet",
    "summer",
    "rain",
    "heartbreak",
    "2000s"
  ];

  const Shared = window.SosaShared || {};
  const pageUrl = (u) => (typeof window.sosaPageUrl === "function" ? window.sosaPageUrl(u) : u);
  const isFullAdminSession = (session) =>
    typeof window.sosaIsFullAdminSession === "function"
      ? window.sosaIsFullAdminSession(session)
      : Boolean(session);

  function normalizeCoverUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return FALLBACK_COVER;
    return typeof Shared.normalizeLegacyStorageUrl === "function"
      ? Shared.normalizeLegacyStorageUrl(raw)
      : raw;
  }

  function getCoverThumb(url) {
    const norm = normalizeCoverUrl(url);
    return typeof Shared.getCoverThumbUrl === "function"
      ? Shared.getCoverThumbUrl(norm)
      : norm;
  }

  function coverCorsAttr(url) {
    return typeof Shared.r2CrossOriginAttr === "function"
      ? Shared.r2CrossOriginAttr(url)
      : "";
  }

  function sanitizeFilenameSlug(str) {
    return (
      String(str || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "album"
    );
  }

  function isNarrowInspectorViewport() {
    return window.matchMedia && window.matchMedia("(max-width: 1120px)").matches;
  }

  const sb =
    typeof window.createSosaSupabaseClient === "function"
      ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;

  const ICON_LOCKED = "assets/icons/aero/lock_closed.png";
  const ICON_UNLOCKED = "assets/icons/aero/lock_open.png";

  // ============================================================
  // Application State
  // ============================================================
  const initParams = new URLSearchParams(window.location.search);
  let activeView = initParams.get("view") === "lyrics" ? "lyrics" : "core";
  let pendingSpinIdFromUrl = initParams.get("spin_id");

  // Data
  let allTags = [];
  let coreItems = [];
  let lyricCards = [];
  let allSpins = [];
  let spinsById = new Map();

  // Auth & Shared UI
  let isAdmin = false;
  let globalSearchQuery = "";
  let toastTimer = null;

  // Core Albums State
  let activeCoreTag = "all";
  let selectedCoreId = null;
  let isEditMode = false;
  let isBankOpen = false;
  let savedOrderSnapshot = [];
  let draggedItemId = null;

  // Lyric Cards Wall State
  let activeLyricTheme = "all";
  let activeLyricTags = new Set();
  let lyricMatchMode = "or";
  let lyricSort = "newest";
  let selectedLyricId = null;

  // Maker M2 Studio State
  let studioTheme = "cover-blur";
  let studioScheme = "cover";
  let studioRatio = "4:5";
  let studioFont = "jakarta";
  let studioBarMode = "none"; // "none" | "auto" | "custom"
  let studioAccentCustom = "#10b981";
  let studioSpotlightEnabled = false;
  let studioDimmedLines = new Set();
  let studioShowAlbumYear = true;
  let studioShowGenres = true;
  let studioSizes = {
    lyrics: LE.DEFAULT_OPTIONS.lyrics,
    lineHeight: LE.DEFAULT_OPTIONS.lineHeight,
    cover: LE.DEFAULT_OPTIONS.cover,
    header: LE.DEFAULT_OPTIONS.header,
    padding: LE.DEFAULT_OPTIONS.padding,
    icon: LE.DEFAULT_OPTIONS.icon,
    shadow: LE.DEFAULT_OPTIONS.shadow
  };

  // ============================================================
  // DOM References
  // ============================================================
  const adminTriggerBtn = document.getElementById("adminTriggerBtn");
  const adminLockIcon = document.getElementById("adminLockIcon");
  const adminAuthModal = document.getElementById("adminAuthModal");
  const adminAuthForm = document.getElementById("adminAuthForm");
  const authEmailInput = document.getElementById("authEmailInput");
  const authPasswordInput = document.getElementById("authPasswordInput");
  const authErrorMessage = document.getElementById("authErrorMessage");
  const closeAdminAuthModalBtn = document.getElementById("closeAdminAuthModalBtn");
  const cancelAuthBtn = document.getElementById("cancelAuthBtn");
  const togglePassVisibilityBtn = document.getElementById("togglePassVisibilityBtn");
  const togglePassEyeIcon = document.getElementById("togglePassEyeIcon");

  const sectionHeadingEl = document.getElementById("coreSectionHeading");
  const telemetryPill = document.getElementById("coreTelemetryPill");
  const globalSearchInput = document.getElementById("coreGlobalSearchInput");
  const globalSearchClearBtn = document.getElementById("coreGlobalSearchClearBtn");

  const coreAlbumsActions = document.getElementById("coreAlbumsActions");
  const coreLyricsActions = document.getElementById("coreLyricsActions");

  const modeSwitcher = document.getElementById("coreModeSwitcher");
  const modeCountAlbums = document.getElementById("modeCountAlbums");
  const modeCountLyrics = document.getElementById("modeCountLyrics");
  const coreTagsRailSection = document.getElementById("coreTagsRailSection");
  const lyricsFilterRailSection = document.getElementById("lyricsFilterRailSection");

  const coreAlbumsView = document.getElementById("coreAlbumsView");
  const coreLyricsView = document.getElementById("coreLyricsView");
  const inspectorContent = document.getElementById("coreInspectorContent");

  // Core Albums DOM
  const tagFilterBar = document.getElementById("coreTagFilterBar");
  const tagDescBanner = document.getElementById("coreTagDescriptionBanner");
  const bentoGrid = document.getElementById("coreBentoGrid");
  const coreEmptyState = document.getElementById("coreEmptyState");
  const coreEmptySubtext = document.getElementById("coreEmptySubtext");

  const editModeBtn = document.getElementById("coreEditModeBtn");
  const manageTagsBtn = document.getElementById("coreManageTagsBtn");
  const toggleBankBtn = document.getElementById("coreToggleBankBtn");
  const toggleBankLabel = document.getElementById("coreToggleBankLabel");
  const saveOrderBtn = document.getElementById("coreSaveOrderBtn");
  const cancelEditBtn = document.getElementById("coreCancelEditBtn");

  const bankDrawer = document.getElementById("coreBankDrawer");
  const bankEdgeTab = document.getElementById("coreBankEdgeTab");
  const bankEdgeArrow = document.getElementById("coreBankEdgeArrow");
  const bankCountBadge = document.getElementById("coreBankCountBadge");
  const bankSearchInput = document.getElementById("coreBankSearchInput");
  const bankClearSearchBtn = document.getElementById("coreBankClearSearchBtn");
  const bankSortSelect = document.getElementById("coreBankSortSelect");
  const bankListEl = document.getElementById("coreBankList");
  const addCustomBtn = document.getElementById("coreAddCustomBtn");

  // Lyric Cards Wall DOM
  const lyricsThemeChips = document.getElementById("lyricsThemeChips");
  const lyricsTagCloud = document.getElementById("lyricsTagCloud");
  const lyricsMatchModeToggle = document.getElementById("lyricsMatchModeToggle");
  const lyricsClearFiltersBtn = document.getElementById("lyricsClearFiltersBtn");
  const lyricsSortBtn = document.getElementById("lyricsSortBtn");
  const lyricsSortLabel = document.getElementById("lyricsSortLabel");
  const lyricsSortMenu = document.getElementById("lyricsSortMenu");
  const openNewLyricStudioBtn = document.getElementById("openNewLyricStudioBtn");
  const lyricsWallCount = document.getElementById("lyricsWallCount");
  const lyricsWallGrid = document.getElementById("lyricsWallGrid");
  const lyricsEmptyState = document.getElementById("lyricsEmptyState");
  const lyricsEmptySubtext = document.getElementById("lyricsEmptySubtext");

  // Mobile Detail Modal DOM
  const detailModal = document.getElementById("coreDetailModal");
  const detailTitle = document.getElementById("coreDetailTitle");
  const detailBody = document.getElementById("coreDetailBody");
  const closeDetailModalBtn = document.getElementById("closeCoreDetailModal");

  // Maker M2 Studio Modal DOM
  const studioModal = document.getElementById("lyricStudioModal");
  const studioHeading = document.getElementById("lyricStudioHeading");
  const closeStudioModalBtn = document.getElementById("closeLyricStudioModal");
  const m2MobileTabs = document.getElementById("m2MobileTabs");
  const studioForm = document.getElementById("lyricStudioForm");
  const studioEditingId = document.getElementById("studioEditingId");
  const studioSpinIdInput = document.getElementById("studioSpinIdInput");
  const studioSpinSearchInput = document.getElementById("studioSpinSearchInput");
  const studioSpinDropdown = document.getElementById("studioSpinDropdown");
  const studioLinkedBadge = document.getElementById("studioLinkedBadge");
  const studioClearSpinBtn = document.getElementById("studioClearSpinBtn");
  const studioSongInput = document.getElementById("studioSongInput");
  const studioArtistInput = document.getElementById("studioArtistInput");
  const studioAlbumInput = document.getElementById("studioAlbumInput");
  const studioYearInput = document.getElementById("studioYearInput");
  const studioGenresMetaInput = document.getElementById("studioGenresMetaInput");
  const studioGenresSourceBadge = document.getElementById("studioGenresSourceBadge");
  const studioCoverThumbPreview = document.getElementById("studioCoverThumbPreview");
  const studioCoverUrlInput = document.getElementById("studioCoverUrlInput");
  const studioCoverFileInput = document.getElementById("studioCoverFileInput");
  const studioUploadCoverBtn = document.getElementById("studioUploadCoverBtn");
  const studioMirrorR2Btn = document.getElementById("studioMirrorR2Btn");
  const studioLyricsInput = document.getElementById("studioLyricsInput");
  const studioSpotlightLinesList = document.getElementById("studioSpotlightLinesList");
  const studioExportDimLabel = document.getElementById("studioExportDimLabel");
  const studioRatioPills = document.getElementById("studioRatioPills");
  const studioPreviewMount = document.getElementById("studioLivePreviewMount");
  const studioCopyImageBtn = document.getElementById("studioCopyImageBtn");
  const studioDownloadPngBtn = document.getElementById("studioDownloadPngBtn");
  const studioSaveBtn = document.getElementById("studioSaveBtn");
  const studioThemeGrid = document.getElementById("studioThemeGrid");
  const studioSchemePills = document.getElementById("studioSchemePills");
  const studioActiveSchemeLabel = document.getElementById("studioActiveSchemeLabel");
  const studioFontGrid = document.getElementById("studioFontGrid");
  const studioResetSizesBtn = document.getElementById("studioResetSizesBtn");
  const studioToggleAlbumYearBtn = document.getElementById("studioToggleAlbumYearBtn");
  const studioToggleGenresBtn = document.getElementById("studioToggleGenresBtn");
  const studioToggleSpotlightBtn = document.getElementById("studioToggleSpotlightBtn");
  const studioCycleBarBtn = document.getElementById("studioCycleBarBtn");
  const studioAccentSwatch = document.getElementById("studioAccentSwatch");
  const studioAccentInput = document.getElementById("studioAccentInput");

  const studioSizeControls = {
    lyrics: { input: document.getElementById("studioSizeLyrics"), val: document.getElementById("studioSizeLyricsVal") },
    lineHeight: { input: document.getElementById("studioSizeLineHeight"), val: document.getElementById("studioSizeLineHeightVal") },
    cover: { input: document.getElementById("studioSizeCover"), val: document.getElementById("studioSizeCoverVal") },
    padding: { input: document.getElementById("studioSizePadding"), val: document.getElementById("studioSizePaddingVal") },
    shadow: { input: document.getElementById("studioSizeShadow"), val: document.getElementById("studioSizeShadowVal") }
  };

  // Core Admin Modals DOM
  const itemEditModal = document.getElementById("coreItemEditModal");
  const itemEditForm = document.getElementById("coreItemEditForm");
  const closeItemEditModalBtn = document.getElementById("closeCoreItemEditModal");
  const cancelItemEditBtn = document.getElementById("cancelCoreItemEditBtn");
  const editItemIdInput = document.getElementById("coreEditItemId");
  const editAlbumBanner = document.getElementById("coreEditAlbumBanner");
  const editTagsWrap = document.getElementById("coreEditTagsWrap");
  const editLinerNote = document.getElementById("coreEditLinerNote");
  const editSyncedHint = document.getElementById("coreEditSyncedHint");
  const editCustomFieldsWrap = document.getElementById("coreEditCustomFieldsWrap");
  const editRatingInput = document.getElementById("coreEditRating");
  const editYearInput = document.getElementById("coreEditYear");
  const editCoverUrlInput = document.getElementById("coreEditCoverUrl");
  const editCoverFileInput = document.getElementById("coreEditCoverFileInput");
  const editUploadCoverBtn = document.getElementById("coreEditUploadCoverBtn");
  const editMirrorR2Btn = document.getElementById("coreEditMirrorR2Btn");
  const editGenresInput = document.getElementById("coreEditGenres");
  const editSecondaryGenresInput = document.getElementById("coreEditSecondaryGenres");
  const quickManageTagsBtn = document.getElementById("coreQuickManageTagsBtn");

  const customAlbumModal = document.getElementById("coreCustomAlbumModal");
  const customAlbumForm = document.getElementById("coreCustomAlbumForm");
  const closeCustomAlbumModalBtn = document.getElementById("closeCoreCustomAlbumModal");
  const cancelCustomAlbumBtn = document.getElementById("cancelCoreCustomAlbumBtn");
  const customCoverFileInput = document.getElementById("coreCustomCoverFileInput");
  const customUploadCoverBtn = document.getElementById("coreCustomUploadCoverBtn");
  const customMirrorR2Btn = document.getElementById("coreCustomMirrorR2Btn");
  const customArtistInput = document.getElementById("coreCustomArtist");
  const customTitleInput = document.getElementById("coreCustomTitle");
  const customYearInput = document.getElementById("coreCustomYear");
  const customRatingInput = document.getElementById("coreCustomRating");
  const customCoverUrlInput = document.getElementById("coreCustomCoverUrl");
  const customGenresInput = document.getElementById("coreCustomGenres");
  const customSecondaryGenresInput = document.getElementById("coreCustomSecondaryGenres");

  const tagManagerModal = document.getElementById("tagManagerModal");
  const closeTagManagerModalBtn = document.getElementById("closeTagManagerModal");
  const tagManagerAddForm = document.getElementById("tagManagerAddForm");
  const newTagNameInput = document.getElementById("newTagNameInput");
  const newTagDescInput = document.getElementById("newTagDescInput");
  const tagManagerList = document.getElementById("tagManagerList");

  const confirmModal = document.getElementById("coreConfirmModal");
  const confirmTitleEl = document.getElementById("coreConfirmTitle");
  const confirmMsgEl = document.getElementById("coreConfirmMsg");
  const confirmYesBtn = document.getElementById("coreConfirmYesBtn");
  const confirmNoBtn = document.getElementById("coreConfirmNoBtn");
  const closeConfirmModalBtn = document.getElementById("closeCoreConfirmModal");

  const aeroToast = document.getElementById("coreAeroToast");
  const aeroToastTitle = document.getElementById("coreAeroToastTitle");
  const aeroToastMsg = document.getElementById("coreAeroToastMsg");

  // ============================================================
  // Header Scroll Chrome, Scroll-to-Top & Theme Toggle
  // ============================================================
  const headerEl = document.querySelector("header");
  const toTopBtn = document.querySelector(".to-top");
  if (headerEl || toTopBtn) {
    const syncScrollChrome = () => {
      const y = window.scrollY;
      if (headerEl) headerEl.classList.toggle("shadow", y > 0);
      if (toTopBtn) toTopBtn.classList.toggle("active", y > 50);
    };
    window.addEventListener("scroll", syncScrollChrome, { passive: true });
    syncScrollChrome();
  }
  if (toTopBtn) {
    toTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const themeToggleBtn = document.querySelector(".theme-toggle");
  function syncThemeFromStorage() {
    let enabled = false;
    try {
      enabled = localStorage.getItem("darkMode") === "enabled";
    } catch (_) {}
    document.body.classList.toggle("dark-mode", enabled);
    if (themeToggleBtn) {
      themeToggleBtn.classList.toggle("bx-sun", enabled);
      themeToggleBtn.setAttribute("aria-pressed", String(enabled));
    }
  }
  syncThemeFromStorage();
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      let current = false;
      try {
        current = localStorage.getItem("darkMode") === "enabled";
      } catch (_) {}
      try {
        localStorage.setItem("darkMode", !current ? "enabled" : "null");
      } catch (_) {}
      syncThemeFromStorage();
    });
  }

  // ============================================================
  // Utilities: Toast & Custom Aero Confirm
  // ============================================================
  function showToast(title, msg) {
    if (!aeroToast) return;
    if (aeroToastTitle) aeroToastTitle.textContent = title || "Saved";
    if (aeroToastMsg) aeroToastMsg.textContent = msg || "";
    aeroToast.style.display = "flex";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      aeroToast.style.display = "none";
    }, 3400);
  }

  function askAeroConfirm(title, message, confirmLabel = "Confirm") {
    return new Promise((resolve) => {
      if (!confirmModal) return resolve(true);
      confirmTitleEl.textContent = title || "Confirm Action";
      confirmMsgEl.textContent = message || "Are you sure?";
      confirmYesBtn.textContent = confirmLabel;
      confirmModal.style.display = "flex";

      const cleanup = (result) => {
        confirmModal.style.display = "none";
        confirmYesBtn.removeEventListener("click", onYes);
        confirmNoBtn.removeEventListener("click", onNo);
        closeConfirmModalBtn.removeEventListener("click", onNo);
        resolve(result);
      };
      const onYes = () => cleanup(true);
      const onNo = () => cleanup(false);

      confirmYesBtn.addEventListener("click", onYes);
      confirmNoBtn.addEventListener("click", onNo);
      closeConfirmModalBtn.addEventListener("click", onNo);
    });
  }

  // ============================================================
  // Auth Lifecycle
  // ============================================================
  function openAuthModal() {
    if (!adminAuthModal) return;
    if (authErrorMessage) authErrorMessage.style.display = "none";
    adminAuthModal.style.display = "flex";
    if (authEmailInput) setTimeout(() => authEmailInput.focus(), 40);
  }

  function closeAuthModal() {
    if (adminAuthModal) adminAuthModal.style.display = "none";
  }

  async function getAdminAccessToken() {
    if (!sb) throw new Error("Supabase client unavailable.");
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) throw new Error("Admin authentication required.");
    return token;
  }

  function updateAdminVisibility() {
    if (adminLockIcon) {
      adminLockIcon.src = isAdmin ? ICON_UNLOCKED : ICON_LOCKED;
    }
    if (adminTriggerBtn) {
      adminTriggerBtn.setAttribute("data-nav-tooltip", isAdmin ? "Sign Out Admin" : "Admin Mode");
    }
    document.body.classList.toggle("is-admin", isAdmin);
    document.body.classList.toggle("core-edit-mode", isAdmin && isEditMode && activeView === "core");

    if (!isAdmin) {
      isEditMode = false;
      isBankOpen = false;
    }

    const inCore = activeView === "core";
    if (manageTagsBtn) manageTagsBtn.style.display = isAdmin && inCore ? "inline-flex" : "none";
    if (editModeBtn) editModeBtn.style.display = isAdmin && inCore && !isEditMode ? "inline-flex" : "none";
    if (saveOrderBtn) saveOrderBtn.style.display = isAdmin && inCore && isEditMode ? "inline-flex" : "none";
    if (cancelEditBtn) cancelEditBtn.style.display = isAdmin && inCore && isEditMode ? "inline-flex" : "none";
    if (toggleBankBtn) toggleBankBtn.style.display = isAdmin && inCore && isEditMode ? "inline-flex" : "none";
    if (bankEdgeTab) bankEdgeTab.style.display = isAdmin && inCore && isEditMode ? "flex" : "none";
    if (bankDrawer) {
      bankDrawer.style.display = isAdmin && inCore && isEditMode ? "flex" : "none";
      bankDrawer.classList.toggle("is-open", isAdmin && inCore && isEditMode && isBankOpen);
    }
    if (toggleBankLabel) toggleBankLabel.textContent = isBankOpen ? "Hide Bank" : "Bank";
    if (bankEdgeArrow) bankEdgeArrow.className = isBankOpen ? "bx bxs-chevron-right" : "bx bxs-chevron-left";
    if (openNewLyricStudioBtn) {
      openNewLyricStudioBtn.style.display = isAdmin && !inCore ? "inline-flex" : "none";
    }
  }

  async function handleAdminTrigger() {
    if (!sb) return;
    if (isAdmin) {
      const confirmed = await askAeroConfirm("Sign Out", "Exit Sosa-Core Admin Mode?", "Sign Out");
      if (confirmed) await sb.auth.signOut();
    } else {
      openAuthModal();
    }
  }

  if (adminTriggerBtn) adminTriggerBtn.addEventListener("click", handleAdminTrigger);
  if (closeAdminAuthModalBtn) closeAdminAuthModalBtn.addEventListener("click", closeAuthModal);
  if (cancelAuthBtn) cancelAuthBtn.addEventListener("click", closeAuthModal);

  if (togglePassVisibilityBtn && authPasswordInput && togglePassEyeIcon) {
    togglePassVisibilityBtn.addEventListener("click", () => {
      const nextType = authPasswordInput.type === "password" ? "text" : "password";
      authPasswordInput.type = nextType;
      togglePassEyeIcon.className = nextType === "password" ? "bx bx-hide" : "bx bx-show";
    });
  }

  if (adminAuthForm) {
    adminAuthForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) return;
      const email = (authEmailInput && authEmailInput.value.trim()) || "";
      const password = (authPasswordInput && authPasswordInput.value) || "";
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        if (authErrorMessage) {
          const textEl = authErrorMessage.querySelector(".auth-error-text");
          if (textEl) textEl.textContent = error.message || "Authentication failed.";
          authErrorMessage.style.display = "flex";
        }
        return;
      }
      closeAuthModal();
      adminAuthForm.reset();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      handleAdminTrigger();
    }
    if (e.key === "Escape") {
      if (detailModal && detailModal.style.display === "flex") closeDetailModal();
      if (studioModal && studioModal.style.display === "flex") closeStudioModal();
      if (tagManagerModal && tagManagerModal.style.display === "flex") closeTagManagerModal();
      if (itemEditModal && itemEditModal.style.display === "flex") closeItemEditModal();
      if (customAlbumModal && customAlbumModal.style.display === "flex") closeCustomAlbumModal();
      if (adminAuthModal && adminAuthModal.style.display === "flex") closeAuthModal();
    }
  });

  // ============================================================
  // TagInputManager for Lyric Studio Mood Tags
  // ============================================================
  class LyricsTagInputManager {
    constructor({ containerId, inputId, dropdownId, hiddenInputId, getPool }) {
      this.container = document.getElementById(containerId);
      this.input = document.getElementById(inputId);
      this.dropdown = document.getElementById(dropdownId);
      this.hiddenInput = document.getElementById(hiddenInputId);
      this.getPool = getPool || (() => []);
      this.tags = [];
      this.highlightIdx = -1;

      if (!this.container || !this.input || !this.dropdown) return;
      this.input.setAttribute("data-placeholder", this.input.placeholder || "");

      this.container.addEventListener("click", (e) => {
        if (!e.target.classList.contains("tag-chip-remove")) this.input.focus();
      });

      this.input.addEventListener("input", () => this.handleAutocomplete());
      this.input.addEventListener("focus", () => this.handleAutocomplete());

      this.input.addEventListener("keydown", (e) => {
        if (this.dropdown.style.display !== "none") {
          const items = this.dropdown.querySelectorAll(".aero-autocomplete-item");
          if (e.key === "ArrowDown") {
            e.preventDefault();
            this.highlightIdx = Math.min(this.highlightIdx + 1, items.length - 1);
            this.renderHighlight(items);
            return;
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            this.highlightIdx = Math.max(this.highlightIdx - 1, 0);
            this.renderHighlight(items);
            return;
          } else if (e.key === "Enter" && this.highlightIdx >= 0 && items[this.highlightIdx]) {
            e.preventDefault();
            this.addTag(items[this.highlightIdx].getAttribute("data-val"));
            this.closeDropdown();
            return;
          } else if (e.key === "Escape") {
            this.closeDropdown();
            return;
          }
        }

        if (e.key === "Enter" || e.key === ",") {
          e.preventDefault();
          this.addCurrentTag();
        } else if (e.key === "Backspace" && !this.input.value && this.tags.length > 0) {
          this.removeTag(this.tags.length - 1);
        }
      });

      this.input.addEventListener("paste", (e) => {
        const pasteText = (e.clipboardData || window.clipboardData)?.getData("text");
        if (pasteText && pasteText.includes(",")) {
          e.preventDefault();
          pasteText
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean)
            .forEach((val) => this.addTag(val));
          this.input.value = "";
          this.closeDropdown();
        }
      });

      document.addEventListener("click", (e) => {
        if (!this.container.contains(e.target) && !this.dropdown.contains(e.target)) {
          this.closeDropdown();
        }
      });
    }

    normalizeTag(raw) {
      return String(raw || "").trim().toLowerCase().replace(/^#+/, "");
    }

    addCurrentTag() {
      const val = this.input.value.replace(/,/g, "").trim();
      if (val) this.addTag(val);
      this.input.value = "";
      this.closeDropdown();
    }

    addTag(raw) {
      const clean = this.normalizeTag(raw);
      if (!clean || this.tags.includes(clean)) {
        this.input.value = "";
        return;
      }
      this.tags.push(clean);
      this.input.value = "";
      this.render();
    }

    removeTag(index) {
      this.tags.splice(index, 1);
      this.render();
    }

    setTags(arr) {
      const next = [];
      (arr || []).forEach((item) => {
        const clean = this.normalizeTag(item);
        if (clean && !next.includes(clean)) next.push(clean);
      });
      this.tags = next;
      if (this.input) this.input.value = "";
      this.render();
    }

    getTags() {
      return [...this.tags];
    }

    render() {
      if (!this.container || !this.input) return;
      this.container.querySelectorAll(".tag-chip").forEach((c) => c.remove());

      this.tags.forEach((tag, idx) => {
        const chip = document.createElement("span");
        chip.className = "tag-chip chip-primary";
        chip.innerHTML = `${H.escapeHtml(tag)} <button type="button" class="tag-chip-remove" aria-label="Remove tag">&times;</button>`;
        chip.querySelector(".tag-chip-remove").addEventListener("click", (e) => {
          e.stopPropagation();
          this.removeTag(idx);
        });
        this.container.insertBefore(chip, this.input);
      });

      this.input.placeholder =
        this.tags.length > 0 ? "" : this.input.getAttribute("data-placeholder") || "";
      if (this.hiddenInput) this.hiddenInput.value = this.tags.join(",");
    }

    handleAutocomplete() {
      if (!this.dropdown) return;
      const query = this.normalizeTag(this.input.value);
      const pool = this.getPool() || [];
      const matches = (query
        ? pool.filter((t) => t.includes(query) && !this.tags.includes(t))
        : pool.filter((t) => !this.tags.includes(t))
      ).slice(0, 10);

      if (!matches.length) {
        this.closeDropdown();
        return;
      }

      this.highlightIdx = -1;
      this.dropdown.innerHTML = matches
        .map((item) => `<div class="aero-autocomplete-item" data-val="${H.escapeHtml(item)}">${H.escapeHtml(item)}</div>`)
        .join("");
      this.dropdown.style.display = "block";

      this.dropdown.querySelectorAll(".aero-autocomplete-item").forEach((el) => {
        el.onmousedown = (e) => {
          e.preventDefault();
          this.addTag(el.getAttribute("data-val"));
          this.closeDropdown();
          this.input.focus();
        };
      });
    }

    renderHighlight(items) {
      items.forEach((el, idx) => {
        el.classList.toggle("active", idx === this.highlightIdx);
        if (idx === this.highlightIdx) el.scrollIntoView({ block: "nearest" });
      });
    }

    closeDropdown() {
      if (this.dropdown) {
        this.dropdown.style.display = "none";
        this.highlightIdx = -1;
      }
    }
  }

  const studioTagsManager = new LyricsTagInputManager({
    containerId: "studioTagsBox",
    inputId: "studioTagsInput",
    dropdownId: "studioTagsDropdown",
    hiddenInputId: "studioTagsHidden",
    getPool: () => {
      const set = new Set(STARTER_LYRIC_TAGS);
      for (const card of lyricCards) {
        (card.tags || []).forEach((t) => {
          const c = String(t || "").trim().toLowerCase();
          if (c) set.add(c);
        });
      }
      return Array.from(set).sort();
    }
  });

  // ============================================================
  // Data Loading (Parallel, Explicit Projections + SosaDataCache)
  // ============================================================
  async function loadAllData() {
    if (!sb) return;
    const fetchSpins = async () => {
      if (window.SosaDataCache && typeof window.SosaDataCache.getOrFetch === "function") {
        const res = await window.SosaDataCache.getOrFetch(
          "spins",
          async () => {
            const { data, error } = await sb
              .from("spins")
              .select("id, artist, title, year, cover_url, rating, genres, secondary_genres, fav_tracks, log_date")
              .order("id", { ascending: false });
            if (error) throw error;
            return data || [];
          },
          { minTier: "lite", tier: "lite" }
        );
        return { data: res.data || [], error: null };
      }
      return sb
        .from("spins")
        .select("id, artist, title, year, cover_url, rating, genres, secondary_genres, fav_tracks, log_date")
        .order("id", { ascending: false });
    };

    const [tagsRes, coreRes, lyricsRes, spinsRes] = await Promise.all([
      sb
        .from("sosa_core_tags")
        .select("id, name, description, sort_order, created_at, updated_at")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true }),
      sb
        .from("sosa_core")
        .select("id, spin_id, artist, title, release_year, cover_url, rating, genres, secondary_genres, slot_type, tags, liner_note, position, created_at, updated_at")
        .order("position", { ascending: true })
        .order("id", { ascending: true }),
      sb
        .from("lyric_cards")
        .select("id, spin_id, artist_name, song_title, album_title, release_year, cover_url, lyrics, tags, card_theme, color_scheme, aspect_ratio, accent_color, element_sizes, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false }),
      fetchSpins().catch((error) => ({ data: [], error }))
    ]);

    if (tagsRes.error) console.error("Error loading sosa_core_tags:", tagsRes.error);
    if (coreRes.error) console.error("Error loading sosa_core:", coreRes.error);
    if (lyricsRes.error) console.error("Error loading lyric_cards:", lyricsRes.error);
    if (spinsRes.error) console.error("Error loading spins:", spinsRes.error);

    allTags = tagsRes.data || [];
    coreItems = coreRes.data || [];
    lyricCards = lyricsRes.data || [];
    allSpins = spinsRes.data || [];
    spinsById = new Map(allSpins.map((s) => [Number(s.id), s]));

    renderAll();
    tryConsumePendingSpinId();
  }

  // ============================================================
  // View Switching (Core Albums <-> Lyric Cards) & Breadcrumbs
  // ============================================================
  function syncUrlView() {
    try {
      const url = new URL(window.location.href);
      if (activeView === "lyrics") {
        url.searchParams.set("view", "lyrics");
      } else {
        url.searchParams.delete("view");
      }
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  function setActiveView(view) {
    const next = view === "lyrics" ? "lyrics" : "core";
    if (activeView === next) return;
    if (next === "lyrics" && isEditMode) {
      exitEditMode(true);
    }
    activeView = next;
    globalSearchQuery = "";
    if (globalSearchInput) {
      globalSearchInput.value = "";
      globalSearchInput.placeholder =
        activeView === "lyrics"
          ? "Search songs, artists, lyrics, tags..."
          : "Filter albums, artists, notes...";
    }
    if (globalSearchClearBtn) globalSearchClearBtn.style.display = "none";
    syncUrlView();
    renderAll();
  }

  if (modeSwitcher) {
    modeSwitcher.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-view]");
      if (!tab) return;
      setActiveView(tab.getAttribute("data-view"));
    });
  }

  if (globalSearchInput) {
    globalSearchInput.addEventListener("input", () => {
      globalSearchQuery = globalSearchInput.value;
      if (globalSearchClearBtn) {
        globalSearchClearBtn.style.display = globalSearchQuery ? "block" : "none";
      }
      if (activeView === "core") {
        renderBentoGrid();
        renderInspector();
      } else {
        renderLyricsWall();
        renderInspector();
      }
      updateHeaderChrome();
    });
  }

  if (globalSearchClearBtn && globalSearchInput) {
    globalSearchClearBtn.addEventListener("click", () => {
      globalSearchInput.value = "";
      globalSearchQuery = "";
      globalSearchClearBtn.style.display = "none";
      renderAll();
    });
  }

  function updateHeaderChrome() {
    const inCore = activeView === "core";
    if (sectionHeadingEl) {
      sectionHeadingEl.textContent = inCore
        ? (activeCoreTag === "all" ? "Core Albums" : activeCoreTag)
        : "Lyric Wall";
    }
    if (telemetryPill) {
      if (inCore) {
        const count = getFilteredCoreItems().length;
        telemetryPill.textContent = `${count} ${count === 1 ? "record" : "records"}`;
      } else {
        const count = getFilteredAndSortedLyricCards().length;
        telemetryPill.textContent = `${count} ${count === 1 ? "card" : "cards"} · any song, any spin`;
      }
    }
    if (modeCountAlbums) modeCountAlbums.textContent = String(coreItems.length);
    if (modeCountLyrics) modeCountLyrics.textContent = String(lyricCards.length);

    if (modeSwitcher) {
      modeSwitcher.querySelectorAll("[data-view]").forEach((btn) => {
        const match = btn.getAttribute("data-view") === activeView;
        btn.classList.toggle("is-active", match);
        btn.setAttribute("aria-selected", String(match));
      });
    }

    if (coreTagsRailSection) coreTagsRailSection.style.display = inCore ? "flex" : "none";
    if (lyricsFilterRailSection) lyricsFilterRailSection.style.display = inCore ? "none" : "flex";
    if (coreAlbumsView) coreAlbumsView.style.display = inCore ? "block" : "none";
    if (coreLyricsView) coreLyricsView.style.display = inCore ? "none" : "block";
    if (coreAlbumsActions) coreAlbumsActions.style.display = inCore ? "inline-flex" : "none";
    if (coreLyricsActions) coreLyricsActions.style.display = inCore ? "none" : "inline-flex";

    if (globalSearchInput) {
      globalSearchInput.placeholder = inCore
        ? "Filter albums, artists, notes..."
        : "Search songs, artists, lyrics, tags...";
    }
  }

  // ============================================================
  // CORE ALBUMS RENDERING (Concept F2)
  // ============================================================
  function getFilteredCoreItems() {
    const byTag = H.filterCoreItems(coreItems, activeCoreTag);
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return byTag;
    return byTag.filter((raw) => {
      const item = H.resolveCoreItemData(raw, spinsById);
      const hay = [
        item.title,
        item.artist,
        item.liner_note,
        ...(item.tags || []),
        ...(item.genres || []),
        ...(item.secondary_genres || [])
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderCoreTagRail() {
    if (!tagFilterBar) return;
    const visibleTags = H.buildVisibleTags(allTags, coreItems, isAdmin);
    const allActive = activeCoreTag === "all";

    let html = `
      <button type="button" class="core-filter-pill ${allActive ? "active" : ""}" data-tag="all" aria-pressed="${allActive}">
        <span class="pill-label"><i class='bx bx-grid-alt'></i> All Core</span>
        <span class="pill-count">${coreItems.length}</span>
      </button>
    `;

    for (const tag of visibleTags) {
      const isMatch = activeCoreTag.toLowerCase() === String(tag.name || "").toLowerCase();
      html += `
        <button type="button" class="core-filter-pill ${isMatch ? "active" : ""}" data-tag="${H.escapeHtml(tag.name)}" aria-pressed="${isMatch}" title="${H.escapeHtml(tag.description || tag.name)}">
          <span class="pill-label">${H.escapeHtml(tag.name)}</span>
          <span class="pill-count">${tag.count}</span>
        </button>
      `;
    }

    tagFilterBar.innerHTML = html;
    tagFilterBar.querySelectorAll(".core-filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCoreTag = btn.getAttribute("data-tag") || "all";
        renderCoreTagRail();
        renderTagDescriptionBanner();
        renderBentoGrid();
        renderInspector();
        updateHeaderChrome();
      });
    });

    renderTagDescriptionBanner();
  }

  function renderTagDescriptionBanner() {
    if (!tagDescBanner) return;
    if (!activeCoreTag || activeCoreTag === "all") {
      tagDescBanner.style.display = "none";
      tagDescBanner.innerHTML = "";
      return;
    }
    const matched = allTags.find(
      (t) => String(t.name || "").toLowerCase() === activeCoreTag.toLowerCase()
    );
    const desc = matched && matched.description ? matched.description.trim() : "";
    if (!desc) {
      tagDescBanner.style.display = "none";
      tagDescBanner.innerHTML = "";
      return;
    }
    tagDescBanner.innerHTML = `
      <i class='bx bx-purchase-tag-alt' aria-hidden="true"></i>
      <span><strong>${H.escapeHtml(matched.name)}</strong> &mdash; ${H.escapeHtml(desc)}</span>
    `;
    tagDescBanner.style.display = "flex";
  }

  function renderStarBlock(rating, isLightCard) {
    if (rating === null || rating === undefined) return "";
    const starsHtml = H.renderStarIconsHtml(rating);
    if (!starsHtml) return "";
    return `
      <div class="core-star-row ${isLightCard ? "is-light-card" : ""}" aria-label="Rated ${H.escapeHtml(rating)} out of 5">
        ${starsHtml}
        <span class="core-star-score">${Number(rating).toFixed(1)}</span>
      </div>
    `;
  }

  function renderTagsRow(tags, isOverlay, maxCount) {
    if (!tags || !tags.length) return "";
    const list = typeof maxCount === "number" ? tags.slice(0, maxCount) : tags;
    const overflow = typeof maxCount === "number" && tags.length > maxCount ? tags.length - maxCount : 0;
    const pillClass = isOverlay ? "core-mtag is-overlay" : "core-mtag is-light";
    let html = list.map((t) => `<span class="${pillClass}">${H.escapeHtml(t)}</span>`).join("");
    if (overflow > 0) html += `<span class="${pillClass}">+${overflow}</span>`;
    return `<div class="core-mtag-row">${html}</div>`;
  }

  function renderGenresRow(genres, secondaryGenres) {
    const prim = (genres || []).slice(0, 4);
    const sec = (secondaryGenres || []).slice(0, 3);
    if (!prim.length && !sec.length) return "";
    return `
      <div class="core-genre-row">
        ${prim.map((g) => `<span class="core-genre-pill">${H.escapeHtml(g)}</span>`).join("")}
        ${sec.map((g) => `<span class="core-genre-pill is-secondary">${H.escapeHtml(g)}</span>`).join("")}
      </div>
    `;
  }

  function renderAdminCardControls(itemId) {
    if (!(isAdmin && isEditMode)) return "";
    return `
      <div class="core-card-admin-actions">
        <button type="button" class="core-card-mini-btn is-edit" data-action="edit" data-id="${itemId}" title="Edit card" aria-label="Edit card">
          <i class='bx bx-edit'></i>
        </button>
        <button type="button" class="core-card-mini-btn is-remove" data-action="remove" data-id="${itemId}" title="Remove from Sosa-Core" aria-label="Remove card">
          <i class='bx bx-x'></i>
        </button>
      </div>
    `;
  }

  function buildCoreTileHtml(rawItem) {
    const item = H.resolveCoreItemData(rawItem, spinsById);
    const slot = item.slot_type || "standard";
    const yearStr = item.release_year ? ` &bull; ${H.escapeHtml(item.release_year)}` : "";
    const note = H.sanitizeNote(item.liner_note);
    const fullCover = normalizeCoverUrl(item.cover_url);
    const displayCover = slot === "cornerstone" ? fullCover : getCoverThumb(fullCover);
    const coverSrc = H.escapeHtml(displayCover);
    const fullCoverAttr = displayCover !== fullCover ? ` data-full-src="${H.escapeHtml(fullCover)}"` : "";
    const corsAttr = coverCorsAttr(displayCover);
    const titleSafe = H.escapeHtml(item.title);
    const artistSafe = H.escapeHtml(item.artist);
    const adminBtns = renderAdminCardControls(item.id);
    const draggableAttr = isAdmin && isEditMode ? `draggable="true"` : "";
    const selectedClass = Number(selectedCoreId) === Number(item.id) ? " is-selected" : "";
    const imgHtml = `<img class="core-tile-cover" src="${coverSrc}"${fullCoverAttr}${corsAttr} alt="${titleSafe} by ${artistSafe}" loading="lazy" decoding="async" onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this) : (this.src='${FALLBACK_COVER}')">`;

    if (slot === "cornerstone") {
      return `
        <article class="core-tile tile-cornerstone${selectedClass}" data-id="${item.id}" tabindex="0" ${draggableAttr}>
          ${imgHtml}
          <div class="core-top-badges">
            ${renderTagsRow(item.tags, true, 3)}
            <span class="core-cornerstone-badge">&#9733; CORNERSTONE</span>
          </div>
          <div class="core-tile-overlay">
            <div class="core-tile-title">${titleSafe}</div>
            <div class="core-tile-artist">${artistSafe}${yearStr}</div>
            ${renderStarBlock(item.rating, false)}
            ${note ? `<div class="core-tile-note">&ldquo;${H.escapeHtml(note)}&rdquo;</div>` : ""}
          </div>
          ${adminBtns}
        </article>
      `;
    }

    if (slot === "liner_note") {
      return `
        <article class="core-tile tile-liner-note${selectedClass}" data-id="${item.id}" tabindex="0" ${draggableAttr}>
          ${imgHtml}
          <div class="core-wide-body">
            <div class="core-tile-title">${titleSafe}</div>
            <div class="core-tile-artist">${artistSafe}${yearStr}</div>
            ${renderStarBlock(item.rating, true)}
            ${renderTagsRow(item.tags, false, 3)}
            ${note ? `<div class="core-tile-note">&ldquo;${H.escapeHtml(note)}&rdquo;</div>` : ""}
          </div>
          ${adminBtns}
        </article>
      `;
    }

    if (slot === "genre") {
      return `
        <article class="core-tile tile-genre${selectedClass}" data-id="${item.id}" tabindex="0" ${draggableAttr}>
          ${imgHtml}
          <div class="core-wide-body">
            <div class="core-tile-title">${titleSafe}</div>
            <div class="core-tile-artist">${artistSafe}${yearStr}</div>
            ${renderStarBlock(item.rating, true)}
            ${renderTagsRow(item.tags, false, 3)}
            ${renderGenresRow(item.genres, item.secondary_genres)}
          </div>
          ${adminBtns}
        </article>
      `;
    }

    return `
      <article class="core-tile tile-standard${selectedClass}" data-id="${item.id}" tabindex="0" ${draggableAttr}>
        ${imgHtml}
        <div class="core-top-badges">
          ${renderTagsRow(item.tags, true, 2)}
        </div>
        <div class="core-tile-overlay">
          <div class="core-tile-title">${titleSafe}</div>
          <div class="core-tile-artist">${artistSafe}${yearStr}</div>
          ${renderStarBlock(item.rating, false)}
        </div>
        ${adminBtns}
      </article>
    `;
  }

  function renderBentoGrid() {
    if (!bentoGrid) return;
    const filtered = getFilteredCoreItems();

    if (!filtered.length) {
      bentoGrid.innerHTML = "";
      bentoGrid.style.display = "none";
      if (coreEmptyState) {
        coreEmptyState.style.display = "block";
        if (coreEmptySubtext) {
          coreEmptySubtext.textContent =
            activeCoreTag !== "all" || globalSearchQuery
              ? "No records match the active filter."
              : isAdmin
              ? "Click Edit Core above to place albums from your archive."
              : "Check back soon.";
        }
      }
      return;
    }

    if (!filtered.some((x) => Number(x.id) === Number(selectedCoreId))) {
      selectedCoreId = filtered[0].id;
    }

    if (coreEmptyState) coreEmptyState.style.display = "none";
    bentoGrid.style.display = "grid";
    bentoGrid.innerHTML = filtered.map(buildCoreTileHtml).join("");
  }

  // ============================================================
  // LYRIC CARDS WALL RENDERING (Concept G — Independent of Sosa-Core)
  // ============================================================
  function getFilteredAndSortedLyricCards() {
    const q = globalSearchQuery.trim().toLowerCase();
    const selectedTags = Array.from(activeLyricTags);

    const list = lyricCards.filter((card) => {
      if (activeLyricTheme !== "all" && LE.resolveRenderTheme(card.card_theme) !== activeLyricTheme) {
        return false;
      }
      if (q) {
        const genresText = LE.resolveCardGenresText(card, spinsById);
        const hay = [
          card.song_title,
          card.artist_name,
          card.album_title,
          card.lyrics,
          genresText,
          ...(card.tags || [])
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedTags.length > 0) {
        const cardSet = new Set((card.tags || []).map((t) => String(t).toLowerCase()));
        if (lyricMatchMode === "and") {
          return selectedTags.every((t) => cardSet.has(t));
        }
        return selectedTags.some((t) => cardSet.has(t));
      }
      return true;
    });

    list.sort((a, b) => {
      if (lyricSort === "oldest") {
        return Date.parse(a.created_at || "") - Date.parse(b.created_at || "") || a.id - b.id;
      }
      if (lyricSort === "artist-asc") {
        return String(a.artist_name || "").localeCompare(String(b.artist_name || ""));
      }
      if (lyricSort === "song-asc") {
        return String(a.song_title || "").localeCompare(String(b.song_title || ""));
      }
      return Date.parse(b.created_at || "") - Date.parse(a.created_at || "") || b.id - a.id;
    });

    return list;
  }

  function renderLyricsFilterRail() {
    if (lyricsThemeChips) {
      const themeBtns = [
        `<button type="button" class="lyrics-chip ${activeLyricTheme === "all" ? "active" : ""}" data-theme="all">All</button>`,
        ...LE.CURATED_THEMES.map(
          (t) =>
            `<button type="button" class="lyrics-chip ${activeLyricTheme === t.id ? "active" : ""}" data-theme="${H.escapeHtml(t.id)}">${H.escapeHtml(t.shortLabel)}</button>`
        )
      ];
      lyricsThemeChips.innerHTML = themeBtns.join("");
    }

    if (lyricsTagCloud) {
      const counts = new Map();
      for (const card of lyricCards) {
        const seen = new Set();
        for (const raw of card.tags || []) {
          const t = String(raw || "").trim().toLowerCase();
          if (!t || seen.has(t)) continue;
          seen.add(t);
          counts.set(t, (counts.get(t) || 0) + 1);
        }
      }
      const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      if (!sorted.length) {
        lyricsTagCloud.innerHTML = `<span style="font-size:0.74rem; color:#64748b;">No mood tags saved yet.</span>`;
      } else {
        lyricsTagCloud.innerHTML = sorted
          .map(([tag, count]) => {
            const active = activeLyricTags.has(tag);
            return `<button type="button" class="lyrics-tag-pill ${active ? "active" : ""}" data-filter-tag="${H.escapeHtml(tag)}" aria-pressed="${active}">#${H.escapeHtml(tag)} <span class="tag-count">${count}</span></button>`;
          })
          .join("");
      }
    }

    const hasFilters =
      activeLyricTheme !== "all" || activeLyricTags.size > 0 || globalSearchQuery.trim().length > 0;
    if (lyricsClearFiltersBtn) {
      lyricsClearFiltersBtn.style.display = hasFilters ? "inline" : "none";
    }
  }

  function renderLyricsWall() {
    if (!lyricsWallGrid) return;
    const cards = getFilteredAndSortedLyricCards();
    if (lyricsWallCount) {
      lyricsWallCount.textContent = `${cards.length} ${cards.length === 1 ? "card" : "cards"}`;
    }

    if (!cards.length) {
      lyricsWallGrid.innerHTML = "";
      lyricsWallGrid.style.display = "none";
      if (lyricsEmptyState) {
        lyricsEmptyState.style.display = "block";
        if (lyricsEmptySubtext) {
          lyricsEmptySubtext.textContent = lyricCards.length
            ? "No lyric cards match the current search or tag filters."
            : isAdmin
            ? 'Click "+ New Lyric Card" above to compose your first card.'
            : "Check back soon.";
        }
      }
      return;
    }

    if (!cards.some((c) => Number(c.id) === Number(selectedLyricId))) {
      selectedLyricId = cards[0].id;
    }

    if (lyricsEmptyState) lyricsEmptyState.style.display = "none";
    lyricsWallGrid.style.display = "grid";

    lyricsWallGrid.innerHTML = cards
      .map((card) => {
        const isSel = Number(selectedLyricId) === Number(card.id);
        const tagChips = (card.tags || [])
          .slice(0, 4)
          .map((raw) => {
            const t = String(raw || "").trim().toLowerCase();
            if (!t) return "";
            return `<button type="button" class="lyric-wall-tag-chip ${activeLyricTags.has(t) ? "is-active" : ""}" data-card-tag="${H.escapeHtml(t)}">#${H.escapeHtml(t)}</button>`;
          })
          .join("");

        return `
          <article class="lyric-wall-item ${isSel ? "is-selected" : ""}" data-card-id="${card.id}">
            <button type="button" class="lyric-wall-canvas-btn" data-select-lyric="${card.id}" aria-label="Inspect ${H.escapeHtml(card.song_title)} by ${H.escapeHtml(card.artist_name)}">
              ${LE.buildLyricCardCanvasHtml(card, { extraAttrs: `id="wall-card-canvas-${card.id}"`, spinsById })}
            </button>
            <div class="lyric-wall-footer">
              <div class="lyric-wall-tags">${tagChips}</div>
              <div class="lyric-wall-quick-actions">
                <button type="button" class="lyric-icon-mini" data-export-lyric="${card.id}" title="Download 3× PNG" aria-label="Download PNG">
                  <i class='bx bx-download'></i>
                </button>
                ${isAdmin ? `
                  <button type="button" class="lyric-icon-mini" data-edit-lyric="${card.id}" title="Edit in Studio" aria-label="Edit Card">
                    <i class='bx bx-edit'></i>
                  </button>
                  <button type="button" class="lyric-icon-mini is-danger" data-delete-lyric="${card.id}" title="Delete Card" aria-label="Delete Card">
                    <i class='bx bx-trash'></i>
                  </button>
                ` : ""}
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    LE.fitAllLyricCards(lyricsWallGrid);
  }

  // ============================================================
  // RIGHT PERSISTENT INSPECTOR (Core Album OR Lyric Card)
  // ============================================================
  function renderFavTracksHtml(favTracks) {
    if (!favTracks || !favTracks.length) return "";
    const chips = favTracks
      .map((entry) => {
        const parts = entry.split("|").map((s) => s.trim());
        const trackTitle = parts[0] || entry;
        const trackUrl = parts[1] || "";
        if (trackUrl) {
          return `<a href="${H.escapeHtml(trackUrl)}" target="_blank" rel="noopener noreferrer" class="fav-track-chip"><img src="assets/icons/aero/play.png" alt="" class="aero-favtrack-icon"> ${H.escapeHtml(trackTitle)}</a>`;
        }
        return `<span class="fav-track-chip"><img src="assets/icons/aero/favtrack.png" alt="" class="aero-favtrack-icon"> ${H.escapeHtml(trackTitle)}</span>`;
      })
      .join("");
    return `
      <div class="insp-section">
        <div class="insp-label">Favorite Tracks</div>
        <div class="fav-tracks-chips">${chips}</div>
      </div>
    `;
  }

  function buildCoreInspectorMarkup(raw) {
    const item = H.resolveCoreItemData(raw, spinsById);
    const fullCover = normalizeCoverUrl(item.cover_url);
    const timelineHref = item.spin_id ? pageUrl(`/sosaspins#spin-row-${encodeURIComponent(item.spin_id)}`) : "";

    const tagDescRows = item.tags
      .map((tName) => {
        const tagObj = allTags.find((t) => String(t.name).toLowerCase() === tName.toLowerCase());
        if (!tagObj || !tagObj.description) return "";
        return `<div><strong>${H.escapeHtml(tagObj.name)}:</strong> ${H.escapeHtml(tagObj.description)}</div>`;
      })
      .filter(Boolean)
      .join("");

    return `
      <div class="insp-cover-wrap">
        <img src="${H.escapeHtml(fullCover)}"${coverCorsAttr(fullCover)} alt="${H.escapeHtml(item.title)}" class="insp-cover-img" decoding="async" onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this) : (this.src='${FALLBACK_COVER}')">
        <div class="insp-head-meta">
          <h2 class="insp-title">${H.escapeHtml(item.title)}</h2>
          <div class="insp-artist">${H.escapeHtml(item.artist)}</div>
          ${item.release_year ? `<div class="insp-sub-year">${H.escapeHtml(item.release_year)}</div>` : ""}
          ${renderStarBlock(item.rating, true)}
        </div>
      </div>

      ${item.liner_note ? `
        <div class="insp-section">
          <div class="insp-label">Liner Note</div>
          <div class="insp-note-box">${H.escapeHtml(item.liner_note)}</div>
        </div>
      ` : ""}

      ${item.tags.length ? `
        <div class="insp-section">
          <div class="insp-label">Material Tags</div>
          ${renderTagsRow(item.tags, false)}
          ${tagDescRows ? `<div class="insp-tag-desc-list">${tagDescRows}</div>` : ""}
        </div>
      ` : ""}

      ${(item.genres.length || item.secondary_genres.length) ? `
        <div class="insp-section">
          <div class="insp-label">Genres</div>
          ${renderGenresRow(item.genres, item.secondary_genres)}
        </div>
      ` : ""}

      ${renderFavTracksHtml(item.fav_tracks)}

      <div class="insp-actions">
        ${timelineHref ? `<a href="${H.escapeHtml(timelineHref)}" class="aero-command-btn"><i class='bx bx-list-ul'></i> View in Timeline</a>` : ""}
        ${isAdmin ? `
          <button type="button" class="aero-command-btn" data-insp-edit-core="${item.id}"><i class='bx bx-edit'></i> Edit Card</button>
          <button type="button" class="aero-command-btn save-emerald-btn" data-insp-make-lyric="${item.id}"><i class='bx bxs-quote-alt-left'></i> Lyric Card</button>
        ` : ""}
      </div>
    `;
  }

  function buildLyricInspectorMarkup(card, canvasIdPrefix) {
    const genresText = LE.resolveCardGenresText(card, spinsById);
    const timelineHref = card.spin_id ? pageUrl(`/sosaspins#spin-row-${encodeURIComponent(card.spin_id)}`) : "";
    const tagChips = (card.tags || [])
      .map((raw) => {
        const t = String(raw || "").trim().toLowerCase();
        if (!t) return "";
        return `<button type="button" class="lyric-wall-tag-chip ${activeLyricTags.has(t) ? "is-active" : ""}" data-insp-tag="${H.escapeHtml(t)}">#${H.escapeHtml(t)}</button>`;
      })
      .join("");

    return `
      <div class="insp-lyric-preview-wrap">
        ${LE.buildLyricCardCanvasHtml(card, { extraAttrs: `id="${canvasIdPrefix}-${card.id}"`, spinsById })}
      </div>

      <div class="insp-section">
        <div class="insp-head-meta">
          <h2 class="insp-title">${H.escapeHtml(card.song_title)}</h2>
          <div class="insp-artist">${H.escapeHtml(card.artist_name)}</div>
          <div class="insp-sub-year">
            ${card.album_title ? H.escapeHtml(card.album_title) : "Standalone Track"}${card.release_year ? ` &middot; ${H.escapeHtml(card.release_year)}` : ""}
          </div>
        </div>
      </div>

      ${genresText ? `
        <div class="insp-section">
          <div class="insp-label">Album Genres / Corner Meta</div>
          <div style="font-size:0.78rem; font-weight:600;">${H.escapeHtml(genresText)}</div>
        </div>
      ` : ""}

      ${tagChips ? `
        <div class="insp-section">
          <div class="insp-label">Mood &amp; Nostalgia Tags</div>
          <div class="lyric-wall-tags">${tagChips}</div>
        </div>
      ` : ""}

      <div class="insp-actions">
        <button type="button" class="aero-command-btn" data-insp-copy-lyric="${card.id}" data-canvas-id="${canvasIdPrefix}-${card.id}">
          <i class='bx bx-copy'></i> Copy Image
        </button>
        <button type="button" class="aero-command-btn save-emerald-btn" data-insp-dl-lyric="${card.id}" data-canvas-id="${canvasIdPrefix}-${card.id}">
          <i class='bx bx-download'></i> 3&times; PNG
        </button>
        ${timelineHref ? `<a href="${H.escapeHtml(timelineHref)}" class="aero-command-btn"><i class='bx bx-disc'></i> View Spin</a>` : ""}
        ${isAdmin ? `
          <button type="button" class="aero-command-btn" data-insp-edit-lyric="${card.id}"><i class='bx bx-edit'></i> Edit Studio</button>
          <button type="button" class="aero-command-btn core-danger-btn" data-insp-delete-lyric="${card.id}"><i class='bx bx-trash'></i> Delete</button>
        ` : ""}
      </div>
    `;
  }

  function renderInspector() {
    if (!inspectorContent) return;
    if (activeView === "core") {
      const raw = coreItems.find((x) => Number(x.id) === Number(selectedCoreId));
      if (!raw) {
        inspectorContent.innerHTML = `
          <div class="core-inspector-empty">
            <i class='bx bx-disc'></i>
            <p>Select an album from the grid to read its liner note, genres, and favorite tracks.</p>
          </div>
        `;
        return;
      }
      inspectorContent.innerHTML = buildCoreInspectorMarkup(raw);
    } else {
      const card = lyricCards.find((c) => Number(c.id) === Number(selectedLyricId));
      if (!card) {
        inspectorContent.innerHTML = `
          <div class="core-inspector-empty">
            <i class='bx bxs-quote-alt-left'></i>
            <p>Select a lyric card from the wall to inspect, copy, or export at 3&times; resolution.</p>
          </div>
        `;
        return;
      }
      inspectorContent.innerHTML = buildLyricInspectorMarkup(card, "insp-lyric-canvas");
      LE.fitAllLyricCards(inspectorContent);
    }
  }

  function openMobileDetailModal(kind, id) {
    if (!detailModal || !detailBody) return;
    if (kind === "core") {
      const raw = coreItems.find((x) => Number(x.id) === Number(id));
      if (!raw) return;
      if (detailTitle) {
        detailTitle.innerHTML = `<i class='bx bxs-heart' style="color:#10b981;"></i> ${H.escapeHtml(raw.title)}`;
      }
      detailBody.innerHTML = `<div class="core-inspector-inner">${buildCoreInspectorMarkup(raw)}</div>`;
    } else {
      const card = lyricCards.find((c) => Number(c.id) === Number(id));
      if (!card) return;
      if (detailTitle) {
        detailTitle.innerHTML = `<i class='bx bxs-quote-alt-left' style="color:#10b981;"></i> ${H.escapeHtml(card.song_title)}`;
      }
      detailBody.innerHTML = `<div class="core-inspector-inner">${buildLyricInspectorMarkup(card, "modal-lyric-canvas")}</div>`;
      LE.fitAllLyricCards(detailBody);
    }
    detailModal.style.display = "flex";
  }

  function closeDetailModal() {
    if (detailModal) detailModal.style.display = "none";
  }

  if (closeDetailModalBtn) closeDetailModalBtn.addEventListener("click", closeDetailModal);
  if (detailModal) {
    detailModal.addEventListener("click", (e) => {
      if (e.target === detailModal) closeDetailModal();
    });
  }

  async function handleInspectorActions(e) {
    const editCore = e.target.closest("[data-insp-edit-core]");
    if (editCore) {
      closeDetailModal();
      openItemEditModal(editCore.getAttribute("data-insp-edit-core"));
      return;
    }

    const makeLyric = e.target.closest("[data-insp-make-lyric]");
    if (makeLyric) {
      const raw = coreItems.find((x) => Number(x.id) === Number(makeLyric.getAttribute("data-insp-make-lyric")));
      if (raw) {
        const resolved = H.resolveCoreItemData(raw, spinsById);
        closeDetailModal();
        openStudioModalNew({
          id: resolved.spin_id || null,
          artist: resolved.artist,
          title: resolved.title,
          year: resolved.release_year,
          cover_url: resolved.cover_url,
          genres: resolved.genres,
          secondary_genres: resolved.secondary_genres
        });
      }
      return;
    }

    const inspTag = e.target.closest("[data-insp-tag]");
    if (inspTag) {
      const t = inspTag.getAttribute("data-insp-tag");
      if (activeLyricTags.has(t)) activeLyricTags.delete(t);
      else activeLyricTags.add(t);
      renderLyricsFilterRail();
      renderLyricsWall();
      renderInspector();
      updateHeaderChrome();
      return;
    }

    const copyBtn = e.target.closest("[data-insp-copy-lyric]");
    if (copyBtn) {
      const canvasId = copyBtn.getAttribute("data-canvas-id");
      const node = document.getElementById(canvasId);
      if (node) await runCopyImage(node);
      return;
    }

    const dlBtn = e.target.closest("[data-insp-dl-lyric]");
    if (dlBtn) {
      const id = Number(dlBtn.getAttribute("data-insp-dl-lyric"));
      const canvasId = dlBtn.getAttribute("data-canvas-id");
      const card = lyricCards.find((c) => Number(c.id) === id);
      const node = document.getElementById(canvasId);
      if (card && node) await runDownloadPng(node, card.artist_name, card.song_title);
      return;
    }

    const editLyric = e.target.closest("[data-insp-edit-lyric]");
    if (editLyric) {
      const card = lyricCards.find((c) => Number(c.id) === Number(editLyric.getAttribute("data-insp-edit-lyric")));
      if (card && isAdmin) {
        closeDetailModal();
        openStudioModalForCard(card);
      }
      return;
    }

    const delLyric = e.target.closest("[data-insp-delete-lyric]");
    if (delLyric) {
      const card = lyricCards.find((c) => Number(c.id) === Number(delLyric.getAttribute("data-insp-delete-lyric")));
      if (card && isAdmin) {
        closeDetailModal();
        await deleteLyricCard(card);
      }
    }
  }

  if (inspectorContent) inspectorContent.addEventListener("click", handleInspectorActions);
  if (detailBody) detailBody.addEventListener("click", handleInspectorActions);

  async function runDownloadPng(node, artist, song) {
    try {
      showToast("Exporting PNG", "Rendering 3× high-resolution lyric card...");
      const file = await LE.exportCardNodeToPng(node, artist, song);
      showToast("PNG Downloaded", `${file} saved.`);
    } catch (err) {
      console.error("PNG export failed:", err);
      showToast("Export Blocked", "Mirror external cover art to R2 in Studio first.");
    }
  }

  async function runCopyImage(node) {
    try {
      showToast("Copying Image", "Rendering 3× PNG to clipboard...");
      await LE.copyCardNodeToClipboard(node);
      showToast("Copied to Clipboard", "Lyric card PNG ready to paste.");
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      showToast("Copy Unavailable", err.message || "Use Download 3× PNG instead.");
    }
  }

  function renderAll() {
    updateHeaderChrome();
    updateAdminVisibility();
    if (activeView === "core") {
      renderCoreTagRail();
      renderBentoGrid();
    } else {
      renderLyricsFilterRail();
      renderLyricsWall();
    }
    renderInspector();
  }

  // ============================================================
  // Core Grid Interactions & Drag-and-Drop
  // ============================================================
  if (bentoGrid) {
    bentoGrid.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (actionBtn) {
        const action = actionBtn.getAttribute("data-action");
        const id = actionBtn.getAttribute("data-id");
        if (action === "edit") openItemEditModal(id);
        if (action === "remove") removeCoreItem(id);
        return;
      }
      const tile = e.target.closest(".core-tile");
      if (!tile || (isAdmin && isEditMode)) return;
      const id = Number(tile.getAttribute("data-id"));
      selectedCoreId = id;
      bentoGrid.querySelectorAll(".core-tile").forEach((el) => {
        el.classList.toggle("is-selected", Number(el.getAttribute("data-id")) === id);
      });
      renderInspector();
      if (isNarrowInspectorViewport()) {
        openMobileDetailModal("core", id);
      }
    });

    bentoGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tile = e.target.closest(".core-tile");
      if (!tile || (isAdmin && isEditMode)) return;
      e.preventDefault();
      tile.click();
    });

    bentoGrid.addEventListener("dragstart", (e) => {
      if (!(isAdmin && isEditMode)) return;
      const tile = e.target.closest(".core-tile");
      if (!tile) return;
      draggedItemId = tile.getAttribute("data-id");
      tile.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", `core:${draggedItemId}`);
      }
    });

    bentoGrid.addEventListener("dragend", () => {
      draggedItemId = null;
      bentoGrid.querySelectorAll(".core-tile").forEach((el) => {
        el.classList.remove("is-dragging", "is-drag-over");
      });
    });

    bentoGrid.addEventListener("dragover", (e) => {
      if (!(isAdmin && isEditMode)) return;
      e.preventDefault();
      const targetTile = e.target.closest(".core-tile");
      bentoGrid.querySelectorAll(".core-tile.is-drag-over").forEach((el) => {
        if (el !== targetTile) el.classList.remove("is-drag-over");
      });
      if (targetTile && targetTile.getAttribute("data-id") !== draggedItemId) {
        targetTile.classList.add("is-drag-over");
      }
    });

    bentoGrid.addEventListener("drop", async (e) => {
      if (!(isAdmin && isEditMode)) return;
      e.preventDefault();
      bentoGrid.querySelectorAll(".core-tile").forEach((el) => el.classList.remove("is-drag-over"));
      const payload = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";

      if (payload.startsWith("bank:")) {
        await addSpinToCore(Number(payload.slice(5)));
        return;
      }

      const targetTile = e.target.closest(".core-tile");
      const sourceId = payload.startsWith("core:") ? payload.slice(5) : draggedItemId;
      if (!targetTile || !sourceId) return;
      const targetId = targetTile.getAttribute("data-id");
      if (!targetId || Number(sourceId) === Number(targetId)) return;

      const updatedPositions = H.reorderPositions(coreItems, sourceId, targetId);
      const posMap = new Map(updatedPositions.map((u) => [Number(u.id), u.position]));
      coreItems = coreItems.map((it) => ({
        ...it,
        position: posMap.has(Number(it.id)) ? posMap.get(Number(it.id)) : it.position
      }));
      renderBentoGrid();
    });
  }

  // ============================================================
  // Lyric Wall Filter & Grid Listeners
  // ============================================================
  if (lyricsThemeChips) {
    lyricsThemeChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme]");
      if (!btn) return;
      activeLyricTheme = btn.getAttribute("data-theme") || "all";
      renderLyricsFilterRail();
      renderLyricsWall();
      renderInspector();
      updateHeaderChrome();
    });
  }

  if (lyricsTagCloud) {
    lyricsTagCloud.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-tag]");
      if (!btn) return;
      const t = btn.getAttribute("data-filter-tag");
      if (activeLyricTags.has(t)) activeLyricTags.delete(t);
      else activeLyricTags.add(t);
      renderLyricsFilterRail();
      renderLyricsWall();
      renderInspector();
      updateHeaderChrome();
    });
  }

  if (lyricsMatchModeToggle) {
    lyricsMatchModeToggle.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mode]");
      if (!btn) return;
      lyricMatchMode = btn.getAttribute("data-mode") || "or";
      lyricsMatchModeToggle.querySelectorAll("[data-mode]").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderLyricsWall();
      renderInspector();
    });
  }

  if (lyricsClearFiltersBtn) {
    lyricsClearFiltersBtn.addEventListener("click", () => {
      activeLyricTheme = "all";
      activeLyricTags.clear();
      globalSearchQuery = "";
      if (globalSearchInput) globalSearchInput.value = "";
      if (globalSearchClearBtn) globalSearchClearBtn.style.display = "none";
      renderAll();
    });
  }

  if (lyricsSortBtn && lyricsSortMenu) {
    lyricsSortBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = lyricsSortMenu.style.display === "block";
      lyricsSortMenu.style.display = open ? "none" : "block";
      lyricsSortBtn.setAttribute("aria-expanded", String(!open));
    });

    lyricsSortMenu.addEventListener("click", (e) => {
      const item = e.target.closest("[data-sort]");
      if (!item) return;
      lyricSort = item.getAttribute("data-sort") || "newest";
      lyricsSortMenu.querySelectorAll(".aero-menu-item").forEach((b) => b.classList.toggle("active", b === item));
      const labels = { newest: "Newest", oldest: "Oldest", "artist-asc": "Artist A-Z", "song-asc": "Song A-Z" };
      if (lyricsSortLabel) lyricsSortLabel.textContent = labels[lyricSort] || "Newest";
      lyricsSortMenu.style.display = "none";
      lyricsSortBtn.setAttribute("aria-expanded", "false");
      renderLyricsWall();
    });

    document.addEventListener("click", (e) => {
      if (!lyricsSortBtn.contains(e.target) && !lyricsSortMenu.contains(e.target)) {
        lyricsSortMenu.style.display = "none";
        lyricsSortBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (lyricsWallGrid) {
    lyricsWallGrid.addEventListener("click", async (e) => {
      const tagBtn = e.target.closest("[data-card-tag]");
      if (tagBtn) {
        const t = tagBtn.getAttribute("data-card-tag");
        if (activeLyricTags.has(t)) activeLyricTags.delete(t);
        else activeLyricTags.add(t);
        renderLyricsFilterRail();
        renderLyricsWall();
        renderInspector();
        updateHeaderChrome();
        return;
      }

      const expBtn = e.target.closest("[data-export-lyric]");
      if (expBtn) {
        const id = Number(expBtn.getAttribute("data-export-lyric"));
        const card = lyricCards.find((c) => Number(c.id) === id);
        const node = document.getElementById(`wall-card-canvas-${id}`);
        if (card && node) await runDownloadPng(node, card.artist_name, card.song_title);
        return;
      }

      const editBtn = e.target.closest("[data-edit-lyric]");
      if (editBtn) {
        const card = lyricCards.find((c) => Number(c.id) === Number(editBtn.getAttribute("data-edit-lyric")));
        if (card && isAdmin) openStudioModalForCard(card);
        return;
      }

      const delBtn = e.target.closest("[data-delete-lyric]");
      if (delBtn) {
        const card = lyricCards.find((c) => Number(c.id) === Number(delBtn.getAttribute("data-delete-lyric")));
        if (card && isAdmin) await deleteLyricCard(card);
        return;
      }

      const selBtn = e.target.closest("[data-select-lyric]");
      if (selBtn) {
        const id = Number(selBtn.getAttribute("data-select-lyric"));
        selectedLyricId = id;
        lyricsWallGrid.querySelectorAll(".lyric-wall-item").forEach((el) => {
          el.classList.toggle("is-selected", Number(el.getAttribute("data-card-id")) === id);
        });
        renderInspector();
        if (isNarrowInspectorViewport()) {
          openMobileDetailModal("lyrics", id);
        }
      }
    });
  }

  // ============================================================
  // MAKER CONCEPT M2 — 3-COLUMN DARKROOM WORKBENCH
  // ============================================================
  function buildM2ThemeAndFontPickers() {
    if (studioThemeGrid) {
      studioThemeGrid.innerHTML = LE.CURATED_THEMES.map(
        (t) => `
          <button type="button" class="m2-theme-tile ${studioTheme === t.id ? "active" : ""}" data-theme="${H.escapeHtml(t.id)}">
            <span class="lc-theme-swatch ${H.escapeHtml(t.swatchClass)}"></span>
            <span>${H.escapeHtml(t.label)}</span>
          </button>
        `
      ).join("");
    }
    if (studioFontGrid) {
      studioFontGrid.innerHTML = LE.FONT_CHOICES.map(
        (f) => `
          <button type="button" class="m2-font-tile ${studioFont === f.id ? "active" : ""}" data-font="${H.escapeHtml(f.id)}">
            <span>${H.escapeHtml(f.label)}</span>
            <span class="m2-font-specimen" style="font-family:${f.family};font-weight:${f.weight};font-style:${f.style};">Aa</span>
          </button>
        `
      ).join("");
    }
  }
  buildM2ThemeAndFontPickers();

  if (m2MobileTabs && studioForm) {
    m2MobileTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-m2-tab]");
      if (!btn) return;
      const tab = btn.getAttribute("data-m2-tab") || "content";
      studioForm.setAttribute("data-active-tab", tab);
      m2MobileTabs.querySelectorAll("[data-m2-tab]").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      if (tab === "preview") {
        window.requestAnimationFrame(() => updateStudioLivePreview(true));
      }
    });
  }

  function renderStudioSpotlightLinesList() {
    if (!studioSpotlightLinesList) return;
    const lines = LE.parseLyricLines(studioLyricsInput ? studioLyricsInput.value : "");
    const rows = [];
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const isDim = studioSpotlightEnabled && studioDimmedLines.has(idx);
      rows.push(`
        <button type="button" class="m2-spot-line-btn ${isDim ? "is-dimmed" : ""}" data-spot-line="${idx}" title="Click to toggle Spotlight dim on this line">
          <span class="m2-spot-dot" aria-hidden="true"></span>
          <span class="m2-spot-line-text">${H.escapeHtml(trimmed)}</span>
        </button>
      `);
    });
    studioSpotlightLinesList.innerHTML = rows.join("");
  }

  function syncStudioControlsUi() {
    if (studioThemeGrid) {
      studioThemeGrid.querySelectorAll("[data-theme]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-theme") === studioTheme);
      });
    }
    if (studioFontGrid) {
      studioFontGrid.querySelectorAll("[data-font]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-font") === studioFont);
      });
    }
    if (studioSchemePills) {
      studioSchemePills.querySelectorAll("[data-scheme]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-scheme") === studioScheme);
      });
    }
    if (studioActiveSchemeLabel) {
      const found = LE.COLOR_SCHEMES.find((s) => s.id === studioScheme);
      studioActiveSchemeLabel.textContent = found ? found.label : "Cover (Auto)";
    }
    if (studioRatioPills) {
      studioRatioPills.querySelectorAll("[data-ratio]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-ratio") === studioRatio);
      });
    }
    if (studioExportDimLabel) {
      const dims = studioRatio === "1:1" ? "1080 × 1080 PX" : "1080 × 1350 PX";
      studioExportDimLabel.textContent = `LIVE PREVIEW · ${dims}`;
    }

    if (studioSizeControls.lyrics.input) studioSizeControls.lyrics.input.value = String(studioSizes.lyrics);
    if (studioSizeControls.lineHeight.input) studioSizeControls.lineHeight.input.value = String(studioSizes.lineHeight);
    if (studioSizeControls.lineHeight.val) {
      studioSizeControls.lineHeight.val.textContent = `${(studioSizes.lineHeight / 100).toFixed(2)}×`;
    }
    if (studioSizeControls.cover.input) studioSizeControls.cover.input.value = String(studioSizes.cover);
    if (studioSizeControls.cover.val) studioSizeControls.cover.val.textContent = `${studioSizes.cover}%`;
    if (studioSizeControls.padding.input) studioSizeControls.padding.input.value = String(studioSizes.padding);
    if (studioSizeControls.padding.val) studioSizeControls.padding.val.textContent = `${studioSizes.padding}%`;
    if (studioSizeControls.shadow.input) studioSizeControls.shadow.input.value = String(studioSizes.shadow);
    if (studioSizeControls.shadow.val) studioSizeControls.shadow.val.textContent = `${studioSizes.shadow}%`;

    if (studioToggleAlbumYearBtn) {
      studioToggleAlbumYearBtn.classList.toggle("is-on", studioShowAlbumYear);
      studioToggleAlbumYearBtn.setAttribute("aria-pressed", String(studioShowAlbumYear));
      studioToggleAlbumYearBtn.textContent = studioShowAlbumYear ? "✓ Album + Year" : "Album + Year";
    }
    if (studioToggleGenresBtn) {
      studioToggleGenresBtn.classList.toggle("is-on", studioShowGenres);
      studioToggleGenresBtn.setAttribute("aria-pressed", String(studioShowGenres));
      studioToggleGenresBtn.textContent = studioShowGenres ? "✓ Spin Genres" : "Spin Genres";
    }
    if (studioToggleSpotlightBtn) {
      studioToggleSpotlightBtn.classList.toggle("is-on", studioSpotlightEnabled);
      studioToggleSpotlightBtn.setAttribute("aria-pressed", String(studioSpotlightEnabled));
      studioToggleSpotlightBtn.textContent = studioSpotlightEnabled ? "✓ Spotlight Lines" : "Spotlight Lines";
    }
    if (studioCycleBarBtn) {
      const label = studioBarMode === "custom" ? "Left Bar: Custom" : studioBarMode === "auto" ? "Left Bar: Auto" : "Left Bar: None";
      studioCycleBarBtn.textContent = label;
      studioCycleBarBtn.classList.toggle("is-on", studioBarMode !== "none");
    }
    if (studioAccentSwatch) {
      studioAccentSwatch.style.display = studioBarMode === "custom" ? "inline-flex" : "none";
    }
    if (studioAccentInput && studioBarMode === "custom") {
      studioAccentInput.value = studioAccentCustom;
    }

    if (studioCoverThumbPreview && studioCoverUrlInput) {
      studioCoverThumbPreview.src = normalizeCoverUrl(studioCoverUrlInput.value);
    }

    renderStudioSpotlightLinesList();
  }

  function getStudioDraftCard() {
    const accentVal =
      studioBarMode === "custom"
        ? studioAccentCustom
        : studioBarMode === "auto"
        ? "auto"
        : "none";

    return {
      spin_id: studioSpinIdInput && studioSpinIdInput.value ? Number(studioSpinIdInput.value) : null,
      song_title: studioSongInput ? studioSongInput.value.trim() : "",
      artist_name: studioArtistInput ? studioArtistInput.value.trim() : "",
      album_title: studioAlbumInput && studioAlbumInput.value.trim() ? studioAlbumInput.value.trim() : null,
      release_year: studioYearInput && studioYearInput.value ? Number(studioYearInput.value) : null,
      cover_url: studioCoverUrlInput && studioCoverUrlInput.value.trim() ? studioCoverUrlInput.value.trim() : null,
      lyrics: studioLyricsInput ? studioLyricsInput.value : "",
      tags: studioTagsManager.getTags(),
      card_theme: studioTheme,
      color_scheme: studioScheme,
      aspect_ratio: studioRatio,
      accent_color: accentVal,
      element_sizes: {
        lyrics: studioSizes.lyrics,
        lineHeight: studioSizes.lineHeight,
        cover: studioSizes.cover,
        header: studioSizes.header,
        padding: studioSizes.padding,
        icon: studioSizes.icon,
        shadow: studioSizes.shadow,
        font: studioFont,
        scheme: studioScheme,
        spotlightEnabled: studioSpotlightEnabled,
        spotlightDimmedLines: Array.from(studioDimmedLines).sort((a, b) => a - b),
        showAlbumYear: studioShowAlbumYear,
        showGenres: studioShowGenres,
        genresMeta: studioGenresMetaInput ? studioGenresMetaInput.value.trim() : ""
      }
    };
  }

  let studioPreviewRaf = 0;
  function updateStudioLivePreview() {
    if (!studioPreviewMount) return;
    const draft = getStudioDraftCard();
    studioPreviewMount.innerHTML = LE.buildLyricCardCanvasHtml(draft, {
      extraAttrs: 'id="studioLivePreviewCanvas"',
      spinsById,
      interactiveSpotlight: true
    });
    const canvas = document.getElementById("studioLivePreviewCanvas");
    if (canvas) {
      const px = LE.fitLyricCardElement(canvas);
      if (studioSizeControls.lyrics.val) {
        studioSizeControls.lyrics.val.textContent = px
          ? `${studioSizes.lyrics}% · ${px}px`
          : `${studioSizes.lyrics}%`;
      }
      const coverEl = canvas.querySelector(".lc-cover");
      if (coverEl && coverEl.complete && coverEl.naturalWidth > 0 && window.__handleLyricCoverLoad) {
        window.__handleLyricCoverLoad(coverEl);
      }
    }
  }

  function scheduleStudioPreview() {
    if (studioPreviewRaf) return;
    studioPreviewRaf = window.requestAnimationFrame(() => {
      studioPreviewRaf = 0;
      updateStudioLivePreview();
    });
  }

  function toggleSpotlightLine(idx) {
    if (!Number.isInteger(idx) || idx < 0) return;
    if (!studioSpotlightEnabled) {
      studioSpotlightEnabled = true;
    }
    if (studioDimmedLines.has(idx)) studioDimmedLines.delete(idx);
    else studioDimmedLines.add(idx);
    syncStudioControlsUi();
    updateStudioLivePreview();
  }

  function applySpinPrefillToStudio(spin) {
    if (!spin) return;
    if (spin.id) {
      studioSpinIdInput.value = String(spin.id);
      if (studioLinkedBadge) {
        studioLinkedBadge.textContent = `Linked #${spin.id}`;
        studioLinkedBadge.style.display = "inline";
      }
      if (studioClearSpinBtn) studioClearSpinBtn.style.display = "inline";
    }
    if (studioArtistInput) studioArtistInput.value = spin.artist || "";
    if (studioAlbumInput) studioAlbumInput.value = spin.title || "";
    if (studioYearInput) studioYearInput.value = spin.year || "";
    if (studioCoverUrlInput) studioCoverUrlInput.value = normalizeCoverUrl(spin.cover_url || "");
    if (studioSpinSearchInput) {
      studioSpinSearchInput.value = `${spin.artist || ""} — ${spin.title || ""}${spin.year ? ` (${spin.year})` : ""}`;
    }
    const genresStr = LE.formatSpinGenres(spin);
    if (studioGenresMetaInput && genresStr) {
      studioGenresMetaInput.value = genresStr;
      if (studioGenresSourceBadge) studioGenresSourceBadge.style.display = "inline";
    }
    syncStudioControlsUi();
    updateStudioLivePreview();
  }

  function openStudioModalNew(prefillSpin = null) {
    if (!isAdmin || !studioModal || !studioForm) return;
    studioForm.reset();
    studioForm.setAttribute("data-active-tab", "content");
    studioEditingId.value = "";
    studioSpinIdInput.value = "";
    if (studioLinkedBadge) studioLinkedBadge.style.display = "none";
    if (studioClearSpinBtn) studioClearSpinBtn.style.display = "none";
    if (studioGenresSourceBadge) studioGenresSourceBadge.style.display = "none";
    studioTagsManager.setTags([]);

    studioTheme = "cover-blur";
    studioScheme = "cover";
    studioRatio = "4:5";
    studioFont = "jakarta";
    studioBarMode = "none";
    studioAccentCustom = "#10b981";
    studioSpotlightEnabled = false;
    studioDimmedLines = new Set();
    studioShowAlbumYear = true;
    studioShowGenres = true;
    studioSizes = {
      lyrics: LE.DEFAULT_OPTIONS.lyrics,
      lineHeight: LE.DEFAULT_OPTIONS.lineHeight,
      cover: LE.DEFAULT_OPTIONS.cover,
      header: LE.DEFAULT_OPTIONS.header,
      padding: LE.DEFAULT_OPTIONS.padding,
      icon: LE.DEFAULT_OPTIONS.icon,
      shadow: LE.DEFAULT_OPTIONS.shadow
    };

    if (studioHeading) {
      studioHeading.innerHTML = `<img src="assets/icons/aero/audio.png" alt="" class="w7-title-icon" aria-hidden="true"><span>Lyric Card Studio &mdash; New Card</span>`;
    }
    syncStudioControlsUi();
    if (prefillSpin) applySpinPrefillToStudio(prefillSpin);
    studioModal.style.display = "flex";
    window.requestAnimationFrame(() => updateStudioLivePreview());
    setTimeout(() => studioSongInput && studioSongInput.focus(), 40);
  }

  function openStudioModalForCard(card) {
    if (!isAdmin || !studioModal || !studioForm) return;
    studioForm.reset();
    studioForm.setAttribute("data-active-tab", "content");
    studioEditingId.value = String(card.id);
    studioSpinIdInput.value = card.spin_id ? String(card.spin_id) : "";

    if (card.spin_id && spinsById.has(Number(card.spin_id))) {
      const s = spinsById.get(Number(card.spin_id));
      if (studioSpinSearchInput) studioSpinSearchInput.value = `${s.artist} — ${s.title}${s.year ? ` (${s.year})` : ""}`;
      if (studioLinkedBadge) {
        studioLinkedBadge.textContent = `Linked #${card.spin_id}`;
        studioLinkedBadge.style.display = "inline";
      }
      if (studioClearSpinBtn) studioClearSpinBtn.style.display = "inline";
    } else {
      if (studioLinkedBadge) studioLinkedBadge.style.display = "none";
      if (studioClearSpinBtn) studioClearSpinBtn.style.display = "none";
    }

    const opts = LE.normalizeCardOptions(card);
    studioSongInput.value = card.song_title || "";
    studioArtistInput.value = card.artist_name || "";
    studioAlbumInput.value = card.album_title || "";
    studioYearInput.value = card.release_year || "";
    studioCoverUrlInput.value = normalizeCoverUrl(card.cover_url || "");
    studioLyricsInput.value = card.lyrics || "";
    studioGenresMetaInput.value = LE.resolveCardGenresText(card, spinsById);
    if (studioGenresSourceBadge) {
      studioGenresSourceBadge.style.display = Boolean(card.spin_id && !opts.genresMeta) ? "inline" : "none";
    }
    studioTagsManager.setTags(card.tags || []);

    studioTheme = LE.resolveRenderTheme(card.card_theme);
    studioScheme = opts.scheme;
    studioRatio = card.aspect_ratio === "1:1" ? "1:1" : "4:5";
    studioFont = opts.font;
    studioBarMode = LE.resolveBarMode(card);
    studioAccentCustom = studioBarMode === "custom" ? card.accent_color : "#10b981";
    studioSpotlightEnabled = opts.spotlightEnabled;
    studioDimmedLines = new Set(opts.spotlightDimmedLines);
    studioShowAlbumYear = opts.showAlbumYear;
    studioShowGenres = opts.showGenres;
    studioSizes = {
      lyrics: opts.lyrics,
      lineHeight: opts.lineHeight,
      cover: opts.cover,
      header: opts.header,
      padding: opts.padding,
      icon: opts.icon,
      shadow: opts.shadow
    };

    if (studioHeading) {
      studioHeading.innerHTML = `<img src="assets/icons/aero/audio.png" alt="" class="w7-title-icon" aria-hidden="true"><span>Lyric Card Studio &mdash; ${H.escapeHtml(card.song_title)}</span>`;
    }
    syncStudioControlsUi();
    studioModal.style.display = "flex";
    window.requestAnimationFrame(() => updateStudioLivePreview());
  }

  function closeStudioModal() {
    if (studioModal) studioModal.style.display = "none";
  }

  if (openNewLyricStudioBtn) openNewLyricStudioBtn.addEventListener("click", () => openStudioModalNew());
  if (closeStudioModalBtn) closeStudioModalBtn.addEventListener("click", closeStudioModal);

  [
    studioSongInput,
    studioArtistInput,
    studioAlbumInput,
    studioYearInput,
    studioGenresMetaInput,
    studioCoverUrlInput
  ].forEach((el) => {
    if (el) {
      el.addEventListener("input", () => {
        if (el === studioCoverUrlInput && studioCoverThumbPreview) {
          studioCoverThumbPreview.src = normalizeCoverUrl(studioCoverUrlInput.value);
        }
        if (el === studioGenresMetaInput && studioGenresSourceBadge) {
          studioGenresSourceBadge.style.display = "none";
        }
        scheduleStudioPreview();
      });
    }
  });

  if (studioLyricsInput) {
    studioLyricsInput.addEventListener("input", () => {
      renderStudioSpotlightLinesList();
      scheduleStudioPreview();
    });
  }

  if (studioSpotlightLinesList) {
    studioSpotlightLinesList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-spot-line]");
      if (!btn) return;
      toggleSpotlightLine(Number(btn.getAttribute("data-spot-line")));
    });
  }

  if (studioPreviewMount) {
    studioPreviewMount.addEventListener("click", (e) => {
      const lineEl = e.target.closest("[data-spotlight-interactive]");
      if (!lineEl) return;
      toggleSpotlightLine(Number(lineEl.getAttribute("data-line-idx")));
    });
  }

  if (studioThemeGrid) {
    studioThemeGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme]");
      if (!btn) return;
      studioTheme = btn.getAttribute("data-theme") || "cover-blur";
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioFontGrid) {
    studioFontGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-font]");
      if (!btn) return;
      studioFont = btn.getAttribute("data-font") || "jakarta";
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioSchemePills) {
    studioSchemePills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-scheme]");
      if (!btn) return;
      studioScheme = btn.getAttribute("data-scheme") || "cover";
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioRatioPills) {
    studioRatioPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ratio]");
      if (!btn) return;
      studioRatio = btn.getAttribute("data-ratio") || "4:5";
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  Object.entries(studioSizeControls).forEach(([key, pair]) => {
    if (!pair.input) return;
    pair.input.addEventListener("input", () => {
      const val = Number(pair.input.value);
      if (!Number.isFinite(val)) return;
      studioSizes[key] = val;
      if (key === "lineHeight" && pair.val) {
        pair.val.textContent = `${(val / 100).toFixed(2)}×`;
      } else if (key !== "lyrics" && pair.val) {
        pair.val.textContent = `${val}%`;
      }
      scheduleStudioPreview();
    });
  });

  if (studioResetSizesBtn) {
    studioResetSizesBtn.addEventListener("click", () => {
      studioSizes = {
        lyrics: LE.DEFAULT_OPTIONS.lyrics,
        lineHeight: LE.DEFAULT_OPTIONS.lineHeight,
        cover: LE.DEFAULT_OPTIONS.cover,
        header: LE.DEFAULT_OPTIONS.header,
        padding: LE.DEFAULT_OPTIONS.padding,
        icon: LE.DEFAULT_OPTIONS.icon,
        shadow: LE.DEFAULT_OPTIONS.shadow
      };
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioToggleAlbumYearBtn) {
    studioToggleAlbumYearBtn.addEventListener("click", () => {
      studioShowAlbumYear = !studioShowAlbumYear;
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioToggleGenresBtn) {
    studioToggleGenresBtn.addEventListener("click", () => {
      studioShowGenres = !studioShowGenres;
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioToggleSpotlightBtn) {
    studioToggleSpotlightBtn.addEventListener("click", () => {
      studioSpotlightEnabled = !studioSpotlightEnabled;
      if (studioSpotlightEnabled && studioDimmedLines.size === 0) {
        studioDimmedLines.add(0);
      }
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioCycleBarBtn) {
    studioCycleBarBtn.addEventListener("click", () => {
      const order = ["none", "auto", "custom"];
      studioBarMode = order[(order.indexOf(studioBarMode) + 1) % order.length];
      syncStudioControlsUi();
      updateStudioLivePreview();
    });
  }

  if (studioAccentInput) {
    studioAccentInput.addEventListener("input", () => {
      studioAccentCustom = studioAccentInput.value;
      studioBarMode = "custom";
      scheduleStudioPreview();
    });
  }

  // Spin Search Prefill Dropdown in M2 Studio
  function renderStudioSpinDropdown() {
    if (!studioSpinDropdown || !studioSpinSearchInput) return;
    const q = studioSpinSearchInput.value.trim().toLowerCase();
    const matches = (q
      ? allSpins.filter(
          (s) =>
            String(s.artist || "").toLowerCase().includes(q) ||
            String(s.title || "").toLowerCase().includes(q)
        )
      : allSpins
    ).slice(0, 14);

    if (!matches.length) {
      studioSpinDropdown.style.display = "none";
      return;
    }

    studioSpinDropdown.innerHTML = matches
      .map(
        (s) => `
      <div class="aero-autocomplete-item" data-spin-pick="${s.id}">
        <strong>${H.escapeHtml(s.artist)}</strong> &mdash; ${H.escapeHtml(s.title)}${s.year ? ` (${H.escapeHtml(s.year)})` : ""}
      </div>
    `
      )
      .join("");
    studioSpinDropdown.style.display = "block";
  }

  if (studioSpinSearchInput && studioSpinDropdown) {
    studioSpinSearchInput.addEventListener("input", renderStudioSpinDropdown);
    studioSpinSearchInput.addEventListener("focus", renderStudioSpinDropdown);
    studioSpinDropdown.addEventListener("mousedown", (e) => {
      const item = e.target.closest("[data-spin-pick]");
      if (!item) return;
      e.preventDefault();
      const spin = spinsById.get(Number(item.getAttribute("data-spin-pick")));
      if (spin) applySpinPrefillToStudio(spin);
      studioSpinDropdown.style.display = "none";
    });
    document.addEventListener("click", (e) => {
      if (!studioSpinSearchInput.contains(e.target) && !studioSpinDropdown.contains(e.target)) {
        studioSpinDropdown.style.display = "none";
      }
    });
  }

  if (studioClearSpinBtn) {
    studioClearSpinBtn.addEventListener("click", () => {
      studioSpinIdInput.value = "";
      if (studioSpinSearchInput) studioSpinSearchInput.value = "";
      if (studioLinkedBadge) studioLinkedBadge.style.display = "none";
      if (studioGenresSourceBadge) studioGenresSourceBadge.style.display = "none";
      studioClearSpinBtn.style.display = "none";
    });
  }

  if (studioCopyImageBtn) {
    studioCopyImageBtn.addEventListener("click", async () => {
      const node = document.getElementById("studioLivePreviewCanvas");
      if (node) await runCopyImage(node);
    });
  }

  if (studioDownloadPngBtn) {
    studioDownloadPngBtn.addEventListener("click", async () => {
      const node = document.getElementById("studioLivePreviewCanvas");
      if (node) await runDownloadPng(node, studioArtistInput.value, studioSongInput.value);
    });
  }

  if (studioForm) {
    studioForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !isAdmin) return;
      const danglingTagInput = document.getElementById("studioTagsInput");
      if (danglingTagInput && danglingTagInput.value.trim()) {
        studioTagsManager.addCurrentTag();
      }
      const draft = getStudioDraftCard();
      if (!draft.song_title || !draft.artist_name || !draft.lyrics.trim()) {
        showToast("Missing Fields", "Song Title, Artist, and Lyrics are required.");
        return;
      }

      studioSaveBtn.disabled = true;
      try {
        const editId = studioEditingId.value ? Number(studioEditingId.value) : null;
        const persist = async (payload) =>
          editId
            ? sb.from("lyric_cards").update(payload).eq("id", editId).select().single()
            : sb.from("lyric_cards").insert(payload).select().single();

        const { data, error } = await persist(draft);
        if (error) {
          const msg = String(error.message || "");
          if (msg.toLowerCase().includes("card_theme_check") && draft.card_theme === "smoked-aero") {
            throw new Error("Run sql/035_lyric_cards_studio_v2.sql in Supabase first to save the Smoked Aero theme.");
          }
          throw error;
        }

        if (editId) {
          lyricCards = lyricCards.map((c) => (Number(c.id) === editId ? data : c));
          showToast("Lyric Card Updated", `"${data.song_title}" saved.`);
        } else {
          lyricCards.unshift(data);
          selectedLyricId = data.id;
          showToast("Saved to Wall", `"${data.song_title}" added to Lyric Cards.`);
        }
        closeStudioModal();
        if (activeView !== "lyrics") {
          activeView = "lyrics";
          syncUrlView();
        }
        renderAll();
      } catch (err) {
        showToast("Save Failed", err.message || "Could not save lyric card.");
      } finally {
        studioSaveBtn.disabled = false;
      }
    });
  }

  async function deleteLyricCard(card) {
    if (!sb || !isAdmin) return;
    const ok = await askAeroConfirm(
      "Delete Lyric Card",
      `Delete "${card.song_title}" by ${card.artist_name} from Lyric Cards?`,
      "Delete"
    );
    if (!ok) return;

    const { error } = await sb.from("lyric_cards").delete().eq("id", card.id);
    if (error) {
      showToast("Delete Failed", error.message);
      return;
    }
    lyricCards = lyricCards.filter((c) => Number(c.id) !== Number(card.id));
    if (Number(selectedLyricId) === Number(card.id)) {
      selectedLyricId = lyricCards[0] ? lyricCards[0].id : null;
    }
    renderAll();
    showToast("Deleted", `"${card.song_title}" removed.`);
  }

  function tryConsumePendingSpinId() {
    if (!pendingSpinIdFromUrl || !isAdmin) return;
    const spin = spinsById.get(Number(pendingSpinIdFromUrl));
    pendingSpinIdFromUrl = null;
    if (spin) {
      activeView = "lyrics";
      syncUrlView();
      renderAll();
      openStudioModalNew(spin);
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("spin_id");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      } catch (_) {}
    }
  }

  // ============================================================
  // R2 Cover Upload & Mirror Helper (Shared across Studio + Core Modals)
  // ============================================================
  function bindR2CoverControls({ uploadBtn, fileInput, mirrorBtn, urlInput, prefix, getMeta, onUpdated }) {
    if (uploadBtn && fileInput && urlInput) {
      uploadBtn.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        uploadBtn.disabled = true;
        try {
          const token = await getAdminAccessToken();
          const meta = getMeta ? getMeta() : {};
          const artistSlug = sanitizeFilenameSlug(meta.artist);
          const titleSlug = sanitizeFilenameSlug(meta.title);
          const ext =
            typeof Shared.getImageExtFromMime === "function"
              ? Shared.getImageExtFromMime(file.type, file.name)
              : (file.name.split(".").pop() || "jpg").toLowerCase();
          const filename = `${prefix}_${artistSlug}_${titleSlug}_${Date.now()}.${ext}`;
          const uploadedUrl =
            typeof Shared.r2UploadBlob === "function"
              ? await Shared.r2UploadBlob({
                  endpoint: R2_UPLOAD_ENDPOINT,
                  token,
                  blobOrFile: file,
                  folder: "covers",
                  filename
                })
              : null;
          if (!uploadedUrl) throw new Error("R2 upload helper unavailable.");
          urlInput.value = uploadedUrl;
          if (onUpdated) onUpdated(uploadedUrl);
          showToast("Cover Uploaded", "Saved to Cloudflare R2.");
        } catch (err) {
          showToast("Upload Failed", err.message || "Could not upload cover.");
        } finally {
          uploadBtn.disabled = false;
          fileInput.value = "";
        }
      });
    }

    if (mirrorBtn && urlInput) {
      mirrorBtn.addEventListener("click", async () => {
        const rawUrl = urlInput.value.trim();
        if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
          showToast("Invalid URL", "Paste an external http/https cover URL first.");
          return;
        }
        if (typeof Shared.isHostedAssetUrl === "function" && Shared.isHostedAssetUrl(rawUrl)) {
          const norm = normalizeCoverUrl(rawUrl);
          urlInput.value = norm;
          if (onUpdated) onUpdated(norm);
          showToast("Already Hosted", "Cover URL is already on Cloudflare R2.");
          return;
        }
        mirrorBtn.disabled = true;
        try {
          const token = await getAdminAccessToken();
          const meta = getMeta ? getMeta() : {};
          const artistSlug = sanitizeFilenameSlug(meta.artist);
          const titleSlug = sanitizeFilenameSlug(meta.title);
          const ext =
            typeof Shared.getImageExtFromMime === "function"
              ? Shared.getImageExtFromMime("", rawUrl)
              : "jpg";
          const filename = `${prefix}_${artistSlug}_${titleSlug}_${Date.now()}.${ext}`;
          const mirroredUrl =
            typeof Shared.r2MirrorUrl === "function"
              ? await Shared.r2MirrorUrl({
                  endpoint: R2_UPLOAD_ENDPOINT,
                  token,
                  sourceUrl: rawUrl,
                  folder: "covers",
                  filename
                })
              : null;
          if (!mirroredUrl) throw new Error("R2 mirror helper unavailable.");
          urlInput.value = mirroredUrl;
          if (onUpdated) onUpdated(mirroredUrl);
          showToast("Mirrored to R2", "Cover cached on assets.sosaspeaks.org.");
        } catch (err) {
          showToast("Mirror Failed", err.message || "Could not mirror cover.");
        } finally {
          mirrorBtn.disabled = false;
        }
      });
    }
  }

  bindR2CoverControls({
    uploadBtn: studioUploadCoverBtn,
    fileInput: studioCoverFileInput,
    mirrorBtn: studioMirrorR2Btn,
    urlInput: studioCoverUrlInput,
    prefix: "lyric",
    getMeta: () => ({
      artist: studioArtistInput ? studioArtistInput.value.trim() : "",
      title: studioSongInput ? studioSongInput.value.trim() : ""
    }),
    onUpdated: (url) => {
      if (studioCoverThumbPreview) studioCoverThumbPreview.src = normalizeCoverUrl(url);
      updateStudioLivePreview();
    }
  });

  bindR2CoverControls({
    uploadBtn: customUploadCoverBtn,
    fileInput: customCoverFileInput,
    mirrorBtn: customMirrorR2Btn,
    urlInput: customCoverUrlInput,
    prefix: "core",
    getMeta: () => ({
      artist: customArtistInput ? customArtistInput.value.trim() : "",
      title: customTitleInput ? customTitleInput.value.trim() : ""
    })
  });

  bindR2CoverControls({
    uploadBtn: editUploadCoverBtn,
    fileInput: editCoverFileInput,
    mirrorBtn: editMirrorR2Btn,
    urlInput: editCoverUrlInput,
    prefix: "core",
    getMeta: () => {
      const raw = coreItems.find((x) => Number(x.id) === Number(editItemIdInput.value));
      return { artist: raw ? raw.artist : "", title: raw ? raw.title : "" };
    }
  });

  // ============================================================
  // CORE ADMIN: Edit Mode, Album Bank Drawer, Custom Album, Item Edit, Tags
  // ============================================================
  let editModalSelectedTags = [];

  function enterEditMode() {
    if (!isAdmin) return;
    isEditMode = true;
    isBankOpen = true;
    savedOrderSnapshot = coreItems.map((it) => ({ id: it.id, position: it.position }));
    renderAll();
    renderBankDrawer();
    if (window.SosaAeroSelect && bankSortSelect) {
      window.SosaAeroSelect.enhance(bankSortSelect);
      window.SosaAeroSelect.sync(bankSortSelect);
    }
  }

  function exitEditMode(restorePositions) {
    if (restorePositions && savedOrderSnapshot.length) {
      const snapMap = new Map(savedOrderSnapshot.map((s) => [Number(s.id), s.position]));
      coreItems = coreItems.map((it) => ({
        ...it,
        position: snapMap.has(Number(it.id)) ? snapMap.get(Number(it.id)) : it.position
      }));
    }
    isEditMode = false;
    isBankOpen = false;
    renderAll();
  }

  async function saveGridOrder() {
    if (!sb || !isAdmin) return;
    const sorted = [...coreItems].sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0));
    const results = await Promise.all(
      sorted.map((it, idx) =>
        sb.from("sosa_core").update({ position: idx, updated_at: new Date().toISOString() }).eq("id", it.id)
      )
    );
    const err = results.find((r) => r.error);
    if (err) {
      showToast("Save Failed", err.error.message || "Could not update order.");
      return;
    }
    coreItems = sorted.map((it, idx) => ({ ...it, position: idx }));
    savedOrderSnapshot = coreItems.map((it) => ({ id: it.id, position: it.position }));
    isEditMode = false;
    isBankOpen = false;
    renderAll();
    showToast("Sosa-Core Saved", "Grid order updated successfully.");
  }

  function toggleBankDrawer() {
    if (!(isAdmin && isEditMode)) return;
    isBankOpen = !isBankOpen;
    updateAdminVisibility();
    if (isBankOpen) renderBankDrawer();
  }

  if (editModeBtn) editModeBtn.addEventListener("click", enterEditMode);
  if (cancelEditBtn) cancelEditBtn.addEventListener("click", () => exitEditMode(true));
  if (saveOrderBtn) saveOrderBtn.addEventListener("click", saveGridOrder);
  if (toggleBankBtn) toggleBankBtn.addEventListener("click", toggleBankDrawer);
  if (bankEdgeTab) bankEdgeTab.addEventListener("click", toggleBankDrawer);

  function getDeduplicatedBankSpins() {
    const map = new Map();
    for (const spin of allSpins) {
      const key = H.normalizeAlbumKey(spin.artist, spin.title);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, spin);
        continue;
      }
      const curTime = Date.parse(spin.log_date || "") || 0;
      const prevTime = Date.parse(existing.log_date || "") || 0;
      if (curTime > prevTime || (curTime === prevTime && Number(spin.id) > Number(existing.id))) {
        map.set(key, spin);
      }
    }
    return Array.from(map.values());
  }

  function renderBankDrawer() {
    if (!bankListEl) return;
    const query = (bankSearchInput && bankSearchInput.value.trim().toLowerCase()) || "";
    const sortVal = (bankSortSelect && bankSortSelect.value) || "rating-desc";
    if (bankClearSearchBtn) bankClearSearchBtn.style.display = query ? "inline-flex" : "none";

    let list = getDeduplicatedBankSpins();
    if (query) {
      list = list.filter(
        (s) =>
          String(s.artist || "").toLowerCase().includes(query) ||
          String(s.title || "").toLowerCase().includes(query)
      );
    }

    list.sort((a, b) => {
      if (sortVal === "artist-asc") return String(a.artist || "").localeCompare(String(b.artist || ""));
      if (sortVal === "title-asc") return String(a.title || "").localeCompare(String(b.title || ""));
      if (sortVal === "year-desc") return (Number(b.year) || 0) - (Number(a.year) || 0);
      if (sortVal === "recent") return (Date.parse(b.log_date || "") || 0) - (Date.parse(a.log_date || "") || 0);
      return (Number(b.rating) || 0) - (Number(a.rating) || 0);
    });

    if (bankCountBadge) bankCountBadge.textContent = String(list.length);
    if (!list.length) {
      bankListEl.innerHTML = `<div style="padding: 1rem; font-size: 0.78rem; color: #64748b; text-align: center;">No matching albums found.</div>`;
      return;
    }

    bankListEl.innerHTML = list
      .map((s) => {
        const placed = H.isAlbumPlaced(coreItems, { spin_id: s.id, artist: s.artist, title: s.title });
        const fullCover = normalizeCoverUrl(s.cover_url);
        const thumbCover = getCoverThumb(fullCover);
        const fullAttr = thumbCover !== fullCover ? ` data-full-src="${H.escapeHtml(fullCover)}"` : "";
        const ratingText = s.rating ? ` • ★ ${Number(s.rating).toFixed(1)}` : "";
        return `
          <div class="core-bank-item-row ${placed ? "is-placed" : ""}" draggable="${!placed}" data-bank-spin-id="${s.id}">
            <img src="${H.escapeHtml(thumbCover)}"${fullAttr}${coverCorsAttr(thumbCover)} alt="" class="core-bank-thumb" loading="lazy" decoding="async" onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this) : (this.src='${FALLBACK_COVER}')">
            <div class="core-bank-meta">
              <div class="core-bank-title">${H.escapeHtml(s.title)}</div>
              <div class="core-bank-sub">${H.escapeHtml(s.artist)}${ratingText}</div>
            </div>
            <button type="button" class="aero-command-btn core-bank-add-btn" data-add-spin-id="${s.id}" ${placed ? "disabled" : ""}>
              ${placed ? "Added" : "+ Add"}
            </button>
          </div>
        `;
      })
      .join("");
  }

  if (bankSearchInput) bankSearchInput.addEventListener("input", renderBankDrawer);
  if (bankSortSelect) bankSortSelect.addEventListener("change", renderBankDrawer);
  if (bankClearSearchBtn && bankSearchInput) {
    bankClearSearchBtn.addEventListener("click", () => {
      bankSearchInput.value = "";
      renderBankDrawer();
    });
  }

  if (bankListEl) {
    bankListEl.addEventListener("dragstart", (e) => {
      const row = e.target.closest("[data-bank-spin-id]");
      if (!row || row.classList.contains("is-placed")) return;
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", `bank:${row.getAttribute("data-bank-spin-id")}`);
      }
    });
    bankListEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-add-spin-id]");
      if (!btn || btn.disabled) return;
      await addSpinToCore(Number(btn.getAttribute("data-add-spin-id")));
    });
  }

  async function addSpinToCore(spinId) {
    if (!sb || !isAdmin) return;
    const spin = spinsById.get(Number(spinId));
    if (!spin) return;
    if (H.isAlbumPlaced(coreItems, { spin_id: spin.id, artist: spin.artist, title: spin.title })) {
      showToast("Already Added", `${spin.title} is already in Sosa-Core.`);
      return;
    }

    const nextPos = coreItems.reduce((max, it) => Math.max(max, Number(it.position) || 0), -1) + 1;
    const payload = {
      spin_id: spin.id,
      artist: spin.artist,
      title: spin.title,
      release_year: spin.year || null,
      cover_url: spin.cover_url || FALLBACK_COVER,
      rating: spin.rating || null,
      genres: H.toStringArray(spin.genres),
      secondary_genres: H.toStringArray(spin.secondary_genres),
      slot_type: "standard",
      tags: [],
      liner_note: null,
      position: nextPos
    };

    const { data, error } = await sb.from("sosa_core").insert(payload).select().single();
    if (error) {
      showToast("Insert Error", error.message);
      return;
    }

    coreItems.push(data);
    savedOrderSnapshot.push({ id: data.id, position: data.position });
    selectedCoreId = data.id;
    renderAll();
    renderBankDrawer();
    showToast("Added to Sosa-Core", `${spin.title} placed in grid.`);
  }

  async function removeCoreItem(itemId) {
    if (!sb || !isAdmin) return;
    const raw = coreItems.find((x) => Number(x.id) === Number(itemId));
    if (!raw) return;

    const noteMsg = H.sanitizeNote(raw.liner_note)
      ? `Remove "${raw.title}" from Sosa-Core? Its liner note will also be deleted.`
      : `Remove "${raw.title}" from Sosa-Core?`;
    const ok = await askAeroConfirm("Remove Album", noteMsg, "Remove");
    if (!ok) return;

    const { error } = await sb.from("sosa_core").delete().eq("id", raw.id);
    if (error) {
      showToast("Delete Error", error.message);
      return;
    }
    coreItems = coreItems.filter((x) => Number(x.id) !== Number(raw.id));
    savedOrderSnapshot = savedOrderSnapshot.filter((s) => Number(s.id) !== Number(raw.id));
    if (Number(selectedCoreId) === Number(raw.id)) {
      selectedCoreId = coreItems[0] ? coreItems[0].id : null;
    }
    renderAll();
    if (isBankOpen) renderBankDrawer();
    showToast("Removed", `${raw.title} removed from Sosa-Core.`);
  }

  // Custom Album Modal
  function openCustomAlbumModal() {
    if (!customAlbumModal || !customAlbumForm) return;
    customAlbumForm.reset();
    customAlbumModal.style.display = "flex";
    if (customArtistInput) setTimeout(() => customArtistInput.focus(), 40);
  }
  function closeCustomAlbumModal() {
    if (customAlbumModal) customAlbumModal.style.display = "none";
  }
  if (addCustomBtn) addCustomBtn.addEventListener("click", openCustomAlbumModal);
  if (closeCustomAlbumModalBtn) closeCustomAlbumModalBtn.addEventListener("click", closeCustomAlbumModal);
  if (cancelCustomAlbumBtn) cancelCustomAlbumBtn.addEventListener("click", closeCustomAlbumModal);

  if (customAlbumForm) {
    customAlbumForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !isAdmin) return;
      const artist = customArtistInput.value.trim();
      const title = customTitleInput.value.trim();
      if (!artist || !title) return;

      if (H.isAlbumPlaced(coreItems, { spin_id: null, artist, title })) {
        showToast("Already Added", `${title} is already in Sosa-Core.`);
        return;
      }

      const nextPos = coreItems.reduce((max, it) => Math.max(max, Number(it.position) || 0), -1) + 1;
      const ratingVal = customRatingInput.value ? Number(customRatingInput.value) : null;
      const payload = {
        spin_id: null,
        artist,
        title,
        release_year: customYearInput.value ? Number(customYearInput.value) : null,
        cover_url: customCoverUrlInput.value.trim() || FALLBACK_COVER,
        rating: Number.isFinite(ratingVal) ? ratingVal : null,
        genres: H.toStringArray(customGenresInput.value),
        secondary_genres: H.toStringArray(customSecondaryGenresInput.value),
        slot_type: "standard",
        tags: [],
        liner_note: null,
        position: nextPos
      };

      const { data, error } = await sb.from("sosa_core").insert(payload).select().single();
      if (error) {
        showToast("Insert Error", error.message);
        return;
      }
      coreItems.push(data);
      savedOrderSnapshot.push({ id: data.id, position: data.position });
      selectedCoreId = data.id;
      closeCustomAlbumModal();
      renderAll();
      if (isBankOpen) renderBankDrawer();
      showToast("Custom Album Added", `${title} placed in grid.`);
    });
  }

  // Edit Core Item Modal
  function renderEditModalTagChips() {
    if (!editTagsWrap) return;
    const sortedTags = [...allTags].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    if (!sortedTags.length) {
      editTagsWrap.innerHTML = `<span style="font-size:0.75rem; color:#64748b;">No tags yet. Click "Manage / Add Tags" to create one.</span>`;
      return;
    }
    const activeLow = new Set(editModalSelectedTags.map((t) => t.toLowerCase()));
    editTagsWrap.innerHTML = sortedTags
      .map((t) => {
        const selected = activeLow.has(String(t.name).toLowerCase());
        return `<button type="button" class="core-tag-toggle-chip ${selected ? "is-selected" : ""}" data-toggle-tag="${H.escapeHtml(t.name)}" title="${H.escapeHtml(t.description || "")}">${H.escapeHtml(t.name)}</button>`;
      })
      .join("");
  }

  if (editTagsWrap) {
    editTagsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-toggle-tag]");
      if (!btn) return;
      const tagName = btn.getAttribute("data-toggle-tag");
      const exists = editModalSelectedTags.some((t) => t.toLowerCase() === tagName.toLowerCase());
      editModalSelectedTags = exists
        ? editModalSelectedTags.filter((t) => t.toLowerCase() !== tagName.toLowerCase())
        : [...editModalSelectedTags, tagName];
      renderEditModalTagChips();
    });
  }

  function openItemEditModal(itemId) {
    const raw = coreItems.find((x) => Number(x.id) === Number(itemId));
    if (!raw || !itemEditModal) return;
    const resolved = H.resolveCoreItemData(raw, spinsById);

    editItemIdInput.value = String(raw.id);
    if (editAlbumBanner) {
      const bannerCover = normalizeCoverUrl(resolved.cover_url);
      editAlbumBanner.innerHTML = `
        <img src="${H.escapeHtml(bannerCover)}"${coverCorsAttr(bannerCover)} alt="" decoding="async" onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this) : (this.src='${FALLBACK_COVER}')">
        <div>
          <div style="font-weight:800; font-size:0.9rem;">${H.escapeHtml(resolved.title)}</div>
          <div style="font-size:0.76rem; color:#059669; font-weight:600;">${H.escapeHtml(resolved.artist)}</div>
        </div>
      `;
    }

    itemEditForm.querySelectorAll('input[name="coreSlotType"]').forEach((r) => {
      r.checked = r.value === (raw.slot_type || "standard");
    });

    editModalSelectedTags = H.toStringArray(raw.tags);
    renderEditModalTagChips();
    editLinerNote.value = raw.liner_note || "";

    const isLinked = raw.spin_id !== null && raw.spin_id !== undefined && resolved.isSynced;
    if (editSyncedHint) editSyncedHint.style.display = isLinked ? "flex" : "none";
    if (editCustomFieldsWrap) editCustomFieldsWrap.style.display = isLinked ? "none" : "flex";

    if (!isLinked) {
      editRatingInput.value = raw.rating !== null && raw.rating !== undefined ? raw.rating : "";
      editYearInput.value = raw.release_year || "";
      editCoverUrlInput.value = raw.cover_url || "";
      editGenresInput.value = H.toStringArray(raw.genres).join(", ");
      editSecondaryGenresInput.value = H.toStringArray(raw.secondary_genres).join(", ");
    }

    itemEditModal.style.display = "flex";
  }

  function closeItemEditModal() {
    if (itemEditModal) itemEditModal.style.display = "none";
  }
  if (closeItemEditModalBtn) closeItemEditModalBtn.addEventListener("click", closeItemEditModal);
  if (cancelItemEditBtn) cancelItemEditBtn.addEventListener("click", closeItemEditModal);

  if (itemEditForm) {
    itemEditForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !isAdmin) return;
      const itemId = Number(editItemIdInput.value);
      const raw = coreItems.find((x) => Number(x.id) === itemId);
      if (!raw) return;

      const checkedSlot = itemEditForm.querySelector('input[name="coreSlotType"]:checked');
      const updatePayload = {
        slot_type: checkedSlot ? checkedSlot.value : "standard",
        tags: [...editModalSelectedTags],
        liner_note: H.sanitizeNote(editLinerNote.value) || null,
        updated_at: new Date().toISOString()
      };

      const isLinked = raw.spin_id !== null && raw.spin_id !== undefined && spinsById.has(Number(raw.spin_id));
      if (!isLinked) {
        const ratingVal = editRatingInput.value ? Number(editRatingInput.value) : null;
        updatePayload.rating = Number.isFinite(ratingVal) ? ratingVal : null;
        updatePayload.release_year = editYearInput.value ? Number(editYearInput.value) : null;
        updatePayload.cover_url = editCoverUrlInput.value.trim() || FALLBACK_COVER;
        updatePayload.genres = H.toStringArray(editGenresInput.value);
        updatePayload.secondary_genres = H.toStringArray(editSecondaryGenresInput.value);
      }

      const { data, error } = await sb.from("sosa_core").update(updatePayload).eq("id", itemId).select().single();
      if (error) {
        showToast("Update Error", error.message);
        return;
      }
      coreItems = coreItems.map((x) => (Number(x.id) === itemId ? data : x));
      closeItemEditModal();
      renderAll();
      showToast("Card Updated", `${data.title} saved.`);
    });
  }

  // Tag Manager Modal
  function openTagManagerModal() {
    if (!isAdmin || !tagManagerModal) return;
    renderTagManagerList();
    tagManagerModal.style.display = "flex";
  }
  function closeTagManagerModal() {
    if (tagManagerModal) tagManagerModal.style.display = "none";
  }
  if (manageTagsBtn) manageTagsBtn.addEventListener("click", openTagManagerModal);
  if (quickManageTagsBtn) quickManageTagsBtn.addEventListener("click", openTagManagerModal);
  if (closeTagManagerModalBtn) closeTagManagerModalBtn.addEventListener("click", closeTagManagerModal);

  function renderTagManagerList() {
    if (!tagManagerList) return;
    const sorted = [...allTags].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    if (!sorted.length) {
      tagManagerList.innerHTML = `<div style="font-size:0.8rem; color:#64748b;">No tags created yet.</div>`;
      return;
    }

    tagManagerList.innerHTML = sorted
      .map(
        (tag, idx) => `
      <div class="core-tag-mgr-row" data-tag-id="${tag.id}">
        <div class="core-tag-mgr-top">
          <input type="text" class="w7-input-field core-tag-edit-name" value="${H.escapeHtml(tag.name)}" aria-label="Tag name">
          <button type="button" class="aero-command-btn" data-tag-move="up" ${idx === 0 ? "disabled" : ""} title="Move up"><i class='bx bx-chevron-up'></i></button>
          <button type="button" class="aero-command-btn" data-tag-move="down" ${idx === sorted.length - 1 ? "disabled" : ""} title="Move down"><i class='bx bx-chevron-down'></i></button>
        </div>
        <textarea class="w7-input-field core-textarea core-tag-edit-desc" rows="2" placeholder="Tag description..." aria-label="Tag description">${H.escapeHtml(tag.description || "")}</textarea>
        <div class="core-tag-mgr-actions">
          <button type="button" class="aero-command-btn core-danger-btn" data-tag-action="delete"><i class='bx bx-trash'></i> Delete</button>
          <button type="button" class="aero-command-btn save-emerald-btn" data-tag-action="save"><i class='bx bx-save'></i> Save Tag</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  if (tagManagerAddForm) {
    tagManagerAddForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb || !isAdmin) return;
      const name = newTagNameInput.value.trim();
      const description = newTagDescInput.value.trim();
      if (!name) return;

      const nextSort = allTags.reduce((max, t) => Math.max(max, Number(t.sort_order) || 0), -1) + 1;
      const { data, error } = await sb
        .from("sosa_core_tags")
        .insert({ name, description, sort_order: nextSort })
        .select()
        .single();
      if (error) {
        showToast("Tag Error", error.message);
        return;
      }
      allTags.push(data);
      tagManagerAddForm.reset();
      renderTagManagerList();
      renderEditModalTagChips();
      renderAll();
      showToast("Tag Created", `"${name}" added.`);
    });
  }

  if (tagManagerList) {
    tagManagerList.addEventListener("click", async (e) => {
      const row = e.target.closest("[data-tag-id]");
      if (!row || !sb || !isAdmin) return;
      const tagId = Number(row.getAttribute("data-tag-id"));
      const tagObj = allTags.find((t) => Number(t.id) === tagId);
      if (!tagObj) return;

      const moveBtn = e.target.closest("[data-tag-move]");
      if (moveBtn) {
        const dir = moveBtn.getAttribute("data-tag-move");
        const sorted = [...allTags].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
        const idx = sorted.findIndex((t) => Number(t.id) === tagId);
        const swapIdx = dir === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= sorted.length) return;
        const other = sorted[swapIdx];
        await Promise.all([
          sb.from("sosa_core_tags").update({ sort_order: swapIdx }).eq("id", tagObj.id),
          sb.from("sosa_core_tags").update({ sort_order: idx }).eq("id", other.id)
        ]);
        tagObj.sort_order = swapIdx;
        other.sort_order = idx;
        renderTagManagerList();
        renderAll();
        return;
      }

      const actionBtn = e.target.closest("[data-tag-action]");
      if (!actionBtn) return;
      const action = actionBtn.getAttribute("data-tag-action");

      if (action === "save") {
        const newName = row.querySelector(".core-tag-edit-name").value.trim();
        const newDesc = row.querySelector(".core-tag-edit-desc").value.trim();
        if (!newName) return;
        const oldName = tagObj.name;

        const { data, error } = await sb
          .from("sosa_core_tags")
          .update({ name: newName, description: newDesc, updated_at: new Date().toISOString() })
          .eq("id", tagId)
          .select()
          .single();
        if (error) {
          showToast("Tag Save Error", error.message);
          return;
        }

        if (oldName.toLowerCase() !== newName.toLowerCase()) {
          const itemUpdates = H.cascadeTagRenameInItems(coreItems, oldName, newName);
          await Promise.all(
            itemUpdates.map((u) => sb.from("sosa_core").update({ tags: u.tags }).eq("id", u.id))
          );
          const updateMap = new Map(itemUpdates.map((u) => [Number(u.id), u.tags]));
          coreItems = coreItems.map((it) =>
            updateMap.has(Number(it.id)) ? { ...it, tags: updateMap.get(Number(it.id)) } : it
          );
          editModalSelectedTags = editModalSelectedTags.map((t) =>
            t.toLowerCase() === oldName.toLowerCase() ? newName : t
          );
          if (activeCoreTag.toLowerCase() === oldName.toLowerCase()) {
            activeCoreTag = newName;
          }
        }

        allTags = allTags.map((t) => (Number(t.id) === tagId ? data : t));
        renderTagManagerList();
        renderEditModalTagChips();
        renderAll();
        showToast("Tag Updated", `"${newName}" saved.`);
      }

      if (action === "delete") {
        const ok = await askAeroConfirm(
          "Delete Tag",
          `Delete "${tagObj.name}" and remove it from any albums carrying it?`,
          "Delete"
        );
        if (!ok) return;

        const { error } = await sb.from("sosa_core_tags").delete().eq("id", tagId);
        if (error) {
          showToast("Delete Error", error.message);
          return;
        }

        const itemUpdates = H.cascadeTagDeleteInItems(coreItems, tagObj.name);
        await Promise.all(
          itemUpdates.map((u) => sb.from("sosa_core").update({ tags: u.tags }).eq("id", u.id))
        );
        const updateMap = new Map(itemUpdates.map((u) => [Number(u.id), u.tags]));
        coreItems = coreItems.map((it) =>
          updateMap.has(Number(it.id)) ? { ...it, tags: updateMap.get(Number(it.id)) } : it
        );
        editModalSelectedTags = editModalSelectedTags.filter(
          (t) => t.toLowerCase() !== tagObj.name.toLowerCase()
        );
        if (activeCoreTag.toLowerCase() === tagObj.name.toLowerCase()) {
          activeCoreTag = "all";
        }

        allTags = allTags.filter((t) => Number(t.id) !== tagId);
        renderTagManagerList();
        renderEditModalTagChips();
        renderAll();
        showToast("Tag Deleted", `"${tagObj.name}" removed.`);
      }
    });
  }

  // ============================================================
  // Initialize Auth & Load Unified Data
  // ============================================================
  if (sb) {
    const { data } = await sb.auth.getSession();
    isAdmin = isFullAdminSession(data && data.session);
    sb.auth.onAuthStateChange((_event, session) => {
      const nextAdmin = isFullAdminSession(session);
      if (nextAdmin === isAdmin) return;
      isAdmin = nextAdmin;
      renderAll();
      tryConsumePendingSpinId();
    });
    await loadAllData();
  }
});
