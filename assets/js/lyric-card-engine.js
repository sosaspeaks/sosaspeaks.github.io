/**
 * ============================================================
 * SosaSpins Lyric Card Engine v2 (Direction 1 + Smoked Aero)
 * Pure helpers + DOM Renderer + Adaptive Cover Palette + 3x PNG/Clipboard Export
 * Dual browser global (window.SosaLyricEngine) and Node CommonJS module.
 * ============================================================
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SosaLyricEngine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FALLBACK_COVER = "assets/images/spins/placeholder.png";
  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";

  const CURATED_THEMES = [
    { id: "cover-blur", label: "Cover Blur", shortLabel: "Blur", swatchClass: "sw-cover-blur", supportsSpotlight: true },
    { id: "smoked-aero", label: "Smoked Aero", shortLabel: "Smoked", swatchClass: "sw-smoked-aero", supportsSpotlight: true },
    { id: "aero-glass", label: "Aero Glass", shortLabel: "Aero", swatchClass: "sw-aero-glass", supportsSpotlight: true },
    { id: "jewel-case", label: "Jewel Case", shortLabel: "Jewel", swatchClass: "sw-jewel-case", supportsSpotlight: true },
    { id: "editorial-paper", label: "Editorial", shortLabel: "Editorial", swatchClass: "sw-editorial", supportsSpotlight: true },
    { id: "cassette-jcard", label: "Tape J-Card", shortLabel: "J-Card", swatchClass: "sw-jcard", supportsSpotlight: true },
    { id: "midnight-vinyl", label: "Vinyl LP", shortLabel: "Vinyl", swatchClass: "sw-vinyl", supportsSpotlight: true },
    { id: "swatch-poster", label: "Colorblock", shortLabel: "Swatch", swatchClass: "sw-poster", supportsSpotlight: true },
    { id: "terminal-mono", label: "Terminal", shortLabel: "Mono", swatchClass: "sw-terminal", supportsSpotlight: true }
  ];

  const CURATED_THEME_IDS = new Set(CURATED_THEMES.map((t) => t.id));

  const LEGACY_THEME_MAP = {
    "dreamcore-sky": "aero-glass",
    "prism-mesh": "cover-blur",
    "oscilloscope": "terminal-mono",
    "kinetic-grid": "swatch-poster",
    "refraction": "cover-blur"
  };

  const THEME_LABEL_MAP = CURATED_THEMES.reduce((acc, t) => {
    acc[t.id] = t.label;
    return acc;
  }, {});

  const FONT_CHOICES = [
    {
      id: "jakarta",
      label: "Jakarta Bold",
      shortLabel: "Jakarta",
      family: "'Plus Jakarta Sans', 'Noto Sans SC', 'Noto Sans TC', sans-serif",
      weight: 800,
      style: "normal",
      tracking: "-0.028em"
    },
    {
      id: "newsreader",
      label: "Newsreader",
      shortLabel: "Newsreader",
      family: "'Newsreader', Georgia, serif",
      weight: 500,
      style: "normal",
      tracking: "-0.015em"
    },
    {
      id: "fraunces",
      label: "Fraunces",
      shortLabel: "Fraunces",
      family: "'Fraunces', Georgia, serif",
      weight: 500,
      style: "italic",
      tracking: "-0.02em"
    },
    {
      id: "space-grotesk",
      label: "Space Grotesk",
      shortLabel: "Grotesk",
      family: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif",
      weight: 700,
      style: "normal",
      tracking: "-0.03em"
    },
    {
      id: "baskervville",
      label: "Baskervville",
      shortLabel: "Baskervville",
      family: "'Baskervville', Georgia, serif",
      weight: 400,
      style: "italic",
      tracking: "-0.005em"
    },
    {
      id: "plex-mono",
      label: "Plex Mono",
      shortLabel: "Mono",
      family: "'IBM Plex Mono', 'Noto Sans Mono', monospace",
      weight: 600,
      style: "normal",
      tracking: "-0.025em"
    }
  ];

  const FONT_MAP = FONT_CHOICES.reduce((acc, f) => {
    acc[f.id] = f;
    return acc;
  }, {});

  const COLOR_SCHEMES = [
    { id: "cover", label: "Cover (Auto)" },
    { id: "emerald", label: "Emerald" },
    { id: "cobalt", label: "Cobalt" },
    { id: "amber", label: "Amber" },
    { id: "rose", label: "Rose" },
    { id: "mono", label: "Mono" }
  ];

  const DEFAULT_OPTIONS = {
    lyrics: 112,
    lineHeight: 116, // percentage -> 1.16
    cover: 100,
    header: 100,
    padding: 100,
    icon: 100,
    shadow: 100,
    font: "jakarta",
    scheme: "cover",
    spotlightEnabled: false,
    spotlightDimmedLines: [],
    showAlbumYear: true,
    showGenres: true,
    genresMeta: ""
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeFilenameSlug(str) {
    return (
      String(str || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "track"
    );
  }

  function normalizeCoverUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return FALLBACK_COVER;
    if (typeof window !== "undefined" && window.SosaShared && typeof window.SosaShared.normalizeLegacyStorageUrl === "function") {
      return window.SosaShared.normalizeLegacyStorageUrl(raw) || FALLBACK_COVER;
    }
    const prefix = "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
    if (raw.startsWith(prefix)) {
      const rest = raw.slice(prefix.length);
      if (rest.startsWith("covers/") || rest.startsWith("artists/")) {
        return `${R2_PUBLIC_BASE}/${rest}`;
      }
    }
    return raw;
  }

  function resolveRenderTheme(rawTheme) {
    const key = String(rawTheme || "cover-blur").trim();
    if (CURATED_THEME_IDS.has(key)) return key;
    if (LEGACY_THEME_MAP[key]) return LEGACY_THEME_MAP[key];
    return "cover-blur";
  }

  function getThemeLabel(rawTheme) {
    const resolved = resolveRenderTheme(rawTheme);
    return THEME_LABEL_MAP[resolved] || "Cover Blur";
  }

  function getDefaultFontForTheme(themeId) {
    const t = resolveRenderTheme(themeId);
    if (t === "editorial-paper") return "newsreader";
    if (t === "terminal-mono") return "plex-mono";
    return "jakarta";
  }

  function clampInt(val, def, min, max) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
  }

  function normalizeDimmedLines(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const item of raw) {
      const idx = Number(item);
      if (Number.isInteger(idx) && idx >= 0 && !seen.has(idx)) {
        seen.add(idx);
        out.push(idx);
      }
    }
    return out.sort((a, b) => a - b);
  }

  function normalizeCardOptions(cardOrSizes, fallbackTheme) {
    const isCardObj =
      cardOrSizes &&
      typeof cardOrSizes === "object" &&
      ("element_sizes" in cardOrSizes || "card_theme" in cardOrSizes || "lyrics" in cardOrSizes);
    const raw = isCardObj
      ? (cardOrSizes.element_sizes && typeof cardOrSizes.element_sizes === "object"
          ? cardOrSizes.element_sizes
          : {})
      : (cardOrSizes && typeof cardOrSizes === "object" ? cardOrSizes : {});
    const theme = resolveRenderTheme((isCardObj ? cardOrSizes.card_theme : fallbackTheme) || "cover-blur");
    const defaultFont = getDefaultFontForTheme(theme);
    const rawFont = String(raw.font || "").trim();
    const font = FONT_MAP[rawFont] ? rawFont : defaultFont;
    const rawScheme =
      (isCardObj && cardOrSizes.color_scheme) || raw.scheme || DEFAULT_OPTIONS.scheme;
    const validScheme = COLOR_SCHEMES.some((s) => s.id === rawScheme) ? rawScheme : "cover";

    return {
      lyrics: clampInt(raw.lyrics, DEFAULT_OPTIONS.lyrics, 60, 155),
      lineHeight: clampInt(raw.lineHeight, DEFAULT_OPTIONS.lineHeight, 100, 160),
      cover: clampInt(raw.cover, DEFAULT_OPTIONS.cover, 60, 160),
      header: clampInt(raw.header, DEFAULT_OPTIONS.header, 65, 150),
      padding: clampInt(raw.padding, DEFAULT_OPTIONS.padding, 60, 150),
      icon: clampInt(raw.icon, DEFAULT_OPTIONS.icon, 60, 160),
      shadow: clampInt(raw.shadow, DEFAULT_OPTIONS.shadow, 0, 200),
      font,
      scheme: validScheme,
      spotlightEnabled: Boolean(raw.spotlightEnabled),
      spotlightDimmedLines: normalizeDimmedLines(raw.spotlightDimmedLines),
      showAlbumYear: raw.showAlbumYear === undefined ? true : Boolean(raw.showAlbumYear),
      showGenres: raw.showGenres === undefined ? true : Boolean(raw.showGenres),
      genresMeta: typeof raw.genresMeta === "string" ? raw.genresMeta.trim() : ""
    };
  }

  function resolveBarMode(card) {
    const raw = String((card && card.accent_color) || "").trim();
    if (raw === "none") return "none";
    if (raw === "auto") return "auto";
    if (raw.startsWith("#") || raw.startsWith("rgb")) return "custom";
    return "none";
  }

  function parseLyricLines(rawLyrics) {
    const text = String(rawLyrics || "");
    if (!text.trim()) {
      return ["Your lyric lines", "will appear here", "line by line"];
    }
    return text.split(/\r?\n/);
  }

  function formatSpinGenres(spin) {
    if (!spin) return "";
    const toArr = (v) => {
      if (Array.isArray(v)) return v.map((x) => String(x || "").trim()).filter(Boolean);
      if (typeof v === "string" && v.trim()) {
        return v.split(",").map((x) => x.trim()).filter(Boolean);
      }
      return [];
    };
    const combined = [...toArr(spin.genres), ...toArr(spin.secondary_genres)];
    const unique = [];
    const seen = new Set();
    for (const g of combined) {
      const k = g.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        unique.push(g);
      }
      if (unique.length >= 3) break;
    }
    return unique.join(" · ");
  }

  function resolveCardGenresText(card, spinsById) {
    const opts = normalizeCardOptions(card);
    if (opts.genresMeta) return opts.genresMeta;
    if (card && card.spin_id != null && spinsById) {
      const spin = spinsById.get(Number(card.spin_id)) || spinsById.get(card.spin_id);
      const fromSpin = formatSpinGenres(spin);
      if (fromSpin) return fromSpin;
    }
    return "";
  }

  function shouldUseCrossOriginAttr(url) {
    const u = String(url || "").trim();
    if (!u || u.startsWith("data:") || u.startsWith("blob:")) return false;
    if (!u.startsWith("http://") && !u.startsWith("https://")) return false;
    if (typeof window === "undefined" || !window.location) return false;
    const host = window.location.hostname;
    const isProdOrigin =
      host === "sosaspeaks.org" ||
      host === "www.sosaspeaks.org" ||
      host === "sosaspeaks.github.io";
    return isProdOrigin && u.includes("assets.sosaspeaks.org");
  }

  function buildLyricLinesHtml(rawLyrics, opts, interactiveSpotlight) {
    const lines = parseLyricLines(rawLyrics);
    const dimmedSet = new Set(opts.spotlightEnabled ? opts.spotlightDimmedLines : []);
    const interactiveAttr = interactiveSpotlight ? ' data-spotlight-interactive="1"' : "";

    return lines
      .map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return `<span class="lc-lyric-gap" aria-hidden="true"></span>`;
        }
        const isDim = dimmedSet.has(idx);
        const cls = `lc-lyric-line${isDim ? " is-dimmed" : ""}${interactiveSpotlight ? " is-interactive" : ""}`;
        const titleAttr = interactiveSpotlight
          ? ' title="Click line to toggle Spotlight dim"'
          : "";
        return `<span class="${cls}" data-line-idx="${idx}"${interactiveAttr}${titleAttr}>${escapeHtml(trimmed)}</span>`;
      })
      .join("");
  }

  function buildLyricCardCanvasHtml(card, extraOptions = {}) {
    const extraAttrs = typeof extraOptions === "string" ? extraOptions : (extraOptions.extraAttrs || "");
    const spinsById = typeof extraOptions === "object" && extraOptions ? extraOptions.spinsById : null;
    const interactiveSpotlight = Boolean(
      typeof extraOptions === "object" && extraOptions && extraOptions.interactiveSpotlight
    );

    const theme = resolveRenderTheme(card && card.card_theme);
    const opts = normalizeCardOptions(card, theme);
    const fontDef = FONT_MAP[opts.font] || FONT_CHOICES[0];
    const ratioClass = card && card.aspect_ratio === "1:1" ? "ratio-1-1" : "ratio-4-5";
    const barMode = resolveBarMode(card);
    const hasCustomAccent = barMode === "custom";
    const customAccentAttr = hasCustomAccent ? 'data-custom-accent="1"' : "";

    const styleParts = [
      `--lc-lyric-font: ${fontDef.family}`,
      `--lc-lyric-weight: ${fontDef.weight}`,
      `--lc-lyric-style: ${fontDef.style}`,
      `--lc-lyric-tracking: ${fontDef.tracking}`,
      `--lc-line-height: ${(opts.lineHeight / 100).toFixed(2)}`
    ];
    if (hasCustomAccent) {
      styleParts.push(`--card-accent: ${escapeHtml(card.accent_color)}`);
    }
    const inlineStyle = styleParts.join("; ") + ";";

    const dataAttrs = [
      `data-theme="${escapeHtml(theme)}"`,
      `data-font="${escapeHtml(opts.font)}"`,
      `data-scheme="${escapeHtml(opts.scheme)}"`,
      `data-size-lyrics="${opts.lyrics}"`,
      `data-size-line-height="${opts.lineHeight}"`,
      `data-size-cover="${opts.cover}"`,
      `data-size-header="${opts.header}"`,
      `data-size-padding="${opts.padding}"`,
      `data-size-icon="${opts.icon}"`,
      `data-size-shadow="${opts.shadow}"`,
      opts.spotlightEnabled ? 'data-spotlight="1"' : ""
    ]
      .filter(Boolean)
      .join(" ");

    const resolvedCover = normalizeCoverUrl(card && card.cover_url);
    const coverSrc = escapeHtml(resolvedCover);
    const corsAttr = shouldUseCrossOriginAttr(resolvedCover) ? 'crossorigin="anonymous" ' : "";

    const songTitle = escapeHtml((card && card.song_title) || "Untitled Track");
    const artistName = escapeHtml((card && card.artist_name) || "Unknown Artist");
    const albumTitle = card && card.album_title ? escapeHtml(card.album_title) : "";
    const yearSafe = card && card.release_year ? escapeHtml(card.release_year) : "";

    const subMetaLine =
      opts.showAlbumYear && albumTitle
        ? `${artistName} &middot; ${albumTitle}`
        : artistName;

    const yearCornerHtml =
      opts.showAlbumYear && yearSafe
        ? `<span class="lc-year-corner">${yearSafe}</span>`
        : "";

    const coverImgTag = `<img ${corsAttr}src="${coverSrc}" alt="${songTitle}" class="lc-cover" onload="window.__handleLyricCoverLoad && window.__handleLyricCoverLoad(this)" onerror="window.__handleLyricCoverError && window.__handleLyricCoverError(this)">`;

    const headerHtml = `
      <div class="lc-header">
        ${coverImgTag}
        <div class="lc-meta">
          <div class="lc-song">${songTitle}</div>
          <div class="lc-artist-album">${subMetaLine}</div>
        </div>
        ${yearCornerHtml}
      </div>
    `;

    const barClass = barMode !== "none" ? "has-bar" : "";
    const linesHtml = buildLyricLinesHtml(card && card.lyrics, opts, interactiveSpotlight);
    const lyricsHtml = `
      <div class="lc-lyrics-wrap">
        <div class="lc-lyrics-text ${barClass}">${linesHtml}</div>
      </div>
    `;

    const genresText = opts.showGenres ? resolveCardGenresText(card, spinsById) : "";
    const leftFooterHtml = genresText
      ? `<span class="lc-genres-meta">${escapeHtml(genresText)}</span>`
      : `<span class="lc-genres-meta is-empty" aria-hidden="true"></span>`;

    const footerHtml = `
      <div class="lc-footer">
        ${leftFooterHtml}
        <span class="lc-watermark-txt">
          <img src="assets/images/homepics/Sosa-Icon-V3.png" alt="" class="lc-watermark-icon" aria-hidden="true">
          <span>sosaspeaks.org</span>
        </span>
      </div>
    `;

    const bgLayersHtml = `
      <img ${corsAttr}src="${coverSrc}" alt="" class="lc-bg-blur-img" aria-hidden="true" onerror="window.__handleLyricCoverError && window.__handleLyricCoverError(this)">
      <div class="lc-scrim" aria-hidden="true"></div>
    `;

    const windowCaptionTitle =
      opts.showAlbumYear && albumTitle
        ? `${albumTitle} &mdash; ${artistName}${yearSafe ? ` (${yearSafe})` : ""}`
        : `${songTitle} &mdash; ${artistName}${opts.showAlbumYear && yearSafe ? ` (${yearSafe})` : ""}`;

    if (theme === "smoked-aero" || theme === "aero-glass") {
      return `
        <div class="lyric-card-canvas theme-${theme} ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          ${bgLayersHtml}
          <div class="lc-aero-shell">
            <div class="lc-aero-titlebar">
              <div class="lc-aero-tb-left">
                <span class="lc-aero-tb-title">${windowCaptionTitle}</span>
              </div>
              <div class="lc-aero-caption-btns" aria-hidden="true">
                <span class="lc-aero-cap">&minus;</span>
                <span class="lc-aero-cap">&#9633;</span>
                <span class="lc-aero-cap is-close">&times;</span>
              </div>
            </div>
            <div class="lc-aero-body">
              ${headerHtml}
              ${lyricsHtml}
              ${footerHtml}
            </div>
          </div>
        </div>
      `;
    }

    if (theme === "jewel-case") {
      return `
        <div class="lyric-card-canvas theme-jewel-case ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          <div class="lc-jewel-spine" aria-hidden="true"></div>
          <div class="lc-jewel-door">
            ${bgLayersHtml}
            <div class="lc-jewel-glare" aria-hidden="true"></div>
            ${headerHtml}
            ${lyricsHtml}
            ${footerHtml}
          </div>
        </div>
      `;
    }

    if (theme === "cassette-jcard") {
      const spineText = opts.showAlbumYear && albumTitle
        ? `${artistName} &middot; ${albumTitle}`
        : `${artistName} &middot; ${songTitle}`;
      return `
        <div class="lyric-card-canvas theme-cassette-jcard ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          <div class="lc-jcard-spine" aria-hidden="true">
            <span class="lc-jcard-spine-txt">${spineText}</span>
          </div>
          <div class="lc-jcard-main">
            <div class="lc-jcard-accent-rule" aria-hidden="true"></div>
            <div class="lc-jcard-body">
              ${headerHtml}
              ${lyricsHtml}
              ${footerHtml}
            </div>
          </div>
        </div>
      `;
    }

    if (theme === "swatch-poster") {
      return `
        <div class="lyric-card-canvas theme-swatch-poster ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          <div class="lc-poster-band">
            ${headerHtml}
          </div>
          <div class="lc-poster-body">
            ${lyricsHtml}
            ${footerHtml}
          </div>
        </div>
      `;
    }

    if (theme === "terminal-mono") {
      const termPath = `${sanitizeFilenameSlug(card && card.artist_name)}/${sanitizeFilenameSlug(card && card.song_title)}.lrc`;
      return `
        <div class="lyric-card-canvas theme-terminal-mono ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          ${bgLayersHtml}
          <div class="lc-term-topbar">
            <div class="lc-term-dots">
              <span class="lc-term-dot is-active"></span>
              <span class="lc-term-dot"></span>
              <span class="lc-term-dot"></span>
              <span class="lc-term-path">~/${escapeHtml(termPath)}</span>
            </div>
            ${opts.showAlbumYear && yearSafe ? `<span class="lc-term-year">${yearSafe}</span>` : ""}
          </div>
          <div class="lc-term-body">
            ${headerHtml}
            ${lyricsHtml}
            ${footerHtml}
          </div>
        </div>
      `;
    }

    if (theme === "midnight-vinyl") {
      return `
        <div class="lyric-card-canvas theme-midnight-vinyl ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          ${bgLayersHtml}
          <div class="lc-vinyl-disc" aria-hidden="true">
            <div class="lc-vinyl-label"></div>
          </div>
          <div class="lc-vinyl-content">
            ${headerHtml}
            ${lyricsHtml}
            ${footerHtml}
          </div>
        </div>
      `;
    }

    if (theme === "editorial-paper") {
      return `
        <div class="lyric-card-canvas theme-editorial-paper ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
          <div class="lc-ed-content">
            ${headerHtml}
            <div class="lc-ed-rule" aria-hidden="true"></div>
            ${lyricsHtml}
            ${footerHtml}
          </div>
        </div>
      `;
    }

    // Default: cover-blur (Tactile Spotify Bold)
    return `
      <div class="lyric-card-canvas theme-cover-blur ${ratioClass}" ${customAccentAttr} ${dataAttrs} style="${inlineStyle}" ${extraAttrs}>
        ${bgLayersHtml}
        <div class="lc-cb-content">
          ${headerHtml}
          ${lyricsHtml}
          ${footerHtml}
        </div>
      </div>
    `;
  }

  // ============================================================
  // Adaptive Cover Palette Extraction (Browser only)
  // ============================================================
  function liftHighlightRgb(r, g, b, targetLum = 165) {
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum >= targetLum) return [r, g, b];
    const ratio = lum > 8 ? targetLum / lum : 1.8;
    const boost = Math.min(2.6, ratio);
    return [
      Math.min(255, Math.round(r * boost + 24)),
      Math.min(255, Math.round(g * boost + 24)),
      Math.min(255, Math.round(b * boost + 24))
    ];
  }

  const coverPaletteCache = new Map();

  function extractCoverHighlights(imgEl) {
    if (typeof document === "undefined" || !imgEl) return null;
    const cacheKey = imgEl.currentSrc || imgEl.getAttribute("src") || "";
    if (cacheKey && coverPaletteCache.has(cacheKey)) {
      return coverPaletteCache.get(cacheKey);
    }
    const size = 24;
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    let bestPrimary = null;
    let bestScore = -1;
    let brightFallback = null;
    let brightLum = -1;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 180) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (lum > brightLum && lum < 248) {
        brightLum = lum;
        brightFallback = [r, g, b];
      }
      if (lum < 36 || lum > 242) continue;
      const lumWeight = lum >= 80 && lum <= 220 ? 1.25 : 0.75;
      const score = (sat * 2.2 + 0.15) * lumWeight * (lum / 255 + 0.35);
      if (score > bestScore) {
        bestScore = score;
        bestPrimary = [r, g, b];
      }
    }

    const rawPrimary = bestPrimary || brightFallback || [16, 185, 129];
    const primary = liftHighlightRgb(rawPrimary[0], rawPrimary[1], rawPrimary[2], 155);
    const palette = { primary, rawPrimary };
    if (cacheKey) coverPaletteCache.set(cacheKey, palette);
    return palette;
  }

  function applyLyricTextShadow(canvas) {
    if (!canvas) return;
    const textEl = canvas.querySelector(".lc-lyrics-text");
    if (!textEl) return;
    const raw = canvas.dataset.sizeShadow !== undefined ? Number(canvas.dataset.sizeShadow) : 100;
    const shadowPct = Number.isFinite(raw) ? Math.min(200, Math.max(0, raw)) : 100;

    if (shadowPct === 0) {
      textEl.style.textShadow = "none";
      return;
    }
    if (shadowPct === 100) {
      textEl.style.textShadow = "";
      return;
    }

    const s = shadowPct / 100;
    const isLight =
      canvas.classList.contains("theme-aero-glass") ||
      canvas.classList.contains("theme-editorial-paper") ||
      canvas.classList.contains("theme-cassette-jcard") ||
      canvas.classList.contains("theme-swatch-poster");

    if (isLight) {
      if (s < 1) {
        textEl.style.textShadow = "none";
      } else {
        const alpha = Math.min(0.32, (s - 1) * 0.24).toFixed(2);
        textEl.style.textShadow = `0 1px ${Math.round((s - 1) * 8)}px rgba(15, 23, 42, ${alpha})`;
      }
      return;
    }

    const blur = Math.max(2, Math.round(12 * s));
    const alpha = Math.min(0.85, 0.38 * s).toFixed(2);
    textEl.style.textShadow = `0 ${(1.8 * s).toFixed(1)}px ${blur}px rgba(0, 0, 0, ${alpha})`;
  }

  function fitLyricCardElement(canvas) {
    if (!canvas || typeof window === "undefined") return null;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return null;

    const scale = width / 360;
    const lyricsScale = (Number(canvas.dataset.sizeLyrics) || 112) / 100;
    const lineHeightRatio = (Number(canvas.dataset.sizeLineHeight) || 116) / 100;
    const coverScale = (Number(canvas.dataset.sizeCover) || 100) / 100;
    const headerScale = (Number(canvas.dataset.sizeHeader) || 100) / 100;
    const padScale = (Number(canvas.dataset.sizePadding) || 100) / 100;
    const markScale = (Number(canvas.dataset.sizeIcon) || 100) / 100;

    const isAero =
      canvas.classList.contains("theme-smoked-aero") ||
      canvas.classList.contains("theme-aero-glass");
    const isJewel = canvas.classList.contains("theme-jewel-case");
    const isJcard = canvas.classList.contains("theme-cassette-jcard");
    const isPoster = canvas.classList.contains("theme-swatch-poster");
    const isTerminal = canvas.classList.contains("theme-terminal-mono");
    const isVinyl = canvas.classList.contains("theme-midnight-vinyl");

    const padPx = Math.max(10, Math.round(24 * scale * padScale));

    if (isAero) {
      const tb = canvas.querySelector(".lc-aero-titlebar");
      const body = canvas.querySelector(".lc-aero-body");
      if (tb) {
        tb.style.height = `${Math.max(22, Math.round(30 * scale))}px`;
        tb.style.padding = `0 ${Math.max(6, Math.round(10 * scale))}px`;
        tb.style.fontSize = `${Math.max(8, 10.5 * scale).toFixed(1)}px`;
      }
      if (body) body.style.padding = `${padPx}px`;
    } else if (isJewel) {
      const spine = canvas.querySelector(".lc-jewel-spine");
      const door = canvas.querySelector(".lc-jewel-door");
      if (spine) spine.style.width = `${Math.max(14, Math.round(22 * scale))}px`;
      if (door) door.style.padding = `${padPx}px`;
    } else if (isJcard) {
      const spine = canvas.querySelector(".lc-jcard-spine");
      const body = canvas.querySelector(".lc-jcard-body");
      if (spine) spine.style.width = `${Math.max(18, Math.round(26 * scale))}px`;
      if (body) body.style.padding = `${padPx}px`;
    } else if (isPoster) {
      const band = canvas.querySelector(".lc-poster-band");
      const body = canvas.querySelector(".lc-poster-body");
      if (band) band.style.padding = `${Math.round(padPx * 0.9)}px ${padPx}px`;
      if (body) body.style.padding = `${Math.round(padPx * 0.9)}px ${padPx}px ${padPx}px`;
    } else if (isTerminal) {
      const top = canvas.querySelector(".lc-term-topbar");
      const body = canvas.querySelector(".lc-term-body");
      if (top) {
        top.style.padding = `${Math.max(6, Math.round(9 * scale))}px ${Math.max(10, Math.round(16 * scale))}px`;
        top.style.fontSize = `${Math.max(7.5, 9.6 * scale).toFixed(1)}px`;
      }
      if (body) body.style.padding = `${padPx}px`;
    } else if (isVinyl) {
      const content = canvas.querySelector(".lc-vinyl-content");
      const disc = canvas.querySelector(".lc-vinyl-disc");
      if (content) content.style.padding = `${padPx}px`;
      if (disc) {
        const dSize = Math.max(96, Math.round(176 * scale));
        const offset = -Math.round(dSize * 0.32);
        disc.style.width = `${dSize}px`;
        disc.style.height = `${dSize}px`;
        disc.style.top = `${offset}px`;
        disc.style.right = `${offset}px`;
      }
    } else {
      const inner =
        canvas.querySelector(".lc-cb-content") ||
        canvas.querySelector(".lc-ed-content");
      if (inner) inner.style.padding = `${padPx}px`;
    }

    const coverEl = canvas.querySelector(".lc-cover");
    const headerEl = canvas.querySelector(".lc-header");
    const songEl = canvas.querySelector(".lc-song");
    const subEl = canvas.querySelector(".lc-artist-album");
    const yearEl = canvas.querySelector(".lc-year-corner");
    const footerEl = canvas.querySelector(".lc-footer");
    const genresEl = canvas.querySelector(".lc-genres-meta");
    const wmEl = canvas.querySelector(".lc-watermark-txt");
    const wmIconEl = canvas.querySelector(".lc-watermark-icon");

    if (headerEl) {
      headerEl.style.gap = `${Math.max(6, Math.round(11 * scale * headerScale))}px`;
      if (isVinyl) {
        headerEl.style.paddingRight = `${Math.max(40, Math.round(68 * scale))}px`;
      }
    }
    if (coverEl) {
      const cSize = Math.max(28, Math.round(46 * scale * coverScale));
      coverEl.style.width = `${cSize}px`;
      coverEl.style.height = `${cSize}px`;
    }
    if (songEl) songEl.style.fontSize = `${Math.max(9.5, 13.8 * scale * headerScale).toFixed(1)}px`;
    if (subEl) subEl.style.fontSize = `${Math.max(8, 11.2 * scale * headerScale).toFixed(1)}px`;
    if (yearEl) yearEl.style.fontSize = `${Math.max(7.5, 10.2 * scale * headerScale).toFixed(1)}px`;
    if (footerEl) footerEl.style.paddingTop = `${Math.max(6, Math.round(10 * scale))}px`;
    if (genresEl) genresEl.style.fontSize = `${Math.max(7.5, 9.8 * scale * markScale).toFixed(1)}px`;
    if (wmEl) wmEl.style.fontSize = `${Math.max(7.5, 9.8 * scale * markScale).toFixed(1)}px`;
    if (wmIconEl) {
      const iSize = Math.max(10, Math.round(13 * scale * markScale));
      wmIconEl.style.width = `${iSize}px`;
      wmIconEl.style.height = `${iSize}px`;
    }

    const wrapEl = canvas.querySelector(".lc-lyrics-wrap");
    const textEl = canvas.querySelector(".lc-lyrics-text");
    if (!wrapEl || !textEl) return null;

    applyLyricTextShadow(canvas);
    textEl.style.lineHeight = lineHeightRatio.toFixed(2);
    const leftBarPad = textEl.classList.contains("has-bar") ? Math.max(8, Math.round(14 * scale)) : 0;
    textEl.style.paddingLeft = `${leftBarPad}px`;

    const wrapPadV = Math.max(8, Math.round(14 * scale * padScale));
    wrapEl.style.padding = `${wrapPadV}px 0`;

    const availH = Math.max(40, wrapEl.clientHeight - wrapPadV * 2);
    const maxAllowedW = Math.max(80, textEl.clientWidth || wrapEl.clientWidth);

    // Spotify-scale generous base ceiling scaled by user's lyric size slider
    const minPx = Math.max(10, Math.round(12 * scale));
    const targetMaxPx = Math.max(minPx + 4, Math.round(28 * scale * lyricsScale));

    let low = minPx;
    let high = targetMaxPx;
    let best = minPx;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      textEl.style.fontSize = `${mid}px`;
      const fitsH = textEl.scrollHeight <= availH + 2;
      const fitsW = textEl.scrollWidth <= maxAllowedW + 2;
      if (fitsH && fitsW) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    textEl.style.fontSize = `${best}px`;
    canvas.dataset.computedLyricPx = String(best);
    return best;
  }

  let resizeObserver = null;
  let pendingSet = new Set();
  let rafId = 0;

  function flushFits() {
    rafId = 0;
    const list = Array.from(pendingSet);
    pendingSet.clear();
    list.forEach((el) => {
      if (el && el.isConnected) fitLyricCardElement(el);
    });
  }

  function getObserver() {
    if (typeof ResizeObserver !== "function") return null;
    if (!resizeObserver) {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const el = entry.target;
          const w = el.clientWidth;
          if (!w || el.dataset.lastObsWidth === String(w)) continue;
          el.dataset.lastObsWidth = String(w);
          pendingSet.add(el);
        }
        if (pendingSet.size && !rafId && typeof window !== "undefined") {
          rafId = window.requestAnimationFrame(flushFits);
        }
      });
    }
    return resizeObserver;
  }

  function fitAllLyricCards(root) {
    if (typeof document === "undefined") return;
    const container = root || document;
    const obs = getObserver();
    container.querySelectorAll(".lyric-card-canvas").forEach((canvas) => {
      if (obs) obs.observe(canvas);
      fitLyricCardElement(canvas);
      const coverEl = canvas.querySelector(".lc-cover");
      if (coverEl && coverEl.complete && coverEl.naturalWidth > 0 && window.__handleLyricCoverLoad) {
        window.__handleLyricCoverLoad(coverEl);
      }
    });
  }

  if (typeof window !== "undefined") {
    window.__handleLyricCoverLoad = function (imgEl) {
      if (!imgEl) return;
      const canvas = imgEl.closest(".lyric-card-canvas");
      if (!canvas) return;
      if (canvas.dataset.scheme && canvas.dataset.scheme !== "cover") return;
      const srcKey = imgEl.currentSrc || imgEl.getAttribute("src") || "";
      if (srcKey && canvas.dataset.appliedCoverSrc === srcKey) return;
      try {
        const hl = extractCoverHighlights(imgEl);
        if (!hl) return;
        if (srcKey) canvas.dataset.appliedCoverSrc = srcKey;
        const [r1, g1, b1] = hl.primary;
        const [rawR, rawG, rawB] = hl.rawPrimary;
        const midR = Math.round(rawR * 0.68 + 18);
        const midG = Math.round(rawG * 0.68 + 18);
        const midB = Math.round(rawB * 0.68 + 18);
        const midLum = 0.2126 * midR + 0.7152 * midG + 0.0722 * midB;

        canvas.style.setProperty("--lc-mid-tone", `rgb(${midR}, ${midG}, ${midB})`);
        canvas.style.setProperty("--lc-mid-contrast", midLum > 158 ? "#0f172a" : "#ffffff");
        canvas.style.setProperty("--lc-neon", `rgb(${r1}, ${g1}, ${b1})`);
        canvas.style.setProperty(
          "--lc-deep-tint",
          `rgb(${Math.round(rawR * 0.16)}, ${Math.round(rawG * 0.16)}, ${Math.round(rawB * 0.2)})`
        );
        if (canvas.dataset.customAccent !== "1") {
          canvas.style.setProperty("--card-accent", `rgb(${r1}, ${g1}, ${b1})`);
        }
      } catch (_) {
        // Non-CORS covers gracefully fall back to theme defaults
      }
    };

    window.__handleLyricCoverError = function (imgEl) {
      if (!imgEl) return;
      if (imgEl.hasAttribute("crossorigin") && !imgEl.dataset.corsRetried) {
        imgEl.dataset.corsRetried = "1";
        imgEl.removeAttribute("crossorigin");
        const cur = imgEl.getAttribute("src");
        imgEl.setAttribute("src", "");
        imgEl.setAttribute("src", cur);
        return;
      }
      if (!imgEl.dataset.fallbackApplied) {
        imgEl.dataset.fallbackApplied = "1";
        if (imgEl.classList.contains("lc-bg-blur-img")) {
          imgEl.style.display = "none";
        } else {
          imgEl.src = FALLBACK_COVER;
        }
      }
    };
  }

  async function exportCardNodeToPng(canvasNode, artist, song) {
    if (!canvasNode || typeof window === "undefined" || !window.htmlToImage) {
      throw new Error("Export library unavailable.");
    }
    const dataUrl = await window.htmlToImage.toPng(canvasNode, {
      pixelRatio: 3,
      cacheBust: true
    });
    const filename = `${sanitizeFilenameSlug(artist)}-${sanitizeFilenameSlug(song)}-lyric.png`;
    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return filename;
  }

  async function copyCardNodeToClipboard(canvasNode) {
    if (!canvasNode || typeof window === "undefined" || !window.htmlToImage) {
      throw new Error("Export library unavailable.");
    }
    if (!navigator.clipboard || typeof window.ClipboardItem === "undefined") {
      throw new Error("Clipboard image copy is not supported in this browser. Use Download PNG instead.");
    }
    const blob = await window.htmlToImage.toBlob(canvasNode, {
      pixelRatio: 3,
      cacheBust: true
    });
    if (!blob) throw new Error("Could not render image blob.");
    await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
    return true;
  }

  return {
    CURATED_THEMES,
    FONT_CHOICES,
    COLOR_SCHEMES,
    DEFAULT_OPTIONS,
    escapeHtml,
    sanitizeFilenameSlug,
    normalizeCoverUrl,
    resolveRenderTheme,
    getThemeLabel,
    getDefaultFontForTheme,
    normalizeCardOptions,
    resolveBarMode,
    parseLyricLines,
    formatSpinGenres,
    resolveCardGenresText,
    buildLyricCardCanvasHtml,
    applyLyricTextShadow,
    fitLyricCardElement,
    fitAllLyricCards,
    exportCardNodeToPng,
    copyCardNodeToClipboard
  };
});
