// ============================================================
// SOSASPEAKS WRITING STUDIO — ADMIN CONTROLLER
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const STORAGE_BUCKET = "article-images";
  const R2_UPLOAD_ENDPOINT =
    localStorage.getItem("r2_upload_endpoint") || "https://upload.sosaspeaks.org/upload";

  const siteCfg = window.SOSA_SITE_CONFIG;
  const AUTHOR_PRESETS = {
    Sosa: { name: "Sosa", avatar_url: siteCfg?.AUTHOR_AVATARS?.Sosa || "assets/images/authors/sosaicon2.jpg" },
    rawls: { name: "rawls", avatar_url: siteCfg?.AUTHOR_AVATARS?.rawls || "assets/images/authors/rawlsicon1.jpg" },
    "Antoné": { name: "Antoné", avatar_url: siteCfg?.AUTHOR_AVATARS?.["Antoné"] || "assets/images/authors/antoneicon1.jpg" }
  };

  function resolveStudioAuthorAvatar(author) {
    const name = author?.name || "Sosa";
    if (siteCfg && typeof siteCfg.resolveAuthorAvatar === "function") {
      return siteCfg.resolveAuthorAvatar(name, author?.avatar_url);
    }
    return author?.avatar_url || AUTHOR_PRESETS.Sosa.avatar_url;
  }

  const sb =
    typeof window.createSosaSupabaseClient === "function"
      ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase &&
        window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // --- DOM REFERENCES ---
  const lockScreen = document.getElementById("studioLockScreen");
  const workspace = document.getElementById("studioWorkspace");
  const adminTriggerBtn = document.getElementById("adminTriggerBtn");
  const adminLockIcon = document.getElementById("adminLockIcon");
  const studioUserPill = document.getElementById("studioUserPill");
  const studioUserEmail = document.getElementById("studioUserEmail");

  const adminAuthForm = document.getElementById("adminAuthForm");
  const authEmailInput = document.getElementById("authEmailInput");
  const authPasswordInput = document.getElementById("authPasswordInput");
  const togglePassVisibilityBtn = document.getElementById("togglePassVisibilityBtn");
  const togglePassEyeIcon = document.getElementById("togglePassEyeIcon");
  const authErrorMessage = document.getElementById("authErrorMessage");
  const submitAuthBtn = document.getElementById("submitAuthBtn");

  const studioThemeToggle = document.getElementById("studioThemeToggle");

  const studioSplitBody = document.getElementById("studioSplitBody");
  const toggleSidebarBtn = document.getElementById("toggleSidebarBtn");
  const newEssayBtn = document.getElementById("newEssayBtn");
  const saveDraftBtn = document.getElementById("saveDraftBtn");
  const publishBtn = document.getElementById("publishBtn");
  const publishBtnLabel = document.getElementById("publishBtnLabel");
  const unpublishBtn = document.getElementById("unpublishBtn");
  const viewLiveBtn = document.getElementById("viewLiveBtn");
  const deleteEssayBtn = document.getElementById("deleteEssayBtn");

  const activeDocStatusBadge = document.getElementById("activeDocStatusBadge");
  const titleBarSlugPreview = document.getElementById("titleBarSlugPreview");
  const saveStatusPill = document.getElementById("saveStatusPill");
  const saveStatusText = document.getElementById("saveStatusText");

  const sidebarSearchInput = document.getElementById("sidebarSearchInput");
  const sidebarArticleList = document.getElementById("sidebarArticleList");
  const countAllEl = document.getElementById("countAll");
  const countDraftsEl = document.getElementById("countDrafts");
  const countUnlistedEl = document.getElementById("countUnlisted");
  const countPublishedEl = document.getElementById("countPublished");

  const metadataToggleBtn = document.getElementById("metadataToggleBtn");
  const metadataChevron = document.getElementById("metadataChevron");
  const metadataFormBody = document.getElementById("metadataFormBody");

  const metaTitle = document.getElementById("metaTitle");
  const metaTitleSubtitle = document.getElementById("metaTitleSubtitle");
  const metaSlug = document.getElementById("metaSlug");
  const toggleSlugLockBtn = document.getElementById("toggleSlugLockBtn");
  const metaPostType = document.getElementById("metaPostType");
  const metaSubtitle = document.getElementById("metaSubtitle");
  const metaVisibility = document.getElementById("metaVisibility");
  const unlistedSettingsGroup = document.getElementById("unlistedSettingsGroup");
  const unlistedPasscodeStatus = document.getElementById("unlistedPasscodeStatus");
  const metaUnlistedPasscode = document.getElementById("metaUnlistedPasscode");
  const toggleUnlistedPassBtn = document.getElementById("toggleUnlistedPassBtn");
  const toggleUnlistedEyeIcon = document.getElementById("toggleUnlistedEyeIcon");
  const saveUnlistedLockBtn = document.getElementById("saveUnlistedLockBtn");
  const copyUnlistedLinkBtn = document.getElementById("copyUnlistedLinkBtn");
  const studyFieldsGroup = document.getElementById("studyFieldsGroup");
  const metaStudyArtist = document.getElementById("metaStudyArtist");
  const metaStudyAlbum = document.getElementById("metaStudyAlbum");
  const metaStudyYear = document.getElementById("metaStudyYear");

  const companionSongDetails = document.getElementById("companionSongDetails");
  const companionSongBadge = document.getElementById("companionSongBadge");
  const metaSongSpinSearch = document.getElementById("metaSongSpinSearch");
  const metaSongSpinResults = document.getElementById("metaSongSpinResults");
  const clearCompanionSongBtn = document.getElementById("clearCompanionSongBtn");
  const metaSongPreviewCard = document.getElementById("metaSongPreviewCard");
  const metaSongPreviewCover = document.getElementById("metaSongPreviewCover");
  const metaSongPreviewTitle = document.getElementById("metaSongPreviewTitle");
  const metaSongPreviewSub = document.getElementById("metaSongPreviewSub");
  const metaSongPreviewAudioPill = document.getElementById("metaSongPreviewAudioPill");
  const metaSongTitle = document.getElementById("metaSongTitle");
  const metaSongArtist = document.getElementById("metaSongArtist");
  const metaSongAlbum = document.getElementById("metaSongAlbum");
  const metaSongYear = document.getElementById("metaSongYear");
  const metaSongAudioUrl = document.getElementById("metaSongAudioUrl");
  const metaSongCoverUrl = document.getElementById("metaSongCoverUrl");
  const metaSongSpinId = document.getElementById("metaSongSpinId");

  const categoryChipBox = document.getElementById("categoryChipBox");
  const categoryChipInput = document.getElementById("categoryChipInput");
  const authorsChipWrap = document.getElementById("authorsChipWrap");

  const metaReadTime = document.getElementById("metaReadTime");
  const autoReadTimeBtn = document.getElementById("autoReadTimeBtn");
  const metaPublishedAt = document.getElementById("metaPublishedAt");
  const metaReviewRating = document.getElementById("metaReviewRating");
  const metaHeroUrl = document.getElementById("metaHeroUrl");
  const heroImageFileInput = document.getElementById("heroImageFileInput");
  const metaHeroCaption = document.getElementById("metaHeroCaption");
  const metaHeroTintEnabled = document.getElementById("metaHeroTintEnabled");
  const heroTintTitleText = document.getElementById("heroTintTitleText");
  const heroTintSwatchWrap = document.getElementById("heroTintSwatchWrap");
  const heroTintStyleSwitcher = document.getElementById("heroTintStyleSwitcher");
  const metaHeroTintColor = document.getElementById("metaHeroTintColor");
  const heroTintHexLabel = document.getElementById("heroTintHexLabel");
  const resampleHeroTintBtn = document.getElementById("resampleHeroTintBtn");
  const metaHeroTintSecondaryColor = document.getElementById("metaHeroTintSecondaryColor");
  const heroTintSecondaryHexLabel = document.getElementById("heroTintSecondaryHexLabel");
  const resampleHeroTintSecondaryBtn = document.getElementById("resampleHeroTintSecondaryBtn");
  const metaHeroOriginalDims = document.getElementById("metaHeroOriginalDims");

  const bodyHtmlEditor = document.getElementById("bodyHtmlEditor");
  const htmlHighlightLayer = document.getElementById("htmlHighlightLayer");
  const htmlHighlightCode = document.getElementById("htmlHighlightCode");
  const poetryModePill = document.getElementById("poetryModePill");
  const editorStatsText = document.getElementById("editorStatsText");
  const uploadInlineImageBtn = document.getElementById("uploadInlineImageBtn");
  const inlineImageFileInput = document.getElementById("inlineImageFileInput");
  const openAnnotationModalBtn = document.getElementById("openAnnotationModalBtn");
  const openMusicEmbedModalBtn = document.getElementById("openMusicEmbedModalBtn");
  const openYearEndModalBtn = document.getElementById("openYearEndModalBtn");

  const annotationModal = document.getElementById("annotationModal");
  const annotPhraseInput = document.getElementById("annotPhraseInput");
  const annotNoteInput = document.getElementById("annotNoteInput");
  const annotImageUrlInput = document.getElementById("annotImageUrlInput");
  const annotImageFileInput = document.getElementById("annotImageFileInput");
  const annotImageCaptionInput = document.getElementById("annotImageCaptionInput");
  const cancelAnnotationBtn = document.getElementById("cancelAnnotationBtn");
  const confirmAnnotationBtn = document.getElementById("confirmAnnotationBtn");

  const musicEmbedModal = document.getElementById("musicEmbedModal");
  const closeMusicEmbedBtn = document.getElementById("closeMusicEmbedBtn");
  const musicTabSongBtn = document.getElementById("musicTabSongBtn");
  const musicTabSpinBtn = document.getElementById("musicTabSpinBtn");
  const musicTabSongPanel = document.getElementById("musicTabSongPanel");
  const musicTabSpinPanel = document.getElementById("musicTabSpinPanel");
  const musicEmbedSearchInput = document.getElementById("musicEmbedSearchInput");
  const musicStudyTracksSection = document.getElementById("musicStudyTracksSection");
  const musicStudyTracksTitle = document.getElementById("musicStudyTracksTitle");
  const musicStudyTracksList = document.getElementById("musicStudyTracksList");
  const musicPoolTracksTitle = document.getElementById("musicPoolTracksTitle");
  const musicPoolTracksCount = document.getElementById("musicPoolTracksCount");
  const musicPoolTracksList = document.getElementById("musicPoolTracksList");
  const musicManualLabelInput = document.getElementById("musicManualLabelInput");
  const musicManualArtistInput = document.getElementById("musicManualArtistInput");
  const musicManualUrlInput = document.getElementById("musicManualUrlInput");
  const confirmManualSongEmbedBtn = document.getElementById("confirmManualSongEmbedBtn");
  const musicSpinNoteInput = document.getElementById("musicSpinNoteInput");
  const musicSpinListCount = document.getElementById("musicSpinListCount");
  const musicSpinList = document.getElementById("musicSpinList");

  const imageEmbedModal = document.getElementById("imageEmbedModal");
  const imgEmbedModalTitle = document.getElementById("imgEmbedModalTitle");
  const closeImgEmbedBtn = document.getElementById("closeImgEmbedBtn");
  const imgEmbedUrlInput = document.getElementById("imgEmbedUrlInput");
  const imgEmbedUploadBtn = document.getElementById("imgEmbedUploadBtn");
  const imgEmbedPreviewThumb = document.getElementById("imgEmbedPreviewThumb");
  const imgEmbedPreviewMeta = document.getElementById("imgEmbedPreviewMeta");
  const imgEmbedSizeBtns = document.getElementById("imgEmbedSizeBtns");
  const imgEmbedCustomWidth = document.getElementById("imgEmbedCustomWidth");
  const imgEmbedOrigAspect = document.getElementById("imgEmbedOrigAspect");
  const imgEmbedSharpCorners = document.getElementById("imgEmbedSharpCorners");
  const imgEmbedCaptionInput = document.getElementById("imgEmbedCaptionInput");
  const imgEmbedAltInput = document.getElementById("imgEmbedAltInput");
  const cancelImgEmbedBtn = document.getElementById("cancelImgEmbedBtn");
  const confirmImgEmbedBtn = document.getElementById("confirmImgEmbedBtn");

  const yearendBuilderModal = document.getElementById("yearendBuilderModal");
  const yeModalTitleText = document.getElementById("yeModalTitleText");
  const closeYearEndBtn = document.getElementById("closeYearEndBtn");
  const yeYearSelect = document.getElementById("yeYearSelect");
  const yeStatusSelect = document.getElementById("yeStatusSelect");
  const yeQuickStatsPill = document.getElementById("yeQuickStatsPill");
  const yeCategoryRailList = document.getElementById("yeCategoryRailList");
  const yeAddCustomCatBtn = document.getElementById("yeAddCustomCatBtn");
  const yeCatLabelInput = document.getElementById("yeCatLabelInput");
  const yeCatMeaningInput = document.getElementById("yeCatMeaningInput");
  const yeAutoSuggestBtn = document.getElementById("yeAutoSuggestBtn");
  const yeDuplicateToAct3Btn = document.getElementById("yeDuplicateToAct3Btn");
  const yeDeleteCatBtn = document.getElementById("yeDeleteCatBtn");
  const yeCatActSelect = document.getElementById("yeCatActSelect");
  const yeCatKindSelect = document.getElementById("yeCatKindSelect");
  const yeCatReleaseOnlyCheck = document.getElementById("yeCatReleaseOnlyCheck");
  const yeCatReleaseOnlyLabel = document.getElementById("yeCatReleaseOnlyLabel");
  const yeSlotsContainer = document.getElementById("yeSlotsContainer");
  const yeCatHmInput = document.getElementById("yeCatHmInput");
  const yeSaveHintText = document.getElementById("yeSaveHintText");
  const yeSaveBtn = document.getElementById("yeSaveBtn");
  const yeInsertSingleBtn = document.getElementById("yeInsertSingleBtn");
  const yeScaffoldArticleBtn = document.getElementById("yeScaffoldArticleBtn");

  const livePreviewFrame = document.getElementById("livePreviewFrame");
  const previewStylesheetLabel = document.getElementById("previewStylesheetLabel");
  const togglePreviewThemeBtn = document.getElementById("togglePreviewThemeBtn");

  const deleteConfirmModal = document.getElementById("deleteConfirmModal");
  const deleteConfirmMessage = document.getElementById("deleteConfirmMessage");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const studioToast = document.getElementById("studioToast");

  // --- STATE ---
  let isSignedIn = false;
  let isAdmin = false;
  let isInvoiceOnlySession = false;
  let allArticles = [];
  let activeFilterTab = "all";
  let currentArticleId = null;
  let currentPublished = false;
  function safeStudioStorageGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeStudioStorageSet(key, val) {
    try {
      if (val === null || val === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  let currentUnlisted = false;
  let lockedArticleIds = new Set();
  let currentCategories = [];
  let currentAuthors = [{ ...AUTHOR_PRESETS.Sosa }];
  let autoSlugEnabled = true;
  let isDirty = false;
  let isSaving = false;
  let pendingManualSaveOpts = null;
  let editorSessionToken = 0;
  let editRevision = 0;
  let autoSaveTimer = null;
  let previewDebounceTimer = null;
  let previewDarkMode = safeStudioStorageGet("darkMode") === "enabled";
  let previewFrameReady = false;
  let currentPreviewStylesheet = "assets/css/style.css?v=20261231n";

  // --- THEME SYNC ---
  function applyStudioDarkMode(enabled) {
    document.body.classList.toggle("dark-mode", enabled);
    if (studioThemeToggle) {
      studioThemeToggle.classList.toggle("bx-sun", enabled);
    }
  }

  applyStudioDarkMode(safeStudioStorageGet("darkMode") === "enabled");

  if (studioThemeToggle) {
    studioThemeToggle.addEventListener("click", () => {
      const next = !document.body.classList.contains("dark-mode");
      safeStudioStorageSet("darkMode", next ? "enabled" : null);
      applyStudioDarkMode(next);
    });
  }

  // --- UTILITIES ---
  let toastTimer = null;
  function showToast(msg, isError = false) {
    if (!studioToast) return;
    studioToast.textContent = msg;
    studioToast.classList.toggle("is-error", isError);
    studioToast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      studioToast.classList.remove("is-visible");
    }, 3200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeInlineTitle(str) {
    return escapeHtml(str)
      .replace(/&lt;(i|em|b|strong)&gt;/gi, "<$1>")
      .replace(/&lt;\/(i|em|b|strong)&gt;/gi, "</$1>");
  }

  function sanitizeInlineRichText(str) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<span>${str || ""}</span>`, "text/html");
    const root = doc.body.firstChild;
    function cleanNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent);
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      const tag = node.tagName.toLowerCase();
      const inner = Array.from(node.childNodes).map(cleanNode).join("");
      if (["i", "em", "b", "strong"].includes(tag)) {
        return `<${tag}>${inner}</${tag}>`;
      }
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        if (/^(https?:\/\/|\/|#)/i.test(href)) {
          return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${inner}</a>`;
        }
      }
      return inner;
    }
    return root ? Array.from(root.childNodes).map(cleanNode).join("") : "";
  }

  function stripHtml(str) {
    const doc = new DOMParser().parseFromString(String(str || ""), "text/html");
    return (doc.body && doc.body.textContent ? doc.body.textContent : "").trim();
  }

  function slugify(str) {
    return stripHtml(str)
      .toLowerCase()
      .replace(/['’"]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  function normalizeAssetPath(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    if (/^(javascript|vbscript|data):/i.test(trimmed)) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    const normalized = trimmed
      .replace(/^(\.\.\/)+assets\//i, "assets/")
      .replace(/^\/assets\//i, "assets/");
    if (/^assets\//i.test(normalized)) return normalized;
    return "";
  }

  function sanitizeCssUrl(url) {
    const safe = normalizeAssetPath(url);
    if (!safe) return "";
    return safe.replace(/['"()\\\r\n]/g, (ch) => encodeURIComponent(ch));
  }

  function normalizeBodyHtmlAssets(html) {
    return String(html || "").replace(
      /(src|href)=["']((?:\.\.\/)+|\/)?assets\//gi,
      '$1="assets/'
    );
  }

  function preservePoetryLeadingSpaces(line) {
    return line.replace(/^( +)/, (spaces) => "&nbsp;".repeat(spaces.length));
  }

  function formatPoetryBody(html) {
    const normalized = normalizeBodyHtmlAssets(html);
    if (!normalized.trim()) return "";
    const hasBlockTags = /<(?:div|p|h[1-6]|blockquote|ul|ol|figure|section|article|bilingual)\b/i.test(normalized);
    if (hasBlockTags) return normalized;

    return normalized
      .trim()
      .split(/\r?\n[ \t]*\r?\n+/)
      .map((b) => b.replace(/^\r?\n+|\r?\n+$/g, ""))
      .filter((b) => b.trim().length > 0)
      .map((block) => {
        if (/^(?:\*\s*\*\s*\*|\*{3}|-{3})$/.test(block.trim())) {
          return `<div class="poem-break">* * *</div>`;
        }
        const linesHtml = block
          .split(/\r?\n/)
          .map((line) => preservePoetryLeadingSpaces(line))
          .join("<br>\n");
        return `<div class="poem-stanza">\n${linesHtml}\n</div>`;
      })
      .join("\n");
  }

  function enhancePoetryStanzas(container) {
    if (!container) return;
    container.querySelectorAll(".poem-stanza").forEach((stanza) => {
      if (stanza.querySelector("br, p, div")) return;
      const rawHtml = stanza.innerHTML;
      if (!rawHtml.includes("\n")) return;

      const rawLines = rawHtml.split(/\r?\n/);
      while (rawLines.length && !rawLines[0].trim()) rawLines.shift();
      while (rawLines.length && !rawLines[rawLines.length - 1].trim()) rawLines.pop();
      if (!rawLines.length) return;

      const indents = rawLines
        .filter((l) => l.trim().length > 0)
        .map((l) => (l.match(/^( *)/)?.[1].length) || 0);
      const baseIndent = indents.length ? Math.min(...indents) : 0;

      stanza.innerHTML = rawLines
        .map((line) => {
          const stripped = baseIndent > 0 && line.length >= baseIndent ? line.slice(baseIndent) : line;
          return preservePoetryLeadingSpaces(stripped.replace(/\s+$/, ""));
        })
        .join("<br>");
    });
  }

  function clampNum(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => clampNum(v, 0, 255).toString(16).padStart(2, "0")).join("");
  }

  function parseHexColor(hex) {
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function computeHeroTintTokens(hexColor) {
    const rgb = parseHexColor(hexColor);
    if (!rgb) return null;
    const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    const isGray = s < 0.08;
    const ambS = isGray ? s : clampNum(s, 0.36, 0.8);
    const deepS = isGray ? s : clampNum(s, 0.36, 0.72);
    const midS = isGray ? s : clampNum(s, 0.42, 0.78);
    const brightS = isGray ? s : clampNum(s, 0.48, 0.85);

    const ambRgb = hslToRgb(h, ambS, 0.54);
    const deepRgb = hslToRgb(h, deepS, 0.25);
    const midRgb = hslToRgb(h, midS, 0.44);
    const brightRgb = hslToRgb(h, brightS, 0.73);

    return {
      hex: rgbToHex(rgb[0], rgb[1], rgb[2]),
      ambientRgb: `${ambRgb[0]}, ${ambRgb[1]}, ${ambRgb[2]}`,
      deepHex: rgbToHex(deepRgb[0], deepRgb[1], deepRgb[2]),
      midHex: rgbToHex(midRgb[0], midRgb[1], midRgb[2]),
      brightHex: rgbToHex(brightRgb[0], brightRgb[1], brightRgb[2])
    };
  }

  function deriveSecondaryTintHex(primaryHex) {
    const rgb = parseHexColor(primaryHex);
    if (!rgb) return "#0ea5e9";
    const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    const shiftedH = (h + 28 / 360) % 1;
    const nextS = s < 0.08 ? Math.min(0.24, s + 0.12) : clampNum(s * 0.96, 0.38, 0.82);
    const nextL = clampNum(l < 0.35 ? l + 0.16 : l > 0.65 ? l - 0.12 : l + 0.04, 0.34, 0.62);
    return rgbToHex(...hslToRgb(shiftedH, nextS, nextL));
  }

  function normalizeHeroTintStyle(raw) {
    return String(raw || "").trim().toLowerCase() === "immersion" ? "immersion" : "wash";
  }

  function applyHeroColorTint(targetDoc, enabled, hexColor, { secondaryHex = null, style = "wash" } = {}) {
    const body = targetDoc?.body;
    if (!body) return;
    const tokens = enabled ? computeHeroTintTokens(hexColor) : null;
    if (!tokens) {
      body.classList.remove("has-hero-tint", "hero-tint-style-wash", "hero-tint-style-immersion");
      [
        "--hero-tint-rgb", "--hero-tint-hex", "--hero-tint-deep", "--hero-tint-mid", "--hero-tint-bright",
        "--hero-tint2-rgb", "--hero-tint2-hex", "--hero-tint2-deep", "--hero-tint2-mid", "--hero-tint2-bright"
      ].forEach((prop) => body.style.removeProperty(prop));
      return;
    }
    const resolvedSecondaryHex = parseHexColor(secondaryHex) ? secondaryHex : deriveSecondaryTintHex(tokens.hex);
    const tokens2 = computeHeroTintTokens(resolvedSecondaryHex) || tokens;
    const normStyle = normalizeHeroTintStyle(style);

    body.style.setProperty("--hero-tint-rgb", tokens.ambientRgb);
    body.style.setProperty("--hero-tint-hex", tokens.hex);
    body.style.setProperty("--hero-tint-deep", tokens.deepHex);
    body.style.setProperty("--hero-tint-mid", tokens.midHex);
    body.style.setProperty("--hero-tint-bright", tokens.brightHex);

    body.style.setProperty("--hero-tint2-rgb", tokens2.ambientRgb);
    body.style.setProperty("--hero-tint2-hex", tokens2.hex);
    body.style.setProperty("--hero-tint2-deep", tokens2.deepHex);
    body.style.setProperty("--hero-tint2-mid", tokens2.midHex);
    body.style.setProperty("--hero-tint2-bright", tokens2.brightHex);

    body.classList.add("has-hero-tint");
    body.classList.toggle("hero-tint-style-immersion", normStyle === "immersion");
    body.classList.toggle("hero-tint-style-wash", normStyle !== "immersion");
  }

  const heroTintPaletteCache = new Map();
  let heroTintPaletteState = { url: "", index: -1, secondaryIndex: -1 };
  let heroTintColorLockedByArticle = false;
  let heroTintSecondaryLockedByArticle = false;
  let currentHeroTintStyle = "wash";

  function normalizeStudyTintCoverUrl(rawUrl) {
    if (!rawUrl) return "";
    let s = String(rawUrl).trim();
    const pubMatch = s.match(/\/storage\/v1\/object\/public\/(.+)$/i);
    if (pubMatch) {
      const rest = pubMatch[1];
      if (rest.startsWith("covers/") || rest.startsWith("artists/") || rest.startsWith("article-images/")) {
        s = "https://assets.sosaspeaks.org/" + rest;
      }
    }
    return normalizeAssetPath(s);
  }

  function colorDistanceRgb(a, b) {
    const dr = a[0] - b[0];
    const dg = a[1] - b[1];
    const db = a[2] - b[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function loadCorsSafeImageForCanvas(normalizedUrl) {
    return new Promise(async (resolve) => {
      let objectUrl = "";
      const finish = (img) => resolve({ img, cleanup: () => { if (objectUrl) URL.revokeObjectURL(objectUrl); } });

      // 1. Prefer CORS fetch with cache:"no-store" to bypass any stale non-CORS <img> cache entry
      if (/^https?:\/\//i.test(normalizedUrl) && typeof fetch === "function") {
        try {
          const res = await fetch(normalizedUrl, { mode: "cors", credentials: "omit", cache: "no-store" });
          if (res.ok) {
            const blob = await res.blob();
            if (blob && blob.size > 0) {
              objectUrl = URL.createObjectURL(blob);
              const blobImg = new Image();
              blobImg.onload = () => finish(blobImg);
              blobImg.onerror = () => {
                if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = ""; }
                finish(null);
              };
              blobImg.src = objectUrl;
              return;
            }
          }
        } catch (_fetchErr) {
          // Fall through to <img> CORS attempt
        }
      }

      // 2. Fallback: direct Image() with cache-busted CORS request (works for relative same-origin & CORS hosts)
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      if (/^https?:\/\//i.test(normalizedUrl)) {
        const sep = normalizedUrl.includes("?") ? "&" : "?";
        img.src = `${normalizedUrl}${sep}_cors=1`;
      } else {
        img.src = normalizedUrl;
      }
    });
  }

  function extractHeroAccentPalette(imgUrl) {
    return new Promise(async (resolve) => {
      const normalized = normalizeStudyTintCoverUrl(imgUrl);
      if (!normalized) return resolve([]);
      if (heroTintPaletteCache.has(normalized)) {
        return resolve(heroTintPaletteCache.get(normalized));
      }
      const { img, cleanup } = await loadCorsSafeImageForCanvas(normalized);
      if (!img) return resolve([]);
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        const buckets = new Map();
        const neutralBuckets = new Map();
        let sumR = 0, sumG = 0, sumB = 0, count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 180) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (max < 16 || (max > 248 && min > 238)) continue;

          sumR += r; sumG += g; sumB += b; count++;
          const [h, s, l] = rgbToHsl(r, g, b);
          if (s < 0.12) {
            const lBin = Math.min(3, Math.floor(l * 4));
            const nEntry = neutralBuckets.get(lBin) || { count: 0, r: 0, g: 0, b: 0 };
            nEntry.count++;
            nEntry.r += r; nEntry.g += g; nEntry.b += b;
            neutralBuckets.set(lBin, nEntry);
            continue;
          }
          const lumWeight = 1 - Math.abs(l - 0.5) * 1.25;
          const weight = Math.max(0.05, s * s * Math.max(0.22, lumWeight));
          const hueBin = Math.min(35, Math.floor(h * 36));
          const lightTier = l < 0.44 ? 0 : 1;
          const key = `${hueBin}:${lightTier}`;
          const entry = buckets.get(key) || { weight: 0, count: 0, r: 0, g: 0, b: 0 };
          entry.weight += weight;
          entry.count++;
          entry.r += r * weight;
          entry.g += g * weight;
          entry.b += b * weight;
          buckets.set(key, entry);
        }

        const candidates = Array.from(buckets.values())
          .map((entry) => {
            const rgb = [
              Math.round(entry.r / entry.weight),
              Math.round(entry.g / entry.weight),
              Math.round(entry.b / entry.weight)
            ];
            const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
            const score = entry.weight * Math.pow(Math.max(1, entry.count), 0.2);
            return { rgb, hex: rgbToHex(rgb[0], rgb[1], rgb[2]), h, s, l, score };
          })
          .sort((a, b) => b.score - a.score);

        const picked = [];
        const tryPush = (cand, minRgbDist, minHueDeg) => {
          if (picked.length >= 8) return;
          for (const existing of picked) {
            const rgbDist = colorDistanceRgb(cand.rgb, existing.rgb);
            const rawHueDiff = Math.abs(cand.h - existing.h);
            const hueDeg = Math.min(rawHueDiff, 1 - rawHueDiff) * 360;
            const slDiff = Math.abs(cand.l - existing.l) + Math.abs(cand.s - existing.s) * 0.6;
            if (rgbDist < minRgbDist && (hueDeg < minHueDeg || slDiff < 0.2)) {
              return;
            }
          }
          picked.push(cand);
        };

        for (const cand of candidates) tryPush(cand, 46, 28);
        if (picked.length < 4) {
          for (const cand of candidates) tryPush(cand, 28, 16);
        }

        if (picked.length < 3 && neutralBuckets.size > 0) {
          const neutrals = Array.from(neutralBuckets.values())
            .sort((a, b) => b.count - a.count)
            .map((n) => {
              const rgb = [Math.round(n.r / n.count), Math.round(n.g / n.count), Math.round(n.b / n.count)];
              const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
              return { rgb, hex: rgbToHex(rgb[0], rgb[1], rgb[2]), h, s, l, score: n.count };
            });
          for (const n of neutrals) tryPush(n, 32, 0);
        }

        let hexList = picked.map((p) => p.hex);
        if (hexList.length === 0 && count > 0) {
          hexList = [rgbToHex(Math.round(sumR / count), Math.round(sumG / count), Math.round(sumB / count))];
        }

        if (hexList.length > 0) {
          heroTintPaletteCache.set(normalized, hexList);
        }
        resolve(hexList);
      } catch (err) {
        resolve([]);
      } finally {
        cleanup();
      }
    });
  }

  async function extractHeroAccentColor(imgUrl) {
    const palette = await extractHeroAccentPalette(imgUrl);
    return palette.length > 0 ? palette[0] : null;
  }

  async function resolveTintSourceForDraft({ fetchIfNeeded = false } = {}) {
    const isStudy = metaPostType?.value === "sosa-study";
    if (isStudy) {
      const key = getCurrentStudyKey();
      let spin = activeStudySpinKey === key ? activeStudySpinData : null;
      if (!spin && key && studySpinCache.has(key)) {
        spin = studySpinCache.get(key);
        activeStudySpinKey = key;
        activeStudySpinData = spin;
      }
      if (!spin && key && fetchIfNeeded) {
        spin = await fetchStudySpinForCurrentDraft(key);
        if (getCurrentStudyKey() === key) {
          activeStudySpinKey = key;
          activeStudySpinData = spin;
        }
      }
      const spinCover = normalizeStudyTintCoverUrl(spin?.cover_url || "");
      if (spinCover && !spinCover.includes("placeholder")) {
        return { url: spinCover, sourceLabel: "album cover", isStudyCover: true };
      }
    }
    const heroUrl = metaHeroUrl?.value?.trim() || "";
    return { url: heroUrl, sourceLabel: "hero image", isStudyCover: false };
  }

  function syncHeroTintUI() {
    const enabled = !!metaHeroTintEnabled?.checked;
    const isStudy = metaPostType?.value === "sosa-study";
    if (heroTintTitleText) {
      heroTintTitleText.textContent = isStudy
        ? "Tint article theme from spin's album cover"
        : "Tint article theme from hero image";
    }
    if (resampleHeroTintBtn) {
      resampleHeroTintBtn.title = isStudy
        ? "Cycle through sampled primary accent colors from the spin's album cover"
        : "Cycle through sampled primary accent colors from the hero image";
    }
    if (resampleHeroTintSecondaryBtn) {
      resampleHeroTintSecondaryBtn.title = isStudy
        ? "Cycle through sampled secondary accent colors from the spin's album cover"
        : "Cycle through sampled secondary accent colors from the hero image";
    }
    if (heroTintStyleSwitcher) {
      heroTintStyleSwitcher.style.display = enabled ? "inline-flex" : "none";
      heroTintStyleSwitcher.querySelectorAll("[data-tint-style]").forEach((btn) => {
        const active = btn.dataset.tintStyle === currentHeroTintStyle;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    if (heroTintSwatchWrap) {
      heroTintSwatchWrap.style.display = enabled ? "flex" : "none";
    }
    if (heroTintHexLabel && metaHeroTintColor) {
      heroTintHexLabel.textContent = (metaHeroTintColor.value || "#10b981").toUpperCase();
    }
    if (heroTintSecondaryHexLabel && metaHeroTintSecondaryColor) {
      heroTintSecondaryHexLabel.textContent = (metaHeroTintSecondaryColor.value || deriveSecondaryTintHex(metaHeroTintColor?.value)).toUpperCase();
    }
  }

  async function sampleHeroTintFromUrl({ quiet = false, cycle = false, slot = "primary" } = {}) {
    const { url, sourceLabel, isStudyCover } = await resolveTintSourceForDraft({ fetchIfNeeded: true });
    if (!url) {
      if (!quiet) {
        const isStudy = metaPostType?.value === "sosa-study";
        showToast(
          isStudy
            ? "Match a SosaSpins album (Artist / Album) or add a Hero Image URL first"
            : "Add a Hero Image URL or upload an image first",
          true
        );
      }
      return null;
    }

    const palette = await extractHeroAccentPalette(url);
    if (!palette.length) {
      if (!quiet) {
        const isLocal = /^(?:127\.0\.0\.1|localhost)$/i.test(window.location.hostname || "");
        const isR2 = /assets\.sosaspeaks\.org/i.test(url);
        showToast(
          isLocal && isR2
            ? `R2 CORS only allows sosaspeaks.org — works live on sosaspeaks.org (or add ${window.location.origin} to R2 CORS)`
            : `Could not auto-sample ${sourceLabel} (external CORS block) — pick a shade with the swatch`,
          true
        );
      }
      return null;
    }

    if (slot === "secondary") {
      const currentSec = (metaHeroTintSecondaryColor?.value || "").trim().toLowerCase();
      const primaryHexLower = (metaHeroTintColor?.value || "").trim().toLowerCase();
      let nextIdx = palette.length > 1 ? 1 : 0;
      if (cycle) {
        if (heroTintPaletteState.url === url && heroTintPaletteState.secondaryIndex >= 0) {
          nextIdx = (heroTintPaletteState.secondaryIndex + 1) % palette.length;
        } else {
          const matchedIdx = palette.findIndex((c) => c.toLowerCase() === currentSec);
          nextIdx = matchedIdx >= 0 ? (matchedIdx + 1) % palette.length : (palette.length > 1 ? 1 : 0);
        }
        if (palette.length > 1 && palette[nextIdx].toLowerCase() === currentSec) {
          nextIdx = (nextIdx + 1) % palette.length;
        }
        if (palette.length > 2 && palette[nextIdx].toLowerCase() === primaryHexLower) {
          nextIdx = (nextIdx + 1) % palette.length;
        }
      }
      const sampledSec = palette[nextIdx] || deriveSecondaryTintHex(metaHeroTintColor?.value);
      heroTintPaletteState = { ...heroTintPaletteState, url, secondaryIndex: nextIdx };
      if (metaHeroTintSecondaryColor) metaHeroTintSecondaryColor.value = sampledSec;
      syncHeroTintUI();
      updatePreview();
      return {
        hex: sampledSec,
        index: nextIdx,
        total: palette.length,
        sourceLabel,
        isStudyCover
      };
    }

    const currentHex = (metaHeroTintColor?.value || "").trim().toLowerCase();
    let nextIdx = 0;

    if (cycle) {
      if (heroTintPaletteState.url === url && heroTintPaletteState.index >= 0) {
        nextIdx = (heroTintPaletteState.index + 1) % palette.length;
      } else {
        const matchedIdx = palette.findIndex((c) => c.toLowerCase() === currentHex);
        nextIdx = matchedIdx >= 0 ? (matchedIdx + 1) % palette.length : 0;
      }
      if (palette.length > 1 && palette[nextIdx].toLowerCase() === currentHex) {
        nextIdx = (nextIdx + 1) % palette.length;
      }
    }

    const sampled = palette[nextIdx];
    const autoSecIdx = palette.length > 1 ? (nextIdx + 1) % palette.length : -1;
    heroTintPaletteState = {
      url,
      index: nextIdx,
      secondaryIndex: heroTintSecondaryLockedByArticle ? heroTintPaletteState.secondaryIndex : autoSecIdx
    };
    if (metaHeroTintColor) metaHeroTintColor.value = sampled;
    if (metaHeroTintSecondaryColor && !heroTintSecondaryLockedByArticle) {
      metaHeroTintSecondaryColor.value = autoSecIdx >= 0 ? palette[autoSecIdx] : deriveSecondaryTintHex(sampled);
    }
    syncHeroTintUI();
    updatePreview();
    return {
      hex: sampled,
      index: nextIdx,
      total: palette.length,
      sourceLabel,
      isStudyCover
    };
  }

  function setSaveStatus(state, message) {
    if (!saveStatusPill || !saveStatusText) return;
    saveStatusPill.classList.remove("is-saving", "is-saved");
    if (state === "saving") saveStatusPill.classList.add("is-saving");
    if (state === "saved") saveStatusPill.classList.add("is-saved");
    saveStatusText.textContent = message;
  }

  function calculateWordCount(html) {
    // Fast regex tag stripping instead of per-keystroke DOMParser allocation
    const text = String(html || "")
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return 0;
    return text.split(" ").filter(Boolean).length;
  }

  function estimateReadTime(words) {
    const mins = Math.max(1, Math.round(words / 220));
    return `${mins} min read`;
  }

  function updateEditorStats() {
    const html = bodyHtmlEditor.value || "";
    const words = calculateWordCount(html);
    const chars = html.length;
    const est = estimateReadTime(words);
    if (editorStatsText) {
      editorStatsText.textContent = `${words} words · ${chars} chars · ~${est}`;
    }
  }

  // --- AUTH GATE & SESSION MANAGEMENT ---
  function updateAuthUI(session) {
    const wasAdmin = isAdmin;
    const role =
      typeof window.sosaGetSessionRole === "function"
        ? window.sosaGetSessionRole(session)
        : String(session?.user?.app_metadata?.role || "").trim().toLowerCase();
    isSignedIn = !!session;
    isInvoiceOnlySession = isSignedIn && role === "invoice";
    isAdmin = isSignedIn && !isInvoiceOnlySession;
    window.__sosaStudioIsAdmin = isAdmin;
    window.__sosaStudioAuth = {
      isSignedIn,
      isAdmin,
      canUseInvoices: isSignedIn,
      isInvoiceOnly: isInvoiceOnlySession,
      role,
      email: session?.user?.email || ""
    };

    if (isSignedIn) {
      const inInvoicesMode =
        isInvoiceOnlySession || document.body.classList.contains("studio-mode-invoices");
      if (lockScreen) lockScreen.style.display = "none";
      if (workspace) workspace.style.display = isAdmin && !inInvoicesMode ? "flex" : "none";
      if (adminLockIcon) adminLockIcon.src = "assets/icons/aero/lock_open.png";
      if (adminTriggerBtn) {
        adminTriggerBtn.setAttribute("data-nav-tooltip", "Signed In (Click to Sign Out)");
        adminTriggerBtn.setAttribute("aria-label", "Signed In (Click to Sign Out)");
        adminTriggerBtn.removeAttribute("title");
      }
      if (studioUserPill && studioUserEmail) {
        studioUserEmail.textContent = session.user?.email || (isInvoiceOnlySession ? "invoice" : "admin");
        studioUserPill.style.display = "inline-flex";
      }
      if (isAdmin && !wasAdmin) {
        initPreviewIframe();
        loadArticlesFromSupabase();
        if (typeof refreshStudioCommentsPendingBadge === "function") {
          refreshStudioCommentsPendingBadge();
        }
      }
      if (!isAdmin) {
        allArticles = [];
        currentArticleId = null;
        isDirty = false;
      }
    } else {
      clearTimeout(autoSaveTimer);
      clearTimeout(previewDebounceTimer);
      if (typeof studySpinLookupTimer !== "undefined") clearTimeout(studySpinLookupTimer);
      if (typeof heroTintUrlTimer !== "undefined") clearTimeout(heroTintUrlTimer);
      pendingManualSaveOpts = null;
      editorSessionToken++;
      currentArticleId = null;
      currentPublished = false;
      currentUnlisted = false;
      isDirty = false;
      lockedArticleIds.clear();
      if (lockScreen) lockScreen.style.display = "flex";
      if (workspace) workspace.style.display = "none";
      if (adminLockIcon) adminLockIcon.src = "assets/icons/aero/lock_closed.png";
      if (adminTriggerBtn) {
        adminTriggerBtn.setAttribute("data-nav-tooltip", "Locked — Sign in required");
        adminTriggerBtn.setAttribute("aria-label", "Locked — Sign in required");
        adminTriggerBtn.removeAttribute("title");
      }
      if (studioUserPill) studioUserPill.style.display = "none";
      allArticles = [];
      setTimeout(() => authEmailInput && authEmailInput.focus(), 50);
    }
    window.dispatchEvent(
      new CustomEvent("studio:auth-change", {
        detail: {
          isSignedIn,
          isAdmin,
          canUseInvoices: isSignedIn,
          isInvoiceOnly: isInvoiceOnlySession,
          role,
          email: session?.user?.email || ""
        }
      })
    );
  }

  if (togglePassVisibilityBtn && authPasswordInput) {
    togglePassVisibilityBtn.addEventListener("click", () => {
      const hidden = authPasswordInput.type === "password";
      authPasswordInput.type = hidden ? "text" : "password";
      if (togglePassEyeIcon) {
        togglePassEyeIcon.className = hidden ? "bx bx-show" : "bx bx-hide";
      }
      authPasswordInput.focus();
    });
  }

  if (adminAuthForm) {
    adminAuthForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) return;
      if (authErrorMessage) authErrorMessage.style.display = "none";
      if (submitAuthBtn) submitAuthBtn.disabled = true;

      try {
        const { data, error } = await sb.auth.signInWithPassword({
          email: authEmailInput.value.trim(),
          password: authPasswordInput.value
        });
        if (error) throw error;
        authPasswordInput.value = "";
        const signedInRole =
          typeof window.sosaGetSessionRole === "function"
            ? window.sosaGetSessionRole(data?.session)
            : String(data?.session?.user?.app_metadata?.role || "").trim().toLowerCase();
        showToast(signedInRole === "invoice" ? "Signed in to Invoice Studio" : "Signed in to SosaSpeaks Studio");
      } catch (err) {
        if (authErrorMessage) {
          const span = authErrorMessage.querySelector(".auth-error-text");
          if (span) span.textContent = err.message || "Authentication failed.";
          authErrorMessage.style.display = "flex";
        }
      } finally {
        if (submitAuthBtn) submitAuthBtn.disabled = false;
      }
    });
  }

  async function handleSignOutRequest() {
    if (!isSignedIn || !sb) return;
    if (isAdmin && isDirty && !confirm("You have unsaved changes. Sign out anyway and discard them?")) return;
    if (confirm("Sign out of SosaSpeaks Studio?")) {
      try {
        const { error } = await sb.auth.signOut();
        if (error) throw error;
        showToast("Signed out");
      } catch (err) {
        console.error("Sign out failed:", err);
        showToast("Sign out failed: " + (err.message || "Unknown error"), true);
      }
    }
  }

  if (adminTriggerBtn) {
    adminTriggerBtn.addEventListener("click", handleSignOutRequest);
  }

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      handleSignOutRequest();
    }
    if (
      isAdmin &&
      !document.body.classList.contains("studio-mode-invoices") &&
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "s"
    ) {
      e.preventDefault();
      saveArticle({ keepPublishedState: true });
    }
  });

  // --- DATA LOADING ---
  const STUDIO_SIDEBAR_COLS_BASE =
    "id, slug, title, title_subtitle, subtitle, hero_image_url, hero_image_caption, hero_tint_enabled, hero_tint_color, hero_original_dimensions, companion_song, categories, read_time, review_rating, authors, post_type, study_artist, study_album, study_year, legacy_url, published, unlisted, published_at, created_at, updated_at";
  const STUDIO_SIDEBAR_COLS =
    `${STUDIO_SIDEBAR_COLS_BASE}, hero_tint_color_secondary, hero_tint_style`;

  async function loadArticlesFromSupabase() {
    if (!sb || !isAdmin) return;
    try {
      let { data, error } = await sb
        .from("articles")
        .select(STUDIO_SIDEBAR_COLS)
        .order("updated_at", { ascending: false });

      if (error && /hero_tint_color_secondary|hero_tint_style/i.test(error.message || "")) {
        const fallback = await sb
          .from("articles")
          .select(STUDIO_SIDEBAR_COLS_BASE)
          .order("updated_at", { ascending: false });
        data = fallback.data;
        error = fallback.error;
      }

      if (error) throw error;
      // Preserve any already-fetched body_html cached in memory across sidebar refreshes
      const prevBodyMap = new Map(
        (allArticles || [])
          .filter((a) => a && typeof a.body_html === "string")
          .map((a) => [a.id, a.body_html])
      );
      allArticles = (data || []).map((row) =>
        prevBodyMap.has(row.id) ? { ...row, body_html: prevBodyMap.get(row.id) } : row
      );

      // Fetch lock status (without exposing password hashes)
      try {
        const { data: lockRows, error: lockErr } = await sb.rpc("get_articles_lock_status");
        if (!lockErr && Array.isArray(lockRows)) {
          lockedArticleIds = new Set(lockRows.filter((r) => r.has_passcode).map((r) => r.article_id));
        }
      } catch (_lockCheckErr) {
        // Ignore if SQL 003 not yet executed
      }

      renderSidebarList();

      // Check URL ?slug=... on initial load
      const params = new URLSearchParams(window.location.search);
      const requestedSlug = params.get("slug");
      if (requestedSlug && !currentArticleId) {
        const match = allArticles.find((a) => a.slug === requestedSlug);
        if (match) {
          loadArticleIntoEditor(match);
        } else {
          startNewEssay({ presetSlug: requestedSlug });
        }
      }
    } catch (err) {
      console.error("Error loading articles:", err);
      showToast("Failed to load articles: " + err.message, true);
    }
  }

  // --- SIDEBAR EXPLORER ---
  function renderSidebarList() {
    if (!sidebarArticleList) return;
    const query = (sidebarSearchInput?.value || "").trim().toLowerCase();

    const draftsCount = allArticles.filter((a) => !a.published && !a.unlisted).length;
    const unlistedCount = allArticles.filter((a) => !a.published && a.unlisted).length;
    const pubCount = allArticles.filter((a) => a.published).length;
    if (countAllEl) countAllEl.textContent = allArticles.length;
    if (countDraftsEl) countDraftsEl.textContent = draftsCount;
    if (countUnlistedEl) countUnlistedEl.textContent = unlistedCount;
    if (countPublishedEl) countPublishedEl.textContent = pubCount;

    const filtered = allArticles
      .filter((a) => {
        if (activeFilterTab === "drafts" && (a.published || a.unlisted)) return false;
        if (activeFilterTab === "unlisted" && (a.published || !a.unlisted)) return false;
        if (activeFilterTab === "published" && !a.published) return false;
        if (query) {
          const hay = `${stripHtml(a.title)} ${a.slug} ${(a.categories || []).join(" ")}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aTime = new Date(
          a.published && a.published_at ? a.published_at : a.updated_at || a.created_at || 0
        ).getTime();
        const bTime = new Date(
          b.published && b.published_at ? b.published_at : b.updated_at || b.created_at || 0
        ).getTime();
        if (bTime !== aTime) return bTime - aTime;
        return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
      });

    if (filtered.length === 0) {
      sidebarArticleList.innerHTML = `
        <div style="padding:18px 10px;text-align:center;font-size:0.78rem;opacity:0.65;">
          No essays match this view.
        </div>
      `;
      return;
    }

    sidebarArticleList.innerHTML = filtered
      .map((a) => {
        const selected = a.id === currentArticleId ? "is-selected" : "";
        let badgeClass = "is-draft";
        let badgeText = "Draft";
        if (a.published) {
          badgeClass = "is-pub";
          badgeText = "Live";
        } else if (a.unlisted) {
          badgeClass = "is-unlisted";
          badgeText = "Unlisted";
        }
        const usesPublishedDate = Boolean(a.published && a.published_at);
        const rawDate = usesPublishedDate ? a.published_at : (a.updated_at || a.created_at);
        const dateLabel = rawDate
          ? new Date(rawDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              ...(usesPublishedDate ? { timeZone: "UTC" } : {})
            })
          : "";
        return `
          <button type="button" class="sidebar-article-item ${selected}" data-article-id="${escapeHtml(a.id)}">
            <div class="sidebar-item-title">${escapeHtml(stripHtml(a.title) || "Untitled Essay")}</div>
            <div class="sidebar-item-meta">
              <span class="sidebar-item-slug">${escapeHtml(a.slug)}</span>
              <span style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex-shrink:0;">
                <span>${dateLabel}</span>
                <span class="status-badge-pill ${badgeClass}">${badgeText}</span>
              </span>
            </div>
          </button>
        `;
      })
      .join("");

    sidebarArticleList.querySelectorAll(".sidebar-article-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-article-id");
        const target = allArticles.find((item) => item.id === id);
        if (target) loadArticleIntoEditor(target);
      });
    });
  }

  document.querySelectorAll(".sidebar-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sidebar-tab-btn").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      activeFilterTab = btn.getAttribute("data-filter-tab") || "all";
      renderSidebarList();
    });
  });

  if (sidebarSearchInput) {
    sidebarSearchInput.addEventListener("input", renderSidebarList);
  }

  // --- CHIPS & AUTHORS ---
  function renderCategoryChips() {
    if (!categoryChipBox || !categoryChipInput) return;
    categoryChipBox.querySelectorAll(".studio-chip").forEach((el) => el.remove());
    currentCategories.forEach((cat, idx) => {
      const chip = document.createElement("span");
      chip.className = "studio-chip";
      chip.innerHTML = `${escapeHtml(cat)} <button type="button" aria-label="Remove ${escapeHtml(cat)}">&times;</button>`;
      chip.querySelector("button").addEventListener("click", () => {
        currentCategories.splice(idx, 1);
        renderCategoryChips();
        markDirtyAndPreview();
      });
      categoryChipBox.insertBefore(chip, categoryChipInput);
    });
  }

  function addCategory(raw) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) return;
    if (!currentCategories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      currentCategories.push(cleaned);
      renderCategoryChips();
      markDirtyAndPreview();
    }
  }

  if (categoryChipInput) {
    categoryChipInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        addCategory(categoryChipInput.value.replace(/,/g, ""));
        categoryChipInput.value = "";
      } else if (e.key === "Backspace" && !categoryChipInput.value && currentCategories.length > 0) {
        currentCategories.pop();
        renderCategoryChips();
        markDirtyAndPreview();
      }
    });
    categoryChipInput.addEventListener("blur", () => {
      if (categoryChipInput.value.trim()) {
        addCategory(categoryChipInput.value.replace(/,/g, ""));
        categoryChipInput.value = "";
      }
    });
  }

  document.querySelectorAll("[data-cat-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      addCategory(btn.getAttribute("data-cat-preset"));
    });
  });

  function renderAuthorChips() {
    if (!authorsChipWrap) return;
    authorsChipWrap.innerHTML = "";
    currentAuthors.forEach((author, idx) => {
      const chip = document.createElement("span");
      chip.className = "studio-chip";
      chip.innerHTML = `
        <img src="${escapeHtml(normalizeAssetPath(resolveStudioAuthorAvatar(author)))}" alt="" style="width:14px;height:14px;border-radius:50%;object-fit:cover;">
        <span>${escapeHtml(author.name)}</span>
        <button type="button" aria-label="Remove ${escapeHtml(author.name)}">&times;</button>
      `;
      chip.querySelector("button").addEventListener("click", () => {
        currentAuthors.splice(idx, 1);
        if (currentAuthors.length === 0) {
          currentAuthors.push({ ...AUTHOR_PRESETS.Sosa });
        }
        renderAuthorChips();
        markDirtyAndPreview();
      });
      authorsChipWrap.appendChild(chip);
    });
  }

  document.querySelectorAll("[data-author-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-author-preset");
      const preset = AUTHOR_PRESETS[key];
      if (!preset) return;
      if (!currentAuthors.some((a) => a.name.toLowerCase() === preset.name.toLowerCase())) {
        currentAuthors.push({ ...preset });
        renderAuthorChips();
        markDirtyAndPreview();
      }
    });
  });

  // --- EDITOR LOADING & NEW ESSAY ---
  function syncUnlistedPanelUI() {
    const isUnlistedView = metaVisibility ? metaVisibility.value === "unlisted" : currentUnlisted;
    if (unlistedSettingsGroup) {
      unlistedSettingsGroup.style.display = isUnlistedView ? "flex" : "none";
    }
    if (unlistedPasscodeStatus) {
      const hasSavedLock = currentArticleId && lockedArticleIds.has(currentArticleId);
      const hasPendingPass = !!(metaUnlistedPasscode && metaUnlistedPasscode.value.trim());
      if (hasSavedLock && !hasPendingPass) {
        unlistedPasscodeStatus.className = "status-badge-pill is-pub";
        unlistedPasscodeStatus.textContent = "Passcode Set ✓";
      } else if (hasPendingPass) {
        unlistedPasscodeStatus.className = "status-badge-pill is-unlisted";
        unlistedPasscodeStatus.textContent = "Pending Save";
      } else {
        unlistedPasscodeStatus.className = "status-badge-pill is-draft";
        unlistedPasscodeStatus.textContent = "Passcode Required";
      }
    }
  }

  function updateActionButtonsUI() {
    const hasId = !!currentArticleId;
    if (activeDocStatusBadge) {
      if (currentPublished) {
        activeDocStatusBadge.className = "status-badge-pill is-pub";
        activeDocStatusBadge.textContent = "Published";
      } else if (currentUnlisted) {
        activeDocStatusBadge.className = "status-badge-pill is-unlisted";
        activeDocStatusBadge.textContent = "Unlisted (Locked)";
      } else {
        activeDocStatusBadge.className = "status-badge-pill is-draft";
        activeDocStatusBadge.textContent = hasId ? "Draft" : "New Draft";
      }
    }
    if (publishBtnLabel) {
      publishBtnLabel.textContent = currentPublished ? "Update Live" : "Publish";
    }
    if (unpublishBtn) {
      unpublishBtn.style.display = currentPublished ? "inline-flex" : "none";
    }
    if (viewLiveBtn) {
      if (hasId && metaSlug.value.trim()) {
        viewLiveBtn.style.display = "inline-flex";
        viewLiveBtn.href = `/article?slug=${encodeURIComponent(metaSlug.value.trim())}`;
      } else {
        viewLiveBtn.style.display = "none";
      }
    }
    if (deleteEssayBtn) {
      deleteEssayBtn.style.display = hasId ? "inline-flex" : "none";
    }
    if (titleBarSlugPreview) {
      titleBarSlugPreview.textContent = metaSlug.value.trim() || "unsaved-essay";
    }
    syncUnlistedPanelUI();
  }

  function toggleStudyFields() {
    const isStudy = metaPostType.value === "sosa-study";
    const isPoetry = metaPostType.value === "poetry";
    if (studyFieldsGroup) {
      studyFieldsGroup.style.display = isStudy ? "block" : "none";
    }
    syncHeroTintUI();
    if (poetryModePill) {
      poetryModePill.style.display = isPoetry ? "inline-flex" : "none";
    }
    const targetCss = isStudy ? "assets/css/review.css?v=20261231k" : "assets/css/style.css?v=20261231n";
    if (previewStylesheetLabel) {
      previewStylesheetLabel.textContent = isStudy
        ? "review.css"
        : isPoetry
          ? "style.css (poetry)"
          : "style.css";
    }
    if (currentPreviewStylesheet !== targetCss) {
      currentPreviewStylesheet = targetCss;
      initPreviewIframe();
    }
  }

  function setSlugLock(enabled) {
    autoSlugEnabled = enabled;
    if (toggleSlugLockBtn) {
      toggleSlugLockBtn.textContent = enabled ? "Auto: ON" : "Auto: OFF";
      toggleSlugLockBtn.classList.toggle("is-active", enabled);
    }
  }

  function confirmDiscardUnsavedIfNeeded() {
    if (!isDirty) return true;
    return confirm("You have unsaved changes on this essay. Switch anyway and discard them?");
  }

  window.addEventListener("beforeunload", (e) => {
    if (isAdmin && isDirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  function startNewEssay({ presetSlug = "", force = false } = {}) {
    if (!force && !confirmDiscardUnsavedIfNeeded()) return;
    clearTimeout(autoSaveTimer);
    pendingManualSaveOpts = null;
    editorSessionToken++;
    editRevision = 0;
    currentArticleId = null;
    currentPublished = false;
    currentUnlisted = false;
    if (metaVisibility) metaVisibility.value = "draft";
    if (metaUnlistedPasscode) metaUnlistedPasscode.value = "";
    metaTitle.value = "";
    if (metaTitleSubtitle) metaTitleSubtitle.value = "";
    metaSlug.value = presetSlug;
    setSlugLock(!presetSlug);
    metaPostType.value = "standard";
    metaSubtitle.value = "";
    metaStudyArtist.value = "";
    metaStudyAlbum.value = "";
    metaStudyYear.value = "";
    currentCategories = [];
    currentAuthors = [{ ...AUTHOR_PRESETS.Sosa }];
    metaReadTime.value = "";
    metaPublishedAt.value = new Date().toISOString().slice(0, 10);
    metaReviewRating.value = "";
    metaHeroUrl.value = "";
    metaHeroCaption.value = "";
    if (metaHeroTintEnabled) metaHeroTintEnabled.checked = false;
    if (metaHeroTintColor) metaHeroTintColor.value = "#10b981";
    if (metaHeroTintSecondaryColor) metaHeroTintSecondaryColor.value = deriveSecondaryTintHex("#10b981");
    currentHeroTintStyle = "wash";
    if (metaHeroOriginalDims) metaHeroOriginalDims.checked = false;
    heroTintPaletteState = { url: "", index: -1, secondaryIndex: -1 };
    heroTintColorLockedByArticle = false;
    heroTintSecondaryLockedByArticle = false;
    syncHeroTintUI();
    populateCompanionSongUI(null);
    bodyHtmlEditor.value = `<p class="post-text">\n    \n</p>`;

    isDirty = false;
    renderCategoryChips();
    renderAuthorChips();
    toggleStudyFields();
    updateActionButtonsUI();
    updateEditorStats();
    syncCodeHighlight();
    setSaveStatus("idle", "New draft ready");
    renderSidebarList();
    updatePreview();
  }

  function loadArticleIntoEditor(article, { force = false } = {}) {
    if (!force && article && article.id !== currentArticleId && !confirmDiscardUnsavedIfNeeded()) return;
    clearTimeout(autoSaveTimer);
    pendingManualSaveOpts = null;
    editorSessionToken++;
    editRevision = 0;
    currentArticleId = article.id;
    currentPublished = !!article.published;
    currentUnlisted = !!article.unlisted && !article.published;
    if (metaVisibility) {
      metaVisibility.value = currentPublished
        ? "published"
        : currentUnlisted
          ? "unlisted"
          : "draft";
    }
    if (metaUnlistedPasscode) metaUnlistedPasscode.value = "";
    metaTitle.value = article.title || "";
    if (metaTitleSubtitle) metaTitleSubtitle.value = article.title_subtitle || "";
    metaSlug.value = article.slug || "";
    setSlugLock(false); // Lock existing slug by default to prevent accidental URL breaks
    metaPostType.value = article.post_type || "standard";
    metaSubtitle.value = article.subtitle || "";
    metaStudyArtist.value = article.study_artist || "";
    metaStudyAlbum.value = article.study_album || "";
    metaStudyYear.value = article.study_year || "";
    currentCategories = Array.isArray(article.categories) ? [...article.categories] : [];
    currentAuthors =
      Array.isArray(article.authors) && article.authors.length > 0
        ? article.authors.map((a) => ({ ...a }))
        : [{ ...AUTHOR_PRESETS.Sosa }];
    metaReadTime.value = article.read_time || "";
    metaPublishedAt.value = article.published_at
      ? String(article.published_at).slice(0, 10)
      : "";
    metaReviewRating.value =
      article.review_rating !== null && article.review_rating !== undefined
        ? article.review_rating
        : "";
    metaHeroUrl.value = article.hero_image_url || "";
    metaHeroCaption.value = article.hero_image_caption || "";
    if (metaHeroTintEnabled) metaHeroTintEnabled.checked = !!article.hero_tint_enabled;
    if (metaHeroOriginalDims) metaHeroOriginalDims.checked = !!article.hero_original_dimensions;
    const loadedTintRgb = parseHexColor(article.hero_tint_color);
    const primaryHexVal = loadedTintRgb ? rgbToHex(...loadedTintRgb) : "#10b981";
    if (metaHeroTintColor) {
      metaHeroTintColor.value = primaryHexVal;
    }
    const loadedSecRgb = parseHexColor(article.hero_tint_color_secondary);
    if (metaHeroTintSecondaryColor) {
      metaHeroTintSecondaryColor.value = loadedSecRgb ? rgbToHex(...loadedSecRgb) : deriveSecondaryTintHex(primaryHexVal);
    }
    currentHeroTintStyle = normalizeHeroTintStyle(article.hero_tint_style);
    heroTintPaletteState = { url: "", index: -1, secondaryIndex: -1 };
    heroTintColorLockedByArticle = !!loadedTintRgb;
    heroTintSecondaryLockedByArticle = !!loadedSecRgb;
    syncHeroTintUI();
    populateCompanionSongUI(article.companion_song || null);
    const hasCachedBody = typeof article.body_html === "string";
    bodyHtmlEditor.value = hasCachedBody ? article.body_html : "";

    isDirty = false;
    renderCategoryChips();
    renderAuthorChips();
    toggleStudyFields();
    updateActionButtonsUI();
    updateEditorStats();
    syncCodeHighlight();
    setSaveStatus(
      hasCachedBody ? "saved" : "saving",
      hasCachedBody
        ? (currentPublished
            ? "Loaded (Live)"
            : currentUnlisted
              ? "Loaded (Unlisted)"
              : "Loaded (Draft)")
        : "Loading body..."
    );
    renderSidebarList();
    updatePreview();
    if (article.hero_tint_enabled && !loadedTintRgb && (article.hero_image_url || article.post_type === "sosa-study")) {
      sampleHeroTintFromUrl({ quiet: true, cycle: false });
    }

    if (!hasCachedBody && sb && article.id) {
      const myLoadToken = editorSessionToken;
      bodyHtmlEditor.disabled = true;
      sb.from("articles")
        .select("body_html")
        .eq("id", article.id)
        .single()
        .then(({ data, error }) => {
          if (myLoadToken !== editorSessionToken || currentArticleId !== article.id) return;
          bodyHtmlEditor.disabled = false;
          if (error) {
            console.error("Failed to load article body:", error);
            setSaveStatus("error", "Body load failed");
            showToast("Failed to load article body: " + error.message, true);
            return;
          }
          const loadedBody = (data && typeof data.body_html === "string") ? data.body_html : "";
          article.body_html = loadedBody;
          bodyHtmlEditor.value = loadedBody;
          isDirty = false;
          updateEditorStats();
          syncCodeHighlight();
          updatePreview();
          setSaveStatus(
            "saved",
            currentPublished
              ? "Loaded (Live)"
              : currentUnlisted
                ? "Loaded (Unlisted)"
                : "Loaded (Draft)"
          );
        })
        .catch((err) => {
          if (myLoadToken !== editorSessionToken) return;
          bodyHtmlEditor.disabled = false;
          console.error("Failed to load article body:", err);
          setSaveStatus("error", "Body load failed");
        });
    }
  }

  // --- SAVING, PUBLISHING & DELETING ---
  function buildPayload(publishedFlag, unlistedFlag) {
    const titleVal = metaTitle.value.trim();
    const slugVal = (metaSlug.value.trim() || slugify(titleVal) || `draft-${Date.now()}`);
    if (!metaSlug.value.trim()) metaSlug.value = slugVal;

    const words = calculateWordCount(bodyHtmlEditor.value);
    const readTimeVal = metaReadTime.value.trim() || estimateReadTime(words);

    let publishedAtVal = null;
    if (metaPublishedAt.value) {
      publishedAtVal = `${metaPublishedAt.value}T12:00:00Z`;
    } else if (publishedFlag) {
      publishedAtVal = new Date().toISOString();
    }

    const ratingRaw = metaReviewRating.value.trim();
    const ratingVal = ratingRaw !== "" ? parseFloat(ratingRaw) : null;

    const yearRaw = metaStudyYear.value.trim();
    const yearVal = yearRaw !== "" ? parseInt(yearRaw, 10) : null;

    return {
      slug: slugVal,
      title: titleVal || "Untitled Essay",
      title_subtitle: metaTitleSubtitle ? metaTitleSubtitle.value.trim() || null : null,
      subtitle: metaSubtitle.value.trim() || null,
      hero_image_url: metaHeroUrl.value.trim() || null,
      hero_image_caption: metaHeroCaption.value.trim() || null,
      hero_tint_enabled: !!metaHeroTintEnabled?.checked,
      hero_tint_color: metaHeroTintEnabled?.checked ? metaHeroTintColor?.value || null : null,
      hero_tint_color_secondary: metaHeroTintEnabled?.checked ? metaHeroTintSecondaryColor?.value || null : null,
      hero_tint_style: metaHeroTintEnabled?.checked ? currentHeroTintStyle : "wash",
      hero_original_dimensions: !!metaHeroOriginalDims?.checked,
      companion_song: getCompanionSongPayload(),
      categories: currentCategories,
      read_time: readTimeVal,
      review_rating: isNaN(ratingVal) ? null : ratingVal,
      authors: currentAuthors,
      post_type: metaPostType.value || "standard",
      study_artist: metaPostType.value === "sosa-study" ? metaStudyArtist.value.trim() || null : null,
      study_album: metaPostType.value === "sosa-study" ? metaStudyAlbum.value.trim() || null : null,
      study_year: metaPostType.value === "sosa-study" && !isNaN(yearVal) ? yearVal : null,
      body_html: bodyHtmlEditor.value,
      published: publishedFlag,
      unlisted: !publishedFlag && unlistedFlag,
      published_at: publishedAtVal
    };
  }

  async function saveArticle({
    publishState = null,
    unlistedState = null,
    keepPublishedState = false,
    isAutoSave = false
  } = {}) {
    if (!sb || !isAdmin) return;
    if (isSaving) {
      if (!isAutoSave) {
        pendingManualSaveOpts = { publishState, unlistedState, keepPublishedState, isAutoSave: false };
      }
      return;
    }
    if (!isAutoSave) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }

    const titleVal = metaTitle.value.trim();
    const bodyVal = bodyHtmlEditor.value.trim();
    if (isAutoSave && !titleVal && !bodyVal) return;

    const sessionTokenAtStart = editorSessionToken;
    const revisionAtStart = editRevision;
    const targetIdAtStart = currentArticleId;

    let nextPublished =
      publishState !== null ? publishState : keepPublishedState ? currentPublished : false;

    let nextUnlisted = false;
    if (!nextPublished) {
      if (unlistedState !== null) {
        nextUnlisted = unlistedState;
      } else if (metaVisibility && metaVisibility.value === "unlisted") {
        nextUnlisted = true;
      } else {
        nextUnlisted = currentUnlisted;
      }
    }

    const rawPasscode = (metaUnlistedPasscode?.value || "").trim();
    const hasExistingLock = targetIdAtStart && lockedArticleIds.has(targetIdAtStart);

    if (nextUnlisted && !rawPasscode && !hasExistingLock) {
      if (isAutoSave) {
        // Keep auto-save as private draft until admin sets an unlisted passcode
        nextUnlisted = false;
      } else {
        showToast("Please enter a passcode to lock this unlisted draft.", true);
        if (metaUnlistedPasscode) metaUnlistedPasscode.focus();
        return;
      }
    }

    const payload = buildPayload(nextPublished, nextUnlisted);
    isSaving = true;
    setSaveStatus("saving", isAutoSave ? "Auto-saving draft..." : "Saving...");

    try {
      const STUDIO_SAVE_RETURN_COLS = "id, slug, updated_at, published, unlisted, published_at, created_at";
      const runSaveQuery = async (rowPayload) => {
        if (targetIdAtStart) {
          return sb
            .from("articles")
            .update(rowPayload)
            .eq("id", targetIdAtStart)
            .select(STUDIO_SAVE_RETURN_COLS)
            .single();
        }
        return sb
          .from("articles")
          .insert(rowPayload)
          .select(STUDIO_SAVE_RETURN_COLS)
          .single();
      };

      let saveRes = await runSaveQuery(payload);
      if (saveRes.error && /hero_tint_color_secondary|hero_tint_style/i.test(saveRes.error.message || "")) {
        const { hero_tint_color_secondary, hero_tint_style, ...legacyPayload } = payload;
        saveRes = await runSaveQuery(legacyPayload);
        if (!saveRes.error && !isAutoSave) {
          showToast("Saved (run sql/034_article_hero_tint_v2.sql to persist Tint 2 & T1/T2 style)");
        }
      }
      if (saveRes.error) throw saveRes.error;
      const data = saveRes.data;
      let savedRow = null;
      if (targetIdAtStart) {
        const prior = allArticles.find((a) => a.id === targetIdAtStart) || {};
        savedRow = { ...prior, ...payload, ...data };
      } else {
        savedRow = { ...payload, ...data };
        // Bind ID immediately so a lock RPC error never orphans or duplicates this row on retry
        if (editorSessionToken === sessionTokenAtStart) {
          currentArticleId = savedRow.id;
        }
      }

      // Sync unlisted bcrypt passcode lock if needed
      if (nextUnlisted) {
        if (rawPasscode || !hasExistingLock || !currentUnlisted) {
          const { data: lockRes, error: lockErr } = await sb.rpc("set_article_lock", {
            p_article_id: savedRow.id,
            p_unlisted: true,
            p_passcode: rawPasscode || null
          });
          if (lockErr) throw lockErr;
          if (lockRes && lockRes.has_passcode) {
            lockedArticleIds.add(savedRow.id);
          }
          if (editorSessionToken === sessionTokenAtStart && metaUnlistedPasscode) {
            metaUnlistedPasscode.value = "";
          }
        }
      } else if (hasExistingLock || currentUnlisted) {
        const { error: unlockErr } = await sb.rpc("set_article_lock", {
          p_article_id: savedRow.id,
          p_unlisted: false,
          p_passcode: null
        });
        if (unlockErr) throw unlockErr;
        lockedArticleIds.delete(savedRow.id);
      }

      // Update cache list regardless of whether user switched essays mid-save
      const existingIdx = allArticles.findIndex((a) => a.id === savedRow.id);
      if (existingIdx >= 0) {
        allArticles[existingIdx] = savedRow;
      } else {
        allArticles.unshift(savedRow);
      }

      // Only mutate active editor state if still editing the same session
      if (editorSessionToken === sessionTokenAtStart) {
        currentArticleId = savedRow.id;
        currentPublished = !!savedRow.published;
        currentUnlisted = !!savedRow.unlisted && !savedRow.published;
        if (metaVisibility) {
          metaVisibility.value = currentPublished
            ? "published"
            : currentUnlisted
              ? "unlisted"
              : "draft";
        }
        if (editRevision === revisionAtStart) {
          isDirty = false;
        }
        updateActionButtonsUI();
      }
      renderSidebarList();

      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if (editorSessionToken === sessionTokenAtStart) {
        setSaveStatus(
          "saved",
          currentPublished
            ? `Live saved (${timeStr})`
            : currentUnlisted
              ? `Unlisted locked (${timeStr})`
              : `Draft saved (${timeStr})`
        );
      }

      if (!isAutoSave) {
        if (publishState === true) {
          showToast("Essay published live!");
        } else if (nextUnlisted) {
          showToast("Unlisted draft saved & password-locked!");
        } else if (publishState === false) {
          showToast("Saved to private drafts");
        } else {
          showToast("Changes saved");
        }
      }
    } catch (err) {
      console.error("Save error:", err);
      if (editorSessionToken === sessionTokenAtStart) {
        setSaveStatus("idle", "Save failed");
      }
      if (!isAutoSave) {
        showToast("Save error: " + (err.message || "Unknown error"), true);
      }
    } finally {
      isSaving = false;
      if (pendingManualSaveOpts && editorSessionToken === sessionTokenAtStart) {
        const queued = pendingManualSaveOpts;
        pendingManualSaveOpts = null;
        saveArticle(queued);
      }
    }
  }

  // --- IMAGE UPLOAD TO CLOUDFLARE R2 (article-images, 1-year immutable cache) ---
  const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
  const ALLOWED_IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif"]);
  const MAX_STUDIO_UPLOAD_BYTES = 15 * 1024 * 1024;

  async function uploadImageToStorage(file) {
    if (!sb || !file) return null;
    const rawExt = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const mime = String(file.type || "").toLowerCase();
    if ((mime && !ALLOWED_IMAGE_MIMES.has(mime)) || !ALLOWED_IMAGE_EXTS.has(rawExt)) {
      throw new Error("Only PNG, JPEG, WebP, GIF, and AVIF images are allowed.");
    }
    if (file.size > MAX_STUDIO_UPLOAD_BYTES) {
      throw new Error("Image exceeds the 15 MB size limit.");
    }
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const safeBase = (file.name.replace(/\.[^.]+$/, "") || "image")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40);
    const slugFolder = slugify(metaSlug.value || metaTitle.value || "uploads") || "uploads";
    const r2Filename = `${slugFolder}_${Date.now()}_${safeBase}.${ext}`;

    setSaveStatus("saving", "Uploading image to R2...");
    const { data: sessionData } = await sb.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) {
      throw new Error("Admin authentication required to upload images.");
    }

    const form = new FormData();
    form.append("file", file, r2Filename);
    form.append("folder", STORAGE_BUCKET);
    form.append("filename", r2Filename);

    const res = await fetch(R2_UPLOAD_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const payload = await res.json().catch(() => ({}));
    if (res.ok && payload.url) {
      return payload.url;
    }

    // Graceful fallback ONLY if the R2 Worker has not yet been redeployed with "article-images"
    if (res.status === 400 && /invalid folder/i.test(String(payload.error || ""))) {
      console.warn("R2 worker does not yet allow 'article-images'; falling back to Supabase Storage until worker redeploy.");
      const filePath = `${slugFolder}/${Date.now()}_${safeBase}.${ext}`;
      const { error } = await sb.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, { cacheControl: "31536000", upsert: false, contentType: mime || undefined });
      if (error) throw error;
      const { data: pubData } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
      return pubData?.publicUrl || null;
    }

    throw new Error(payload.error || `R2 upload failed (HTTP ${res.status})`);
  }

  if (heroImageFileInput) {
    heroImageFileInput.addEventListener("change", async () => {
      const file = heroImageFileInput.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToStorage(file);
        if (publicUrl) {
          metaHeroUrl.value = publicUrl;
          if (metaHeroTintEnabled?.checked) {
            await sampleHeroTintFromUrl({ quiet: true });
          }
          markDirtyAndPreview();
          showToast("Hero image uploaded!");
        }
      } catch (err) {
        showToast("Upload failed: " + err.message, true);
        setSaveStatus("idle", "Upload failed");
      } finally {
        heroImageFileInput.value = "";
      }
    });
  }

  // --- INLINE IMAGE FRAME & RESIZE COMPOSER MODAL ---
  let pendingImgRange = null;
  let activeImgSizePreset = "full";

  function findImageWrapperBlockAtCursor() {
    if (!bodyHtmlEditor) return null;
    const val = bodyHtmlEditor.value || "";
    const pos = bodyHtmlEditor.selectionStart;
    const re = /<div\b[^>]*class=["'][^"']*\bpost-image-wrapper\b[^"']*["'][^>]*>[\s\S]*?<\/div>(?:\s*<p\b[^>]*class=["'][^"']*\bimage-caption\b[^"']*["'][^>]*>[\s\S]*?<\/p>)?/gi;
    let m;
    while ((m = re.exec(val)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (pos >= start && pos <= end) {
        return { start, end, html: m[0] };
      }
    }
    return null;
  }

  function setImgSizePreset(preset) {
    activeImgSizePreset = preset || "full";
    if (imgEmbedSizeBtns) {
      imgEmbedSizeBtns.querySelectorAll("[data-img-size]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.imgSize === activeImgSizePreset);
      });
    }
    if (activeImgSizePreset !== "custom" && imgEmbedCustomWidth) {
      imgEmbedCustomWidth.value = "";
    }
  }

  function syncImgEmbedPreview({ autoCheckPortrait = false } = {}) {
    const rawUrl = (imgEmbedUrlInput?.value || "").trim();
    const sharp = !!imgEmbedSharpCorners?.checked;
    if (imgEmbedPreviewThumb) {
      imgEmbedPreviewThumb.classList.toggle("is-sharp", sharp);
    }
    if (!rawUrl) {
      if (imgEmbedPreviewThumb) {
        imgEmbedPreviewThumb.style.display = "none";
        imgEmbedPreviewThumb.removeAttribute("src");
      }
      if (imgEmbedPreviewMeta) {
        imgEmbedPreviewMeta.textContent = "Paste an image URL or upload a file to preview natural dimensions";
      }
      return;
    }
    const norm = normalizeAssetPath(rawUrl);
    if (imgEmbedPreviewThumb) {
      imgEmbedPreviewThumb.onload = () => {
        const w = imgEmbedPreviewThumb.naturalWidth || 0;
        const h = imgEmbedPreviewThumb.naturalHeight || 0;
        if (w && h && imgEmbedPreviewMeta) {
          const orient = h > w ? "Portrait" : w > h ? "Landscape" : "Square";
          imgEmbedPreviewMeta.textContent = `${w} × ${h} px · ${orient} (${(w / h).toFixed(2)}:1)`;
          if (autoCheckPortrait && h > w && imgEmbedOrigAspect && !imgEmbedOrigAspect.checked) {
            imgEmbedOrigAspect.checked = true;
          }
        }
      };
      imgEmbedPreviewThumb.onerror = () => {
        if (imgEmbedPreviewMeta) {
          imgEmbedPreviewMeta.textContent = "Preview unavailable — verify URL";
        }
      };
      imgEmbedPreviewThumb.src = norm;
      imgEmbedPreviewThumb.style.display = "block";
    }
  }

  function openImageEmbedModal() {
    if (!imageEmbedModal || !bodyHtmlEditor) return;
    const existing = findImageWrapperBlockAtCursor();
    if (existing) {
      pendingImgRange = { start: existing.start, end: existing.end };
      const parsed = new DOMParser().parseFromString(`<div>${existing.html}</div>`, "text/html");
      const wrap = parsed.querySelector(".post-image-wrapper");
      const img = wrap ? wrap.querySelector("img") : null;
      const cap = parsed.querySelector(".image-caption, figcaption");

      if (imgEmbedModalTitle) imgEmbedModalTitle.textContent = "Resize / Edit Inline Image";
      if (confirmImgEmbedBtn) confirmImgEmbedBtn.innerHTML = `<i class="bx bx-check"></i> Update Image`;
      if (imgEmbedUrlInput) imgEmbedUrlInput.value = img?.getAttribute("src") || "";
      if (imgEmbedAltInput) imgEmbedAltInput.value = img?.getAttribute("alt") || "";
      if (imgEmbedCaptionInput) imgEmbedCaptionInput.value = cap ? cap.innerHTML.trim() : "";
      if (imgEmbedOrigAspect) imgEmbedOrigAspect.checked = !!(wrap && wrap.classList.contains("is-original-aspect"));
      if (imgEmbedSharpCorners) imgEmbedSharpCorners.checked = !!(wrap && wrap.classList.contains("is-sharp-corners"));

      const customW = wrap?.getAttribute("data-max-width") || "";
      if (customW && /^\d+$/.test(customW.trim())) {
        setImgSizePreset("custom");
        if (imgEmbedCustomWidth) imgEmbedCustomWidth.value = customW.trim();
      } else if (wrap?.classList.contains("is-size-sm")) {
        setImgSizePreset("sm");
      } else if (wrap?.classList.contains("is-size-md")) {
        setImgSizePreset("md");
      } else if (wrap?.classList.contains("is-size-lg")) {
        setImgSizePreset("lg");
      } else {
        setImgSizePreset("full");
      }
      syncImgEmbedPreview({ autoCheckPortrait: false });
    } else {
      pendingImgRange = { start: bodyHtmlEditor.selectionStart, end: bodyHtmlEditor.selectionEnd };
      if (imgEmbedModalTitle) imgEmbedModalTitle.textContent = "Insert / Resize Image";
      if (confirmImgEmbedBtn) confirmImgEmbedBtn.innerHTML = `<i class="bx bx-check"></i> Insert Image`;
      if (imgEmbedUrlInput) imgEmbedUrlInput.value = "";
      if (imgEmbedAltInput) imgEmbedAltInput.value = "";
      if (imgEmbedCaptionInput) imgEmbedCaptionInput.value = "";
      if (imgEmbedOrigAspect) imgEmbedOrigAspect.checked = false;
      if (imgEmbedSharpCorners) imgEmbedSharpCorners.checked = false;
      setImgSizePreset("full");
      syncImgEmbedPreview({ autoCheckPortrait: false });
    }

    openAeroModal(imageEmbedModal);
    setTimeout(() => imgEmbedUrlInput && imgEmbedUrlInput.focus(), 35);
  }

  function closeImageEmbedModal() {
    closeAeroModal(imageEmbedModal, () => {
      pendingImgRange = null;
    });
  }

  if (uploadInlineImageBtn) {
    uploadInlineImageBtn.addEventListener("click", () => {
      closeAllRibbonDropdowns();
      openImageEmbedModal();
    });
  }

  if (imgEmbedUploadBtn && inlineImageFileInput) {
    imgEmbedUploadBtn.addEventListener("click", () => {
      inlineImageFileInput.click();
    });
  }

  if (inlineImageFileInput) {
    inlineImageFileInput.addEventListener("change", async () => {
      const file = inlineImageFileInput.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToStorage(file);
        if (publicUrl) {
          if (imageEmbedModal && imageEmbedModal.style.display !== "none" && imgEmbedUrlInput) {
            imgEmbedUrlInput.value = publicUrl;
            syncImgEmbedPreview({ autoCheckPortrait: true });
            showToast("Uploaded to R2! Adjust size/aspect or click Insert Image.");
          } else {
            const snippet = `\n<div class="post-image-wrapper">\n    <img src="${publicUrl}" alt="" class="post-image-content">\n</div>\n<p class="image-caption">Image caption or source credit.</p>\n`;
            insertTextAtCursor(snippet, "", "");
            showToast("Inline image uploaded & inserted!");
          }
        }
      } catch (err) {
        showToast("Upload failed: " + err.message, true);
        setSaveStatus("idle", "Upload failed");
      } finally {
        inlineImageFileInput.value = "";
      }
    });
  }

  if (imgEmbedUrlInput) {
    imgEmbedUrlInput.addEventListener("input", () => syncImgEmbedPreview({ autoCheckPortrait: false }));
  }
  if (imgEmbedSharpCorners) {
    imgEmbedSharpCorners.addEventListener("change", () => syncImgEmbedPreview({ autoCheckPortrait: false }));
  }
  if (imgEmbedSizeBtns) {
    imgEmbedSizeBtns.querySelectorAll("[data-img-size]").forEach((btn) => {
      btn.addEventListener("click", () => setImgSizePreset(btn.dataset.imgSize));
    });
  }
  if (imgEmbedCustomWidth) {
    imgEmbedCustomWidth.addEventListener("input", () => {
      const v = imgEmbedCustomWidth.value.trim();
      if (v) setImgSizePreset("custom");
      else if (activeImgSizePreset === "custom") setImgSizePreset("full");
    });
  }
  if (closeImgEmbedBtn) closeImgEmbedBtn.addEventListener("click", closeImageEmbedModal);
  if (cancelImgEmbedBtn) cancelImgEmbedBtn.addEventListener("click", closeImageEmbedModal);
  if (imageEmbedModal) {
    imageEmbedModal.addEventListener("click", (e) => {
      if (e.target === imageEmbedModal) closeImageEmbedModal();
    });
  }

  if (confirmImgEmbedBtn) {
    confirmImgEmbedBtn.addEventListener("click", () => {
      const urlVal = (imgEmbedUrlInput?.value || "").trim();
      if (!urlVal) {
        showToast("Paste an image URL or upload a file first", true);
        if (imgEmbedUrlInput) imgEmbedUrlInput.focus();
        return;
      }

      const classes = ["post-image-wrapper"];
      const origAspect = !!imgEmbedOrigAspect?.checked;
      const sharp = !!imgEmbedSharpCorners?.checked;
      if (origAspect) classes.push("is-original-aspect");
      if (sharp) classes.push("is-sharp-corners");

      const customPxRaw = (imgEmbedCustomWidth?.value || "").trim();
      const customPx = /^\d+$/.test(customPxRaw) ? clampNum(parseInt(customPxRaw, 10), 160, 1200) : null;
      let extraAttrs = "";
      if (customPx) {
        classes.push("has-custom-width");
        extraAttrs = ` data-max-width="${customPx}" style="--img-max-w: ${customPx}px;"`;
      } else if (activeImgSizePreset === "sm") {
        classes.push("is-size-sm");
      } else if (activeImgSizePreset === "md") {
        classes.push("is-size-md");
      } else if (activeImgSizePreset === "lg") {
        classes.push("is-size-lg");
      } else if (origAspect && activeImgSizePreset === "full") {
        classes.push("is-size-full");
      }

      const altVal = (imgEmbedAltInput?.value || "").trim();
      const capVal = (imgEmbedCaptionInput?.value || "").trim();
      const isEditingExisting = !!(pendingImgRange && pendingImgRange.end > pendingImgRange.start);

      let markup = `<div class="${classes.join(" ")}"${extraAttrs}>\n    <img src="${escapeHtml(urlVal)}" alt="${escapeHtml(altVal)}" class="post-image-content">\n</div>`;
      if (capVal) {
        markup += `\n<p class="image-caption">${capVal}</p>`;
      }
      if (!isEditingExisting) {
        markup = `\n${markup}\n`;
      }

      if (bodyHtmlEditor && pendingImgRange) {
        bodyHtmlEditor.setRangeText(markup, pendingImgRange.start, pendingImgRange.end, "end");
        bodyHtmlEditor.focus();
        syncCodeHighlight();
        markDirtyAndPreview();
      } else {
        insertTextAtCursor(markup, "", "");
      }

      closeImageEmbedModal();
      showToast(isEditingExisting ? "Image sizing updated!" : "Image inserted!");
    });
  }

  // --- GENIUS-STYLE ANNOTATION COMPOSER MODAL ---
  let pendingAnnotRange = null;

  function encodeAttrMultiline(str) {
    return escapeHtml(str).replace(/\r?\n/g, "&#10;");
  }

  function openAeroModal(backdrop) {
    if (!backdrop) return;
    if (backdrop._closeTimer) {
      clearTimeout(backdrop._closeTimer);
      backdrop._closeTimer = null;
    }
    backdrop.classList.remove("is-closing");
    backdrop.style.display = "flex";
  }

  function closeAeroModal(backdrop, onClosed) {
    if (!backdrop || backdrop.style.display === "none") {
      if (typeof onClosed === "function") onClosed();
      return;
    }
    if (backdrop._closeTimer) return;
    backdrop.classList.add("is-closing");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      backdrop._closeTimer = null;
      backdrop.classList.remove("is-closing");
      backdrop.style.display = "none";
      if (typeof onClosed === "function") onClosed();
    };
    if (reduced) {
      finish();
    } else {
      backdrop._closeTimer = setTimeout(finish, 200);
    }
  }

  function openAnnotationModal() {
    if (!annotationModal || !bodyHtmlEditor) return;
    const start = bodyHtmlEditor.selectionStart;
    const end = bodyHtmlEditor.selectionEnd;
    pendingAnnotRange = { start, end };
    const selectedText = bodyHtmlEditor.value.slice(start, end);
    if (annotPhraseInput) annotPhraseInput.value = selectedText;
    if (annotNoteInput) annotNoteInput.value = "";
    if (annotImageUrlInput) annotImageUrlInput.value = "";
    if (annotImageCaptionInput) annotImageCaptionInput.value = "";
    openAeroModal(annotationModal);
    setTimeout(() => {
      if (!selectedText && annotPhraseInput) annotPhraseInput.focus();
      else if (annotNoteInput) annotNoteInput.focus();
    }, 30);
  }

  function closeAnnotationModal() {
    closeAeroModal(annotationModal, () => {
      pendingAnnotRange = null;
    });
  }

  if (openAnnotationModalBtn) {
    openAnnotationModalBtn.addEventListener("click", () => {
      closeAllRibbonDropdowns();
      openAnnotationModal();
    });
  }

  if (cancelAnnotationBtn) {
    cancelAnnotationBtn.addEventListener("click", closeAnnotationModal);
  }

  if (annotationModal) {
    annotationModal.addEventListener("click", (e) => {
      if (e.target === annotationModal) closeAnnotationModal();
    });
  }

  if (annotImageFileInput) {
    annotImageFileInput.addEventListener("change", async () => {
      const file = annotImageFileInput.files?.[0];
      if (!file) return;
      try {
        const publicUrl = await uploadImageToStorage(file);
        if (publicUrl && annotImageUrlInput) {
          const existing = annotImageUrlInput.value.trim();
          annotImageUrlInput.value = existing ? `${existing}, ${publicUrl}` : publicUrl;
          setSaveStatus("saved", "Annotation image uploaded");
          showToast("Annotation image uploaded!");
        }
      } catch (err) {
        showToast("Upload failed: " + err.message, true);
        setSaveStatus("idle", "Upload failed");
      } finally {
        annotImageFileInput.value = "";
      }
    });
  }

  if (confirmAnnotationBtn) {
    confirmAnnotationBtn.addEventListener("click", () => {
      const phrase = (annotPhraseInput?.value || "").trim() || "annotated line";
      const note = (annotNoteInput?.value || "").trim();
      const imgUrl = (annotImageUrlInput?.value || "").trim();
      const imgCap = (annotImageCaptionInput?.value || "").trim();

      if (!note && !imgUrl) {
        showToast("Add an explanation or image for the annotation", true);
        if (annotNoteInput) annotNoteInput.focus();
        return;
      }

      const attrs = [`class="poem-annotate"`];
      if (note) attrs.push(`data-note="${encodeAttrMultiline(note)}"`);
      if (imgUrl) attrs.push(`data-note-img="${escapeHtml(imgUrl)}"`);
      if (imgCap) attrs.push(`data-note-caption="${escapeHtml(imgCap)}"`);

      const spanMarkup = `<span ${attrs.join(" ")}>${phrase}</span>`;

      if (bodyHtmlEditor && pendingAnnotRange) {
        const { start, end } = pendingAnnotRange;
        bodyHtmlEditor.setRangeText(spanMarkup, start, end, "end");
        bodyHtmlEditor.focus();
        syncCodeHighlight();
        markDirtyAndPreview();
      } else {
        insertTextAtCursor(spanMarkup, "", "");
      }

      closeAnnotationModal();
      showToast("Annotation inserted!");
    });
  }

  // --- HTML SYNTAX HIGHLIGHTER & RIBBON TOOLBAR ---
  function classifyHtmlTag(tagName, attrText) {
    const t = tagName.toLowerCase();
    const a = (attrText || "").toLowerCase();
    if (a.includes("poem-annotate")) return "hl-tag-annotate";
    if (a.includes("poem-")) return "hl-tag-poetry";
    if (t === "p" && a.includes("quote-text")) return "hl-tag-quote";
    if ((t === "div" || t === "p") && (a.includes("post-image") || a.includes("image-caption"))) {
      return "hl-tag-media";
    }
    if (t === "div" && a.includes("toc-box")) return "hl-tag-toc";
    if (t === "h1" || t === "h2" || t === "h3" || t === "h4" || t === "h5" || t === "h6") {
      return "hl-tag-heading";
    }
    if (t === "blockquote" || t === "cite" || t === "q" || (t === "span" && a.includes("quote-"))) {
      return "hl-tag-quote";
    }
    if (t === "img" || t === "figure" || t === "figcaption" || t === "video" || t === "audio") {
      return "hl-tag-media";
    }
    if (t === "b" || t === "strong" || t === "i" || t === "em" || t === "u" || t === "s" || t === "mark") {
      return "hl-tag-inline";
    }
    if (t === "a") return "hl-tag-link";
    if (t === "ul" || t === "ol" || t === "li") return "hl-tag-toc";
    if (t === "bilingual") return "hl-tag-bilingual";
    if (t === "p" || t === "br" || t === "hr") return "hl-tag-para";
    return "hl-tag-generic";
  }

  function highlightTagMarkup(rawTag) {
    const tagMatch = rawTag.match(/^(<\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)(\/?>)$/);
    if (!tagMatch) return escapeHtml(rawTag);
    const [, openBracket, tagName, attrText, closeBracket] = tagMatch;
    const tagCls = classifyHtmlTag(tagName, attrText);

    let attrsOut = "";
    if (attrText) {
      const attrRegex = /(\s+)([a-zA-Z_:][a-zA-Z0-9_.:-]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+)/g;
      let lastIdx = 0;
      let m;
      while ((m = attrRegex.exec(attrText)) !== null) {
        if (m.index > lastIdx) {
          attrsOut += escapeHtml(attrText.slice(lastIdx, m.index));
        }
        attrsOut +=
          escapeHtml(m[1]) +
          `<span class="hl-attr">${escapeHtml(m[2])}</span>` +
          `<span class="hl-punct">${escapeHtml(m[3])}</span>` +
          `<span class="hl-string">${escapeHtml(m[4])}</span>`;
        lastIdx = m.index + m[0].length;
      }
      if (lastIdx < attrText.length) {
        attrsOut += escapeHtml(attrText.slice(lastIdx));
      }
    }

    return (
      `<span class="${tagCls}">${escapeHtml(openBracket + tagName)}</span>` +
      attrsOut +
      `<span class="${tagCls}">${escapeHtml(closeBracket)}</span>`
    );
  }

  function highlightHtmlCode(raw) {
    const text = String(raw || "");
    const tokenRegex =
      /<!--[\s\S]*?-->|<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s+(?:[^<>"']|"[^"]*"|'[^']*')*)?\s*\/?>|&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g;
    let out = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(text.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith("<!--")) {
        out += `<span class="hl-comment">${escapeHtml(token)}</span>`;
      } else if (token.startsWith("&")) {
        out += `<span class="hl-entity">${escapeHtml(token)}</span>`;
      } else {
        out += highlightTagMarkup(token);
      }
      lastIndex = match.index + token.length;
    }

    if (lastIndex < text.length) {
      out += escapeHtml(text.slice(lastIndex));
    }

    // Trailing newline requires a trailing space inside <pre> so final line height matches <textarea>
    if (text.endsWith("\n")) {
      out += " ";
    }
    return out;
  }

  let codeHighlightRaf = null;

  function syncCodeHighlight() {
    if (!htmlHighlightCode || !bodyHtmlEditor) return;
    htmlHighlightCode.innerHTML = highlightHtmlCode(bodyHtmlEditor.value);
    if (htmlHighlightLayer) {
      htmlHighlightLayer.scrollTop = bodyHtmlEditor.scrollTop;
      htmlHighlightLayer.scrollLeft = bodyHtmlEditor.scrollLeft;
    }
  }

  function scheduleCodeHighlight() {
    if (codeHighlightRaf !== null) return;
    codeHighlightRaf = requestAnimationFrame(() => {
      codeHighlightRaf = null;
      syncCodeHighlight();
    });
  }

  // MS Word Ribbon Dropdown Menus
  function closeAllRibbonDropdowns(except = null) {
    document.querySelectorAll(".ribbon-dropdown.is-open").forEach((dd) => {
      if (dd !== except) {
        dd.classList.remove("is-open");
        const trig = dd.querySelector(".ribbon-drop-trigger");
        if (trig) trig.setAttribute("aria-expanded", "false");
      }
    });
  }

  document.querySelectorAll(".ribbon-drop-trigger").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const parent = trigger.closest(".ribbon-dropdown");
      if (!parent) return;
      const willOpen = !parent.classList.contains("is-open");
      closeAllRibbonDropdowns(willOpen ? parent : null);
      parent.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".ribbon-dropdown")) {
      closeAllRibbonDropdowns();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllRibbonDropdowns();
      closeAnnotationModal();
      closeMusicEmbedModal();
      closeImageEmbedModal();
      closeYearEndModal();
    }
  });

  // --- SNIPPET TOOLBAR ---
  function insertTextAtCursor(before, after = "", placeholder = "") {
    const ta = bodyHtmlEditor;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);
    const inner = selected || placeholder;
    const inserted = `${before}${inner}${after}`;
    ta.setRangeText(inserted, start, end, "select");
    ta.focus();
    if (!selected && placeholder) {
      ta.setSelectionRange(start + before.length, start + before.length + placeholder.length);
    } else {
      ta.setSelectionRange(start + inserted.length, start + inserted.length);
    }
    syncCodeHighlight();
    markDirtyAndPreview();
  }

  function generateTocSnippet() {
    const html = bodyHtmlEditor.value || "";
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const headings = Array.from(doc.querySelectorAll("h2.sub-heading, h3.nested-heading"));

    let linksHtml = "";
    if (headings.length === 0) {
      linksHtml =
        `        <a href="#section1">1. Section One</a><br>\n` +
        `        <a href="#section2">2. Section Two</a><br>`;
    } else {
      linksHtml = headings
        .map((h, i) => {
          const text = h.textContent.trim();
          const id = h.getAttribute("id") || `section-${i + 1}`;
          const cls = h.classList.contains("nested-heading") ? ' class="toc-nested-link"' : "";
          return `        <a href="#${escapeHtml(id)}"${cls}>${escapeHtml(text)}</a><br>`;
        })
        .join("\n");
    }

    const tocBlock = `\n<div class="toc-box">\n    <h2 class="sub-heading" id="toctitle">Table of Contents</h2>\n    <p class="toc">\n${linksHtml}\n    </p>\n</div>\n`;
    insertTextAtCursor(tocBlock, "", "");
  }

  document.querySelectorAll("[data-snippet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeAllRibbonDropdowns();
      const kind = btn.getAttribute("data-snippet");
      const headingCount = (bodyHtmlEditor.value.match(/class="sub-heading"/g) || []).length + 1;
      switch (kind) {
        case "paragraph":
          insertTextAtCursor('\n<p class="post-text">\n    ', "\n</p>\n", "Write paragraph text here...");
          break;
        case "h2":
          insertTextAtCursor(
            `\n<h2 class="sub-heading" id="section${headingCount}">`,
            "</h2>\n",
            `${headingCount}. Section Heading`
          );
          break;
        case "h3":
          insertTextAtCursor(
            `\n<h3 class="nested-heading" id="nested${headingCount}">`,
            "</h3>\n",
            "a) Sub-section Heading"
          );
          break;
        case "quote":
          insertTextAtCursor(
            `\n<p class="quote-text">\n    <i class='bx bxs-quote-left'></i>\n    <i>`,
            `</i>\n    <span class="quote-attribution">\n        <span class="quote-author">— Author</span>,\n        <cite class="quote-source">Source</cite>\n    </span>\n</p>\n`,
            "Quote text goes here..."
          );
          break;
        case "blockquote":
          insertTextAtCursor(
            `\n<blockquote>\n    <i class='bx bxs-quote-left'></i>\n    <i>`,
            `</i>\n    <span class="quote-attribution">\n        <span class="quote-author">— Author</span>,\n        <cite class="quote-source">Source</cite>\n    </span>\n</blockquote>\n`,
            "Quote text goes here..."
          );
          break;
        case "interview-qa":
          insertTextAtCursor(
            `\n<div class="interview-qa">\n    <div class="qa-question">\n        <span class="qa-pill is-q">Q</span>\n        <p class="qa-question-text">`,
            `</p>\n    </div>\n    <div class="qa-answer">\n        <span class="qa-mark" aria-hidden="true">&ldquo;</span>\n        <div class="qa-answer-body">\n            <span class="qa-pill is-a">Speaker</span>\n            <p class="qa-answer-text">Answer quote goes here...</p>\n            <span class="quote-attribution">\n                <span class="quote-author">— Speaker</span>,\n                <cite class="quote-source">Interview / Publication</cite>\n            </span>\n        </div>\n    </div>\n</div>\n`,
            "Interview question goes here?"
          );
          break;
        case "source":
          insertTextAtCursor('\n<p class="source">\n    ', "\n</p>\n", "Source citation or footnote...");
          break;
        case "stanza":
          insertTextAtCursor('\n<div class="poem-stanza">\n    ', "\n</div>\n", "First line of verse,\n    Second line of verse.");
          break;
        case "stanza-centered":
          insertTextAtCursor('\n<div class="poem-stanza is-centered">\n    ', "\n</div>\n", "Centered stanza line one,\n    Centered stanza line two.");
          break;
        case "epigraph":
          insertTextAtCursor(
            '\n<blockquote class="poem-epigraph">\n    ',
            '\n    <span class="poem-epigraph-cite">— Author / Work</span>\n</blockquote>\n',
            "Short poetic epigraph line..."
          );
          break;
        case "dedication":
          insertTextAtCursor('\n<p class="poem-dedication">', "</p>\n", "for ...");
          break;
        case "poem-break":
          insertTextAtCursor('\n<div class="poem-break">* * *</div>\n', "", "");
          break;
        case "poem-note":
          insertTextAtCursor('\n<p class="poem-note">\n    ', "\n</p>\n", "Author note, date, or colophon...");
          break;
        case "poem-preface":
          insertTextAtCursor(
            '\n<aside class="poem-preface" data-label="Preface">\n    <p>',
            "</p>\n</aside>\n",
            "Clarify here whether this piece is fictional, biographical, or what it is based on..."
          );
          break;
        case "annotate":
          openAnnotationModal();
          break;
        case "music-embed":
          openMusicEmbedModal("song");
          break;
        case "yearend-builder":
          openYearEndModal();
          break;
        case "toc":
          generateTocSnippet();
          break;
        case "bilingual":
          insertTextAtCursor(
            `\n<bilingual>\n  <div data-lang="Original">\n    `,
            `\n  </div>\n  <div data-lang="English">\n    English translation here\n  </div>\n</bilingual>\n`,
            "Original lyric or quote here"
          );
          break;
        case "video-embed":
          insertTextAtCursor(
            `\n<figure class="video-embed">\n    <video controls preload="metadata" playsinline>\n        <source src="`,
            `" type="video/mp4">\n        Your browser does not support the video tag.\n    </video>\n    <figcaption>\n        Artist — "Title" (Music Video, Date)\n    </figcaption>\n</figure>\n`,
            "https://"
          );
          break;
        case "image-frame":
          openImageEmbedModal();
          break;
        case "list":
          insertTextAtCursor('\n<ul>\n    <li>', "</li>\n    <li>Second item</li>\n</ul>\n", "First item");
          break;
        case "hr":
          insertTextAtCursor("\n<hr>\n", "", "");
          break;
        case "bold":
          insertTextAtCursor("<b>", "</b>", "bold text");
          break;
        case "italic":
          insertTextAtCursor("<i>", "</i>", "italic text");
          break;
        case "link":
          insertTextAtCursor('<a href="https://" target="_blank" rel="noopener">', "</a>", "link text");
          break;
      }
    });
  });

  // Tab indentation + scroll/input sync for syntax highlighting overlay
  if (bodyHtmlEditor) {
    bodyHtmlEditor.addEventListener("input", scheduleCodeHighlight);
    bodyHtmlEditor.addEventListener("scroll", () => {
      if (htmlHighlightLayer) {
        htmlHighlightLayer.scrollTop = bodyHtmlEditor.scrollTop;
        htmlHighlightLayer.scrollLeft = bodyHtmlEditor.scrollLeft;
      }
    });
    bodyHtmlEditor.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        insertTextAtCursor("    ", "", "");
      }
    });
    syncCodeHighlight();
  }

  // --- LIVE IFRAME PREVIEW ---
  function initPreviewIframe() {
    if (!livePreviewFrame) return;
    const baseDir = window.location.href.substring(0, window.location.href.lastIndexOf("/") + 1);
    const darkCls = previewDarkMode ? "dark-mode" : "";
    const cssHref = currentPreviewStylesheet;

    previewFrameReady = false;
    livePreviewFrame.srcdoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <base href="${escapeHtml(baseDir)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Jersey+15&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&family=Noto+Sans+Mono:wght@400..700&family=Odibee+Sans&family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&family=VT323&display=swap">
  <link rel="stylesheet" href="${escapeHtml(cssHref)}">
  <link href="https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css" rel="stylesheet">
  <style>
    body {
      font-family: "Plus Jakarta Sans", sans-serif;
      padding-bottom: 60px;
      margin: 0;
    }
    .post-header {
      padding-top: 2.2rem !important;
      margin-top: 0 !important;
    }
    .back-home { display: none !important; }
  </style>
</head>
<body class="${darkCls}">
  <section class="post-header" id="previewHeaderMount"></section>
  <section class="post-content post-container" id="previewBodyMount"></section>
</body>
</html>`;

    livePreviewFrame.onload = () => {
      previewFrameReady = true;
      updatePreview();
    };
  }

  const studySpinCache = new Map();
  let studySpinLookupTimer = null;
  let activeStudySpinKey = "";
  let activeStudySpinData = null;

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

  function toStudyMetaList(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map((x) => String(x || "").trim()).filter(Boolean);
    if (typeof val === "string") return val.split(",").map((s) => s.trim()).filter(Boolean);
    return [];
  }

  function renderStudyLargeStarsHtml(rating) {
    if (rating === null || rating === undefined || rating === "") return "";
    const num = parseFloat(rating);
    if (isNaN(num)) return "";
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

  function formatStudySpinDate(dateStr) {
    if (!dateStr) return null;
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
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
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return `${monthNames[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    }
    return null;
  }

  function getCurrentStudyKey() {
    if (!metaPostType || metaPostType.value !== "sosa-study") return "";
    const artist = (metaStudyArtist?.value || "").trim().toLowerCase();
    const album = (metaStudyAlbum?.value || stripHtml(metaTitle?.value || "")).trim().toLowerCase();
    const slug = (metaSlug?.value || "").trim().toLowerCase();
    return `${artist}||${album}||${slug}`;
  }

  async function fetchStudySpinForCurrentDraft(cacheKey) {
    if (!sb || !cacheKey) return null;
    if (studySpinCache.has(cacheKey)) return studySpinCache.get(cacheKey);

    const artist = (metaStudyArtist?.value || "").trim();
    const album = (metaStudyAlbum?.value || stripHtml(metaTitle?.value || "")).trim();
    const slug = (metaSlug?.value || "").trim();
    if (!slug && (!artist || !album)) {
      studySpinCache.set(cacheKey, null);
      return null;
    }

    let spin = null;
    let succeeded = false;
    const escapeIlike = (s) => String(s || "").replace(/[\\%_]/g, "\\$&");
    const STUDY_SPIN_COLS = "id, artist, title, year, cover_url, rating, rym_rating, genres, secondary_genres, descriptors, scenes, movements, fav_tracks, track_ratings, review_url";
    try {
      if (slug) {
        const { data: urlMatches } = await sb
          .from("spins")
          .select(STUDY_SPIN_COLS)
          .ilike("review_url", `%slug=${escapeIlike(slug)}%`)
          .order("id", { ascending: false })
          .limit(1);
        if (urlMatches && urlMatches.length > 0) spin = urlMatches[0];
      }

      if (!spin && artist && album) {
        const { data: exactMatches } = await sb
          .from("spins")
          .select(STUDY_SPIN_COLS)
          .ilike("artist", escapeIlike(artist))
          .ilike("title", escapeIlike(album))
          .order("id", { ascending: false })
          .limit(1);
        if (exactMatches && exactMatches.length > 0) spin = exactMatches[0];
      }

      if (!spin && (artist || album)) {
        const cleanToken = (album || artist).replace(/[%_\\]/g, "").trim();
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
      succeeded = true;
    } catch (err) {
      console.warn("Studio spin preview lookup failed:", err);
    }

    if (succeeded) {
      studySpinCache.set(cacheKey, spin);
    }
    return spin;
  }

  function scheduleStudySpinLookup() {
    if (!metaPostType || metaPostType.value !== "sosa-study") {
      activeStudySpinKey = "";
      activeStudySpinData = null;
      return;
    }
    const key = getCurrentStudyKey();
    if (!key) return;
    if (studySpinCache.has(key)) {
      activeStudySpinKey = key;
      activeStudySpinData = studySpinCache.get(key);
      return;
    }

    clearTimeout(studySpinLookupTimer);
    studySpinLookupTimer = setTimeout(async () => {
      const resolved = await fetchStudySpinForCurrentDraft(key);
      if (getCurrentStudyKey() === key) {
        activeStudySpinKey = key;
        activeStudySpinData = resolved;
        if (previewFrameReady && livePreviewFrame?.contentDocument) {
          const headerMount = livePreviewFrame.contentDocument.getElementById("previewHeaderMount");
          if (headerMount) headerMount.innerHTML = buildPreviewHeaderHtml();
        }
        if (metaHeroTintEnabled?.checked && resolved?.cover_url && !heroTintColorLockedByArticle) {
          await sampleHeroTintFromUrl({ quiet: true, cycle: false });
        }
      }
    }, 180);
  }

  function buildPreviewHeaderHtml() {
    const isStudy = metaPostType.value === "sosa-study";
    const titleHtml = sanitizeInlineTitle(metaTitle.value.trim() || "Untitled Essay");
    const titleSubHtml = metaTitleSubtitle ? sanitizeInlineTitle(metaTitleSubtitle.value.trim()) : "";
    const subtitle = sanitizeInlineRichText(metaSubtitle.value.trim());
    const readTime = escapeHtml(metaReadTime.value.trim() || estimateReadTime(calculateWordCount(bodyHtmlEditor.value)));
    const dateVal = metaPublishedAt.value
      ? new Date(`${metaPublishedAt.value}T12:00:00Z`).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC"
        })
      : "Draft Date";

    const avatarsHtml = currentAuthors
      .map(
        (a) => `
      <div class="profile-img-frame">
        <div class="aero-glare"></div>
        <img src="${escapeHtml(normalizeAssetPath(resolveStudioAuthorAvatar(a)))}" alt="${escapeHtml(a.name)}" class="profile-img">
      </div>`
      )
      .join("");
    const namesText = currentAuthors.map((a) => escapeHtml(a.name)).join(" &amp; ");
    const catsHtml = currentCategories
      .map((c) => `<span class="category${isStudy ? " spin-format-tag" : ""}">${escapeHtml(c)}</span>`)
      .join("");
    const heroUrl = normalizeAssetPath(metaHeroUrl.value.trim());

    if (isStudy) {
      const currentKey = getCurrentStudyKey();
      const spin = activeStudySpinKey === currentKey ? activeStudySpinData : null;
      const artist = escapeHtml(metaStudyArtist.value.trim() || spin?.artist || "Artist");
      const album = escapeHtml(metaStudyAlbum.value.trim() || spin?.title || stripHtml(metaTitle.value) || "Album");
      const effectiveYear = metaStudyYear.value || spin?.year || "";
      const year = effectiveYear ? `(${escapeHtml(effectiveYear)})` : "";
      const cover = heroUrl || normalizeAssetPath(spin?.cover_url || "") || "assets/images/spins/placeholder.png";
      const spinDateFormatted = spin ? formatStudySpinDate(spin.review_date || spin.log_date || spin.created_at) : null;
      const effectiveReviewDate = spinDateFormatted || dateVal;

      let ratingHtml = "";
      if (spin && (spin.relisten || spin.rating_shift)) {
        if (spin.rating_shift && spin.rating_shift.from !== undefined) {
          ratingHtml = `
            <div class="study-rating-shift">
              <span style="opacity: 0.65;">${renderStudyLargeStarsHtml(spin.rating_shift.from)}</span>
              <span class="shift-arrow">➔</span>
              <span>${renderStudyLargeStarsHtml(spin.rating_shift.to || spin.rating)}</span>
              <span class="relisten-icon" title="Relisten"><i class='bx bx-rotate-left'></i></span>
            </div>
          `;
        } else {
          ratingHtml = `
            <div class="study-rating-shift">
              ${spin.rating !== null && spin.rating !== undefined && spin.rating !== "" ? renderStudyLargeStarsHtml(spin.rating) : ""}
              <span class="relisten-icon" title="Relisten"><i class='bx bx-rotate-left'></i></span>
            </div>
          `;
        }
      } else if (spin && spin.rating !== null && spin.rating !== undefined && spin.rating !== "") {
        ratingHtml = renderStudyLargeStarsHtml(spin.rating);
      } else if (metaReviewRating && metaReviewRating.value.trim() !== "") {
        ratingHtml = renderStudyLargeStarsHtml(metaReviewRating.value.trim());
      }

      const primaryGenresHtml = toStudyMetaList(spin?.genres)
        .map((g) => `<span class="genre-pill genre-primary">${escapeHtml(g)}</span>`)
        .join("");
      const secondaryGenresHtml = toStudyMetaList(spin?.secondary_genres)
        .map((g) => `<span class="genre-pill genre-secondary">${escapeHtml(g)}</span>`)
        .join("");
      const descriptorsList = toStudyMetaList(spin?.descriptors);
      const descriptorsHtml = descriptorsList.length
        ? `<div class="descriptors-wrapper">
             <span class="desc-label">descriptors:</span>
             ${descriptorsList.map((d) => `<span class="descriptor-pill">${escapeHtml(d)}</span>`).join("")}
           </div>`
        : "";
      const renderStudioTrackWithArtistHighlight = (rawText) => {
        const str = String(rawText || "");
        if (!str.includes("[")) return escapeHtml(str);
        let out = "";
        let lastIdx = 0;
        const re = /\[([^\[\]]{1,80})\]/g;
        let m;
        while ((m = re.exec(str)) !== null) {
          out += escapeHtml(str.slice(lastIdx, m.index));
          const inner = String(m[1] || "").trim();
          if (!inner || /^\d+(?::\d{2})?$/.test(inner)) {
            out += escapeHtml(m[0]);
          } else {
            out += `<span class="track-feat-artist-link">${escapeHtml(inner)}</span>`;
          }
          lastIdx = m.index + m[0].length;
        }
        out += escapeHtml(str.slice(lastIdx));
        return out;
      };
      const favList = toStudyMetaList(spin?.fav_tracks);
      const favTracksHtml = favList.length
        ? `<div class="fav-tracks-row">
             <span class="fav-label">Fav Tracks:</span>
             <div class="fav-tracks-chips">
               ${favList
                 .map((t) => {
                   if (t.includes("|")) {
                     const [tName] = t.split("|").map((s) => s.trim());
                     const cleanName = tName.replace(/^["“]|["”]$/g, "");
                     return `<span class="fav-track-chip song-embed-link"><span class="aero-play-wrap"><img src="assets/icons/aero/play.png" alt="Play" class="aero-play-icon"><span class="play-sheen-shine"></span></span> ${renderStudioTrackWithArtistHighlight(cleanName)}</span>`;
                   }
                   return `<span class="fav-track-chip"><img src="assets/icons/aero/favtrack.ico" alt="Track" class="aero-favtrack-icon"> ${renderStudioTrackWithArtistHighlight(t)}</span>`;
                 })
                 .join("")}
             </div>
           </div>`
        : "";

      return `
        <div class="header-content post-container">
          <div class="study-series-badge">A Sosa Study</div>
          <div class="study-subheading-wrap">
            <h2 class="post-subheading study-subheading-artist" id="studySubheadingArtist">${artist}</h2>
            <h2 class="post-subheading study-subheading-album" id="studySubheadingAlbum">${album}</h2>
            <span class="study-subheading-year" id="studyAlbumYear">${year}</span>
          </div>
          <div class="study-cover-frame">
            <div class="study-cover-stage">
              <div class="study-cover-sleeve">
                <img src="${escapeHtml(cover)}" alt="${artist} — ${album}" class="study-album-cover" id="studyCoverImg">
                <div class="study-cover-gloss"></div>
              </div>
              <div class="study-cover-reflection" id="studyCoverReflection" style="background-image: url('${escapeHtml(sanitizeCssUrl(cover) || "assets/images/spins/placeholder.png")}');"></div>
            </div>
          </div>
          <div class="study-album-meta-block">
            <div id="studyRatingSlot" class="study-large-rating">${ratingHtml}</div>
            <div id="studyPrimaryGenres" class="study-genre-row primary-genres-row">${primaryGenresHtml}</div>
            <div id="studySecondaryGenres" class="study-genre-row secondary-genres-row">${secondaryGenresHtml}</div>
            <div id="studyDescriptors" class="study-desc-row">${descriptorsHtml}</div>
            <div id="studyFavTracksSlot" class="study-fav-tracks-row">${favTracksHtml}</div>
          </div>
          <div class="article-metadata-row">
            <div class="article-metadata-top">
              <div class="post-author-tile">
                <div class="author-avatar-column">${avatarsHtml}</div>
                <div class="author-info">
                  <span class="author-label">Written by</span>
                  <span class="profile-name">${namesText}</span>
                </div>
              </div>
              <div class="metadata-divider"></div>
              <div class="metadata-details-column">
                <div class="category-group">${catsHtml || '<span class="category spin-format-tag">SosaSpins</span>'}</div>
                <span class="read-time"><i class='bx bx-time-five'></i> ${readTime}</span>
              </div>
            </div>
            <div class="metadata-date-row">
              <span class="review-date" id="studyReviewDate"><i class='bx bx-calendar-event'></i> Reviewed on ${escapeHtml(effectiveReviewDate)}</span>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="header-content post-container">
        <h1 class="header-title${titleSubHtml ? " has-title-subtitle" : ""}">
          <span class="header-title-main">${titleHtml}</span>
          ${titleSubHtml ? `<span class="header-title-sub">${titleSubHtml}</span>` : ""}
        </h1>
        <h2 class="post-date">${escapeHtml(dateVal)}</h2>
        ${subtitle ? `<h2 class="post-description2">${subtitle}</h2>` : ""}
        <div class="article-metadata-row">
          <div class="post-author-tile">
            <div class="author-avatar-column">${avatarsHtml}</div>
            <div class="author-info">
              <span class="author-label">Written by</span>
              <span class="profile-name">${namesText}</span>
            </div>
          </div>
          <div class="metadata-divider"></div>
          <div class="metadata-details-column">
            <div class="category-group">${catsHtml}</div>
            <span class="read-time"><i class='bx bx-time-five'></i> ${readTime}</span>
          </div>
        </div>
        ${
          heroUrl
            ? (() => {
                const heroCap = metaHeroCaption.value.trim();
                const heroOrigCls = metaHeroOriginalDims?.checked ? " is-original-hero" : "";
                return `
                  <div class="post-image-wrapper aero-media-window is-hero-window${heroOrigCls}${heroCap ? " has-caption" : ""}" data-aero-enhanced="1">
                    <div class="aero-media-viewport">
                      <img src="${escapeHtml(heroUrl)}" alt="" class="header-img">
                    </div>
                    ${
                      heroCap
                        ? `<div class="aero-bottom-titlebar">
                             <span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-image'></i></span>
                             <span class="aero-caption-text">${sanitizeInlineRichText(heroCap)}</span>
                           </div>`
                        : ""
                    }
                  </div>`;
              })()
            : ""
        }
      </div>
    `;
  }

  function mountPoemPrefaceAndBody(bodyEl, rawHtml, isPoetry, { doc = document } = {}) {
    if (!bodyEl) return;
    const prevStage = bodyEl.previousElementSibling;
    if (prevStage && prevStage.classList.contains("poem-preface-stage")) {
      prevStage.remove();
    }

    const normalized = normalizeBodyHtmlAssets(rawHtml || "");
    const parser = new DOMParser();
    const parsedDoc = parser.parseFromString(`<div id="__sosaTmpRoot">${normalized}</div>`, "text/html");
    const tmpRoot = parsedDoc.getElementById("__sosaTmpRoot");

    const prefaces = tmpRoot ? Array.from(tmpRoot.querySelectorAll(".poem-preface")) : [];
    if (prefaces.length > 0 && bodyEl.parentNode) {
      prefaces.forEach((p) => p.remove());
      const stage = doc.createElement("section");
      stage.className = `poem-preface-stage post-container${isPoetry ? " is-poetry-width" : ""}`;
      stage.setAttribute("aria-label", "Preface");

      prefaces.forEach((preEl) => {
        const adopted = doc.importNode(preEl, true);
        const rawLabel = adopted.getAttribute("data-label");
        const label = rawLabel ? rawLabel.trim() : "";
        if (label && !adopted.querySelector(".poem-preface-header")) {
          const hdr = doc.createElement("div");
          hdr.className = "poem-preface-header";
          hdr.innerHTML = `<i class="bx bx-info-circle"></i><span>${escapeHtml(label)}</span>`;
          adopted.prepend(hdr);
        }
        stage.appendChild(adopted);
      });

      bodyEl.parentNode.insertBefore(stage, bodyEl);
    }

    const remainingHtml = tmpRoot ? tmpRoot.innerHTML : normalized;
    bodyEl.classList.toggle("is-poetry-mode", isPoetry);
    bodyEl.innerHTML = isPoetry ? formatPoetryBody(remainingHtml) : remainingHtml;
  }

  function formatAnnotationBodyHtml(rawNote) {
    const text = String(rawNote || "").trim();
    if (!text) return "";
    return text
      .split(/\r?\n[ \t]*\r?\n+/)
      .map((block) => {
        const lines = block
          .trim()
          .split(/\r?\n/)
          .map((l) => sanitizeInlineRichText(l))
          .join("<br>");
        return lines ? `<p>${lines}</p>` : "";
      })
      .filter(Boolean)
      .join("");
  }

  function buildAnnotationMediaHtml(span) {
    const rawImgs = (span.getAttribute("data-note-img") || "")
      .split(/[,\r\n]+/)
      .map((u) => normalizeAssetPath(u.trim()))
      .filter(Boolean);
    const captions = (span.getAttribute("data-note-caption") || "")
      .split("|")
      .map((c) => c.trim());

    const figures = rawImgs.map((src, idx) => {
      const cap = captions[idx] || (rawImgs.length === 1 ? captions[0] : "") || "";
      return `
        <figure class="aero-annot-figure">
          <img src="${escapeHtml(src)}" alt="${escapeHtml(stripHtml(cap) || "Annotation image")}" loading="lazy">
          ${cap ? `<figcaption class="aero-annot-figcaption">${sanitizeInlineRichText(cap)}</figcaption>` : ""}
        </figure>
      `;
    });

    const tpl = span.querySelector("template.poem-note-body");
    if (tpl && tpl.content) {
      tpl.content.querySelectorAll("img").forEach((imgEl) => {
        const src = normalizeAssetPath(imgEl.getAttribute("src") || "");
        if (!src) return;
        const cap = imgEl.getAttribute("data-caption") || imgEl.getAttribute("alt") || "";
        figures.push(`
          <figure class="aero-annot-figure">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(cap || "Annotation image")}" loading="lazy">
            ${cap ? `<figcaption class="aero-annot-figcaption">${sanitizeInlineRichText(cap)}</figcaption>` : ""}
          </figure>
        `);
      });
    }

    return figures.length ? `<div class="aero-annot-media-list">${figures.join("")}</div>` : "";
  }

  function extractAnnotationBodyHtml(span) {
    const attrNote = span.getAttribute("data-note");
    if (attrNote && attrNote.trim()) {
      return formatAnnotationBodyHtml(attrNote);
    }
    const tpl = span.querySelector("template.poem-note-body");
    if (tpl && tpl.content) {
      const clone = tpl.content.cloneNode(true);
      clone.querySelectorAll("img").forEach((el) => el.remove());
      const paragraphs = Array.from(clone.querySelectorAll("p"));
      if (paragraphs.length) {
        return paragraphs
          .map((p) => `<p>${sanitizeInlineRichText(p.innerHTML)}</p>`)
          .join("");
      }
      const holder = document.createElement("div");
      holder.appendChild(clone);
      return formatAnnotationBodyHtml(holder.innerHTML);
    }
    return "";
  }

  function setupPoetryAnnotations(container, { doc = document, win = window } = {}) {
    if (!container) return;
    function clearShiftStyles() {
      container.classList.remove("has-side-annotation-shift");
      container.style.removeProperty("--annot-poem-w");
      container.style.removeProperty("--annot-shift-left");
    }

    const spans = Array.from(container.querySelectorAll(".poem-annotate"));
    const existingPanel = doc.getElementById("poemAnnotationPanel");
    clearShiftStyles();
    if (!spans.length) {
      if (existingPanel) existingPanel.classList.remove("is-open");
      return;
    }

    let panel = existingPanel;
    if (!panel) {
      panel = doc.createElement("aside");
      panel.id = "poemAnnotationPanel";
      panel.className = "aero-annotation-panel";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Line Annotation");
      container.appendChild(panel);
    }

    let activeIndex = -1;

    function positionPanel(span) {
      const vw = doc.documentElement?.clientWidth || win.innerWidth || 0;
      const useSideDock = vw >= 640;
      if (useSideDock) {
        if (panel.parentElement !== container) container.appendChild(panel);
        clearShiftStyles();

        const isPoetry = container.classList.contains("is-poetry-mode");
        const baseMaxW = isPoetry ? 680 : 760;
        const gap = vw >= 960 ? 22 : 14;
        const edgePad = vw >= 960 ? 24 : 14;
        const desiredW = vw >= 1280 ? 320 : vw >= 900 ? 285 : 240;

        const baseRect = container.getBoundingClientRect();
        const naturalRight = vw - baseRect.right - edgePad;
        let panelW = desiredW;

        if (naturalRight < desiredW + gap) {
          const availW = Math.max(320, vw - 2 * edgePad);
          panelW = Math.min(desiredW, Math.max(215, Math.floor(availW * 0.4)));
          const maxPairW = Math.min(availW, baseMaxW + gap + panelW);
          const poemW = Math.max(280, Math.min(baseMaxW, maxPairW - gap - panelW));
          const shiftLeft = Math.max(edgePad, Math.round((vw - (poemW + gap + panelW)) / 2));
          container.style.setProperty("--annot-poem-w", `${poemW}px`);
          container.style.setProperty("--annot-shift-left", `${shiftLeft}px`);
          container.classList.add("has-side-annotation-shift");
        }

        const spanRect = span.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const topOffset = Math.max(8, Math.round(spanRect.top - containerRect.top - 10));
        panel.style.setProperty("--annot-top", `${topOffset}px`);
        panel.style.setProperty("--annot-gap", `${gap}px`);
        panel.style.setProperty("--annot-width", `${panelW}px`);
        panel.classList.remove("is-inline-card");
        panel.classList.add("is-side-docked", "is-open");
      } else {
        clearShiftStyles();
        panel.style.removeProperty("--annot-top");
        panel.style.removeProperty("--annot-gap");
        panel.style.removeProperty("--annot-width");
        panel.classList.remove("is-side-docked");
        panel.classList.add("is-inline-card", "is-open");
        const anchorBlock = span.closest(".poem-stanza, p, blockquote, li, .bilingual-container") || span;
        if (anchorBlock.nextElementSibling !== panel) {
          anchorBlock.insertAdjacentElement("afterend", panel);
        }
        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    function closePanel() {
      activeIndex = -1;
      clearShiftStyles();
      spans.forEach((s) => {
        s.classList.remove("is-active");
        s.setAttribute("aria-expanded", "false");
      });
      panel.classList.remove("is-open", "is-side-docked", "is-inline-card");
    }

    doc._closeActiveAnnotation = closePanel;
    doc._repositionActiveAnnotation = () => {
      if (activeIndex >= 0 && spans[activeIndex] && panel.classList.contains("is-open")) {
        positionPanel(spans[activeIndex]);
      }
    };

    function openAnnotation(idx) {
      if (idx < 0 || idx >= spans.length) return;
      const span = spans[idx];
      if (activeIndex === idx && panel.classList.contains("is-open")) {
        closePanel();
        return;
      }

      activeIndex = idx;
      spans.forEach((s, i) => {
        const isCurrent = i === idx;
        s.classList.toggle("is-active", isCurrent);
        s.setAttribute("aria-expanded", isCurrent ? "true" : "false");
      });

      const excerptText = (span.textContent || "").trim();
      const bodyHtml = extractAnnotationBodyHtml(span);
      const mediaHtml = buildAnnotationMediaHtml(span);

      panel.innerHTML = `
        <div class="aero-annot-titlebar">
          <span class="aero-annot-title-left">
            <i class="bx bx-comment-detail"></i>
            <span>Annotation ${idx + 1} of ${spans.length}</span>
          </span>
          <span class="aero-annot-controls">
            ${
              spans.length > 1
                ? `<button type="button" class="aero-annot-btn" data-annot-nav="prev" title="Previous annotation">&lsaquo;</button>
                   <button type="button" class="aero-annot-btn" data-annot-nav="next" title="Next annotation">&rsaquo;</button>`
                : ""
            }
            <button type="button" class="aero-annot-btn is-close" data-annot-close="1" title="Close annotation">&times;</button>
          </span>
        </div>
        <div class="aero-annot-content">
          ${excerptText ? `<div class="aero-annot-excerpt">&ldquo;${escapeHtml(excerptText)}&rdquo;</div>` : ""}
          ${bodyHtml ? `<div class="aero-annot-body">${bodyHtml}</div>` : ""}
          ${mediaHtml}
        </div>
      `;

      positionPanel(span);

      const closeBtn = panel.querySelector("[data-annot-close]");
      if (closeBtn) closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closePanel();
      });

      panel.querySelectorAll("[data-annot-nav]").forEach((navBtn) => {
        navBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const dir = navBtn.getAttribute("data-annot-nav") === "prev" ? -1 : 1;
          const nextIdx = (activeIndex + dir + spans.length) % spans.length;
          openAnnotation(nextIdx);
        });
      });
    }

    spans.forEach((span, idx) => {
      span.setAttribute("role", "button");
      span.setAttribute("tabindex", "0");
      span.setAttribute("aria-expanded", "false");
      span.dataset.annotIndex = String(idx);

      span.addEventListener("click", (e) => {
        e.stopPropagation();
        openAnnotation(idx);
      });
      span.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          openAnnotation(idx);
        }
      });
    });

    if (doc.body && doc.body.dataset.annotDocBound !== "1") {
      doc.body.dataset.annotDocBound = "1";
      doc.addEventListener("click", (e) => {
        const livePanel = doc.getElementById("poemAnnotationPanel");
        if (!livePanel || !livePanel.classList.contains("is-open")) return;
        if (e.target.closest("#poemAnnotationPanel") || e.target.closest(".poem-annotate")) return;
        if (typeof doc._closeActiveAnnotation === "function") {
          doc._closeActiveAnnotation();
        }
      });
      doc.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const livePanel = doc.getElementById("poemAnnotationPanel");
        if (!livePanel || !livePanel.classList.contains("is-open")) return;
        if (typeof doc._closeActiveAnnotation === "function") {
          doc._closeActiveAnnotation();
        }
      });
      win.addEventListener("resize", () => {
        if (typeof doc._repositionActiveAnnotation === "function") {
          doc._repositionActiveAnnotation();
        }
      });
    }
  }

  function enhancePreviewAeroMedia(container) {
    if (!container) return;
    const ownerDoc = container.ownerDocument || document;
    container.querySelectorAll(".post-image-wrapper").forEach((wrapper) => {
      if (wrapper.dataset.aeroEnhanced === "1") return;
      wrapper.dataset.aeroEnhanced = "1";
      wrapper.classList.add("aero-media-window");
      const rawMaxW = (wrapper.getAttribute("data-max-width") || "").trim();
      if (/^\d+$/.test(rawMaxW)) {
        const clamped = clampNum(parseInt(rawMaxW, 10), 160, 1200);
        wrapper.classList.add("has-custom-width");
        wrapper.style.setProperty("--img-max-w", `${clamped}px`);
      }

      let captionHtml = "";
      const innerCaption = wrapper.querySelector(".image-caption, figcaption");
      if (innerCaption) {
        captionHtml = innerCaption.innerHTML.trim();
        innerCaption.remove();
      } else {
        const nextEl = wrapper.nextElementSibling;
        if (nextEl && (nextEl.classList.contains("image-caption") || nextEl.tagName === "FIGCAPTION")) {
          captionHtml = nextEl.innerHTML.trim();
          nextEl.remove();
        }
      }

      if (!wrapper.querySelector(":scope > .aero-media-viewport")) {
        const viewport = ownerDoc.createElement("div");
        viewport.className = "aero-media-viewport";
        while (wrapper.firstChild) {
          const child = wrapper.firstChild;
          if (child.nodeType === Node.TEXT_NODE && !child.textContent.trim()) {
            wrapper.removeChild(child);
            continue;
          }
          viewport.appendChild(child);
        }
        wrapper.appendChild(viewport);
      }

      if (captionHtml) {
        wrapper.classList.add("has-caption");
        const bar = ownerDoc.createElement("div");
        bar.className = "aero-bottom-titlebar";
        bar.innerHTML = `
          <span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-image'></i></span>
          <span class="aero-caption-text">${sanitizeInlineRichText(captionHtml)}</span>
        `;
        wrapper.appendChild(bar);
      }
    });

    container.querySelectorAll("figure.video-embed").forEach((fig) => {
      if (fig.dataset.aeroVideo === "1") return;
      const video = fig.querySelector("video");
      if (!video) return;
      fig.dataset.aeroVideo = "1";

      fig.removeAttribute("style");
      fig.classList.add("aero-media-window", "aero-video-window");
      video.removeAttribute("style");
      video.removeAttribute("controls");
      video.setAttribute("playsinline", "");
      video.classList.add("aero-video-element");

      const captionEl = fig.querySelector("figcaption");
      const stage = ownerDoc.createElement("div");
      stage.className = "aero-video-stage is-paused";

      const hud = ownerDoc.createElement("div");
      hud.className = "aero-video-hud";
      hud.innerHTML = `
        <div class="wmp-scrubber-section">
          <span class="wmp-time-text js-vid-cur">0:00</span>
          <div class="wmp-scrubber-track js-vid-track" role="slider" aria-label="Video Scrubber" tabindex="0">
            <div class="wmp-progress-fill js-vid-fill" style="width: 0%;">
              <span class="wmp-scrubber-knob"></span>
            </div>
          </div>
          <span class="wmp-time-text js-vid-dur">0:00</span>
        </div>
        <div class="aero-video-hud-row">
          <div class="aero-video-hud-left">
            <div class="wmp-volume-wrap">
              <button type="button" class="wmp-vol-btn js-vid-mute" title="Mute / Unmute"><i class='bx bx-volume-full js-vid-vol-icon'></i></button>
              <input type="range" class="wmp-aero-slider aero-vid-vol-slider js-vid-vol-slider" min="0" max="1" step="0.05" value="1" title="Volume">
            </div>
          </div>
          <div class="aero-video-hud-center">
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-rw" title="Rewind 10s"><i class='bx bx-rewind'></i></button>
            <button type="button" class="aero-vid-orb-btn js-vid-play-btn" title="Play / Pause">
              <img src="assets/icons/aero/play.png" alt="Play" class="js-vid-play-icon">
              <img src="assets/icons/aero/pause.png" alt="Pause" class="js-vid-pause-icon" style="display: none;">
            </button>
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-ff" title="Forward 10s"><i class='bx bx-fast-forward'></i></button>
          </div>
          <div class="aero-video-hud-right">
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-loop" title="Loop Video"><i class='bx bx-repeat'></i></button>
            <button type="button" class="wmp-sub-btn js-vid-fs" title="Fullscreen"><i class='bx bx-fullscreen'></i></button>
          </div>
        </div>
      `;

      video.parentNode.insertBefore(stage, video);
      stage.appendChild(video);
      stage.appendChild(hud);

      const curEl = hud.querySelector(".js-vid-cur");
      const durEl = hud.querySelector(".js-vid-dur");
      const track = hud.querySelector(".js-vid-track");
      const fill = hud.querySelector(".js-vid-fill");
      const playBtn = hud.querySelector(".js-vid-play-btn");
      const playIcon = hud.querySelector(".js-vid-play-icon");
      const pauseIcon = hud.querySelector(".js-vid-pause-icon");
      const rwBtn = hud.querySelector(".js-vid-rw");
      const ffBtn = hud.querySelector(".js-vid-ff");
      const loopBtn = hud.querySelector(".js-vid-loop");
      const muteBtn = hud.querySelector(".js-vid-mute");
      const volIcon = hud.querySelector(".js-vid-vol-icon");
      const volSlider = hud.querySelector(".js-vid-vol-slider");
      const fsBtn = hud.querySelector(".js-vid-fs");
      const fmt = (sec) => {
        if (isNaN(sec) || sec < 0) return "0:00";
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? "0" : ""}${s}`;
      };
      const syncPlay = () => {
        const playing = !video.paused && !video.ended;
        stage.classList.toggle("is-playing", playing);
        stage.classList.toggle("is-paused", !playing);
        if (playIcon) playIcon.style.display = playing ? "none" : "block";
        if (pauseIcon) pauseIcon.style.display = playing ? "block" : "none";
      };
      const togglePlay = () => (video.paused ? video.play().catch(() => {}) : video.pause());
      hud.addEventListener("click", (e) => e.stopPropagation());
      video.addEventListener("click", togglePlay);
      playBtn.addEventListener("click", togglePlay);
      rwBtn?.addEventListener("click", () => { video.currentTime = Math.max(0, (video.currentTime || 0) - 10); });
      ffBtn?.addEventListener("click", () => { video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 10); });
      loopBtn?.addEventListener("click", () => {
        video.loop = !video.loop;
        loopBtn.classList.toggle("is-active", video.loop);
      });
      const syncVol = () => {
        if (!volIcon) return;
        if (video.muted || video.volume === 0) volIcon.className = "bx bx-volume-mute js-vid-vol-icon";
        else if (video.volume < 0.5) volIcon.className = "bx bx-volume-low js-vid-vol-icon";
        else volIcon.className = "bx bx-volume-full js-vid-vol-icon";
      };
      muteBtn?.addEventListener("click", () => {
        video.muted = !video.muted;
        if (volSlider) volSlider.value = video.muted ? 0 : video.volume;
        syncVol();
      });
      volSlider?.addEventListener("input", () => {
        video.volume = parseFloat(volSlider.value);
        video.muted = video.volume === 0;
        syncVol();
      });
      fsBtn?.addEventListener("click", () => {
        if (ownerDoc.fullscreenElement === stage) ownerDoc.exitFullscreen().catch(() => {});
        else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
      });
      video.addEventListener("loadedmetadata", () => { if (durEl) durEl.textContent = fmt(video.duration); });
      video.addEventListener("timeupdate", () => {
        if (video.duration) {
          fill.style.width = `${(video.currentTime / video.duration) * 100}%`;
          if (curEl) curEl.textContent = fmt(video.currentTime);
        }
      });
      video.addEventListener("play", syncPlay);
      video.addEventListener("pause", syncPlay);
      video.addEventListener("ended", syncPlay);
      track.addEventListener("click", (e) => {
        const r = track.getBoundingClientRect();
        if (r.width && video.duration) video.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * video.duration;
      });

      if (captionEl) {
        fig.classList.add("has-caption");
        captionEl.removeAttribute("style");
        const capBar = ownerDoc.createElement("div");
        capBar.className = "aero-bottom-titlebar aero-video-captionbar";
        capBar.innerHTML = `<div class="aero-video-cap-left"><span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-film'></i></span></div>`;
        capBar.querySelector(".aero-video-cap-left").appendChild(captionEl);
        fig.appendChild(capBar);
      }
    });
  }

  function isStudioPlayableSongUrl(rawHref) {
    const clean = String(rawHref || "").trim();
    if (!clean || !/^https?:\/\//i.test(clean)) return false;
    try {
      const u = new URL(clean);
      const host = u.hostname.toLowerCase().replace(/^www\./, "");
      const path = u.pathname.toLowerCase();
      if ((host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") && path === "/watch" && u.searchParams.get("v")) {
        return true;
      }
      if (host === "youtu.be" && path.length > 1) return true;
      if (host === "soundcloud.com" || host === "m.soundcloud.com") {
        const segs = path.split("/").filter(Boolean);
        if (segs.length === 2 && !["sets", "likes", "tracks", "albums", "popular-tracks", "reposts", "followers", "following"].includes(segs[1])) {
          return true;
        }
      }
      if (host.endsWith(".bandcamp.com") && path.startsWith("/track/")) return true;
      if (/\.(mp3|m4a|ogg|wav|flac|aac)(?:$|\?)/i.test(path)) return true;
      return false;
    } catch (_) {
      return false;
    }
  }

  function enhancePreviewInlineSongs(container, doc, isStudy) {
    if (!container || !doc) return;
    const links = Array.from(container.querySelectorAll("a[href]"));
    links.forEach((a) => {
      if (a.closest(".study-spin-embed, .article-wrapup-award, .poem-soundtrack-bar, .toc-box")) return;
      if (a.getAttribute("data-external") === "true") return;
      const explicit = a.classList.contains("study-inline-song") || a.hasAttribute("data-play-url");
      const href = a.getAttribute("href") || "";
      if (!explicit && (!isStudy || !isStudioPlayableSongUrl(href))) return;
      a.classList.add("study-inline-song");
      if (!a.querySelector(".study-inline-orb")) {
        const orb = doc.createElement("span");
        orb.className = "study-inline-orb";
        orb.setAttribute("aria-hidden", "true");
        a.insertBefore(orb, a.firstChild);
      }
    });
  }

  function buildPreviewInlineSpinHtml(artistQuery, albumQuery, noteText, labelText) {
    const label = String(labelText || albumQuery || "").trim();
    const attrs = [
      `href="/sosaspins?search=${encodeURIComponent(`${artistQuery} ${albumQuery}`.trim())}"`,
      `class="study-inline-spin"`,
      `data-spin-artist="${escapeHtml(artistQuery)}"`,
      `data-spin-album="${escapeHtml(albumQuery)}"`
    ];
    if (noteText) attrs.push(`data-spin-note="${escapeHtml(noteText)}"`);
    return `<a ${attrs.join(" ")}><span class="study-inline-disc" aria-hidden="true"></span>${escapeHtml(label)}</a>`;
  }

  function mountPreviewSpinEmbeds(container, doc) {
    if (!container || !doc) return;
    const re = /\[\[spin:([^\]|]+)\|([^\]|]+)(?:\|([^\]]+))?\]\]/gi;
    if (re.test(container.innerHTML)) {
      container.innerHTML = container.innerHTML.replace(re, (_, artistQ, albumQ, noteQ) =>
        buildPreviewInlineSpinHtml(artistQ.trim(), albumQ.trim(), (noteQ || "").trim(), albumQ.trim())
      );
    }
    container.querySelectorAll("a.study-inline-spin").forEach((a) => {
      if (!a.querySelector(".study-inline-disc")) {
        const disc = doc.createElement("span");
        disc.className = "study-inline-disc";
        disc.setAttribute("aria-hidden", "true");
        a.insertBefore(disc, a.firstChild);
      }
    });
  }

  function mountPreviewYearEndEmbeds(container, doc) {
    const YearEnd = window.SosaYearEndWrapups;
    if (!container || !doc || !YearEnd) return;
    const raw = container.innerHTML || "";
    if (!/\[\[yearend-(?:summary|award):/i.test(raw)) return;

    const { summaries, awards } = YearEnd.parseYearEndShortcodes(raw);
    const yearsNeeded = Array.from(new Set([...summaries.map((s) => s.year), ...awards.map((a) => a.year)]));

    if (!studioSpinsLoaded && !studioSpinsLoadPromise) {
      ensureStudioSpinsLoaded().then(() => updatePreview());
    }
    yearsNeeded.forEach((yr) => {
      if (!studioYearEndCache.has(yr) && !studioYearEndLoading.has(yr)) {
        loadStudioYearEndWrapup(yr).then(() => updatePreview());
      }
    });

    const buildMaps = (yr) => {
      const spinMap = new Map();
      (studioSpinsRawList || []).forEach((s) => {
        if (s.id != null) spinMap.set(String(s.id), s);
        const k = `${normalizeStudyMatch(s.artist)}::${normalizeStudyMatch(s.title)}`;
        if (k && !spinMap.has(k)) spinMap.set(k, s);
      });
      const artistMap = new Map();
      YearEnd.computeArtistSummaries(studioSpinsRawList || [], yr, studioArtistProfiles, studioTopArtists).forEach((a) => {
        artistMap.set(a.key, a);
      });
      return { spinMap, artistMap };
    };

    const replaceBlockOrInline = (regex, replacer) => {
      Array.from(container.querySelectorAll("p, div")).forEach((el) => {
        if (el.children.length > 0) return;
        const txt = (el.textContent || "").trim();
        regex.lastIndex = 0;
        const m = regex.exec(txt);
        if (!m || m[0] !== txt) return;
        const wrap = doc.createElement("div");
        wrap.innerHTML = replacer(m);
        if (wrap.firstElementChild) el.replaceWith(wrap.firstElementChild);
      });
      regex.lastIndex = 0;
      if (regex.test(container.innerHTML)) {
        regex.lastIndex = 0;
        container.innerHTML = container.innerHTML.replace(regex, (...args) => replacer(args));
      }
    };

    replaceBlockOrInline(/\[\[yearend-summary:(\d{4})\]\]/gi, (m) => {
      const yr = parseInt(m[1], 10);
      const rec = (studioYearEndState && studioYearEndState.year === yr)
        ? studioYearEndState
        : (studioYearEndCache.get(yr) || YearEnd.normalizeWrapupRecord(null, yr));
      const stats = YearEnd.computeYearlyStats(studioSpinsRawList || [], yr);
      return YearEnd.renderSummaryBannerHtml(rec, stats, { esc: escapeHtml });
    });

    replaceBlockOrInline(/\[\[yearend-award:(\d{4}):([a-z0-9_-]+)\]\]/gi, (m) => {
      const yr = parseInt(m[1], 10);
      const key = m[2];
      const rec = (studioYearEndState && studioYearEndState.year === yr)
        ? studioYearEndState
        : (studioYearEndCache.get(yr) || YearEnd.normalizeWrapupRecord(null, yr));
      const cat = (rec.categories || []).find((c) => c.key === key);
      if (!cat) return "";
      const { spinMap, artistMap } = buildMaps(yr);
      return YearEnd.renderY1AwardCardHtml(cat, {
        year: yr,
        spinMap,
        artistMap,
        esc: escapeHtml,
        normAsset: normalizeAssetPath
      });
    });
  }

  function updatePreview() {
    if (!previewFrameReady || !livePreviewFrame?.contentDocument) return;
    const doc = livePreviewFrame.contentDocument;
    const headerMount = doc.getElementById("previewHeaderMount");
    const bodyMount = doc.getElementById("previewBodyMount");
    const isPoetry = metaPostType.value === "poetry";
    const isStudy = metaPostType.value === "sosa-study";
    scheduleStudySpinLookup();
    applyHeroColorTint(doc, !!metaHeroTintEnabled?.checked, metaHeroTintColor?.value, {
      secondaryHex: metaHeroTintSecondaryColor?.value,
      style: currentHeroTintStyle
    });
    if (headerMount) headerMount.innerHTML = buildPreviewHeaderHtml();
    if (bodyMount) {
      bodyMount.classList.toggle("is-poetry-mode", isPoetry);
      mountPoemPrefaceAndBody(bodyMount, bodyHtmlEditor.value || "", isPoetry, { doc });
      mountPreviewYearEndEmbeds(bodyMount, doc);
      mountPreviewSpinEmbeds(bodyMount, doc);
      const previewSong = getCompanionSongPayload();
      if (previewSong) {
        const songHtml = buildCompanionSongPreviewHtml(previewSong);
        if (songHtml) bodyMount.insertAdjacentHTML("afterbegin", songHtml);
      }
      enhancePreviewInlineSongs(bodyMount, doc, isStudy);
      enhancePoetryStanzas(bodyMount);
      setupPoetryAnnotations(bodyMount, { doc, win: livePreviewFrame.contentWindow || window });
      enhancePreviewAeroMedia(bodyMount);
    }
  }

  if (togglePreviewThemeBtn) {
    togglePreviewThemeBtn.addEventListener("click", () => {
      previewDarkMode = !previewDarkMode;
      togglePreviewThemeBtn.innerHTML = previewDarkMode
        ? `<i class="bx bx-sun"></i> Preview Light Mode`
        : `<i class="bx bx-moon"></i> Preview Dark Mode`;
      if (livePreviewFrame?.contentDocument?.body) {
        livePreviewFrame.contentDocument.body.classList.toggle("dark-mode", previewDarkMode);
      }
    });
  }

  // --- AUTO-SAVE & DIRTY STATE ---
  function markDirtyAndPreview() {
    isDirty = true;
    editRevision++;
    updateEditorStats();
    updateActionButtonsUI();

    clearTimeout(previewDebounceTimer);
    previewDebounceTimer = setTimeout(updatePreview, 120);

    if (!currentPublished) {
      setSaveStatus("idle", "Unsaved draft changes...");
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => {
        saveArticle({ publishState: false, isAutoSave: true });
      }, 1800);
    } else {
      setSaveStatus("idle", "Unsaved edits (click Update Live or Ctrl+S)");
    }
  }

  // --- INPUT EVENT LISTENERS ---
  if (metaTitle) {
    metaTitle.addEventListener("input", () => {
      if (autoSlugEnabled) {
        metaSlug.value = slugify(metaTitle.value);
      }
      markDirtyAndPreview();
    });
  }

  if (metaSlug) {
    metaSlug.addEventListener("input", () => {
      setSlugLock(false);
      markDirtyAndPreview();
    });
  }

  if (toggleSlugLockBtn) {
    toggleSlugLockBtn.addEventListener("click", () => {
      setSlugLock(!autoSlugEnabled);
      if (autoSlugEnabled && metaTitle.value.trim()) {
        metaSlug.value = slugify(metaTitle.value);
        markDirtyAndPreview();
      }
    });
  }

  if (metaPostType) {
    metaPostType.addEventListener("change", () => {
      if (metaPostType.value === "poetry") {
        if (!currentCategories.some((c) => c.toLowerCase() === "poetry")) {
          addCategory("Poetry");
        }
        const compact = (bodyHtmlEditor.value || "").replace(/\s+/g, "");
        if (!compact || compact === '<pclass="post-text"></p>') {
          bodyHtmlEditor.value = `<div class="poem-stanza">\n    First line of the poem,\n    Second line of the poem.\n</div>`;
          syncCodeHighlight();
        }
      }
      toggleStudyFields();
      markDirtyAndPreview();
    });
  }

  if (autoReadTimeBtn) {
    autoReadTimeBtn.addEventListener("click", () => {
      const words = calculateWordCount(bodyHtmlEditor.value);
      metaReadTime.value = estimateReadTime(words);
      markDirtyAndPreview();
    });
  }

  if (metaVisibility) {
    metaVisibility.addEventListener("change", () => {
      syncUnlistedPanelUI();
      const mode = metaVisibility.value;
      if (mode === "unlisted") {
        if (currentArticleId && lockedArticleIds.has(currentArticleId)) {
          saveArticle({ publishState: false, unlistedState: true });
        } else if (metaUnlistedPasscode) {
          metaUnlistedPasscode.focus();
          showToast("Enter a passcode and click Save Lock to enable unlisted access");
        }
      } else if (mode === "published") {
        saveArticle({ publishState: true, unlistedState: false });
      } else {
        saveArticle({ publishState: false, unlistedState: false });
      }
    });
  }

  if (toggleUnlistedPassBtn && metaUnlistedPasscode) {
    toggleUnlistedPassBtn.addEventListener("click", () => {
      const hidden = metaUnlistedPasscode.type === "password";
      metaUnlistedPasscode.type = hidden ? "text" : "password";
      if (toggleUnlistedEyeIcon) {
        toggleUnlistedEyeIcon.className = hidden ? "bx bx-show" : "bx bx-hide";
      }
      metaUnlistedPasscode.focus();
    });
  }

  if (metaUnlistedPasscode) {
    metaUnlistedPasscode.addEventListener("input", syncUnlistedPanelUI);
  }

  if (saveUnlistedLockBtn) {
    saveUnlistedLockBtn.addEventListener("click", () => {
      if (metaVisibility) metaVisibility.value = "unlisted";
      saveArticle({ publishState: false, unlistedState: true });
    });
  }

  if (copyUnlistedLinkBtn) {
    copyUnlistedLinkBtn.addEventListener("click", async () => {
      const slugVal = metaSlug.value.trim() || slugify(metaTitle.value);
      if (!slugVal) {
        showToast("Enter a title or slug first", true);
        return;
      }
      const shareUrl = new URL(`/article?slug=${encodeURIComponent(slugVal)}`, window.location.origin).href;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Copied shareable link to clipboard!");
      } catch (_err) {
        showToast("Share URL: " + shareUrl);
      }
    });
  }

  if (metaHeroTintEnabled) {
    metaHeroTintEnabled.addEventListener("change", async () => {
      syncHeroTintUI();
      if (metaHeroTintEnabled.checked) {
        heroTintColorLockedByArticle = false;
        heroTintSecondaryLockedByArticle = false;
        await sampleHeroTintFromUrl({ quiet: true, cycle: false, slot: "primary" });
      } else {
        updatePreview();
      }
      markDirtyAndPreview();
    });
  }

  if (metaHeroTintColor) {
    metaHeroTintColor.addEventListener("input", () => {
      heroTintColorLockedByArticle = true;
      if (metaHeroTintSecondaryColor && !heroTintSecondaryLockedByArticle) {
        metaHeroTintSecondaryColor.value = deriveSecondaryTintHex(metaHeroTintColor.value);
      }
      syncHeroTintUI();
      applyHeroColorTint(livePreviewFrame?.contentDocument, !!metaHeroTintEnabled?.checked, metaHeroTintColor.value, {
        secondaryHex: metaHeroTintSecondaryColor?.value,
        style: currentHeroTintStyle
      });
      markDirtyAndPreview();
    });
  }

  if (metaHeroTintSecondaryColor) {
    metaHeroTintSecondaryColor.addEventListener("input", () => {
      heroTintSecondaryLockedByArticle = true;
      syncHeroTintUI();
      applyHeroColorTint(livePreviewFrame?.contentDocument, !!metaHeroTintEnabled?.checked, metaHeroTintColor?.value, {
        secondaryHex: metaHeroTintSecondaryColor.value,
        style: currentHeroTintStyle
      });
      markDirtyAndPreview();
    });
  }

  if (heroTintStyleSwitcher) {
    heroTintStyleSwitcher.querySelectorAll("[data-tint-style]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentHeroTintStyle = normalizeHeroTintStyle(btn.dataset.tintStyle);
        syncHeroTintUI();
        applyHeroColorTint(livePreviewFrame?.contentDocument, !!metaHeroTintEnabled?.checked, metaHeroTintColor?.value, {
          secondaryHex: metaHeroTintSecondaryColor?.value,
          style: currentHeroTintStyle
        });
        markDirtyAndPreview();
      });
    });
  }

  if (resampleHeroTintBtn) {
    resampleHeroTintBtn.addEventListener("click", async () => {
      const result = await sampleHeroTintFromUrl({ quiet: false, cycle: true, slot: "primary" });
      if (result && result.hex) {
        heroTintColorLockedByArticle = true;
        markDirtyAndPreview();
        const countTag = result.total > 1 ? ` (${result.index + 1}/${result.total})` : "";
        showToast(`Tint 1: ${result.hex.toUpperCase()}${countTag} from ${result.sourceLabel}`);
      }
    });
  }

  if (resampleHeroTintSecondaryBtn) {
    resampleHeroTintSecondaryBtn.addEventListener("click", async () => {
      const result = await sampleHeroTintFromUrl({ quiet: false, cycle: true, slot: "secondary" });
      if (result && result.hex) {
        heroTintSecondaryLockedByArticle = true;
        markDirtyAndPreview();
        const countTag = result.total > 1 ? ` (${result.index + 1}/${result.total})` : "";
        showToast(`Tint 2: ${result.hex.toUpperCase()}${countTag} from ${result.sourceLabel}`);
      }
    });
  }

  if (metaHeroOriginalDims) {
    metaHeroOriginalDims.addEventListener("change", () => {
      updatePreview();
      markDirtyAndPreview();
    });
  }

  let heroTintUrlTimer = null;
  if (metaHeroUrl) {
    metaHeroUrl.addEventListener("input", () => {
      if (!metaHeroTintEnabled?.checked) return;
      clearTimeout(heroTintUrlTimer);
      heroTintUrlTimer = setTimeout(() => {
        sampleHeroTintFromUrl({ quiet: true });
      }, 450);
    });
  }

  [
    metaTitleSubtitle,
    metaSubtitle,
    metaStudyArtist,
    metaStudyAlbum,
    metaStudyYear,
    metaReadTime,
    metaPublishedAt,
    metaReviewRating,
    metaHeroUrl,
    metaHeroCaption,
    metaSongTitle,
    metaSongArtist,
    metaSongAlbum,
    metaSongYear,
    metaSongAudioUrl,
    metaSongCoverUrl,
    bodyHtmlEditor
  ].forEach((el) => {
    if (el) {
      el.addEventListener("input", () => {
        if (el === metaSongTitle || el === metaSongArtist || el === metaSongAlbum || el === metaSongYear || el === metaSongAudioUrl || el === metaSongCoverUrl) {
          syncCompanionSongPreviewCard();
        }
        if (el === metaStudyArtist || el === metaStudyAlbum) {
          heroTintColorLockedByArticle = false;
          heroTintSecondaryLockedByArticle = false;
          heroTintPaletteState = { url: "", index: -1, secondaryIndex: -1 };
        }
        markDirtyAndPreview();
      });
    }
  });

  // --- COMPANION SONG / POEM SOUNDTRACK, MUSIC / SPIN & YEAR-END BUILDER ---
  let studioSpinTrackPool = [];
  let studioSpinsRawList = [];
  let studioSpinsLoaded = false;
  let studioSpinsLoadPromise = null;
  let pendingMusicRange = null;
  let activeMusicEmbedTab = "song";
  let studioArtistProfiles = [];
  let studioTopArtists = [];
  let studioArtistsLoaded = false;
  const studioYearEndCache = new Map();
  const studioYearEndLoading = new Set();
  let studioYearEndState = null;
  let activeYearEndCatKey = "album_of_the_year";

  function normalizeCompanionSong(raw) {
    if (!raw || typeof raw !== "object") return null;
    const title = String(raw.title || "").trim();
    const artist = String(raw.artist || "").trim();
    const album = String(raw.album || "").trim();
    const yearNum = raw.year !== null && raw.year !== undefined && String(raw.year).trim() !== ""
      ? parseInt(raw.year, 10)
      : null;
    const cover_url = String(raw.cover_url || "").trim();
    const audio_url = String(raw.audio_url || "").trim();
    const spinIdNum = raw.spin_id !== null && raw.spin_id !== undefined && String(raw.spin_id).trim() !== ""
      ? parseInt(raw.spin_id, 10)
      : null;
    if (!title && !artist && !audio_url) return null;
    return {
      title,
      artist,
      album: album || null,
      year: Number.isFinite(yearNum) ? yearNum : null,
      cover_url: cover_url || null,
      audio_url: audio_url || null,
      spin_id: Number.isFinite(spinIdNum) ? spinIdNum : null
    };
  }

  function getCompanionSongPayload() {
    return normalizeCompanionSong({
      title: metaSongTitle?.value,
      artist: metaSongArtist?.value,
      album: metaSongAlbum?.value,
      year: metaSongYear?.value,
      cover_url: metaSongCoverUrl?.value,
      audio_url: metaSongAudioUrl?.value,
      spin_id: metaSongSpinId?.value
    });
  }

  function syncCompanionSongPreviewCard() {
    const song = getCompanionSongPayload();
    const hasSong = !!song;
    if (companionSongBadge) companionSongBadge.style.display = hasSong ? "inline-flex" : "none";
    if (clearCompanionSongBtn) clearCompanionSongBtn.style.display = hasSong ? "inline-flex" : "none";
    if (!metaSongPreviewCard) return;
    if (!hasSong) {
      metaSongPreviewCard.style.display = "none";
      return;
    }
    metaSongPreviewCard.style.display = "flex";
    if (metaSongPreviewCover) {
      metaSongPreviewCover.src = song.cover_url ? normalizeAssetPath(song.cover_url) : "assets/images/spins/placeholder.png";
    }
    if (metaSongPreviewTitle) {
      metaSongPreviewTitle.textContent = song.title || "Untitled Track";
    }
    if (metaSongPreviewSub) {
      const bits = [song.artist, song.album, song.year].filter(Boolean);
      metaSongPreviewSub.textContent = bits.join(" · ") || "Companion Soundtrack";
    }
    if (metaSongPreviewAudioPill) {
      metaSongPreviewAudioPill.textContent = song.audio_url ? "♪ Playable" : "No URL";
    }
  }

  function populateCompanionSongUI(rawSong) {
    const song = normalizeCompanionSong(rawSong);
    if (metaSongTitle) metaSongTitle.value = song?.title || "";
    if (metaSongArtist) metaSongArtist.value = song?.artist || "";
    if (metaSongAlbum) metaSongAlbum.value = song?.album || "";
    if (metaSongYear) metaSongYear.value = song?.year ? String(song.year) : "";
    if (metaSongAudioUrl) metaSongAudioUrl.value = song?.audio_url || "";
    if (metaSongCoverUrl) metaSongCoverUrl.value = song?.cover_url || "";
    if (metaSongSpinId) metaSongSpinId.value = song?.spin_id ? String(song.spin_id) : "";
    if (metaSongSpinSearch) metaSongSpinSearch.value = "";
    if (metaSongSpinResults) metaSongSpinResults.style.display = "none";
    if (companionSongDetails) companionSongDetails.open = !!song;
    syncCompanionSongPreviewCard();
  }

  function buildCompanionSongPreviewHtml(song) {
    if (!song || (!song.title && !song.artist)) return "";
    const cover = song.cover_url ? normalizeAssetPath(song.cover_url) : "assets/images/spins/placeholder.png";
    const metaParts = [song.artist, song.album ? `${song.album}${song.year ? ` (${song.year})` : ""}` : (song.year ? String(song.year) : "")].filter(Boolean);
    const hasAudio = !!song.audio_url;
    return `
      <aside class="poem-soundtrack-bar" aria-label="Companion Soundtrack">
        <img src="${escapeHtml(cover)}" alt="" class="poem-soundtrack-cover">
        <div class="poem-soundtrack-info">
          <div class="poem-soundtrack-eyebrow">ACCOMPANIMENT &middot; PLAY WHILE READING</div>
          <div class="poem-soundtrack-title">${escapeHtml(song.title || "Companion Track")}</div>
          <div class="poem-soundtrack-meta">${escapeHtml(metaParts.join(" — "))}</div>
        </div>
        ${hasAudio
          ? `<button type="button" class="poem-soundtrack-btn" disabled title="Plays in SosaMiniPlayer on live article"><i class="bx bx-play"></i><span>Listen</span></button>`
          : `<span class="poem-soundtrack-tag">No stream URL</span>`
        }
      </aside>
    `;
  }

  function buildStudioSpinTrackPool(spins) {
    const pool = [];
    const seen = new Set();
    const pushTrack = (item) => {
      const key = `${item.artist.toLowerCase()}::${item.title.toLowerCase()}`;
      if (!item.title || !item.artist) return;
      if (seen.has(key)) {
        const existing = pool.find((p) => `${p.artist.toLowerCase()}::${p.title.toLowerCase()}` === key);
        if (existing && !existing.audio_url && item.audio_url) {
          existing.audio_url = item.audio_url;
          if (!existing.cover_url && item.cover_url) existing.cover_url = item.cover_url;
        }
        return;
      }
      seen.add(key);
      pool.push(item);
    };

    (spins || []).forEach((s) => {
      const artist = String(s.artist || "").trim();
      const album = String(s.title || "").trim();
      const cover = s.cover_url ? normalizeAssetPath(s.cover_url) : "";
      const year = s.year || null;
      const isSingle = String(s.type || "").trim().toLowerCase() === "single";

      if (Array.isArray(s.track_ratings)) {
        s.track_ratings.forEach((tr) => {
          if (!tr || !tr.title) return;
          const cleanTrTitle = String(tr.title).trim().replace(/\[([^\[\]]{1,80})\]/g, (f, i) => (/^\d+(?::\d{2})?$/.test(i.trim()) ? f : i.trim()));
          pushTrack({
            title: cleanTrTitle,
            artist,
            album,
            year,
            cover_url: cover,
            audio_url: tr.url ? String(tr.url).trim() : "",
            spin_id: s.id
          });
        });
      }

      const rawFavs = Array.isArray(s.fav_tracks)
        ? s.fav_tracks
        : (typeof s.fav_tracks === "string" && s.fav_tracks.trim() ? s.fav_tracks.split(/\s*;\s*/) : []);
      rawFavs.forEach((raw) => {
        const parts = String(raw || "").split("|");
        const tTitle = (parts[0] || "").trim().replace(/^["“]|["”]$/g, "").replace(/\[([^\[\]]{1,80})\]/g, (f, i) => (/^\d+(?::\d{2})?$/.test(i.trim()) ? f : i.trim()));
        const tUrl = parts[1] ? parts[1].trim() : (isSingle && String(raw).startsWith("http") ? String(raw).trim() : "");
        if (tTitle && !tTitle.startsWith("http")) {
          pushTrack({
            title: tTitle,
            artist,
            album: isSingle ? "" : album,
            year,
            cover_url: cover,
            audio_url: tUrl,
            spin_id: s.id
          });
        }
      });

      if (isSingle && album) {
        const singleUrl = rawFavs.length && String(rawFavs[0]).includes("|")
          ? String(rawFavs[0]).split("|")[1].trim()
          : (rawFavs.length && String(rawFavs[0]).startsWith("http") ? String(rawFavs[0]).trim() : "");
        pushTrack({
          title: album,
          artist,
          album: "",
          year,
          cover_url: cover,
          audio_url: singleUrl,
          spin_id: s.id
        });
      }
    });

    studioSpinTrackPool = pool;
  }

  async function ensureStudioSpinsLoaded() {
    if (!sb || !isAdmin) return studioSpinTrackPool;
    if (studioSpinsLoaded) return studioSpinTrackPool;
    if (studioSpinsLoadPromise) return studioSpinsLoadPromise;
    studioSpinsLoadPromise = (async () => {
      try {
        let data = null;
        if (window.SosaDataCache && typeof window.SosaDataCache.getTable === "function") {
          data = await window.SosaDataCache.getTable("spins", { minTier: "full" });
        }
        if (!Array.isArray(data)) {
          const res = await sb
            .from("spins")
            .select("id, artist, title, year, type, runtime, rating, rym_rating, relisten, rating_shift, log_date, genres, secondary_genres, review_url, cover_url, fav_tracks, track_ratings")
            .order("id", { ascending: false })
            .limit(1000);
          if (!res.error && Array.isArray(res.data)) data = res.data;
        }
        if (Array.isArray(data)) {
          studioSpinsRawList = data;
          buildStudioSpinTrackPool(data);
          studioSpinsLoaded = true;
        }
      } catch (err) {
        console.warn("Could not lazy-load spins for Companion Song quick-pick:", err);
      } finally {
        studioSpinsLoadPromise = null;
      }
      return studioSpinTrackPool;
    })();
    return studioSpinsLoadPromise;
  }

  // --- MUSIC / SPIN EMBED COMPOSER MODAL ---
  function stripStudyTrackBrackets(raw) {
    return String(raw || "")
      .trim()
      .replace(/^["“]|["”]$/g, "")
      .replace(/\[([^\[\]]{1,80})\]/g, (f, i) => (/^\d+(?::\d{2})?$/.test(i.trim()) ? f : i.trim()));
  }

  function detectStreamBadge(url) {
    const clean = String(url || "").trim();
    if (!clean) return { label: "No URL", cls: "is-empty" };
    try {
      const u = new URL(clean);
      const h = u.hostname.toLowerCase().replace(/^www\./, "");
      if (h.includes("youtube.com") || h === "youtu.be") return { label: "YouTube", cls: "is-yt" };
      if (h.includes("soundcloud.com")) return { label: "SoundCloud", cls: "is-sc" };
      if (h.endsWith(".bandcamp.com")) return { label: "Bandcamp", cls: "is-bc" };
      if (/\.(mp3|m4a|ogg|wav|flac|aac)(?:$|\?)/i.test(u.pathname)) return { label: "Audio", cls: "is-audio" };
      return { label: "Link", cls: "is-link" };
    } catch (_) {
      return { label: "Link", cls: "is-link" };
    }
  }

  function extractTracksFromStudySpin(spin) {
    if (!spin) return [];
    const artist = String(spin.artist || "").trim();
    const album = String(spin.title || "").trim();
    const cover = spin.cover_url ? normalizeAssetPath(spin.cover_url) : "";
    const out = [];
    const seen = new Set();

    const addTrack = (item) => {
      const cleanTitle = stripStudyTrackBrackets(item.title);
      if (!cleanTitle || cleanTitle.startsWith("http")) return;
      const key = cleanTitle.toLowerCase();
      if (seen.has(key)) {
        const prev = out.find((x) => x.title.toLowerCase() === key);
        if (prev) {
          if (!prev.audio_url && item.audio_url) prev.audio_url = item.audio_url;
          if (item.isFav) prev.isFav = true;
          if (prev.rating == null && item.rating != null) prev.rating = item.rating;
        }
        return;
      }
      seen.add(key);
      out.push({
        title: cleanTitle,
        artist,
        album,
        cover_url: cover,
        audio_url: String(item.audio_url || "").trim(),
        rating: item.rating ?? null,
        isFav: !!item.isFav
      });
    };

    if (Array.isArray(spin.track_ratings)) {
      spin.track_ratings.forEach((tr) => {
        if (!tr || !tr.title) return;
        addTrack({
          title: tr.title,
          audio_url: tr.url || "",
          rating: tr.rating != null && tr.rating !== "" ? Number(tr.rating) : null,
          isFav: false
        });
      });
    }

    const rawFavs = Array.isArray(spin.fav_tracks)
      ? spin.fav_tracks
      : (typeof spin.fav_tracks === "string" && spin.fav_tracks.trim() ? spin.fav_tracks.split(/\s*;\s*/) : []);
    rawFavs.forEach((raw) => {
      const parts = String(raw || "").split("|");
      addTrack({
        title: parts[0] || "",
        audio_url: parts[1] || "",
        rating: null,
        isFav: true
      });
    });

    return out;
  }

  function insertRangeOrCursor(markup) {
    if (bodyHtmlEditor && pendingMusicRange) {
      const { start, end } = pendingMusicRange;
      bodyHtmlEditor.setRangeText(markup, start, end, "end");
      bodyHtmlEditor.focus();
      syncCodeHighlight();
      markDirtyAndPreview();
    } else {
      insertTextAtCursor(markup, "", "");
    }
  }

  function insertPlayableSongMarkup({ url, label, track, artist, album, cover }) {
    const cleanUrl = String(url || "").trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      showToast("Enter a valid http(s) stream URL first", true);
      if (musicManualUrlInput) musicManualUrlInput.focus();
      return false;
    }
    const cleanTrack = String(track || label || "Track").trim();
    const selectedText =
      bodyHtmlEditor && pendingMusicRange
        ? bodyHtmlEditor.value.slice(pendingMusicRange.start, pendingMusicRange.end).trim()
        : "";
    const finalLabel = String(label || selectedText || cleanTrack).trim();
    const attrs = [
      `href="${escapeHtml(cleanUrl)}"`,
      `class="study-inline-song song-embed-link"`,
      `data-play-url="${escapeHtml(cleanUrl)}"`,
      `data-play-track="${escapeHtml(cleanTrack)}"`
    ];
    if (artist) attrs.push(`data-play-artist="${escapeHtml(String(artist).trim())}"`);
    if (album) attrs.push(`data-play-album="${escapeHtml(String(album).trim())}"`);
    if (cover) attrs.push(`data-play-cover="${escapeHtml(String(cover).trim())}"`);

    const html = `<a ${attrs.join(" ")}>${escapeHtml(finalLabel)}</a>`;
    insertRangeOrCursor(html);
    closeMusicEmbedModal();
    showToast(`Embedded playable song "${finalLabel}"`);
    return true;
  }

  function insertSpinCardShortcode(spin, noteText) {
    if (!spin) return;
    const artist = String(spin.artist || "").trim();
    const album = String(spin.title || "").trim();
    const cleanNote = String(noteText || "").trim();
    const selectedText =
      bodyHtmlEditor && pendingMusicRange
        ? bodyHtmlEditor.value.slice(pendingMusicRange.start, pendingMusicRange.end).trim()
        : "";
    const label = selectedText || album;
    const href = spin.id != null
      ? `/sosaspins#spin-row-${encodeURIComponent(spin.id)}`
      : `/sosaspins?search=${encodeURIComponent(`${artist} ${album}`)}`;
    const attrs = [
      `href="${escapeHtml(href)}"`,
      `class="study-inline-spin"`,
      spin.id != null ? `data-spin-id="${escapeHtml(String(spin.id))}"` : "",
      `data-spin-artist="${escapeHtml(artist)}"`,
      `data-spin-album="${escapeHtml(album)}"`,
      cleanNote ? `data-spin-note="${escapeHtml(cleanNote)}"` : ""
    ].filter(Boolean);
    const html = `<a ${attrs.join(" ")}>${escapeHtml(label)}</a>`;
    insertRangeOrCursor(html);
    closeMusicEmbedModal();
    showToast(`Linked spin modal: ${artist} — ${album}`);
  }

  function setMusicEmbedTab(tabName) {
    activeMusicEmbedTab = tabName === "spin" ? "spin" : "song";
    const isSpin = activeMusicEmbedTab === "spin";
    if (musicTabSongBtn) {
      musicTabSongBtn.classList.toggle("is-active", !isSpin);
      musicTabSongBtn.setAttribute("aria-selected", String(!isSpin));
    }
    if (musicTabSpinBtn) {
      musicTabSpinBtn.classList.toggle("is-active", isSpin);
      musicTabSpinBtn.setAttribute("aria-selected", String(isSpin));
    }
    if (musicTabSongPanel) {
      musicTabSongPanel.style.display = isSpin ? "none" : "flex";
      musicTabSongPanel.classList.toggle("is-active", !isSpin);
    }
    if (musicTabSpinPanel) {
      musicTabSpinPanel.style.display = isSpin ? "flex" : "none";
      musicTabSpinPanel.classList.toggle("is-active", isSpin);
    }
    if (musicEmbedSearchInput) {
      musicEmbedSearchInput.placeholder = isSpin
        ? "Search logged albums, artists, years, or genres..."
        : "Search tracks, albums, or artists from SosaSpins...";
    }
    renderMusicEmbedModalLists();
  }

  function renderMusicEmbedModalLists() {
    const q = (musicEmbedSearchInput?.value || "").trim().toLowerCase();

    // 1. Current Study's own tracks (when editing a Sosa Study)
    if (musicStudyTracksSection && musicStudyTracksList) {
      const isStudy = metaPostType?.value === "sosa-study";
      const studyTracks = isStudy && activeStudySpinData ? extractTracksFromStudySpin(activeStudySpinData) : [];
      const filteredStudy = studyTracks.filter((t) => !q || t.title.toLowerCase().includes(q));
      if (isStudy && studyTracks.length > 0) {
        musicStudyTracksSection.style.display = "block";
        if (musicStudyTracksTitle) {
          musicStudyTracksTitle.textContent = `This Study's Tracks · ${activeStudySpinData.title || ""}`;
        }
        if (filteredStudy.length === 0) {
          musicStudyTracksList.innerHTML = `<div class="studio-music-empty">No tracks on this album match "${escapeHtml(q)}".</div>`;
        } else {
          musicStudyTracksList.innerHTML = filteredStudy
            .map((t, idx) => {
              const badge = detectStreamBadge(t.audio_url);
              const metaBits = [
                t.isFav ? "★ Fav" : "",
                t.rating != null && !isNaN(t.rating) ? `${t.rating.toFixed(1)}★` : ""
              ].filter(Boolean).join(" · ");
              return `
                <div class="studio-music-row ${t.audio_url ? "" : "is-no-url"}" data-study-track-idx="${idx}">
                  <div class="studio-music-row-main">
                    <div class="studio-music-row-title">${escapeHtml(t.title)}</div>
                    <div class="studio-music-row-sub">${escapeHtml(metaBits || `${t.artist} — ${t.album}`)}</div>
                  </div>
                  <span class="studio-music-src-badge ${badge.cls}">${escapeHtml(badge.label)}</span>
                  <button type="button" class="studio-music-insert-btn" data-study-insert-idx="${idx}">
                    ${t.audio_url ? "+ Insert" : "Add URL"}
                  </button>
                </div>
              `;
            })
            .join("");

          musicStudyTracksList.querySelectorAll("[data-study-insert-idx]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const item = filteredStudy[Number(btn.dataset.studyInsertIdx)];
              if (!item) return;
              if (item.audio_url) {
                insertPlayableSongMarkup({
                  url: item.audio_url,
                  label: (musicManualLabelInput?.value || "").trim() || item.title,
                  track: item.title,
                  artist: item.artist,
                  album: item.album,
                  cover: item.cover_url
                });
              } else {
                if (musicManualLabelInput && !musicManualLabelInput.value.trim()) musicManualLabelInput.value = item.title;
                if (musicManualArtistInput) musicManualArtistInput.value = item.artist;
                if (musicManualUrlInput) musicManualUrlInput.focus();
                showToast("Paste a YouTube, SoundCloud, or Bandcamp URL below to insert");
              }
            });
          });
        }
      } else {
        musicStudyTracksSection.style.display = "none";
      }
    }

    // 2. All Logged SosaSpins Track Pool
    if (musicPoolTracksList) {
      const poolMatches = studioSpinTrackPool
        .filter((t) => {
          if (!q) return !!t.audio_url;
          return (
            t.title.toLowerCase().includes(q) ||
            t.artist.toLowerCase().includes(q) ||
            (t.album && t.album.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => Number(!!b.audio_url) - Number(!!a.audio_url))
        .slice(0, 24);

      if (musicPoolTracksCount) {
        musicPoolTracksCount.textContent = studioSpinsLoaded
          ? `${poolMatches.length} shown`
          : "Loading spins...";
      }

      if (!poolMatches.length) {
        musicPoolTracksList.innerHTML = `<div class="studio-music-empty">${studioSpinsLoaded ? "No matching logged tracks found." : "Loading logged tracks from SosaSpins..."}</div>`;
      } else {
        musicPoolTracksList.innerHTML = poolMatches
          .map((t, idx) => {
            const badge = detectStreamBadge(t.audio_url);
            const cover = t.cover_url ? normalizeAssetPath(t.cover_url) : "assets/images/spins/placeholder.png";
            const sub = [t.artist, t.album, t.year].filter(Boolean).join(" · ");
            return `
              <div class="studio-music-row ${t.audio_url ? "" : "is-no-url"}">
                <img src="${escapeHtml(cover)}" alt="" class="studio-music-row-cover" loading="lazy">
                <div class="studio-music-row-main">
                  <div class="studio-music-row-title">${escapeHtml(t.title)}</div>
                  <div class="studio-music-row-sub">${escapeHtml(sub)}</div>
                </div>
                <span class="studio-music-src-badge ${badge.cls}">${escapeHtml(badge.label)}</span>
                <button type="button" class="studio-music-insert-btn" data-pool-insert-idx="${idx}">
                  ${t.audio_url ? "+ Insert" : "Add URL"}
                </button>
              </div>
            `;
          })
          .join("");

        musicPoolTracksList.querySelectorAll("[data-pool-insert-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const item = poolMatches[Number(btn.dataset.poolInsertIdx)];
            if (!item) return;
            if (item.audio_url) {
              insertPlayableSongMarkup({
                url: item.audio_url,
                label: (musicManualLabelInput?.value || "").trim() || item.title,
                track: item.title,
                artist: item.artist,
                album: item.album,
                cover: item.cover_url
              });
            } else {
              if (musicManualLabelInput && !musicManualLabelInput.value.trim()) musicManualLabelInput.value = item.title;
              if (musicManualArtistInput) musicManualArtistInput.value = item.artist;
              if (musicManualUrlInput) musicManualUrlInput.focus();
              showToast("Paste a YouTube, SoundCloud, or Bandcamp URL below to insert");
            }
          });
        });
      }
    }

    // 3. Spin Card Search List (Tab 2)
    if (musicSpinList) {
      const seenSpinKey = new Set();
      const dedupedSpins = [];
      for (const s of studioSpinsRawList || []) {
        const key = `${String(s.artist || "").trim().toLowerCase()}::${String(s.title || "").trim().toLowerCase()}`;
        if (!s.artist || !s.title || seenSpinKey.has(key)) continue;
        seenSpinKey.add(key);
        dedupedSpins.push(s);
      }

      const spinMatches = dedupedSpins
        .filter((s) => {
          if (!q) return true;
          const genresText = Array.isArray(s.genres) ? s.genres.join(" ") : String(s.genres || "");
          return (
            String(s.title || "").toLowerCase().includes(q) ||
            String(s.artist || "").toLowerCase().includes(q) ||
            String(s.year || "").includes(q) ||
            genresText.toLowerCase().includes(q)
          );
        })
        .slice(0, 30);

      if (musicSpinListCount) {
        musicSpinListCount.textContent = studioSpinsLoaded
          ? `${spinMatches.length} of ${dedupedSpins.length} spins`
          : "Loading spins...";
      }

      if (!spinMatches.length) {
        musicSpinList.innerHTML = `<div class="studio-music-empty">${studioSpinsLoaded ? "No matching logged spins found." : "Loading logged spins from SosaSpins..."}</div>`;
      } else {
        musicSpinList.innerHTML = spinMatches
          .map((s, idx) => {
            const cover = s.cover_url ? normalizeAssetPath(s.cover_url) : "assets/images/spins/placeholder.png";
            const metaBits = [s.artist, s.year, s.type].filter(Boolean).join(" · ");
            const ratingStr = s.rating != null && !isNaN(Number(s.rating)) ? `★ ${Number(s.rating).toFixed(1)}` : "";
            return `
              <div class="studio-music-row">
                <img src="${escapeHtml(cover)}" alt="" class="studio-music-row-cover" loading="lazy">
                <div class="studio-music-row-main">
                  <div class="studio-music-row-title">${escapeHtml(s.title)}</div>
                  <div class="studio-music-row-sub">${escapeHtml(metaBits)}</div>
                </div>
                ${ratingStr ? `<span class="studio-music-score-pill">${escapeHtml(ratingStr)}</span>` : ""}
                <button type="button" class="studio-music-insert-btn" data-spin-insert-idx="${idx}">+ Insert</button>
              </div>
            `;
          })
          .join("");

        musicSpinList.querySelectorAll("[data-spin-insert-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const spin = spinMatches[Number(btn.dataset.spinInsertIdx)];
            if (!spin) return;
            insertSpinCardShortcode(spin, musicSpinNoteInput?.value || "");
          });
        });
      }
    }
  }

  async function openMusicEmbedModal(initialTab = "song") {
    if (!musicEmbedModal || !bodyHtmlEditor) return;
    const start = bodyHtmlEditor.selectionStart;
    const end = bodyHtmlEditor.selectionEnd;
    pendingMusicRange = { start, end };
    const selectedText = bodyHtmlEditor.value.slice(start, end).trim();

    if (musicEmbedSearchInput) musicEmbedSearchInput.value = "";
    if (musicManualLabelInput) musicManualLabelInput.value = selectedText;
    if (musicManualArtistInput) {
      musicManualArtistInput.value = metaPostType?.value === "sosa-study" ? (metaStudyArtist?.value || "").trim() : "";
    }
    if (musicManualUrlInput) musicManualUrlInput.value = "";
    if (musicSpinNoteInput) musicSpinNoteInput.value = "";

    setMusicEmbedTab(initialTab);
    openAeroModal(musicEmbedModal);
    setTimeout(() => musicEmbedSearchInput && musicEmbedSearchInput.focus(), 40);

    // Ensure current Sosa Study spin & full spin pool are loaded
    const tasks = [ensureStudioSpinsLoaded()];
    if (metaPostType?.value === "sosa-study" && !activeStudySpinData) {
      const key = getCurrentStudyKey();
      if (key) {
        tasks.push(
          fetchStudySpinForCurrentDraft(key).then((resolved) => {
            if (getCurrentStudyKey() === key) {
              activeStudySpinKey = key;
              activeStudySpinData = resolved;
            }
          })
        );
      }
    }
    await Promise.all(tasks);
    if (musicEmbedModal.style.display !== "none") {
      renderMusicEmbedModalLists();
    }
  }

  function closeMusicEmbedModal() {
    closeAeroModal(musicEmbedModal, () => {
      pendingMusicRange = null;
    });
  }

  if (openMusicEmbedModalBtn) {
    openMusicEmbedModalBtn.addEventListener("click", () => {
      closeAllRibbonDropdowns();
      openMusicEmbedModal("song");
    });
  }

  if (closeMusicEmbedBtn) {
    closeMusicEmbedBtn.addEventListener("click", closeMusicEmbedModal);
  }

  if (musicEmbedModal) {
    musicEmbedModal.addEventListener("click", (e) => {
      if (e.target === musicEmbedModal) closeMusicEmbedModal();
    });
  }

  if (musicTabSongBtn) {
    musicTabSongBtn.addEventListener("click", () => setMusicEmbedTab("song"));
  }
  if (musicTabSpinBtn) {
    musicTabSpinBtn.addEventListener("click", () => setMusicEmbedTab("spin"));
  }
  if (musicEmbedSearchInput) {
    musicEmbedSearchInput.addEventListener("input", renderMusicEmbedModalLists);
  }
  if (confirmManualSongEmbedBtn) {
    confirmManualSongEmbedBtn.addEventListener("click", () => {
      const url = (musicManualUrlInput?.value || "").trim();
      const label = (musicManualLabelInput?.value || "").trim() || "Listen";
      const artist = (musicManualArtistInput?.value || "").trim();
      const album = metaPostType?.value === "sosa-study" ? (metaStudyAlbum?.value || "").trim() : "";
      const cover =
        metaPostType?.value === "sosa-study" && activeStudySpinData?.cover_url
          ? normalizeAssetPath(activeStudySpinData.cover_url)
          : "";
      insertPlayableSongMarkup({
        url,
        label,
        track: label,
        artist,
        album,
        cover
      });
    });
  }

  // --- ANNUAL YEAR-END WRAP-UP BUILDER ---
  async function ensureStudioArtistsLoaded() {
    if (!sb || !isAdmin || studioArtistsLoaded) return;
    try {
      const [profRes, topRes] = await Promise.all([
        sb.from("artist_profiles").select("canonical_artist, aliases, portrait_url").limit(1000),
        sb.from("top_artists").select("artist, custom_image").limit(200)
      ]);
      if (!profRes.error && Array.isArray(profRes.data)) studioArtistProfiles = profRes.data;
      if (!topRes.error && Array.isArray(topRes.data)) studioTopArtists = topRes.data;
      studioArtistsLoaded = true;
    } catch (err) {
      console.warn("Could not lazy-load artist portraits for Year-End Builder:", err);
    }
  }

  async function loadStudioYearEndWrapup(year) {
    const YearEnd = window.SosaYearEndWrapups;
    const yr = Number(year) || new Date().getFullYear();
    if (!YearEnd) return null;
    if (studioYearEndCache.has(yr)) return studioYearEndCache.get(yr);
    if (!sb || !isAdmin) {
      const fallback = YearEnd.normalizeWrapupRecord(null, yr);
      studioYearEndCache.set(yr, fallback);
      return fallback;
    }
    studioYearEndLoading.add(yr);
    try {
      const { data, error } = await sb
        .from("yearly_wrapups")
        .select("*")
        .eq("year", yr)
        .maybeSingle();
      const rec = !error && data
        ? YearEnd.normalizeWrapupRecord(data, yr)
        : YearEnd.normalizeWrapupRecord(null, yr);
      studioYearEndCache.set(yr, rec);
      return rec;
    } catch (_err) {
      const fallback = YearEnd.normalizeWrapupRecord(null, yr);
      studioYearEndCache.set(yr, fallback);
      return fallback;
    } finally {
      studioYearEndLoading.delete(yr);
    }
  }

  function getActiveYearEndCategory() {
    if (!studioYearEndState || !Array.isArray(studioYearEndState.categories)) return null;
    let cat = studioYearEndState.categories.find((c) => c.key === activeYearEndCatKey);
    if (!cat && studioYearEndState.categories.length) {
      cat = studioYearEndState.categories[0];
      activeYearEndCatKey = cat.key;
    }
    return cat || null;
  }

  function renderYearEndStatsPill() {
    const YearEnd = window.SosaYearEndWrapups;
    if (!yeQuickStatsPill || !YearEnd || !studioYearEndState) return;
    const st = YearEnd.computeYearlyStats(studioSpinsRawList || [], studioYearEndState.year);
    const yy = String(studioYearEndState.year).slice(-2);
    yeQuickStatsPill.textContent = studioSpinsLoaded
      ? `${st.totalSpins} spins (${st.releasesCount} '${yy} · ${st.archivalCount} backlog) · ${st.uniqueArtists} artists`
      : "Loading SosaSpins logs...";
  }

  function renderYearEndCategoryRail() {
    const YearEnd = window.SosaYearEndWrapups;
    if (!yeCategoryRailList || !YearEnd || !studioYearEndState) return;
    const yr = studioYearEndState.year;

    const html = YearEnd.ACT_ORDER.map((actId) => {
      const meta = YearEnd.getActMeta(actId, yr);
      const cats = studioYearEndState.categories.filter((c) => c.act === actId);
      const rows = cats.map((cat) => {
        const filled = (cat.placements || []).filter((p) => p && (p.title || p.artist || p.trackTitle)).length;
        const isYb = typeof YearEnd.isYearbookCategory === "function" && YearEnd.isYearbookCategory(cat);
        const rosterCount = isYb ? (cat.roster || []).filter((r) => r && r.artist).length : 0;
        const badgeText = isYb && rosterCount > 0 ? `${filled}+${rosterCount}` : `${filled}/3`;
        const active = cat.key === activeYearEndCatKey;
        return `
          <div class="studio-ye-cat-item${active ? " is-active" : ""}${cat.enabled === false ? " is-disabled" : ""}" data-ye-cat-key="${escapeHtml(cat.key)}">
            <input type="checkbox" class="studio-ye-cat-check" data-ye-toggle-key="${escapeHtml(cat.key)}" ${cat.enabled !== false ? "checked" : ""} title="Include in Year-End article">
            <span class="studio-ye-cat-name"><i class="bx ${escapeHtml(cat.icon || "bxs-award")}" aria-hidden="true"></i> ${escapeHtml(cat.label)}</span>
            <span class="studio-ye-cat-badge">${badgeText}</span>
          </div>
        `;
      }).join("");
      return `
        <div class="studio-ye-act-group">
          <div class="studio-ye-act-head">${escapeHtml(meta.label)}</div>
          ${rows || `<div class="studio-ye-empty-act">No awards in this act</div>`}
        </div>
      `;
    }).join("");

    yeCategoryRailList.innerHTML = html;

    yeCategoryRailList.querySelectorAll("[data-ye-cat-key]").forEach((row) => {
      row.addEventListener("click", (e) => {
        if (e.target.closest(".studio-ye-cat-check")) return;
        activeYearEndCatKey = row.dataset.yeCatKey;
        renderYearEndCategoryRail();
        renderYearEndActiveEditor();
      });
    });

    yeCategoryRailList.querySelectorAll("[data-ye-toggle-key]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const cat = studioYearEndState.categories.find((c) => c.key === chk.dataset.yeToggleKey);
        if (cat) {
          cat.enabled = chk.checked;
          renderYearEndCategoryRail();
        }
      });
    });
  }

  function getYearEndPickerCandidates(cat, query) {
    const YearEnd = window.SosaYearEndWrapups;
    if (!YearEnd || !cat || !studioYearEndState) return [];
    const yr = studioYearEndState.year;
    const q = String(query || "").trim().toLowerCase();

    if (cat.kind === "artist" || cat.kind === "yearbook") {
      const summaries = YearEnd.computeArtistSummaries(studioSpinsRawList || [], yr, studioArtistProfiles, studioTopArtists);
      return summaries
        .filter((a) => !q || a.artist.toLowerCase().includes(q) || (a.gatewayAlbum || "").toLowerCase().includes(q))
        .sort((a, b) => ((cat.kind === "yearbook" || cat.key.includes("freshman")) ? (Number(b.isFreshman) - Number(a.isFreshman)) : 0) || b.spinCount - a.spinCount)
        .slice(0, 24)
        .map((a) => ({
          kind: "artist",
          label: a.artist,
          sub: `${a.spinCount} spin${a.spinCount === 1 ? "" : "s"}${a.avgRating != null ? ` · Avg ${a.avgRating.toFixed(1)}★` : ""}${a.isFreshman ? " · Freshman" : ""}`,
          cover: a.portraitUrl,
          payload: {
            artist: a.artist,
            title: a.artist,
            coverUrl: a.portraitUrl,
            spinCount: a.spinCount,
            avgRating: a.avgRating,
            gatewayAlbum: a.gatewayAlbum,
            gatewaySpinId: a.gatewaySpinId
          }
        }));
    }

    if (cat.kind === "track" || cat.kind === "video") {
      const isSinglesOnly = cat.kind === "track" && (Boolean(cat.singlesOnly) || String(cat.key || "").toLowerCase().includes("single"));
      const tracks = YearEnd.extractYearTrackPool(studioSpinsRawList || [], yr, {
        releaseYearOnly: !!cat.releaseYearOnly,
        singlesOnly: isSinglesOnly
      });
      const filtered = tracks
        .filter((t) => !q || t.trackTitle.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || (t.album || "").toLowerCase().includes(q))
        .sort((a, b) => {
          if (cat.kind === "video") {
            return Number(!!YearEnd.extractYouTubeId(b.trackUrl)) - Number(!!YearEnd.extractYouTubeId(a.trackUrl));
          }
          return 0;
        })
        .slice(0, 20);
      return filtered.map((t) => {
        const ytThumb = cat.kind === "video" ? YearEnd.getYouTubeThumbUrl(t.trackUrl) : "";
        return {
          kind: cat.kind,
          label: t.trackTitle,
          sub: `${t.artist}${t.album ? ` · ${t.album}` : ""}${t.year ? ` (${t.year})` : ""}${t.trackUrl ? (cat.kind === "video" && ytThumb ? " · YT" : " · ♪") : ""}`,
          cover: ytThumb || t.coverUrl,
          payload: {
            spinId: t.spinId,
            artist: t.artist,
            title: t.album || "",
            trackTitle: t.trackTitle,
            trackUrl: t.trackUrl || "",
            videoUrl: cat.kind === "video" ? (t.trackUrl || "") : "",
            director: "",
            year: t.year || null,
            coverUrl: ytThumb || t.coverUrl || "",
            rating: t.trackRating ?? t.albumRating ?? null,
            roleTag: t.isOpener ? "Opener" : t.isCloser ? "Closer" : ""
          }
        };
      });
    }

    // Album or Mixed
    const yearSpins = YearEnd.filterSpinsForYear(studioSpinsRawList || [], yr);
    const filteredSpins = cat.releaseYearOnly
      ? yearSpins.filter((s) => Number(s.year) === yr)
      : (cat.archivalOnly ? yearSpins.filter((s) => Number(s.year) > 0 && Number(s.year) < yr) : yearSpins);
    const seen = new Set();
    const albumItems = [];
    for (const s of filteredSpins) {
      const k = `${String(s.artist || "").toLowerCase()}::${String(s.title || "").toLowerCase()}`;
      if (seen.has(k)) continue;
      if (q && !String(s.title || "").toLowerCase().includes(q) && !String(s.artist || "").toLowerCase().includes(q)) continue;
      seen.add(k);
      const shift = YearEnd.parseRatingShiftDelta(s);
      albumItems.push({
        kind: "album",
        label: s.title,
        sub: `${s.artist}${s.year ? ` · ${s.year}` : ""}${s.rating != null ? ` · ★ ${Number(s.rating).toFixed(1)}` : ""}${shift ? ` · ↺ ${shift.label}` : ""}`,
        cover: s.cover_url || "",
        payload: {
          spinId: s.id,
          artist: s.artist,
          title: s.title,
          year: s.year || null,
          coverUrl: s.cover_url || "",
          rating: s.rating != null ? Number(s.rating) : null,
          ratingShift: shift ? shift.label : "",
          delta: shift ? shift.delta : null
        }
      });
      if (albumItems.length >= 20) break;
    }

    if (cat.kind === "mixed") {
      const trackItems = YearEnd.extractYearTrackPool(studioSpinsRawList || [], yr, { releaseYearOnly: !!cat.releaseYearOnly })
        .filter((t) => !q || t.trackTitle.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q))
        .slice(0, 10)
        .map((t) => ({
          kind: "track",
          label: `♪ ${t.trackTitle}`,
          sub: `${t.artist}${t.album ? ` · ${t.album}` : ""}`,
          cover: t.coverUrl,
          payload: {
            spinId: t.spinId,
            artist: t.artist,
            title: t.album || "",
            trackTitle: t.trackTitle,
            trackUrl: t.trackUrl || "",
            year: t.year || null,
            coverUrl: t.coverUrl || "",
            rating: t.trackRating ?? t.albumRating ?? null
          }
        }));
      return [...albumItems.slice(0, 14), ...trackItems];
    }
    return albumItems;
  }

  function renderYearEndActiveEditor() {
    const cat = getActiveYearEndCategory();
    if (!cat || !studioYearEndState) return;
    const yr = studioYearEndState.year;

    if (yeCatLabelInput) yeCatLabelInput.value = cat.label || "";
    if (yeCatMeaningInput) yeCatMeaningInput.value = cat.meaning || "";
    if (yeCatActSelect) yeCatActSelect.value = cat.act || "act1";
    if (yeCatKindSelect) yeCatKindSelect.value = cat.kind || "album";
    const YearEnd = window.SosaYearEndWrapups;
    const isYearbook = Boolean(YearEnd && typeof YearEnd.isYearbookCategory === "function" && YearEnd.isYearbookCategory(cat));
    const isArtist = cat.kind === "artist" || isYearbook;
    const isVideo = cat.kind === "video";
    const isTrackOrMixed = cat.kind === "track" || cat.kind === "mixed";
    const isSinglesOnly = cat.kind === "track" && (Boolean(cat.singlesOnly) || String(cat.key || "").toLowerCase().includes("single"));

    if (yeCatReleaseOnlyCheck) {
      yeCatReleaseOnlyCheck.checked = !!cat.releaseYearOnly;
      yeCatReleaseOnlyCheck.disabled = isArtist;
    }
    if (yeCatReleaseOnlyLabel) yeCatReleaseOnlyLabel.textContent = `${yr} Releases Only`;
    if (yeDuplicateToAct3Btn) {
      yeDuplicateToAct3Btn.style.display = cat.act === "act1" ? "inline-flex" : "none";
    }
    if (yeDeleteCatBtn) {
      const isCustom = cat.key.startsWith("custom_") || cat.key.endsWith("_archival");
      yeDeleteCatBtn.style.display = isCustom ? "inline-flex" : "none";
    }
    if (yeCatHmInput) {
      yeCatHmInput.value = (cat.honorableMentions || [])
        .map((h) => (typeof h === "string" ? h : (h.label || h.title || "")))
        .filter(Boolean)
        .join(", ");
    }

    if (!yeSlotsContainer) return;
    const officerRoles = (YearEnd && YearEnd.YEARBOOK_OFFICER_ROLES) || ["Valedictorian", "Salutatorian", "Class President"];
    const rankLabels = isYearbook
      ? [
          { rank: 1, tag: "#1 VALEDICTORIAN", cls: "is-1", defaultRole: officerRoles[0] },
          { rank: 2, tag: "#2 SALUTATORIAN", cls: "is-2", defaultRole: officerRoles[1] },
          { rank: 3, tag: "#3 CLASS PRESIDENT", cls: "is-3", defaultRole: officerRoles[2] }
        ]
      : [
          { rank: 1, tag: "#1", cls: "is-1", defaultRole: "" },
          { rank: 2, tag: "#2", cls: "is-2", defaultRole: "" },
          { rank: 3, tag: "#3", cls: "is-3", defaultRole: "" }
        ];

    const artistLookupMap = new Map();
    if (isArtist && YearEnd) {
      YearEnd
        .computeArtistSummaries(studioSpinsRawList || [], yr, studioArtistProfiles, studioTopArtists)
        .forEach((a) => artistLookupMap.set(a.key, a));
    }

    const resolveArtistPreview = (entry) => {
      if (entry && entry.customImage && String(entry.customImage).trim()) {
        return normalizeAssetPath(String(entry.customImage).trim());
      }
      let resolved = (entry && entry.coverUrl) || "";
      if (YearEnd && entry && (entry.artist || entry.title)) {
        const aInfo = artistLookupMap.get(YearEnd.normKey(entry.artist || entry.title));
        if (aInfo && aInfo.hasRealPortrait && (!resolved || /\/covers\//i.test(resolved))) {
          resolved = aInfo.portraitUrl;
          entry.coverUrl = aInfo.portraitUrl;
        }
      }
      return resolved ? normalizeAssetPath(resolved) : "assets/images/spins/placeholder.png";
    };

    const officerSlotsHtml = rankLabels.map((meta, idx) => {
      const p = (cat.placements && cat.placements[idx]) || { rank: meta.rank };
      const hasPick = !!(p.title || p.artist || p.trackTitle || p.videoUrl);
      const ytThumb = isVideo && YearEnd ? YearEnd.getYouTubeThumbUrl(p.videoUrl || p.trackUrl) : "";
      const cover = isArtist
        ? resolveArtistPreview(p)
        : (p.customImage ? normalizeAssetPath(p.customImage) : (p.coverUrl ? normalizeAssetPath(p.coverUrl) : (ytThumb || "assets/images/spins/placeholder.png")));
      const displayMain = isArtist
        ? (p.artist || p.title || "")
        : (p.trackTitle || p.title || "");
      const displaySub = isArtist
        ? [p.spinCount != null ? `${p.spinCount} spins` : "", p.avgRating != null ? `Avg ${Number(p.avgRating).toFixed(1)}★` : "", p.customImage ? "Custom yearbook photo" : ""].filter(Boolean).join(" · ")
        : isVideo
          ? [p.artist, p.director ? `Dir. ${p.director}` : "", p.year || yr].filter(Boolean).join(" · ")
          : [p.artist, p.trackTitle && p.title ? p.title : p.year, p.rating != null ? `★ ${Number(p.rating).toFixed(1)}` : ""].filter(Boolean).join(" · ");

      return `
        <div class="studio-ye-slot-card ${meta.cls}" data-slot-idx="${idx}">
          <div class="studio-ye-slot-top">
            <span class="studio-ye-rank-pill ${meta.cls}">${meta.tag}</span>
            <div class="studio-ye-picker-wrap">
              <input type="search" class="studio-input studio-ye-picker-input" data-slot-search="${idx}" placeholder="${isArtist ? `Search ${yr} artists...` : isVideo ? `Search ${yr} logged tracks w/ YouTube or paste URL below...` : isSinglesOnly ? `Search ${cat.releaseYearOnly ? yr : "all"} singles (type: Single) or type manually below...` : isTrackOrMixed ? `Search ${cat.releaseYearOnly ? yr : "all"} tracks or type manually below...` : `Search ${cat.releaseYearOnly ? `${yr} releases` : `all ${yr} spins`}...`}" autocomplete="off">
              <div class="studio-ye-picker-results" data-slot-results="${idx}" style="display:none;"></div>
            </div>
            <div class="studio-ye-slot-btns">
              ${idx > 0 ? `<button type="button" class="mini-aero-btn" data-slot-move-up="${idx}" title="Move up">↑</button>` : ""}
              ${idx < 2 ? `<button type="button" class="mini-aero-btn" data-slot-move-down="${idx}" title="Move down">↓</button>` : ""}
              <button type="button" class="mini-aero-btn" data-slot-clear="${idx}" title="Clear slot">×</button>
            </div>
          </div>

          ${hasPick ? `
            <div class="studio-ye-selected-bar">
              <img src="${escapeHtml(cover)}" alt="" class="studio-ye-sel-art${isArtist ? " is-portrait" : isVideo ? " is-video" : ""}">
              <div class="studio-ye-sel-copy">
                <strong>${escapeHtml(displayMain)}</strong>
                <span>${escapeHtml(displaySub || "Custom / Manual entry")}</span>
              </div>
            </div>
          ` : ""}

          <div class="studio-ye-slot-fields">
            ${isVideo ? `
              <input type="text" class="studio-input" data-slot-field="${idx}:trackTitle" value="${escapeHtml(p.trackTitle || p.title || "")}" placeholder="Music video / track title">
              <input type="text" class="studio-input" data-slot-field="${idx}:artist" value="${escapeHtml(p.artist || "")}" placeholder="Artist">
              <input type="url" class="studio-input is-span2" data-slot-field="${idx}:videoUrl" value="${escapeHtml(p.videoUrl || p.trackUrl || "")}" placeholder="YouTube URL (auto-pulls 16:9 thumbnail + plays inline & in Miniplayer)">
              <input type="text" class="studio-input" data-slot-field="${idx}:director" value="${escapeHtml(p.director || "")}" placeholder="Director (optional)">
              <input type="url" class="studio-input" data-slot-field="${idx}:coverUrl" value="${escapeHtml(p.coverUrl || "")}" placeholder="Custom thumbnail URL (optional)">
            ` : isTrackOrMixed ? `
              <input type="text" class="studio-input" data-slot-field="${idx}:trackTitle" value="${escapeHtml(p.trackTitle || "")}" placeholder="Track title (manual or picked)">
              <input type="text" class="studio-input" data-slot-field="${idx}:artist" value="${escapeHtml(p.artist || "")}" placeholder="Artist">
              <input type="url" class="studio-input is-span2" data-slot-field="${idx}:trackUrl" value="${escapeHtml(p.trackUrl || "")}" placeholder="Stream URL (YouTube / SoundCloud / Bandcamp for Miniplayer)">
            ` : isArtist ? `
              <input type="text" class="studio-input" data-slot-field="${idx}:artist" value="${escapeHtml(p.artist || "")}" placeholder="Artist name">
              <input type="text" class="studio-input" data-slot-field="${idx}:gatewayAlbum" value="${escapeHtml(p.gatewayAlbum || "")}" placeholder="Gateway album (optional)">
              ${isYearbook ? `<input type="text" class="studio-input is-span2" data-slot-field="${idx}:roleTitle" value="${escapeHtml(p.roleTitle || "")}" placeholder="Yearbook role title (default: ${escapeHtml(meta.defaultRole)})">` : ""}
              <div class="studio-ye-custom-img-row is-span2">
                <input type="url" class="studio-input" data-slot-field="${idx}:customImage" value="${escapeHtml(p.customImage || "")}" placeholder="Custom photo URL for this ${isYearbook ? "yearbook" : "wrap-up"} only (keeps universal artist photo unchanged)">
                <button type="button" class="mini-aero-btn" data-slot-upload-img="${idx}" title="Upload custom photo to R2 for this wrap-up only"><i class="bx bx-upload"></i> Upload</button>
                ${p.customImage ? `<button type="button" class="mini-aero-btn" data-slot-reset-img="${idx}" title="Reset to universal artist photo">Reset</button>` : ""}
              </div>
            ` : `
              <input type="text" class="studio-input" data-slot-field="${idx}:title" value="${escapeHtml(p.title || "")}" placeholder="Album title">
              <input type="text" class="studio-input" data-slot-field="${idx}:artist" value="${escapeHtml(p.artist || "")}" placeholder="Artist">
            `}
            ${cat.allowRoleTag ? `
              <select class="studio-input" data-slot-field="${idx}:roleTag">
                <option value="" ${!p.roleTag ? "selected" : ""}>Role tag (optional)</option>
                <option value="Opener" ${p.roleTag === "Opener" ? "selected" : ""}>Opener</option>
                <option value="Closer" ${p.roleTag === "Closer" ? "selected" : ""}>Closer</option>
              </select>
            ` : ""}
            <input type="text" class="studio-input ${cat.allowRoleTag ? "" : "is-span2"}" data-slot-field="${idx}:note" value="${escapeHtml(p.note || "")}" placeholder="${isYearbook ? "Yearbook quote / discovery note (optional)..." : "Short note shown on the award card (optional)..."}">
          </div>
        </div>
      `;
    }).join("");

    // Yearbook: Rest of the Class Roster Editor
    let rosterSectionHtml = "";
    if (isYearbook) {
      if (!Array.isArray(cat.roster)) cat.roster = [];
      const officerKeySet = new Set(
        (cat.placements || [])
          .filter((p) => p && (p.artist || p.title))
          .map((p) => (YearEnd ? YearEnd.normKey(p.artist || p.title) : String(p.artist || p.title).toLowerCase()))
      );
      const rosterCardsHtml = cat.roster.length
        ? cat.roster.map((r, rIdx) => {
            const rKey = YearEnd ? YearEnd.normKey(r.artist) : String(r.artist || "").toLowerCase();
            const isDupOfficer = officerKeySet.has(rKey);
            const rCover = resolveArtistPreview(r);
            const rStats = [
              r.spinCount != null ? `${r.spinCount} ${r.spinCount === 1 ? "spin" : "spins"}` : "",
              r.avgRating != null ? `${Number(r.avgRating).toFixed(1)}★` : "",
              r.customImage ? "Custom photo" : ""
            ].filter(Boolean).join(" · ");
            return `
              <div class="studio-ye-roster-item${isDupOfficer ? " is-officer-dup" : ""}" data-roster-idx="${rIdx}">
                <img src="${escapeHtml(rCover)}" alt="" class="studio-ye-roster-thumb">
                <div class="studio-ye-roster-fields">
                  <div class="studio-ye-roster-top">
                    <input type="text" class="studio-input" data-roster-field="${rIdx}:artist" value="${escapeHtml(r.artist || "")}" placeholder="Artist name">
                    <input type="text" class="studio-input" data-roster-field="${rIdx}:gatewayAlbum" value="${escapeHtml(r.gatewayAlbum || "")}" placeholder="Gateway album">
                    <div class="studio-ye-slot-btns">
                      ${rIdx > 0 ? `<button type="button" class="mini-aero-btn" data-roster-up="${rIdx}" title="Move up">↑</button>` : ""}
                      ${rIdx < cat.roster.length - 1 ? `<button type="button" class="mini-aero-btn" data-roster-down="${rIdx}" title="Move down">↓</button>` : ""}
                      <button type="button" class="mini-aero-btn" data-roster-remove="${rIdx}" title="Remove from roster">×</button>
                    </div>
                  </div>
                  <div class="studio-ye-custom-img-row">
                    <input type="url" class="studio-input" data-roster-field="${rIdx}:customImage" value="${escapeHtml(r.customImage || "")}" placeholder="Custom yearbook photo URL (optional — yearbook only)">
                    <button type="button" class="mini-aero-btn" data-roster-upload-img="${rIdx}" title="Upload custom yearbook photo to R2"><i class="bx bx-upload"></i> Upload</button>
                    ${r.customImage ? `<button type="button" class="mini-aero-btn" data-roster-reset-img="${rIdx}" title="Reset to universal artist photo">Reset</button>` : ""}
                  </div>
                  ${rStats || isDupOfficer ? `<div class="studio-ye-roster-hint">${escapeHtml(rStats)}${isDupOfficer ? " · Already in Top 3 Officers (hidden from Rest of the Class grid)" : ""}</div>` : ""}
                </div>
              </div>
            `;
          }).join("")
        : `<div class="studio-ye-roster-empty">Click <strong>Auto-Fill All ${yr} Discoveries</strong> to populate every new artist from ${yr}, or add classmates below. (If left unedited, the article automatically lists remaining ${yr} freshmen.)</div>`;

      rosterSectionHtml = `
        <div class="studio-ye-roster-section">
          <div class="studio-ye-roster-head">
            <div>
              <strong>Rest of the Class Directory (6-Column Yearbook Grid)</strong>
              <span>Top 3 Officers are automatically excluded from this grid so no portrait repeats. Custom photos save to this yearbook only.</span>
            </div>
            <div class="studio-ye-roster-head-btns">
              <button type="button" class="aero-command-btn" id="yeAutoFillRosterBtn"><i class="bx bxs-group"></i> Auto-Fill All ${yr} Discoveries</button>
              ${cat.roster.length ? `<button type="button" class="aero-command-btn is-danger" id="yeClearRosterBtn" title="Clear directory">Clear</button>` : ""}
            </div>
          </div>
          <div class="studio-ye-roster-add-bar">
            <div class="studio-ye-picker-wrap">
              <input type="search" class="studio-input" id="yeRosterAddSearch" placeholder="Search ${yr} artists to add to the class directory..." autocomplete="off">
              <div class="studio-ye-picker-results" id="yeRosterAddResults" style="display:none;"></div>
            </div>
            <button type="button" class="mini-aero-btn" id="yeRosterAddManualBtn">+ Add Custom Artist</button>
          </div>
          <div class="studio-ye-roster-list">${rosterCardsHtml}</div>
        </div>
      `;
    }

    yeSlotsContainer.innerHTML = officerSlotsHtml + rosterSectionHtml;

    const triggerWrapupPhotoUpload = (onSuccess) => {
      const picker = document.createElement("input");
      picker.type = "file";
      picker.accept = "image/png,image/jpeg,image/webp,image/gif,image/avif";
      picker.addEventListener("change", async () => {
        const file = picker.files && picker.files[0];
        if (!file) return;
        try {
          const url = await uploadImageToStorage(file);
          if (url) {
            onSuccess(url);
            setSaveStatus("unsaved", "Custom yearbook photo uploaded");
            showToast("Uploaded custom photo (saved to this wrap-up only)");
          }
        } catch (err) {
          showToast("Image upload failed: " + err.message, true);
        }
      });
      picker.click();
    };

    // Wire search pickers
    yeSlotsContainer.querySelectorAll("[data-slot-search]").forEach((input) => {
      const idx = Number(input.dataset.slotSearch);
      const resBox = yeSlotsContainer.querySelector(`[data-slot-results="${idx}"]`);
      const showResults = () => {
        if (!resBox) return;
        const items = getYearEndPickerCandidates(cat, input.value);
        if (!items.length) {
          resBox.innerHTML = `<div class="studio-ye-pick-empty">No matches — type directly into the fields below.</div>`;
        } else {
          resBox.innerHTML = items.map((it, cIdx) => {
            const cCover = it.cover ? normalizeAssetPath(it.cover) : "assets/images/spins/placeholder.png";
            return `
              <button type="button" class="studio-ye-pick-opt" data-pick-idx="${cIdx}">
                <img src="${escapeHtml(cCover)}" alt="" class="studio-ye-pick-thumb${it.kind === "artist" ? " is-portrait" : ""}">
                <span class="studio-ye-pick-copy">
                  <strong>${escapeHtml(it.label)}</strong>
                  <small>${escapeHtml(it.sub)}</small>
                </span>
              </button>
            `;
          }).join("");
          resBox.querySelectorAll("[data-pick-idx]").forEach((btn) => {
            btn.addEventListener("mousedown", (e) => {
              e.preventDefault();
              const chosen = items[Number(btn.dataset.pickIdx)];
              if (!chosen) return;
              while (cat.placements.length <= idx) cat.placements.push({ rank: cat.placements.length + 1 });
              const existingNote = cat.placements[idx]?.note || "";
              const existingRole = cat.placements[idx]?.roleTitle || "";
              cat.placements[idx] = { ...chosen.payload, rank: idx + 1, note: existingNote, roleTitle: existingRole, customImage: "" };
              renderYearEndCategoryRail();
              renderYearEndActiveEditor();
              updatePreview();
            });
          });
        }
        resBox.style.display = "block";
      };
      input.addEventListener("focus", showResults);
      input.addEventListener("input", showResults);
      input.addEventListener("blur", () => {
        setTimeout(() => { if (resBox) resBox.style.display = "none"; }, 140);
      });
    });

    // Wire inline field edits
    yeSlotsContainer.querySelectorAll("[data-slot-field]").forEach((el) => {
      const [idxStr, field] = el.dataset.slotField.split(":");
      const idx = Number(idxStr);
      const handler = () => {
        while (cat.placements.length <= idx) cat.placements.push({ rank: cat.placements.length + 1 });
        cat.placements[idx][field] = el.value.trim();
        if (field === "artist" && isArtist) {
          cat.placements[idx].title = el.value.trim();
        }
        if (field === "videoUrl" && cat.kind === "video") {
          cat.placements[idx].trackUrl = el.value.trim();
          const autoThumb = YearEnd ? YearEnd.getYouTubeThumbUrl(el.value.trim()) : "";
          const curCover = cat.placements[idx].coverUrl || "";
          if (autoThumb && (!curCover || /^https:\/\/i\.ytimg\.com\/vi\//i.test(curCover))) {
            cat.placements[idx].coverUrl = autoThumb;
          }
        }
        renderYearEndCategoryRail();
        updatePreview();
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", () => {
        handler();
        if (field === "customImage") renderYearEndActiveEditor();
      });
    });

    // Wire custom photo upload & reset for Top 3 slots
    yeSlotsContainer.querySelectorAll("[data-slot-upload-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.slotUploadImg);
        triggerWrapupPhotoUpload((url) => {
          while (cat.placements.length <= idx) cat.placements.push({ rank: cat.placements.length + 1 });
          cat.placements[idx].customImage = url;
          renderYearEndActiveEditor();
          updatePreview();
        });
      });
    });
    yeSlotsContainer.querySelectorAll("[data-slot-reset-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.slotResetImg);
        if (cat.placements && cat.placements[idx]) {
          cat.placements[idx].customImage = "";
          renderYearEndActiveEditor();
          updatePreview();
        }
      });
    });

    // Wire up/down/clear
    yeSlotsContainer.querySelectorAll("[data-slot-move-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.slotMoveUp);
        if (i <= 0) return;
        while (cat.placements.length <= i) cat.placements.push({ rank: cat.placements.length + 1 });
        const tmp = cat.placements[i - 1];
        cat.placements[i - 1] = { ...cat.placements[i], rank: i };
        cat.placements[i] = { ...tmp, rank: i + 1 };
        renderYearEndActiveEditor();
        updatePreview();
      });
    });
    yeSlotsContainer.querySelectorAll("[data-slot-move-down]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.slotMoveDown);
        if (i >= 2) return;
        while (cat.placements.length <= i + 1) cat.placements.push({ rank: cat.placements.length + 1 });
        const tmp = cat.placements[i + 1];
        cat.placements[i + 1] = { ...cat.placements[i], rank: i + 2 };
        cat.placements[i] = { ...tmp, rank: i + 1 };
        renderYearEndActiveEditor();
        updatePreview();
      });
    });
    yeSlotsContainer.querySelectorAll("[data-slot-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.slotClear);
        if (cat.placements && cat.placements[i]) {
          cat.placements[i] = { rank: i + 1 };
          renderYearEndCategoryRail();
          renderYearEndActiveEditor();
          updatePreview();
        }
      });
    });

    // Wire Yearbook Roster Controls
    if (isYearbook) {
      const autoFillBtn = yeSlotsContainer.querySelector("#yeAutoFillRosterBtn");
      if (autoFillBtn && YearEnd) {
        autoFillBtn.addEventListener("click", () => {
          const allFreshmen = YearEnd.autoSuggestYearbookRoster(cat, {
            allSpins: studioSpinsRawList || [],
            artistProfiles: studioArtistProfiles,
            topArtists: studioTopArtists,
            year: yr
          });
          if (!allFreshmen.length) {
            showToast(`No new-to-you ${yr} artists found in logged spins`, true);
            return;
          }
          const officerKeys = new Set(
            (cat.placements || [])
              .filter((p) => p && (p.artist || p.title))
              .map((p) => YearEnd.normKey(p.artist || p.title))
          );
          const existingByKey = new Map();
          (cat.roster || []).forEach((r) => {
            const k = YearEnd.normKey(r.artist);
            if (k) existingByKey.set(k, r);
          });
          const merged = [];
          const addedKeys = new Set();
          allFreshmen.forEach((f) => {
            const k = YearEnd.normKey(f.artist);
            if (!k || officerKeys.has(k) || addedKeys.has(k)) return;
            addedKeys.add(k);
            const prev = existingByKey.get(k);
            merged.push(prev ? { ...f, customImage: prev.customImage || "", note: prev.note || "", gatewayAlbum: prev.gatewayAlbum || f.gatewayAlbum } : f);
          });
          // Keep any manually added artists that weren't in auto-suggest
          (cat.roster || []).forEach((r) => {
            const k = YearEnd.normKey(r.artist);
            if (k && !officerKeys.has(k) && !addedKeys.has(k)) {
              addedKeys.add(k);
              merged.push(r);
            }
          });
          cat.roster = merged;
          cat.rosterEdited = true;
          renderYearEndCategoryRail();
          renderYearEndActiveEditor();
          updatePreview();
          showToast(`Populated ${merged.length} classmates into the ${yr} Yearbook directory`);
        });
      }

      const clearRosterBtn = yeSlotsContainer.querySelector("#yeClearRosterBtn");
      if (clearRosterBtn) {
        clearRosterBtn.addEventListener("click", () => {
          cat.roster = [];
          cat.rosterEdited = true;
          renderYearEndCategoryRail();
          renderYearEndActiveEditor();
          updatePreview();
        });
      }

      const addSearch = yeSlotsContainer.querySelector("#yeRosterAddSearch");
      const addResBox = yeSlotsContainer.querySelector("#yeRosterAddResults");
      if (addSearch && addResBox) {
        const showAddResults = () => {
          const items = getYearEndPickerCandidates(cat, addSearch.value);
          if (!items.length) {
            addResBox.innerHTML = `<div class="studio-ye-pick-empty">No matching artists — use "+ Add Custom Artist".</div>`;
          } else {
            addResBox.innerHTML = items.map((it, cIdx) => {
              const cCover = it.cover ? normalizeAssetPath(it.cover) : "assets/images/spins/placeholder.png";
              return `
                <button type="button" class="studio-ye-pick-opt" data-rpick-idx="${cIdx}">
                  <img src="${escapeHtml(cCover)}" alt="" class="studio-ye-pick-thumb is-portrait">
                  <span class="studio-ye-pick-copy">
                    <strong>${escapeHtml(it.label)}</strong>
                    <small>${escapeHtml(it.sub)}</small>
                  </span>
                </button>
              `;
            }).join("");
            addResBox.querySelectorAll("[data-rpick-idx]").forEach((btn) => {
              btn.addEventListener("mousedown", (e) => {
                e.preventDefault();
                const chosen = items[Number(btn.dataset.rpickIdx)];
                if (!chosen) return;
                if (!Array.isArray(cat.roster)) cat.roster = [];
                const ck = YearEnd ? YearEnd.normKey(chosen.payload.artist) : chosen.payload.artist.toLowerCase();
                if (cat.roster.some((r) => (YearEnd ? YearEnd.normKey(r.artist) : r.artist.toLowerCase()) === ck)) {
                  showToast(`${chosen.payload.artist} is already in the class directory`);
                  return;
                }
                cat.roster.push({ ...chosen.payload, customImage: "", note: "" });
                cat.rosterEdited = true;
                addSearch.value = "";
                renderYearEndCategoryRail();
                renderYearEndActiveEditor();
                updatePreview();
              });
            });
          }
          addResBox.style.display = "block";
        };
        addSearch.addEventListener("focus", showAddResults);
        addSearch.addEventListener("input", showAddResults);
        addSearch.addEventListener("blur", () => {
          setTimeout(() => { addResBox.style.display = "none"; }, 140);
        });
      }

      const addManualBtn = yeSlotsContainer.querySelector("#yeRosterAddManualBtn");
      if (addManualBtn) {
        addManualBtn.addEventListener("click", () => {
          if (!Array.isArray(cat.roster)) cat.roster = [];
          const seed = addSearch ? addSearch.value.trim() : "";
          cat.roster.push({ artist: seed, coverUrl: "", customImage: "", spinCount: null, avgRating: null, gatewayAlbum: "", note: "" });
          cat.rosterEdited = true;
          renderYearEndCategoryRail();
          renderYearEndActiveEditor();
          updatePreview();
        });
      }

      yeSlotsContainer.querySelectorAll("[data-roster-field]").forEach((el) => {
        const [idxStr, field] = el.dataset.rosterField.split(":");
        const rIdx = Number(idxStr);
        const onEdit = () => {
          if (!cat.roster || !cat.roster[rIdx]) return;
          cat.roster[rIdx][field] = el.value.trim();
          cat.rosterEdited = true;
          updatePreview();
        };
        el.addEventListener("input", onEdit);
        el.addEventListener("change", () => {
          onEdit();
          if (field === "customImage") renderYearEndActiveEditor();
        });
      });

      yeSlotsContainer.querySelectorAll("[data-roster-upload-img]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rIdx = Number(btn.dataset.rosterUploadImg);
          triggerWrapupPhotoUpload((url) => {
            if (!cat.roster || !cat.roster[rIdx]) return;
            cat.roster[rIdx].customImage = url;
            cat.rosterEdited = true;
            renderYearEndActiveEditor();
            updatePreview();
          });
        });
      });

      yeSlotsContainer.querySelectorAll("[data-roster-reset-img]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rIdx = Number(btn.dataset.rosterResetImg);
          if (!cat.roster || !cat.roster[rIdx]) return;
          cat.roster[rIdx].customImage = "";
          cat.rosterEdited = true;
          renderYearEndActiveEditor();
          updatePreview();
        });
      });

      yeSlotsContainer.querySelectorAll("[data-roster-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.rosterUp);
          if (!cat.roster || i <= 0) return;
          const tmp = cat.roster[i - 1];
          cat.roster[i - 1] = cat.roster[i];
          cat.roster[i] = tmp;
          cat.rosterEdited = true;
          renderYearEndActiveEditor();
          updatePreview();
        });
      });

      yeSlotsContainer.querySelectorAll("[data-roster-down]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.rosterDown);
          if (!cat.roster || i >= cat.roster.length - 1) return;
          const tmp = cat.roster[i + 1];
          cat.roster[i + 1] = cat.roster[i];
          cat.roster[i] = tmp;
          cat.rosterEdited = true;
          renderYearEndActiveEditor();
          updatePreview();
        });
      });

      yeSlotsContainer.querySelectorAll("[data-roster-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.rosterRemove);
          if (!cat.roster) return;
          cat.roster.splice(i, 1);
          cat.rosterEdited = true;
          renderYearEndCategoryRail();
          renderYearEndActiveEditor();
          updatePreview();
        });
      });
    }
  }

  async function saveYearEndWrapup({ quiet = false } = {}) {
    if (!sb || !isAdmin || !studioYearEndState) return false;
    const yr = studioYearEndState.year;
    studioYearEndState.status = yeStatusSelect ? yeStatusSelect.value : studioYearEndState.status;
    const payload = {
      year: yr,
      title: studioYearEndState.title || `The ${yr} SosaSpins Year-End Awards`,
      subtitle: studioYearEndState.subtitle || null,
      status: studioYearEndState.status === "published" ? "published" : "draft",
      article_slug: metaSlug?.value?.trim() || studioYearEndState.article_slug || `yearend-wrapup-${yr}`,
      categories: studioYearEndState.categories,
      updated_at: new Date().toISOString()
    };
    studioYearEndCache.set(yr, studioYearEndState);
    try {
      const { error } = await sb
        .from("yearly_wrapups")
        .upsert(payload, { onConflict: "year" });
      if (error) {
        if (/yearly_wrapups|relation .* does not exist/i.test(error.message || "")) {
          showToast("Run sql/035_yearly_wrapups.sql in Supabase SQL Editor first to save!", true);
        } else {
          showToast("Could not save Year-End wrap-up: " + error.message, true);
        }
        return false;
      }
      if (yeSaveHintText) yeSaveHintText.textContent = `Saved ${yr} Year-End Wrap-Up (${payload.status})`;
      if (!quiet) showToast(`Saved ${yr} Year-End Wrap-Up!`);
      updatePreview();
      return true;
    } catch (err) {
      showToast("Save failed: " + err.message, true);
      return false;
    }
  }

  async function openYearEndModal() {
    if (!yearendBuilderModal || !window.SosaYearEndWrapups) return;
    const targetYear = Number(yeYearSelect?.value) || new Date().getFullYear();
    if (yeModalTitleText) yeModalTitleText.textContent = `Year-End Wrap-Up Builder — ${targetYear}`;
    openAeroModal(yearendBuilderModal);

    await Promise.all([
      ensureStudioSpinsLoaded(),
      ensureStudioArtistsLoaded(),
      loadStudioYearEndWrapup(targetYear).then((rec) => {
        studioYearEndState = rec;
      })
    ]);

    if (yeStatusSelect && studioYearEndState) yeStatusSelect.value = studioYearEndState.status || "draft";
    renderYearEndStatsPill();
    renderYearEndCategoryRail();
    renderYearEndActiveEditor();
  }

  function closeYearEndModal() {
    closeAeroModal(yearendBuilderModal);
  }

  if (openYearEndModalBtn) {
    openYearEndModalBtn.addEventListener("click", () => {
      closeAllRibbonDropdowns();
      openYearEndModal();
    });
  }
  if (closeYearEndBtn) closeYearEndBtn.addEventListener("click", closeYearEndModal);
  if (yearendBuilderModal) {
    yearendBuilderModal.addEventListener("click", (e) => {
      if (e.target === yearendBuilderModal) closeYearEndModal();
    });
  }
  if (yeYearSelect) {
    yeYearSelect.addEventListener("change", async () => {
      const yr = Number(yeYearSelect.value) || new Date().getFullYear();
      if (yeModalTitleText) yeModalTitleText.textContent = `Year-End Wrap-Up Builder — ${yr}`;
      studioYearEndState = await loadStudioYearEndWrapup(yr);
      if (yeStatusSelect && studioYearEndState) yeStatusSelect.value = studioYearEndState.status || "draft";
      activeYearEndCatKey = studioYearEndState?.categories?.[0]?.key || "album_of_the_year";
      renderYearEndStatsPill();
      renderYearEndCategoryRail();
      renderYearEndActiveEditor();
    });
  }
  if (yeStatusSelect) {
    yeStatusSelect.addEventListener("change", () => {
      if (studioYearEndState) studioYearEndState.status = yeStatusSelect.value;
    });
  }
  if (yeCatLabelInput) {
    yeCatLabelInput.addEventListener("input", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.label = yeCatLabelInput.value.trim() || "Untitled Award";
        renderYearEndCategoryRail();
        updatePreview();
      }
    });
  }
  if (yeCatMeaningInput) {
    yeCatMeaningInput.addEventListener("input", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.meaning = yeCatMeaningInput.value.trim();
        updatePreview();
      }
    });
  }
  if (yeCatActSelect) {
    yeCatActSelect.addEventListener("change", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.act = yeCatActSelect.value;
        if (cat.act === "act3") cat.releaseYearOnly = false;
        renderYearEndCategoryRail();
        renderYearEndActiveEditor();
        updatePreview();
      }
    });
  }
  if (yeCatKindSelect) {
    yeCatKindSelect.addEventListener("change", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.kind = yeCatKindSelect.value;
        cat.kindExplicit = true;
        if (cat.kind === "artist" || cat.kind === "yearbook") cat.releaseYearOnly = false;
        renderYearEndCategoryRail();
        renderYearEndActiveEditor();
        updatePreview();
      }
    });
  }
  if (yeCatReleaseOnlyCheck) {
    yeCatReleaseOnlyCheck.addEventListener("change", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.releaseYearOnly = yeCatReleaseOnlyCheck.checked;
        renderYearEndActiveEditor();
        updatePreview();
      }
    });
  }
  if (yeCatHmInput) {
    yeCatHmInput.addEventListener("input", () => {
      const cat = getActiveYearEndCategory();
      if (cat) {
        cat.honorableMentions = yeCatHmInput.value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((label) => ({ label }));
        updatePreview();
      }
    });
  }
  if (yeAutoSuggestBtn) {
    yeAutoSuggestBtn.addEventListener("click", () => {
      const YearEnd = window.SosaYearEndWrapups;
      const cat = getActiveYearEndCategory();
      if (!YearEnd || !cat || !studioYearEndState) return;
      const ctx = {
        allSpins: studioSpinsRawList || [],
        artistProfiles: studioArtistProfiles,
        topArtists: studioTopArtists,
        year: studioYearEndState.year
      };
      const suggested = YearEnd.autoSuggestPlacements(cat, ctx);
      if (!suggested.length) {
        showToast("No matching logged spins found for this category & year", true);
        return;
      }
      // Preserve any per-wrap-up customImage/note/roleTitle if same artist/item
      const prevByArtist = new Map();
      (cat.placements || []).forEach((p) => {
        const k = YearEnd.normKey(p.artist || p.title);
        if (k) prevByArtist.set(k, p);
      });
      cat.placements = suggested.map((s) => {
        const prev = prevByArtist.get(YearEnd.normKey(s.artist || s.title));
        return prev ? { ...s, customImage: prev.customImage || "", note: prev.note || s.note || "", roleTitle: prev.roleTitle || s.roleTitle || "" } : s;
      });
      if (typeof YearEnd.isYearbookCategory === "function" && YearEnd.isYearbookCategory(cat)) {
        const officerKeys = new Set(cat.placements.map((p) => YearEnd.normKey(p.artist || p.title)));
        const prevRosterMap = new Map();
        (cat.roster || []).forEach((r) => {
          const k = YearEnd.normKey(r.artist);
          if (k) prevRosterMap.set(k, r);
        });
        const fullClass = YearEnd.autoSuggestYearbookRoster(cat, ctx);
        cat.roster = fullClass
          .filter((a) => !officerKeys.has(YearEnd.normKey(a.artist)))
          .map((a) => {
            const prev = prevRosterMap.get(YearEnd.normKey(a.artist));
            return prev ? { ...a, customImage: prev.customImage || "", note: prev.note || "" } : a;
          });
        cat.rosterEdited = true;
      }
      renderYearEndCategoryRail();
      renderYearEndActiveEditor();
      updatePreview();
      showToast(`Auto-suggested ${typeof YearEnd.isYearbookCategory === "function" && YearEnd.isYearbookCategory(cat) ? `Top 3 + ${cat.roster.length} classmates` : `Top ${suggested.length}`} for ${cat.label}`);
    });
  }
  if (yeDuplicateToAct3Btn) {
    yeDuplicateToAct3Btn.addEventListener("click", () => {
      const cat = getActiveYearEndCategory();
      if (!cat || !studioYearEndState) return;
      const dupKey = `${cat.key}_archival`;
      if (studioYearEndState.categories.some((c) => c.key === dupKey)) {
        activeYearEndCatKey = dupKey;
        renderYearEndCategoryRail();
        renderYearEndActiveEditor();
        showToast("Archival Act III copy already exists — switched to it");
        return;
      }
      const copy = {
        ...cat,
        key: dupKey,
        act: "act3",
        releaseYearOnly: false,
        label: `${cat.label} (All '${String(studioYearEndState.year).slice(-2)} Logs)`,
        placements: [],
        honorableMentions: []
      };
      studioYearEndState.categories.push(copy);
      activeYearEndCatKey = dupKey;
      renderYearEndCategoryRail();
      renderYearEndActiveEditor();
      showToast(`Added "${copy.label}" to Act III!`);
    });
  }
  if (yeAddCustomCatBtn) {
    yeAddCustomCatBtn.addEventListener("click", () => {
      if (!studioYearEndState) return;
      const customKey = `custom_${Date.now().toString(36)}`;
      const currentAct = getActiveYearEndCategory()?.act || "act1";
      const customCat = {
        key: customKey,
        act: currentAct,
        kind: currentAct === "act2" ? "artist" : "album",
        releaseYearOnly: currentAct === "act1",
        label: "Custom Award",
        meaning: "Custom Year-End superlative",
        icon: "bxs-award",
        tone: "emerald",
        enabled: true,
        placements: [],
        honorableMentions: []
      };
      studioYearEndState.categories.push(customCat);
      activeYearEndCatKey = customKey;
      renderYearEndCategoryRail();
      renderYearEndActiveEditor();
      if (yeCatLabelInput) { yeCatLabelInput.focus(); yeCatLabelInput.select(); }
    });
  }
  if (yeDeleteCatBtn) {
    yeDeleteCatBtn.addEventListener("click", () => {
      const cat = getActiveYearEndCategory();
      if (!cat || !studioYearEndState) return;
      studioYearEndState.categories = studioYearEndState.categories.filter((c) => c.key !== cat.key);
      activeYearEndCatKey = studioYearEndState.categories[0]?.key || "";
      renderYearEndCategoryRail();
      renderYearEndActiveEditor();
      updatePreview();
    });
  }
  if (yeSaveBtn) {
    yeSaveBtn.addEventListener("click", () => saveYearEndWrapup({ quiet: false }));
  }
  if (yeInsertSingleBtn) {
    yeInsertSingleBtn.addEventListener("click", () => {
      const cat = getActiveYearEndCategory();
      if (!cat || !studioYearEndState) return;
      insertTextAtCursor(`\n[[yearend-award:${studioYearEndState.year}:${cat.key}]]\n`, "", "");
      closeYearEndModal();
      showToast(`Inserted [[yearend-award:${studioYearEndState.year}:${cat.key}]]`);
    });
  }
  if (yeScaffoldArticleBtn) {
    yeScaffoldArticleBtn.addEventListener("click", async () => {
      const YearEnd = window.SosaYearEndWrapups;
      if (!YearEnd || !studioYearEndState) return;
      const existingBody = (bodyHtmlEditor?.value || "").trim();
      if (existingBody && existingBody !== '<p class="post-text">\n    \n</p>' && !confirm("Replace the current editor body with the full 3-Act Year-End article scaffold?")) {
        return;
      }
      await saveYearEndWrapup({ quiet: true });
      const yr = studioYearEndState.year;
      if (metaTitle && !metaTitle.value.trim()) {
        metaTitle.value = `The ${yr} SosaSpins Year-End Awards`;
      }
      if (metaSubtitle && !metaSubtitle.value.trim()) {
        metaSubtitle.value = `The albums, songs, and artists that defined my ${yr} in listening.`;
      }
      if (metaSlug && !metaSlug.value.trim()) {
        metaSlug.value = `yearend-wrapup-${yr}`;
      }
      if (!currentCategories.some((c) => c.toLowerCase() === "sosaspins")) {
        addCategory("SosaSpins");
      }
      if (bodyHtmlEditor) {
        bodyHtmlEditor.value = YearEnd.scaffoldYearEndArticleHtml(studioYearEndState);
        syncCodeHighlight();
        markDirtyAndPreview();
      }
      closeYearEndModal();
      showToast(`Scaffolded ${yr} Year-End Wrap-Up article!`);
    });
  }

  function renderStudioSpinResults(query) {
    if (!metaSongSpinResults) return;
    const q = String(query || "").trim().toLowerCase();
    const matches = studioSpinTrackPool
      .filter((t) => {
        if (!q) return !!t.audio_url;
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.album && t.album.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(!!b.audio_url) - Number(!!a.audio_url))
      .slice(0, 12);

    if (!matches.length) {
      metaSongSpinResults.innerHTML = `<div class="companion-spin-empty">${studioSpinsLoaded ? "No matching logged tracks found." : "Loading logged spins..."}</div>`;
      metaSongSpinResults.style.display = "block";
      return;
    }

    metaSongSpinResults.innerHTML = matches
      .map((t, idx) => {
        const sub = [t.artist, t.album, t.year].filter(Boolean).join(" · ");
        return `
          <button type="button" class="companion-spin-option" data-spin-pick-idx="${idx}">
            <img class="companion-spin-opt-cover" src="${escapeHtml(t.cover_url || "assets/images/spins/placeholder.png")}" alt="" loading="lazy">
            <span class="companion-spin-opt-text">
              <span class="companion-spin-opt-title">${escapeHtml(t.title)}</span>
              <span class="companion-spin-opt-meta">${escapeHtml(sub)}</span>
            </span>
            ${t.audio_url ? `<span class="companion-spin-opt-audio">♪ Audio</span>` : ""}
          </button>
        `;
      })
      .join("");
    metaSongSpinResults._matches = matches;
    metaSongSpinResults.style.display = "block";
  }

  if (metaSongSpinSearch) {
    metaSongSpinSearch.addEventListener("focus", async () => {
      renderStudioSpinResults(metaSongSpinSearch.value);
      await ensureStudioSpinsLoaded();
      if (document.activeElement === metaSongSpinSearch) {
        renderStudioSpinResults(metaSongSpinSearch.value);
      }
    });
    metaSongSpinSearch.addEventListener("input", async () => {
      await ensureStudioSpinsLoaded();
      renderStudioSpinResults(metaSongSpinSearch.value);
    });
  }

  if (metaSongSpinResults) {
    metaSongSpinResults.addEventListener("mousedown", (e) => {
      const btn = e.target.closest("[data-spin-pick-idx]");
      if (!btn) return;
      e.preventDefault();
      const idx = parseInt(btn.dataset.spinPickIdx, 10);
      const picked = metaSongSpinResults._matches && metaSongSpinResults._matches[idx];
      if (!picked) return;
      if (metaSongTitle) metaSongTitle.value = picked.title || "";
      if (metaSongArtist) metaSongArtist.value = picked.artist || "";
      if (metaSongAlbum) metaSongAlbum.value = picked.album || "";
      if (metaSongYear) metaSongYear.value = picked.year ? String(picked.year) : "";
      if (metaSongAudioUrl) metaSongAudioUrl.value = picked.audio_url || "";
      if (metaSongCoverUrl) metaSongCoverUrl.value = picked.cover_url || "";
      if (metaSongSpinId) metaSongSpinId.value = picked.spin_id ? String(picked.spin_id) : "";
      if (metaSongSpinSearch) metaSongSpinSearch.value = "";
      metaSongSpinResults.style.display = "none";
      syncCompanionSongPreviewCard();
      markDirtyAndPreview();
      showToast(`Attached "${picked.title}" — ${picked.artist}`);
    });
  }

  document.addEventListener("click", (e) => {
    if (
      metaSongSpinResults &&
      metaSongSpinResults.style.display !== "none" &&
      !e.target.closest(".companion-spin-search-wrap")
    ) {
      metaSongSpinResults.style.display = "none";
    }
  });

  if (clearCompanionSongBtn) {
    clearCompanionSongBtn.addEventListener("click", () => {
      populateCompanionSongUI(null);
      markDirtyAndPreview();
      showToast("Companion song cleared");
    });
  }

  // --- PANEL & VIEW CONTROLS ---
  const toggleExpandEditorBtn = document.getElementById("toggleExpandEditorBtn");

  function syncMetadataToggleUI() {
    if (!metadataFormBody) return;
    const collapsed = metadataFormBody.classList.contains("is-collapsed");
    if (metadataChevron) {
      metadataChevron.className = collapsed ? "bx bx-chevron-down" : "bx bx-chevron-up";
    }
    if (toggleExpandEditorBtn) {
      toggleExpandEditorBtn.innerHTML = collapsed
        ? `<i class="bx bx-collapse-alt"></i><span>Show Meta</span>`
        : `<i class="bx bx-expand-alt"></i><span>Expand</span>`;
    }
  }

  if (metadataToggleBtn && metadataFormBody) {
    metadataToggleBtn.addEventListener("click", () => {
      metadataFormBody.classList.toggle("is-collapsed");
      syncMetadataToggleUI();
    });
  }

  if (toggleExpandEditorBtn && metadataFormBody) {
    toggleExpandEditorBtn.addEventListener("click", () => {
      const collapsed = metadataFormBody.classList.toggle("is-collapsed");
      syncMetadataToggleUI();
      if (collapsed && bodyHtmlEditor) {
        bodyHtmlEditor.focus();
      }
    });
  }

  if (toggleSidebarBtn && studioSplitBody) {
    toggleSidebarBtn.addEventListener("click", () => {
      studioSplitBody.classList.toggle("sidebar-collapsed");
    });
  }

  document.querySelectorAll("[data-view-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-view-mode");
      document.querySelectorAll("[data-view-mode]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      studioSplitBody.classList.remove("mode-editor", "mode-preview");
      if (mode === "editor") studioSplitBody.classList.add("mode-editor");
      if (mode === "preview") studioSplitBody.classList.add("mode-preview");
    });
  });

  // Command bar actions
  if (newEssayBtn) {
    newEssayBtn.addEventListener("click", () => startNewEssay());
  }
  if (saveDraftBtn) {
    saveDraftBtn.addEventListener("click", () => {
      const wantUnlisted = metaVisibility ? metaVisibility.value === "unlisted" : currentUnlisted;
      saveArticle({ publishState: false, unlistedState: wantUnlisted });
    });
  }
  if (publishBtn) {
    publishBtn.addEventListener("click", () => saveArticle({ publishState: true, unlistedState: false }));
  }
  if (unpublishBtn) {
    unpublishBtn.addEventListener("click", () => saveArticle({ publishState: false, unlistedState: false }));
  }

  // Delete modal
  if (deleteEssayBtn && deleteConfirmModal) {
    deleteEssayBtn.addEventListener("click", () => {
      if (!currentArticleId) return;
      if (deleteConfirmMessage) {
        deleteConfirmMessage.textContent = `Permanently delete "${stripHtml(metaTitle.value)}" (${metaSlug.value}) from Supabase?`;
      }
      openAeroModal(deleteConfirmModal);
    });
  }

  if (cancelDeleteBtn && deleteConfirmModal) {
    cancelDeleteBtn.addEventListener("click", () => {
      closeAeroModal(deleteConfirmModal);
    });
  }

  if (confirmDeleteBtn && deleteConfirmModal) {
    confirmDeleteBtn.addEventListener("click", async () => {
      if (!sb || !currentArticleId) return;
      confirmDeleteBtn.disabled = true;
      try {
        const deletedId = currentArticleId;
        const { error } = await sb.from("articles").delete().eq("id", deletedId);
        if (error) throw error;
        lockedArticleIds.delete(deletedId);
        allArticles = allArticles.filter((a) => a.id !== deletedId);
        closeAeroModal(deleteConfirmModal);
        showToast("Essay deleted");
        startNewEssay({ force: true });
      } catch (err) {
        showToast("Delete failed: " + err.message, true);
      } finally {
        confirmDeleteBtn.disabled = false;
      }
    });
  }

  // --- ARTICLE EXPORT STUDIO (IG STORY / FEED / SQUARE) ---
  const openExportStudioBtn = document.getElementById("openExportStudioBtn");
  const articleExportModal = document.getElementById("articleExportModal");
  const closeArticleExportBtn = document.getElementById("closeArticleExportBtn");
  const articleExportSubtitle = document.getElementById("articleExportSubtitle");
  const articleExportStage = document.getElementById("articleExportStage");
  const articleExportCanvas = document.getElementById("articleExportCanvas");
  const aeSafeZoneOverlay = document.getElementById("aeSafeZoneOverlay");
  const aePoetryHeroGroup = document.getElementById("aePoetryHeroGroup");
  const aeFormatDimHint = document.getElementById("aeFormatDimHint");
  const aeResolutionReadout = document.getElementById("aeResolutionReadout");
  const aeStatusText = document.getElementById("aeStatusText");
  const aeExcerptInput = document.getElementById("aeExcerptInput");
  const aeUseHeroTint = document.getElementById("aeUseHeroTint");
  const aeShowSafeZone = document.getElementById("aeShowSafeZone");
  const aeShowMeta = document.getElementById("aeShowMeta");
  const aeShowRating = document.getElementById("aeShowRating");
  const aeCustomKicker = document.getElementById("aeCustomKicker");
  const aeCustomCta = document.getElementById("aeCustomCta");

  let articleExportLoaderPromise = null;
  let articleExportViewer = null;
  let aeRenderTimer = null;
  let aeRenderSeq = 0;
  let aeCachedExcerpts = { subtitle: "", quote1: "", opening: "" };

  const aeState = {
    format: "story",
    theme: "editorial",
    layout: "essay",
    excerptSource: "subtitle",
    photoFocal: "center",
    poetryHeroStyle: "split"
  };

  function ensureArticleExportScript() {
    if (window.SosaArticleExport) return Promise.resolve(window.SosaArticleExport);
    if (articleExportLoaderPromise) return articleExportLoaderPromise;
    articleExportLoaderPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "assets/js/article-export.js?v=20270102b";
      s.async = true;
      s.onload = () => resolve(window.SosaArticleExport);
      s.onerror = () => {
        articleExportLoaderPromise = null;
        reject(new Error("Could not load article-export.js"));
      };
      document.head.appendChild(s);
    });
    return articleExportLoaderPromise;
  }

  function getActiveArticleForExport() {
    const postType = metaPostType ? metaPostType.value : "standard";
    const isStudy = postType === "sosa-study";
    const studyKey = isStudy ? getCurrentStudyKey() : "";
    const spin = isStudy
      ? (activeStudySpinKey === studyKey ? activeStudySpinData : (studyKey ? studySpinCache.get(studyKey) : null))
      : null;
    const rawHero = metaHeroUrl ? metaHeroUrl.value.trim() : "";
    const spinCover = spin?.cover_url ? normalizeStudyTintCoverUrl(spin.cover_url) : "";
    const resolvedHero = isStudy
      ? (rawHero || (spinCover && !spinCover.includes("placeholder") ? spinCover : ""))
      : rawHero;
    const rawRating = metaReviewRating ? metaReviewRating.value : "";
    const resolvedRating = rawRating !== "" && rawRating !== null && rawRating !== undefined
      ? rawRating
      : (spin?.rating !== null && spin?.rating !== undefined ? String(spin.rating) : "");

    return {
      title: metaTitle ? metaTitle.value : "",
      title_subtitle: metaTitleSubtitle ? metaTitleSubtitle.value.trim() : "",
      slug: metaSlug ? metaSlug.value : "",
      post_type: postType,
      subtitle: metaSubtitle ? metaSubtitle.value : "",
      study_artist: (metaStudyArtist ? metaStudyArtist.value.trim() : "") || (spin?.artist || ""),
      study_album: (metaStudyAlbum ? metaStudyAlbum.value.trim() : "") || (spin?.title || ""),
      study_year: (metaStudyYear ? metaStudyYear.value.trim() : "") || (spin?.year ? String(spin.year) : ""),
      categories: Array.isArray(currentCategories) ? [...currentCategories] : [],
      authors: Array.isArray(currentAuthors) ? [...currentAuthors] : [{ name: "Sosa" }],
      read_time: metaReadTime ? metaReadTime.value : "",
      published_at: metaPublishedAt ? metaPublishedAt.value : "",
      review_rating: resolvedRating,
      hero_image: resolvedHero,
      hero_caption: metaHeroCaption ? metaHeroCaption.value.trim() : "",
      hero_tint_enabled: Boolean(metaHeroTintEnabled && metaHeroTintEnabled.checked),
      hero_tint_color: metaHeroTintColor ? metaHeroTintColor.value : "#10b981",
      body_html: bodyHtmlEditor ? bodyHtmlEditor.value : ""
    };
  }

  function syncExportStudioControlsUI() {
    if (!articleExportModal) return;
    articleExportModal.querySelectorAll("[data-ae-format]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-format") === aeState.format);
    });
    articleExportModal.querySelectorAll("[data-ae-theme]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-theme") === aeState.theme);
    });
    articleExportModal.querySelectorAll("[data-ae-layout]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-layout") === aeState.layout);
    });
    articleExportModal.querySelectorAll("[data-ae-poetry-hero]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-poetry-hero") === aeState.poetryHeroStyle);
    });
    if (aePoetryHeroGroup) {
      aePoetryHeroGroup.style.display = aeState.layout === "poetry" ? "" : "none";
    }
    articleExportModal.querySelectorAll("[data-ae-excerpt-src]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-excerpt-src") === aeState.excerptSource);
    });
    articleExportModal.querySelectorAll("[data-ae-focal]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-ae-focal") === aeState.photoFocal);
    });

    const dims = aeState.format === "square"
      ? "1080 × 1080"
      : aeState.format === "post"
        ? "1080 × 1350"
        : "1080 × 1920";
    if (aeFormatDimHint) aeFormatDimHint.textContent = `${dims} px`;
    if (aeResolutionReadout) aeResolutionReadout.textContent = `${dims} PNG`;

    if (aeSafeZoneOverlay) {
      const showGuide = aeState.format === "story" && Boolean(aeShowSafeZone && aeShowSafeZone.checked);
      aeSafeZoneOverlay.classList.toggle("is-hidden", !showGuide);
    }
  }

  async function renderArticleExportPreview() {
    if (!articleExportCanvas || !window.SosaArticleExport) return;
    const seq = ++aeRenderSeq;
    const article = getActiveArticleForExport();
    if (aeStatusText) aeStatusText.textContent = "Rendering Canvas 2D preview…";
    try {
      await window.SosaArticleExport.renderArticleCard(articleExportCanvas, article, {
        format: aeState.format,
        theme: aeState.theme,
        layout: aeState.layout,
        excerpt: aeExcerptInput ? aeExcerptInput.value : "",
        useHeroTint: Boolean(aeUseHeroTint && aeUseHeroTint.checked),
        showMeta: Boolean(aeShowMeta && aeShowMeta.checked),
        showRating: Boolean(aeShowRating && aeShowRating.checked),
        customKicker: aeCustomKicker ? aeCustomKicker.value : "",
        customCta: aeCustomCta ? aeCustomCta.value : "",
        photoFocal: aeState.photoFocal,
        poetryHeroStyle: aeState.poetryHeroStyle
      });
      if (seq !== aeRenderSeq) return;
      if (articleExportViewer) articleExportViewer.refresh();
      if (aeStatusText) aeStatusText.textContent = "Rendered client-side via Canvas 2D · Zero server upload";
    } catch (err) {
      console.error("Article Export Studio render failed:", err);
      if (aeStatusText) aeStatusText.textContent = "Render error — check image URL or try again";
    }
  }

  function scheduleArticleExportRender(delayMs = 90) {
    if (aeRenderTimer) clearTimeout(aeRenderTimer);
    aeRenderTimer = setTimeout(() => {
      aeRenderTimer = null;
      renderArticleExportPreview();
    }, delayMs);
  }

  async function openArticleExportStudio() {
    if (!articleExportModal) return;
    try {
      const [exporter] = await Promise.all([
        ensureArticleExportScript(),
        metaPostType?.value === "sosa-study"
          ? resolveTintSourceForDraft({ fetchIfNeeded: true }).catch(() => null)
          : Promise.resolve(null)
      ]);
      const article = getActiveArticleForExport();
      const typeLabel = article.post_type === "poetry"
        ? "Poetry piece"
        : article.post_type === "sosa-study"
          ? "A Sosa Study"
          : "Standard essay";
      if (articleExportSubtitle) {
        articleExportSubtitle.textContent = `${article.slug || "unsaved-essay"} · ${typeLabel}`;
      }

      // Smart defaults from active article (Tesler's Law)
      if (article.post_type === "poetry") {
        aeState.layout = "poetry";
        aeState.theme = "chapbook";
      } else if (article.post_type === "sosa-study") {
        aeState.layout = "study";
        aeState.theme = "obsidian";
      } else {
        aeState.layout = "essay";
        aeState.theme = "editorial";
      }

      aeCachedExcerpts = exporter.extractExcerpts(article);
      if (article.post_type === "poetry" && aeCachedExcerpts.opening) {
        aeState.excerptSource = "opening";
        if (aeExcerptInput) aeExcerptInput.value = aeCachedExcerpts.opening;
      } else if (aeCachedExcerpts.subtitle) {
        aeState.excerptSource = "subtitle";
        if (aeExcerptInput) aeExcerptInput.value = aeCachedExcerpts.subtitle;
      } else if (aeCachedExcerpts.quote1) {
        aeState.excerptSource = "quote1";
        if (aeExcerptInput) aeExcerptInput.value = aeCachedExcerpts.quote1;
      } else if (aeCachedExcerpts.opening) {
        aeState.excerptSource = "opening";
        if (aeExcerptInput) aeExcerptInput.value = aeCachedExcerpts.opening;
      } else {
        aeState.excerptSource = "none";
        if (aeExcerptInput) aeExcerptInput.value = "";
      }

      if (aeUseHeroTint) {
        aeUseHeroTint.checked = Boolean(article.hero_tint_enabled);
      }

      syncExportStudioControlsUI();
      openAeroModal(articleExportModal);

      if (!articleExportViewer && window.SosaExportStudioUI) {
        articleExportViewer = window.SosaExportStudioUI.attachViewer({
          stageEl: articleExportStage,
          canvasEl: articleExportCanvas,
          zoomOutBtn: document.getElementById("aeZoomOutBtn"),
          zoomInBtn: document.getElementById("aeZoomInBtn"),
          zoomFitBtn: document.getElementById("aeZoomFitBtn"),
          zoom100Btn: document.getElementById("aeZoom100Btn"),
          zoomReadoutEl: document.getElementById("aeZoomReadout"),
          openTabBtn: document.getElementById("aeOpenTabBtn"),
          copyBtn: document.getElementById("aeCopyBtn"),
          downloadBtn: document.getElementById("aeDownloadBtn"),
          getFilename: () => {
            const slug = (metaSlug && metaSlug.value.trim()) || "sosaspeaks-article";
            return `sosaspeaks-${slug}-${aeState.format}.png`;
          }
        });
      }

      await renderArticleExportPreview();
      if (articleExportViewer) articleExportViewer.setFit();
    } catch (err) {
      showToast("Could not open Export Studio: " + err.message, true);
    }
  }

  function closeArticleExportStudio() {
    if (!articleExportModal) return;
    closeAeroModal(articleExportModal);
    if (articleExportViewer) articleExportViewer.cleanup();
  }

  if (openExportStudioBtn) {
    openExportStudioBtn.addEventListener("click", openArticleExportStudio);
  }
  if (closeArticleExportBtn) {
    closeArticleExportBtn.addEventListener("click", closeArticleExportStudio);
  }
  if (articleExportModal) {
    articleExportModal.addEventListener("click", (e) => {
      if (e.target === articleExportModal) closeArticleExportStudio();
    });

    articleExportModal.querySelectorAll("[data-ae-format]").forEach((btn) => {
      btn.addEventListener("click", () => {
        aeState.format = btn.getAttribute("data-ae-format") || "story";
        syncExportStudioControlsUI();
        renderArticleExportPreview().then(() => {
          if (articleExportViewer) articleExportViewer.setFit();
        });
      });
    });

    articleExportModal.querySelectorAll("[data-ae-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        aeState.theme = btn.getAttribute("data-ae-theme") || "editorial";
        syncExportStudioControlsUI();
        renderArticleExportPreview();
      });
    });

    articleExportModal.querySelectorAll("[data-ae-layout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        aeState.layout = btn.getAttribute("data-ae-layout") || "essay";
        syncExportStudioControlsUI();
        renderArticleExportPreview();
      });
    });

    articleExportModal.querySelectorAll("[data-ae-poetry-hero]").forEach((btn) => {
      btn.addEventListener("click", () => {
        aeState.poetryHeroStyle = btn.getAttribute("data-ae-poetry-hero") || "split";
        syncExportStudioControlsUI();
        renderArticleExportPreview();
      });
    });

    articleExportModal.querySelectorAll("[data-ae-focal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        aeState.photoFocal = btn.getAttribute("data-ae-focal") || "center";
        syncExportStudioControlsUI();
        renderArticleExportPreview();
      });
    });

    articleExportModal.querySelectorAll("[data-ae-excerpt-src]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.getAttribute("data-ae-excerpt-src") || "none";
        aeState.excerptSource = src;
        if (aeExcerptInput) {
          if (src === "none") aeExcerptInput.value = "";
          else aeExcerptInput.value = aeCachedExcerpts[src] || "";
        }
        syncExportStudioControlsUI();
        renderArticleExportPreview();
      });
    });

    [aeExcerptInput, aeCustomKicker, aeCustomCta].forEach((el) => {
      if (el) el.addEventListener("input", () => scheduleArticleExportRender(90));
    });

    [aeUseHeroTint, aeShowMeta, aeShowRating].forEach((el) => {
      if (el) el.addEventListener("change", () => renderArticleExportPreview());
    });

    if (aeShowSafeZone) {
      aeShowSafeZone.addEventListener("change", () => syncExportStudioControlsUI());
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && articleExportModal.style.display !== "none") {
        closeArticleExportStudio();
      }
    });
  }

  // =========================================================================
  // READER COMMENTS & REACTIONS MODERATION INBOX
  // =========================================================================
  const openCommentsInboxBtn = document.getElementById("openCommentsInboxBtn");
  const studioCommentsPendingBadge = document.getElementById("studioCommentsPendingBadge");
  const commentsInboxModal = document.getElementById("commentsInboxModal");
  const closeCommentsInboxBtn = document.getElementById("closeCommentsInboxBtn");
  const doneCommentsInboxBtn = document.getElementById("doneCommentsInboxBtn");
  const refreshCommentsInboxBtn = document.getElementById("refreshCommentsInboxBtn");
  const commentsInboxArticleFilter = document.getElementById("commentsInboxArticleFilter");
  const commentsInboxList = document.getElementById("commentsInboxList");
  const commentsInboxFooterHint = document.getElementById("commentsInboxFooterHint");
  const inboxCountPending = document.getElementById("inboxCountPending");
  const inboxCountApproved = document.getElementById("inboxCountApproved");
  const inboxCountReactions = document.getElementById("inboxCountReactions");

  const inboxState = {
    tab: "pending",
    slugFilter: "all",
    comments: [],
    signedReactions: [],
    loading: false,
    missingTables: false
  };

  function getInboxArticleTitle(slug) {
    const clean = String(slug || "").trim();
    const match = (allArticles || []).find((a) => a && a.slug === clean);
    if (match && match.title) {
      return String(match.title).replace(/<[^>]+>/g, "").trim();
    }
    return clean || "Untitled";
  }

  function syncPendingBadge(count) {
    if (!studioCommentsPendingBadge) return;
    const n = Number(count) || 0;
    studioCommentsPendingBadge.textContent = String(n);
    studioCommentsPendingBadge.style.display = n > 0 ? "inline-flex" : "none";
  }

  async function refreshStudioCommentsPendingBadge() {
    if (!sb || !isAdmin) return;
    try {
      const { count, error } = await sb
        .from("article_comments")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      if (!error && typeof count === "number") {
        syncPendingBadge(count);
      }
    } catch (_) {}
  }

  async function fetchInboxData() {
    if (!sb || !isAdmin) return;
    inboxState.loading = true;
    inboxState.missingTables = false;
    renderCommentsInbox();
    try {
      const [cmRes, rxRes] = await Promise.all([
        sb
          .from("article_comments")
          .select("id, article_slug, parent_id, author_name, author_url, comment_text, is_author, status, created_at")
          .order("created_at", { ascending: false })
          .limit(300),
        sb
          .from("article_reactions")
          .select("id, article_slug, reaction_key, signer_name, created_at, updated_at")
          .not("signer_name", "is", null)
          .order("updated_at", { ascending: false })
          .limit(300)
      ]);
      const isMissing = (err) =>
        Boolean(err && /article_comments|article_reactions|does not exist|schema cache/i.test(String(err.message || "")));
      if (isMissing(cmRes.error) && isMissing(rxRes.error)) {
        inboxState.missingTables = true;
        inboxState.comments = [];
        inboxState.signedReactions = [];
      } else {
        inboxState.comments = !cmRes.error && Array.isArray(cmRes.data) ? cmRes.data : [];
        inboxState.signedReactions = !rxRes.error && Array.isArray(rxRes.data) ? rxRes.data : [];
        const pendingCnt = inboxState.comments.filter((c) => c.status === "pending").length;
        syncPendingBadge(pendingCnt);
      }
    } catch (err) {
      showToast("Failed to load Comments Inbox: " + err.message, true);
    } finally {
      inboxState.loading = false;
      syncInboxArticleDropdown();
      renderCommentsInbox();
    }
  }

  function syncInboxArticleDropdown() {
    if (!commentsInboxArticleFilter) return;
    const slugSet = new Set();
    inboxState.comments.forEach((c) => { if (c.article_slug) slugSet.add(c.article_slug); });
    inboxState.signedReactions.forEach((r) => { if (r.article_slug) slugSet.add(r.article_slug); });
    const sorted = Array.from(slugSet).sort((a, b) => getInboxArticleTitle(a).localeCompare(getInboxArticleTitle(b)));
    if (inboxState.slugFilter !== "all" && !slugSet.has(inboxState.slugFilter)) {
      inboxState.slugFilter = "all";
    }
    commentsInboxArticleFilter.innerHTML = [
      `<option value="all"${inboxState.slugFilter === "all" ? " selected" : ""}>All Articles</option>`,
      ...sorted.map((s) => `<option value="${escapeHtml(s)}"${inboxState.slugFilter === s ? " selected" : ""}>${escapeHtml(getInboxArticleTitle(s))}</option>`)
    ].join("");
  }

  function renderCommentsInbox() {
    if (!commentsInboxList) return;
    const Eng = window.SosaArticleEngagement;
    const matchSlug = (row) => inboxState.slugFilter === "all" || row.article_slug === inboxState.slugFilter;

    const pendingRows = inboxState.comments.filter((c) => c.status === "pending" && matchSlug(c));
    const approvedRows = inboxState.comments.filter((c) => c.status === "approved" && c.parent_id == null && matchSlug(c));
    const repliesByParent = new Map();
    inboxState.comments.forEach((c) => {
      if (c.parent_id != null) {
        const k = String(c.parent_id);
        if (!repliesByParent.has(k)) repliesByParent.set(k, []);
        repliesByParent.get(k).push(c);
      }
    });
    const signedRows = inboxState.signedReactions.filter((r) => r.signer_name && matchSlug(r));

    if (inboxCountPending) inboxCountPending.textContent = String(inboxState.comments.filter((c) => c.status === "pending").length);
    if (inboxCountApproved) inboxCountApproved.textContent = String(inboxState.comments.filter((c) => c.status === "approved" && c.parent_id == null).length);
    if (inboxCountReactions) inboxCountReactions.textContent = String(inboxState.signedReactions.length);

    if (commentsInboxModal) {
      commentsInboxModal.querySelectorAll("[data-inbox-tab]").forEach((btn) => {
        const active = btn.getAttribute("data-inbox-tab") === inboxState.tab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    if (inboxState.loading) {
      commentsInboxList.innerHTML = `<div class="studio-inbox-empty">Loading reader comments &amp; reactions…</div>`;
      return;
    }

    if (inboxState.missingTables) {
      commentsInboxList.innerHTML = `<div class="studio-inbox-empty">Run <code>sql/037_article_comments_and_reactions.sql</code> in the Supabase SQL Editor to enable Article Comments &amp; Pixel Reactions.</div>`;
      return;
    }

    if (inboxState.tab === "reactions") {
      if (!signedRows.length) {
        commentsInboxList.innerHTML = `<div class="studio-inbox-empty">No signed kudos reactions yet.</div>`;
        return;
      }
      commentsInboxList.innerHTML = `
        <div class="studio-inbox-sig-grid">
          ${signedRows.map((r) => {
            const emote = Eng ? Eng.renderPixelEmoteSvg(r.reaction_key, 15) : "";
            const meta = Eng ? Eng.getReactionMeta(r.reaction_key) : null;
            const dateStr = Eng ? Eng.formatEngagementDate(r.updated_at || r.created_at) : "";
            return `
              <div class="studio-inbox-sig-card">
                <div class="studio-inbox-sig-left">
                  ${emote}
                  <strong>${escapeHtml(r.signer_name)}</strong>
                  <span class="studio-inbox-sig-lbl">${escapeHtml(meta ? meta.label : r.reaction_key)}</span>
                  <a href="/article?slug=${encodeURIComponent(r.article_slug)}" target="_blank" rel="noopener" class="studio-inbox-art-pill">${escapeHtml(getInboxArticleTitle(r.article_slug))}</a>
                  ${dateStr ? `<span class="studio-inbox-date">${escapeHtml(dateStr)}</span>` : ""}
                </div>
                <div class="studio-inbox-sig-btns">
                  <button type="button" class="mini-aero-btn" data-inbox-clear-sig="${escapeHtml(r.id)}" title="Keep reaction as anonymous guest, remove name">Clear Name</button>
                  <button type="button" class="mini-aero-btn is-danger" data-inbox-del-rx="${escapeHtml(r.id)}" title="Delete reaction row entirely">×</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const targetRows = inboxState.tab === "pending" ? pendingRows : approvedRows;
      if (!targetRows.length) {
        commentsInboxList.innerHTML = `<div class="studio-inbox-empty">${inboxState.tab === "pending" ? "All caught up — zero pending comments." : "No approved comments match this filter yet."}</div>`;
        return;
      }
      commentsInboxList.innerHTML = targetRows.map((cm) => {
        const dateStr = Eng ? Eng.formatEngagementDate(cm.created_at) : "";
        const safeUrl = cm.author_url && Eng ? Eng.sanitizeAuthorUrl(cm.author_url) : null;
        const urlHtml = safeUrl
          ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener nofollow ugc" class="studio-inbox-url">↗ ${escapeHtml(Eng.formatDisplayUrl(safeUrl))}</a>`
          : "";
        const isPending = cm.status === "pending";
        const reps = repliesByParent.get(String(cm.id)) || [];
        const repsHtml = reps.length
          ? `<div class="studio-inbox-replies">${reps.map((rp) => `
              <div class="studio-inbox-reply-row">
                <div>
                  <strong>${escapeHtml(rp.author_name)}</strong>
                  ${rp.is_author ? `<span class="studio-inbox-author-tag">AUTHOR</span>` : ""}
                  <span>${escapeHtml(rp.comment_text)}</span>
                </div>
                <button type="button" class="mini-aero-btn is-danger" data-inbox-del-cm="${escapeHtml(rp.id)}" title="Delete reply">×</button>
              </div>
            `).join("")}</div>`
          : "";

        return `
          <div class="studio-inbox-card${isPending ? " is-pending" : ""}" data-inbox-cm-id="${escapeHtml(cm.id)}">
            <div class="studio-inbox-card-top">
              <div class="studio-inbox-who">
                <strong>${escapeHtml(cm.author_name)}</strong>
                ${cm.is_author ? `<span class="studio-inbox-author-tag">AUTHOR</span>` : ""}
                ${urlHtml}
                <span class="studio-inbox-date">${escapeHtml(dateStr)}</span>
                <a href="/article?slug=${encodeURIComponent(cm.article_slug)}" target="_blank" rel="noopener" class="studio-inbox-art-pill">${escapeHtml(getInboxArticleTitle(cm.article_slug))}</a>
              </div>
              <span class="studio-inbox-status-tag ${isPending ? "is-pending" : "is-approved"}">${isPending ? "PENDING" : "APPROVED"}</span>
            </div>
            <div class="studio-inbox-text">${escapeHtml(cm.comment_text).replace(/\r?\n/g, "<br>")}</div>
            ${repsHtml}
            <div class="studio-inbox-actions">
              <input type="text" class="studio-input studio-inbox-reply-input" data-inbox-reply-input="${escapeHtml(cm.id)}" placeholder="Optional author reply as Sosa…">
              <div class="studio-inbox-action-btns">
                ${isPending ? `<button type="button" class="aero-command-btn is-primary" data-inbox-approve-reply="${escapeHtml(cm.id)}">✓ Approve &amp; Reply</button>` : `<button type="button" class="aero-command-btn is-primary" data-inbox-reply-only="${escapeHtml(cm.id)}">Reply as Sosa</button>`}
                ${isPending ? `<button type="button" class="aero-command-btn" data-inbox-approve="${escapeHtml(cm.id)}">✓ Approve</button>` : ""}
                <button type="button" class="aero-command-btn is-danger" data-inbox-del-cm="${escapeHtml(cm.id)}">✕ Delete</button>
              </div>
            </div>
          </div>
        `;
      }).join("");
    }

    // Wire actions inside inbox list
    commentsInboxList.querySelectorAll("[data-inbox-approve]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-approve"));
        if (!id) return;
        const { error } = await sb.from("article_comments").update({ status: "approved" }).eq("id", id);
        if (error) showToast("Approve failed: " + error.message, true);
        else { showToast("Comment approved!"); fetchInboxData(); }
      });
    });

    commentsInboxList.querySelectorAll("[data-inbox-approve-reply]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-approve-reply"));
        const cm = inboxState.comments.find((c) => Number(c.id) === id);
        if (!id || !cm) return;
        const replyText = String(commentsInboxList.querySelector(`[data-inbox-reply-input="${id}"]`)?.value || "").trim();
        const { error: appErr } = await sb.from("article_comments").update({ status: "approved" }).eq("id", id);
        if (appErr) { showToast("Approve failed: " + appErr.message, true); return; }
        if (replyText) {
          const { error: repErr } = await sb.from("article_comments").insert({
            article_slug: cm.article_slug,
            parent_id: id,
            author_name: "Sosa",
            author_url: null,
            comment_text: replyText.slice(0, 2000),
            is_author: true,
            status: "approved"
          });
          if (repErr) { showToast("Approved, but reply failed: " + repErr.message, true); fetchInboxData(); return; }
          showToast("Comment approved & reply posted!");
        } else {
          showToast("Comment approved!");
        }
        fetchInboxData();
      });
    });

    commentsInboxList.querySelectorAll("[data-inbox-reply-only]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-reply-only"));
        const cm = inboxState.comments.find((c) => Number(c.id) === id);
        const replyText = String(commentsInboxList.querySelector(`[data-inbox-reply-input="${id}"]`)?.value || "").trim();
        if (!id || !cm || !replyText) {
          showToast("Type a reply first", true);
          return;
        }
        const { error } = await sb.from("article_comments").insert({
          article_slug: cm.article_slug,
          parent_id: id,
          author_name: "Sosa",
          author_url: null,
          comment_text: replyText.slice(0, 2000),
          is_author: true,
          status: "approved"
        });
        if (error) showToast("Reply failed: " + error.message, true);
        else { showToast("Author reply posted!"); fetchInboxData(); }
      });
    });

    commentsInboxList.querySelectorAll("[data-inbox-del-cm]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-del-cm"));
        if (!id) return;
        const { error } = await sb.from("article_comments").delete().eq("id", id);
        if (error) showToast("Delete failed: " + error.message, true);
        else { showToast("Comment deleted"); fetchInboxData(); }
      });
    });

    commentsInboxList.querySelectorAll("[data-inbox-clear-sig]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-clear-sig"));
        if (!id) return;
        const { error } = await sb.from("article_reactions").update({ signer_name: null }).eq("id", id);
        if (error) showToast("Could not clear signature: " + error.message, true);
        else { showToast("Signature cleared (reaction kept as guest)"); fetchInboxData(); }
      });
    });

    commentsInboxList.querySelectorAll("[data-inbox-del-rx]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.getAttribute("data-inbox-del-rx"));
        if (!id) return;
        const { error } = await sb.from("article_reactions").delete().eq("id", id);
        if (error) showToast("Could not delete reaction: " + error.message, true);
        else { showToast("Reaction deleted"); fetchInboxData(); }
      });
    });

    if (commentsInboxFooterHint) {
      commentsInboxFooterHint.textContent =
        inboxState.tab === "reactions"
          ? `${signedRows.length} signed reaction${signedRows.length === 1 ? "" : "s"} shown`
          : `${pendingRows.length} pending · ${approvedRows.length} approved top-level`;
    }
  }

  function openCommentsInboxModal() {
    if (!commentsInboxModal || !isAdmin) return;
    openAeroModal(commentsInboxModal);
    fetchInboxData();
  }

  function closeCommentsInboxModal() {
    if (!commentsInboxModal) return;
    closeAeroModal(commentsInboxModal);
  }

  if (openCommentsInboxBtn) {
    openCommentsInboxBtn.addEventListener("click", openCommentsInboxModal);
  }
  if (closeCommentsInboxBtn) closeCommentsInboxBtn.addEventListener("click", closeCommentsInboxModal);
  if (doneCommentsInboxBtn) doneCommentsInboxBtn.addEventListener("click", closeCommentsInboxModal);
  if (refreshCommentsInboxBtn) refreshCommentsInboxBtn.addEventListener("click", fetchInboxData);
  if (commentsInboxArticleFilter) {
    commentsInboxArticleFilter.addEventListener("change", () => {
      inboxState.slugFilter = commentsInboxArticleFilter.value || "all";
      renderCommentsInbox();
    });
  }
  if (commentsInboxModal) {
    commentsInboxModal.addEventListener("click", (e) => {
      if (e.target === commentsInboxModal) closeCommentsInboxModal();
    });
    commentsInboxModal.querySelectorAll("[data-inbox-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        inboxState.tab = btn.getAttribute("data-inbox-tab") || "pending";
        renderCommentsInbox();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && commentsInboxModal.style.display !== "none") {
        closeCommentsInboxModal();
      }
    });
  }

  // --- BOOT AUTH ---
  if (!sb) {
    showToast("Supabase SDK failed to load", true);
    return;
  }

  startNewEssay({ force: true });

  try {
    const { data: { session } } = await sb.auth.getSession();
    updateAuthUI(session);
  } catch (e) {
    updateAuthUI(null);
  }

  sb.auth.onAuthStateChange((_event, session) => {
    updateAuthUI(session);
  });
});
