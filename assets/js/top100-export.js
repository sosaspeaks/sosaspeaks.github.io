/* ============================================================================
   SosaSpins — Top 100 Albums & Top 50 Artists Canvas Export Engine
   Themes : "aero" (Aero Liner Notes), "terminal" (Retro CRT),
            "editorial" (Editorial Print), "obsidian" (Obsidian Studio)
   Formats: "poster" (Full Chart Poster), "topster" (Tiered Topster),
            "square" (1:1 Social Card), "story" (9:16 Vertical Story)
   Zero DOM-screenshot dependencies — crisp 2x Canvas 2D typography & covers.
   ============================================================================ */
(function () {
  "use strict";

  const PLACEHOLDER_URL = "assets/images/spins/placeholder.png";
  const imageCache = new Map();

  const THEMES = {
    aero: {
      id: "aero",
      label: "Aero Liner Notes",
      bgTop: "#eef6fc",
      bgBottom: "#dcecf7",
      cardBg: "#ffffff",
      cardBorder: "rgba(116, 152, 186, 0.52)",
      headerBgTop: "rgba(255, 255, 255, 0.94)",
      headerBgBottom: "rgba(226, 241, 252, 0.9)",
      ink: "#0f172a",
      inkMuted: "#475569",
      inkFaint: "#64748b",
      accent: "#059669",
      accentSoft: "rgba(16, 185, 129, 0.14)",
      accentText: "#065f46",
      rule: "rgba(15, 23, 42, 0.12)",
      tileMat: "#ffffff",
      tileBorder: "rgba(15, 23, 42, 0.14)",
      badgeBg: "rgba(15, 23, 42, 0.84)",
      badgeText: "#ffffff",
      gold: "#d97706",
      displayFont: '"Baskervville", Georgia, serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, sans-serif',
      monoFont: '"Noto Sans Mono", "IBM Plex Mono", monospace',
      isDark: false,
      chrome: "aero"
    },
    terminal: {
      id: "terminal",
      label: "Retro CRT",
      bgTop: "#060b08",
      bgBottom: "#09120d",
      cardBg: "#0a140f",
      cardBorder: "rgba(52, 211, 153, 0.42)",
      headerBgTop: "#0e1d15",
      headerBgBottom: "#09140e",
      ink: "#d1fae5",
      inkMuted: "#6ee7b7",
      inkFaint: "rgba(110, 231, 183, 0.62)",
      accent: "#34d399",
      accentSoft: "rgba(16, 185, 129, 0.18)",
      accentText: "#a7f3d0",
      rule: "rgba(52, 211, 153, 0.22)",
      tileMat: "#07100b",
      tileBorder: "rgba(52, 211, 153, 0.34)",
      badgeBg: "rgba(4, 12, 8, 0.9)",
      badgeText: "#34d399",
      gold: "#fbbf24",
      displayFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      bodyFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      isDark: true,
      chrome: "dos"
    },
    editorial: {
      id: "editorial",
      label: "Editorial Print",
      bgTop: "#f4efe6",
      bgBottom: "#ece5d8",
      cardBg: "#faf7f0",
      cardBorder: "rgba(20, 20, 19, 0.22)",
      headerBgTop: "#faf7f0",
      headerBgBottom: "#f2ece1",
      ink: "#141413",
      inkMuted: "#4a463f",
      inkFaint: "#787166",
      accent: "#9f2b1c",
      accentSoft: "rgba(159, 43, 28, 0.1)",
      accentText: "#8a2215",
      rule: "rgba(20, 20, 19, 0.16)",
      tileMat: "#ffffff",
      tileBorder: "rgba(20, 20, 19, 0.18)",
      badgeBg: "rgba(20, 20, 19, 0.88)",
      badgeText: "#faf7f0",
      gold: "#9f2b1c",
      displayFont: '"Baskervville", Georgia, serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      isDark: false,
      chrome: "editorial"
    },
    obsidian: {
      id: "obsidian",
      label: "Obsidian Studio",
      bgTop: "#0b0d10",
      bgBottom: "#111419",
      cardBg: "#13171d",
      cardBorder: "rgba(255, 255, 255, 0.12)",
      headerBgTop: "#171c24",
      headerBgBottom: "#12161c",
      ink: "#f3f4f6",
      inkMuted: "#9ca3af",
      inkFaint: "#6b7280",
      accent: "#d4a853",
      accentSoft: "rgba(212, 168, 83, 0.14)",
      accentText: "#f3d590",
      rule: "rgba(255, 255, 255, 0.1)",
      tileMat: "#1a2028",
      tileBorder: "rgba(255, 255, 255, 0.14)",
      badgeBg: "rgba(11, 13, 16, 0.88)",
      badgeText: "#f3f4f6",
      gold: "#d4a853",
      displayFont: '"Baskervville", Georgia, serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      isDark: true,
      chrome: "studio"
    }
  };

  function getTheme(id) {
    return THEMES[id] || THEMES.aero;
  }

  function ensureExportFonts() {
    if (!document.fonts || typeof document.fonts.load !== "function") return Promise.resolve();
    const loads = [
      document.fonts.load('400 36px "Baskervville"'),
      document.fonts.load('italic 400 36px "Baskervville"'),
      document.fonts.load('700 18px "Plus Jakarta Sans"'),
      document.fonts.load('600 14px "Plus Jakarta Sans"'),
      document.fonts.load('600 12px "IBM Plex Mono"'),
      document.fonts.load('600 12px "Noto Sans Mono"')
    ];
    return Promise.race([
      Promise.allSettled(loads),
      new Promise((r) => setTimeout(r, 1400))
    ]);
  }

  function loadSingleImage(url, useCors = true) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors && /^https?:\/\//i.test(url)) {
        img.crossOrigin = "anonymous";
      }
      const timer = setTimeout(() => reject(new Error("timeout")), 8000);
      img.onload = () => {
        clearTimeout(timer);
        if (img.naturalWidth > 0) resolve(img);
        else reject(new Error("empty"));
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error("load failed"));
      };
      img.src = url;
    });
  }

  let placeholderPromise = null;
  function getPlaceholderImg() {
    if (!placeholderPromise) {
      placeholderPromise = loadSingleImage(PLACEHOLDER_URL, false).catch(() => null);
    }
    return placeholderPromise;
  }

  async function decodeBlobToDrawable(blob) {
    if (typeof createImageBitmap === "function") {
      try {
        return await createImageBitmap(blob);
      } catch (_) {}
    }
    const objUrl = URL.createObjectURL(blob);
    try {
      return await loadSingleImage(objUrl, false);
    } finally {
      setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
    }
  }

  async function fetchImageFast(url, timeoutMs = 4000) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, { mode: "cors", cache: "default", signal: ctrl ? ctrl.signal : undefined });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await decodeBlobToDrawable(blob);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function isLocalOrigin() {
    try {
      const h = window.location.hostname || "";
      return window.location.protocol === "file:" || h === "localhost" || h === "127.0.0.1" || h === "::1";
    } catch (_) {
      return false;
    }
  }

  async function loadCoverSafe(rawUrl) {
    const shared = window.SosaShared || {};
    let clean = String(rawUrl || "").trim();
    if (!clean) return getPlaceholderImg();
    if (typeof shared.normalizeLegacyStorageUrl === "function") {
      clean = shared.normalizeLegacyStorageUrl(clean);
    }
    if (clean.startsWith("../")) clean = clean.replace(/^\.\.\//, "");

    const thumb = typeof shared.getCoverThumbUrl === "function" ? shared.getCoverThumbUrl(clean) : clean;
    const candidates = [thumb, clean].filter((u, i, arr) => u && arr.indexOf(u) === i);
    const cacheKey = candidates[0];
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

    const localDev = isLocalOrigin();
    const p = (async () => {
      // On production origins (CORS-enabled R2), fetch -> createImageBitmap hits 1-yr HTTP cache fast
      if (!localDev) {
        for (const u of candidates) {
          if (/^https?:\/\//i.test(u)) {
            try {
              return await fetchImageFast(u, 4000);
            } catch (_) {}
          }
          try {
            return await loadSingleImage(u, true);
          } catch (_) {}
        }
      } else {
        // Local dev (Live Server): try CORS first (so PNG export works if allowed), then fall back to non-CORS <img>
        for (const u of candidates) {
          try {
            return await loadSingleImage(u, true);
          } catch (_) {}
        }
        for (const u of candidates) {
          try {
            return await loadSingleImage(u, false);
          } catch (_) {}
        }
      }
      return getPlaceholderImg();
    })();
    imageCache.set(cacheKey, p);
    return p;
  }

  async function preloadImages(items) {
    const out = new Map();
    const urlToDrawable = new Map();
    const uniqueUrls = [];
    const seen = new Set();
    for (const it of items) {
      const u = String((it && it.coverUrl) || "").trim();
      if (!seen.has(u)) {
        seen.add(u);
        uniqueUrls.push(u);
      }
    }

    const concurrency = 24;
    let idx = 0;
    async function worker() {
      while (idx < uniqueUrls.length) {
        const u = uniqueUrls[idx++];
        const img = await loadCoverSafe(u);
        urlToDrawable.set(u, img);
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, uniqueUrls.length)) }, worker));

    for (const it of items) {
      const u = String((it && it.coverUrl) || "").trim();
      out.set(it.rank, urlToDrawable.get(u) || null);
    }
    return out;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function truncate(ctx, text, maxW) {
    const s = String(text || "");
    if (!s || maxW <= 6) return "";
    if (ctx.measureText(s).width <= maxW) return s;
    const ell = "…";
    let lo = 0;
    let hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid) + ell).width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, Math.max(0, lo)) + ell;
  }

  function drawCover(ctx, img, x, y, size, _radius, theme) {
    // Always sharp corners (radius = 0) for crisp vinyl sleeve / portrait edges
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.fillStyle = theme.tileMat;
    ctx.fill();
    ctx.clip();

    const iw = img ? (img.naturalWidth || img.width || 0) : 0;
    const ih = img ? (img.naturalHeight || img.height || 0) : 0;
    if (img && iw > 0 && ih > 0) {
      const scale = Math.max(size / iw, size / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = theme.tileBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    ctx.restore();
  }

  function pickOptimalGridCols(count, availW, availH, gap, capH, minCols = 1, maxCols = 10, avoidOrphans = false) {
    if (count <= 1) return 1;
    let bestCols = Math.min(count, maxCols);
    let bestScore = -Infinity;
    const upper = Math.min(count, maxCols);
    for (let cols = Math.max(1, minCols); cols <= upper; cols++) {
      const rows = Math.ceil(count / cols);
      const maxW = Math.floor((availW - gap * (cols - 1)) / cols);
      const maxH = Math.floor((availH - gap * (rows - 1)) / rows) - capH;
      const size = Math.min(maxW, maxH);
      if (size <= 0) continue;
      let score = size;
      if (avoidOrphans && rows > 1) {
        const rem = count % cols;
        if (rem === 0) {
          score += size * 0.14; // reward perfectly filled rows
        } else if (rem === 1) {
          score -= size * 0.25; // strongly penalize a lonely 1-tile last row
        } else if (rem === 2 && cols >= 6) {
          score -= size * 0.1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestCols = cols;
      }
    }
    return bestCols;
  }

  function formatArtistStatsSub(item) {
    const parts = [];
    if (item.avgRating && Number(item.avgRating) > 0) {
      parts.push(`${Number(item.avgRating).toFixed(2)} ★`);
    }
    if (item.spinsCount > 0) {
      parts.push(`${item.spinsCount} ${item.spinsCount === 1 ? "spin" : "spins"}`);
    }
    return parts.join(" · ");
  }

  function drawArtistTileCaption(ctx, item, x, y, tileW, theme, compact = false) {
    const nameSize = compact ? 9.5 : Math.max(10, Math.min(12.5, Math.round(tileW * 0.1)));
    const subSize = compact ? 8.5 : Math.max(9, Math.min(10.5, Math.round(tileW * 0.085)));
    ctx.save();
    ctx.textBaseline = "top";
    ctx.fillStyle = theme.ink;
    ctx.font = `700 ${nameSize}px ${theme.bodyFont}`;
    ctx.fillText(truncate(ctx, item.artist || "", tileW), x, y + 4);

    const sub = formatArtistStatsSub(item);
    if (sub) {
      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 ${subSize}px ${theme.monoFont}`;
      ctx.fillText(truncate(ctx, sub, tileW), x, y + 4 + nameSize + 3);
    }
    ctx.restore();
  }

  function drawRankBadge(ctx, rank, x, y, tileSize, theme) {
    const isTop3 = rank <= 3;
    const h = Math.max(15, Math.min(22, Math.round(tileSize * 0.17)));
    const fontSize = Math.max(9, Math.min(12, Math.round(h * 0.58)));
    const padX = Math.max(4, Math.round(h * 0.34));
    const label = `#${rank}`;
    ctx.save();
    ctx.font = `700 ${fontSize}px ${theme.monoFont}`;
    const tw = ctx.measureText(label).width;
    const w = Math.ceil(tw + padX * 2);
    const bx = x + 4;
    const by = y + 4;
    roundRect(ctx, bx, by, w, h, theme.id === "terminal" ? 2 : 4);
    ctx.fillStyle = isTop3 ? theme.accent : theme.badgeBg;
    ctx.fill();
    ctx.fillStyle = isTop3 && theme.id === "terminal" ? "#041009" : theme.badgeText;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(label, bx + w / 2, by + h / 2 + 0.5);
    ctx.restore();
  }

  function drawBackground(ctx, w, h, theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (theme.id === "terminal") {
      // Subtle CRT scanlines
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
      ctx.restore();
    } else if (theme.id === "editorial") {
      // Subtle archival border frame
      ctx.save();
      ctx.strokeStyle = "rgba(20, 20, 19, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(18.5, 18.5, w - 37, h - 37);
      ctx.restore();
    }
  }

  function computeMiniStats(payload) {
    const items = Array.isArray(payload && payload.items) ? payload.items : [];
    const isAlbums = !payload || payload.dataset !== "artists";
    const count = items.length;

    // Deterministic 4-hex checksum for Retro CRT telemetry
    let h = 0x811c9dc5;
    for (let i = 0; i < items.length; i++) {
      const s = `${items[i].rank}:${items[i].artist || ""}:${items[i].title || ""}`;
      for (let j = 0; j < s.length; j++) {
        h ^= s.charCodeAt(j);
        h = Math.imul(h, 0x01000193);
      }
    }
    const crc = ((h >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, "0");

    if (isAlbums) {
      const artistSet = new Set();
      let minYear = Infinity;
      let maxYear = -Infinity;
      const decadeCounts = new Map();
      for (const it of items) {
        const a = String(it.artist || "").trim().toLowerCase();
        if (a) artistSet.add(a);
        const y = parseInt(it.year, 10);
        if (Number.isFinite(y) && y >= 1900 && y <= 2100) {
          if (y < minYear) minYear = y;
          if (y > maxYear) maxYear = y;
          const dec = Math.floor(y / 10) * 10;
          decadeCounts.set(dec, (decadeCounts.get(dec) || 0) + 1);
        }
      }
      let peakDec = null;
      let peakDecCount = 0;
      for (const [dec, c] of decadeCounts.entries()) {
        if (c > peakDecCount) {
          peakDecCount = c;
          peakDec = dec;
        }
      }
      const parts = [];
      if (artistSet.size > 0) parts.push(`${artistSet.size} ARTISTS`);
      const span = Number.isFinite(minYear) && Number.isFinite(maxYear)
        ? (minYear === maxYear ? String(minYear) : `${minYear}–${maxYear}`)
        : "";
      if (span) parts.push(span);
      const compactSummary = parts.join(" · ") || `${count} ALBUMS`;
      const fullParts = [...parts];
      if (peakDec !== null) fullParts.push(`PEAK ${peakDec}s`);
      const summary = fullParts.join(" · ") || `${count} ALBUMS`;
      const dosParts = [`STATUS: OK`, `${count} REC`];
      if (artistSet.size > 0) dosParts.push(`${artistSet.size} ARTISTS`);
      if (span) dosParts.push(`SPAN ${span.replace("–", "-")}`);
      dosParts.push(`CRC:${crc}`);
      return {
        summary,
        compactSummary,
        dosStatus: dosParts.join(" // "),
        crc
      };
    }

    let totalSpins = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    for (const it of items) {
      if (Number(it.spinsCount) > 0) totalSpins += Number(it.spinsCount);
      if (Number(it.avgRating) > 0) {
        ratingSum += Number(it.avgRating);
        ratingCount++;
      }
    }
    const meanAvg = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(2) : null;
    const parts = [];
    if (totalSpins > 0) parts.push(`${totalSpins} SPINS`);
    if (meanAvg) parts.push(`AVG ${meanAvg} ★`);
    const compactSummary = parts.join(" · ") || `${count} ARTISTS`;
    const summary = parts.length ? `${count} ARTISTS · ${compactSummary}` : `${count} ARTISTS`;
    const dosParts = [`STATUS: OK`, `${count} ARTISTS`];
    if (totalSpins > 0) dosParts.push(`${totalSpins} SPINS`);
    if (meanAvg) dosParts.push(`AVG ${meanAvg}*`);
    dosParts.push(`CRC:${crc}`);
    return {
      summary,
      compactSummary,
      dosStatus: dosParts.join(" // "),
      crc
    };
  }

  function drawHeader(ctx, x, y, w, payload, theme, opts = {}) {
    const { compact = false, storyHero = false } = opts;
    const headerH = storyHero ? 136 : (compact ? 108 : 124);
    const isAlbums = payload.dataset === "albums";
    const defaultTitle = isAlbums
      ? `Sosa's Top ${payload.items.length} Albums`
      : `Sosa's Top ${payload.items.length} Artists`;
    const titleText = payload.title || defaultTitle;
    const rawDateStr = payload.editionDate
      ? String(payload.editionDate)
      : new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const dateStr = payload.editionLabel
      ? `${String(payload.editionLabel)} · ${rawDateStr}`
      : rawDateStr;
    const stats = computeMiniStats(payload);

    ctx.save();
    if (theme.chrome === "aero") {
      roundRect(ctx, x, y, w, headerH, 8);
      const hg = ctx.createLinearGradient(x, y, x, y + headerH);
      hg.addColorStop(0, theme.headerBgTop);
      hg.addColorStop(1, theme.headerBgBottom);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.fillRect(x + 1, y + 1, w - 2, 1);

      // Emerald orb
      const orbR = compact ? 8.5 : 10;
      const orbX = x + 22;
      const orbY = y + 20;
      const og = ctx.createRadialGradient(orbX - 3, orbY - 3, 1, orbX, orbY, orbR);
      og.addColorStop(0, "#6ee7b7");
      og.addColorStop(0.55, "#10b981");
      og.addColorStop(1, "#047857");
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fillStyle = og;
      ctx.fill();

      // Authentic Windows 7 Aero Glass Joined Window Controls
      const bwH = 20;
      const bwY = y + 10;
      const wMin = 27;
      const wMax = 27;
      const wClose = 40;
      const totalBW = wMin + wMax + wClose;
      const bwX = x + w - 12 - totalBW;

      ctx.save();
      roundRect(ctx, bwX, bwY, totalBW, bwH, 4);
      ctx.clip();

      const stdGrad = ctx.createLinearGradient(0, bwY, 0, bwY + bwH);
      stdGrad.addColorStop(0, "rgba(255,255,255,0.92)");
      stdGrad.addColorStop(0.48, "rgba(214,234,248,0.74)");
      stdGrad.addColorStop(0.52, "rgba(178,212,236,0.76)");
      stdGrad.addColorStop(1, "rgba(210,234,248,0.88)");
      ctx.fillStyle = stdGrad;
      ctx.fillRect(bwX, bwY, wMin + wMax, bwH);

      const closeGrad = ctx.createLinearGradient(0, bwY, 0, bwY + bwH);
      closeGrad.addColorStop(0, "#f5a69d");
      closeGrad.addColorStop(0.48, "#e16557");
      closeGrad.addColorStop(0.52, "#c73526");
      closeGrad.addColorStop(1, "#e26d61");
      ctx.fillStyle = closeGrad;
      ctx.fillRect(bwX + wMin + wMax, bwY, wClose, bwH);

      ctx.strokeStyle = "rgba(46, 94, 136, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bwX + wMin + 0.5, bwY);
      ctx.lineTo(bwX + wMin + 0.5, bwY + bwH);
      ctx.moveTo(bwX + wMin + wMax + 0.5, bwY);
      ctx.lineTo(bwX + wMin + wMax + 0.5, bwY + bwH);
      ctx.stroke();

      ctx.strokeStyle = "#103252";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bwX + 9, bwY + 13);
      ctx.lineTo(bwX + 18, bwY + 13);
      ctx.stroke();
      ctx.strokeRect(bwX + wMin + 9, bwY + 6.5, 9, 7);

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.7;
      const clX = bwX + wMin + wMax + wClose / 2;
      const clY = bwY + bwH / 2;
      ctx.beginPath();
      ctx.moveTo(clX - 4, clY - 3.5);
      ctx.lineTo(clX + 4, clY + 3.5);
      ctx.moveTo(clX + 4, clY - 3.5);
      ctx.lineTo(clX - 4, clY + 3.5);
      ctx.stroke();
      ctx.restore();

      roundRect(ctx, bwX, bwY, totalBW, bwH, 4);
      ctx.strokeStyle = "rgba(46, 94, 136, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10px ${theme.monoFont}`;
      ctx.textBaseline = "middle";
      ctx.fillText(truncate(ctx, `SOSASPEAKS.ORG/TOP100  ·  ${dateStr.toUpperCase()}`, bwX - (orbX + orbR + 20)), orbX + orbR + 10, orbY);

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 48 : (compact ? 32 : 40);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, titleText, w - 40), x + 20, y + (compact ? 42 : 44));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, compact ? stats.compactSummary : stats.summary, w - 40), x + 20, y + headerH - 12);
    } else if (theme.chrome === "dos") {
      ctx.fillStyle = theme.headerBgTop;
      ctx.fillRect(x, y, w, headerH);
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, headerH - 1.5);

      ctx.fillStyle = theme.accent;
      ctx.fillRect(x, y, w, 22);
      ctx.fillStyle = "#041009";
      ctx.font = `700 11px ${theme.monoFont}`;
      ctx.textBaseline = "middle";
      const filePath = isAlbums
        ? `C:\\SOSASPEAKS\\TOP100\\TOP${payload.items.length}_ALBUMS.DAT`
        : `C:\\SOSASPEAKS\\TOP100\\TOP${payload.items.length}_ARTISTS.DAT`;
      ctx.fillText(truncate(ctx, filePath, w - 126), x + 12, y + 11);
      ctx.textAlign = "right";
      ctx.fillText("[ _ ][ □ ][ X ]", x + w - 10, y + 11);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 34 : (compact ? 22 : 28);
      ctx.font = `700 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, `> ${titleText.toUpperCase()}`, w - 28), x + 14, y + (storyHero ? 42 : (compact ? 38 : 42)));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, `${stats.dosStatus} // ${dateStr.toUpperCase()}`, w - 28), x + 14, y + headerH - 14);
    } else if (theme.chrome === "editorial") {
      ctx.fillStyle = theme.ink;
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y + 5, w, 0.75);

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10px ${theme.monoFont}`;
      ctx.textBaseline = "top";
      ctx.fillText("SOSASPEAKS.ORG/TOP100", x, y + 13);
      ctx.textAlign = "right";
      ctx.fillText(dateStr.toUpperCase(), x + w, y + 13);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 50 : (compact ? 34 : 42);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, titleText, w - 16), x, y + (compact ? 36 : 38));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, compact ? stats.compactSummary : stats.summary, w), x, y + headerH - 12);

      ctx.fillStyle = theme.rule;
      ctx.fillRect(x, y + headerH - 1, w, 1);
    } else {
      roundRect(ctx, x, y, w, headerH, 6);
      ctx.fillStyle = theme.headerBgTop;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10px ${theme.monoFont}`;
      ctx.textBaseline = "top";
      ctx.fillText("SOSASPEAKS.ORG/TOP100", x + 18, y + 14);
      ctx.textAlign = "right";
      ctx.fillText(dateStr.toUpperCase(), x + w - 18, y + 14);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 48 : (compact ? 32 : 40);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, titleText, w - 36), x + 18, y + (compact ? 38 : 40));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, compact ? stats.compactSummary : stats.summary, w - 36), x + 18, y + headerH - 13);
    }
    ctx.restore();
    return headerH;
  }

  function formatLegendEntry(item, isAlbums) {
    if (isAlbums) {
      const yr = item.year ? ` (${item.year})` : "";
      return `${item.artist} — ${item.title}${yr}`;
    }
    const sub = formatArtistStatsSub(item);
    return sub ? `${item.artist} · ${sub}` : item.artist;
  }

  function measureLegendHeight(itemCount, cols, rowH) {
    if (!itemCount) return 0;
    const rows = Math.ceil(itemCount / cols);
    return 38 + rows * rowH + 14;
  }

  function drawLegendBlock(ctx, x, y, w, items, isAlbums, theme, { cols = 4, rowH = 18 } = {}) {
    if (!items.length) return 0;
    const rows = Math.ceil(items.length / cols);
    const totalH = measureLegendHeight(items.length, cols, rowH);
    const padX = 16;
    const colGap = 16;
    const colW = (w - padX * 2 - colGap * (cols - 1)) / cols;

    ctx.save();
    roundRect(ctx, x, y, w, totalH, theme.id === "terminal" ? 2 : 7);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.font = `700 10px ${theme.monoFont}`;
    ctx.textBaseline = "top";
    ctx.fillText(
      isAlbums ? "RANKED INDEX  ·  ALBUMS" : "RANKED INDEX  ·  ARTISTS",
      x + padX,
      y + 12
    );

    ctx.fillStyle = theme.rule;
    ctx.fillRect(x + padX, y + 29, w - padX * 2, 1);

    const startY = y + 38;
    for (let i = 0; i < items.length; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const cx = x + padX + col * (colW + colGap);
      const cy = startY + row * rowH;
      const item = items[i];
      const rankStr = String(item.rank).padStart(2, "0");

      ctx.font = `700 10px ${theme.monoFont}`;
      ctx.fillStyle = item.rank <= 3 ? theme.accent : theme.inkFaint;
      ctx.textBaseline = "middle";
      ctx.fillText(rankStr, cx, cy + rowH / 2);

      const textX = cx + 22;
      ctx.font = `600 10.5px ${theme.bodyFont}`;
      ctx.fillStyle = theme.ink;
      ctx.fillText(truncate(ctx, formatLegendEntry(item, isAlbums), colW - 24), textX, cy + rowH / 2);
    }

    ctx.restore();
    return totalH;
  }

  function drawFooter(ctx, x, y, w, theme, payload) {
    const count = payload && Array.isArray(payload.items) ? payload.items.length : 0;
    const stats = computeMiniStats(payload || { dataset: "albums", items: [] });
    const dateStr = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase();

    ctx.save();
    ctx.fillStyle = theme.rule;
    ctx.fillRect(x, y, w, 1);
    ctx.font = `600 10px ${theme.monoFont}`;
    ctx.fillStyle = theme.inkFaint;
    ctx.textBaseline = "top";
    if (theme.chrome === "dos") {
      ctx.fillText("C:\\SOSASPEAKS\\TOP100> EXPORT --PNG --OK", x, y + 8);
      ctx.textAlign = "right";
      ctx.fillText(`MEM 640K OK · ${count} ENTRIES · BAUD 9600 · EOF`, x + w, y + 8);
    } else {
      ctx.fillText("sosaspeaks.org/top100", x, y + 8);
      ctx.textAlign = "right";
      ctx.fillText(`${stats.compactSummary}  ·  ${dateStr}`, x + w, y + 8);
    }
    ctx.restore();
  }

  // ==========================================================================
  // FORMAT 1: FULL CHART POSTER (1440 x auto @2x)
  // ==========================================================================
  function layoutPoster(payload, theme, options) {
    const W = 1440;
    const pad = 42;
    const innerW = W - pad * 2;
    const items = payload.items;
    const count = items.length;
    const isArtists = payload.dataset === "artists";
    const showArtistCap = isArtists && options.showArtistMeta;
    const cols = showArtistCap ? (count <= 15 ? 5 : 5) : (count <= 10 ? 5 : count <= 25 ? 5 : 10);
    const gap = cols >= 10 ? 10 : 14;
    const tileSize = Math.floor((innerW - gap * (cols - 1)) / cols);
    const capH = showArtistCap ? 34 : 0;
    const rowStep = tileSize + capH + gap;
    const rows = Math.max(1, Math.ceil(count / cols));
    const gridH = rows * (tileSize + capH) + (rows - 1) * gap;
    const headerH = options.showHeader ? 124 : 0;
    const legendCols = count <= 25 ? 2 : count <= 50 ? 3 : 4;
    const legendH = options.showLegend ? measureLegendHeight(count, legendCols, 18) : 0;
    const footerH = options.showFooter ? 32 : 0;
    const H = pad + (headerH ? headerH + 22 : 0) + gridH + (legendH ? 22 + legendH : 0) + (footerH ? 20 + footerH : 0) + pad - (footerH ? 10 : 0);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        if (options.showHeader) {
          cy += drawHeader(ctx, pad, cy, innerW, payload, theme);
          cy += 22;
        }

        const gridTotalW = cols * tileSize + (cols - 1) * gap;
        const gridStartX = pad + Math.floor((innerW - gridTotalW) / 2);
        const radius = theme.id === "terminal" ? 1 : 4;

        items.forEach((item, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const tx = gridStartX + c * (tileSize + gap);
          const ty = cy + r * rowStep;
          drawCover(ctx, images.get(item.rank), tx, ty, tileSize, radius, theme);
          if (options.showRanks) {
            drawRankBadge(ctx, item.rank, tx, ty, tileSize, theme);
          }
          if (showArtistCap) {
            drawArtistTileCaption(ctx, item, tx, ty + tileSize, tileSize, theme, false);
          }
        });

        cy += gridH;
        if (options.showLegend && legendH > 0) {
          cy += 22;
          cy += drawLegendBlock(ctx, pad, cy, innerW, items, payload.dataset === "albums", theme, {
            cols: legendCols,
            rowH: 18
          });
        }
        if (options.showFooter) {
          cy += 20;
          drawFooter(ctx, pad, cy, innerW, theme, payload);
        }
      }
    };
  }

  // ==========================================================================
  // FORMAT 2: TIERED TOPSTER (Supports ALL selected items: 3..100!)
  // Weighted tiers: Top 5 (5/row) -> #6-17 (6/row) -> #18-41 (8/row) -> #42+ (10/row)
  // ==========================================================================
  function layoutTopster(payload, theme, options) {
    const W = 1440;
    const pad = 42;
    const innerW = W - pad * 2;
    const isArtists = payload.dataset === "artists";
    const showArtistCap = isArtists && options.showArtistMeta;
    const items = payload.items;

    const tiers = showArtistCap
      ? [
          { items: items.slice(0, 5), cols: Math.min(5, items.length), gap: 14 },
          { items: items.slice(5, 17), cols: 6, gap: 12 },
          { items: items.slice(17), cols: 7, gap: 10 }
        ].filter((t) => t.items.length > 0)
      : [
          { items: items.slice(0, 5), cols: Math.min(5, items.length), gap: 14 },
          { items: items.slice(5, 17), cols: 6, gap: 12 },
          { items: items.slice(17, 41), cols: 8, gap: 10 },
          { items: items.slice(41), cols: 10, gap: 9 }
        ].filter((t) => t.items.length > 0);

    let gridH = 0;
    const tierMetrics = tiers.map((t, ti) => {
      const tileSize = Math.floor((innerW - t.gap * (t.cols - 1)) / t.cols);
      const capH = showArtistCap ? 30 : 0;
      const rows = Math.ceil(t.items.length / t.cols);
      const h = rows * (tileSize + capH) + (rows - 1) * t.gap;
      if (ti > 0) gridH += 16;
      const offsetY = gridH;
      gridH += h;
      return { ...t, tileSize, capH, rows, h, offsetY };
    });

    const headerH = options.showHeader ? 124 : 0;
    const legendCols = items.length <= 20 ? 2 : 3;
    const legendH = options.showLegend ? measureLegendHeight(items.length, legendCols, 18) : 0;
    const footerH = options.showFooter ? 32 : 0;
    const H = pad + (headerH ? headerH + 22 : 0) + gridH + (legendH ? 22 + legendH : 0) + (footerH ? 20 + footerH : 0) + pad - (footerH ? 10 : 0);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        if (options.showHeader) {
          cy += drawHeader(ctx, pad, cy, innerW, { ...payload, items }, theme);
          cy += 22;
        }

        const radius = theme.id === "terminal" ? 1 : 4;
        tierMetrics.forEach((tier) => {
          const rowTotalW = tier.cols * tier.tileSize + (tier.cols - 1) * tier.gap;
          const startX = pad + Math.floor((innerW - rowTotalW) / 2);
          tier.items.forEach((item, i) => {
            const r = Math.floor(i / tier.cols);
            const c = i % tier.cols;
            const tx = startX + c * (tier.tileSize + tier.gap);
            const ty = cy + tier.offsetY + r * (tier.tileSize + tier.capH + tier.gap);
            drawCover(ctx, images.get(item.rank), tx, ty, tier.tileSize, radius, theme);
            if (options.showRanks) {
              drawRankBadge(ctx, item.rank, tx, ty, tier.tileSize, theme);
            }
            if (showArtistCap) {
              drawArtistTileCaption(ctx, item, tx, ty + tier.tileSize, tier.tileSize, theme, tier.cols >= 6);
            }
          });
        });

        cy += gridH;
        if (options.showLegend && legendH > 0) {
          cy += 22;
          cy += drawLegendBlock(ctx, pad, cy, innerW, items, payload.dataset === "albums", theme, {
            cols: legendCols,
            rowH: 18
          });
        }
        if (options.showFooter) {
          cy += 20;
          drawFooter(ctx, pad, cy, innerW, theme, payload);
        }
      }
    };
  }

  // ==========================================================================
  // FORMAT 3: SQUARE 1:1 SOCIAL CARD (1080 x 1080 @2x)
  // Top <=10: Hero #1 + #2/#3 + #4-10 List. >10: Crisp Square Mosaic of all N.
  // ==========================================================================
  function layoutSquare(payload, theme, options) {
    const W = 1080;
    const H = 1080;
    const pad = 34;
    const innerW = W - pad * 2;
    const items = payload.items;
    const isAlbums = payload.dataset === "albums";
    const isArtists = !isAlbums;
    const showArtistCap = isArtists && options.showArtistMeta && items.length <= 36;

    if (items.length > 10) {
      return {
        width: W,
        height: H,
        draw(ctx, images) {
          drawBackground(ctx, W, H, theme);
          let cy = pad;
          if (options.showHeader) {
            cy += drawHeader(ctx, pad, cy, innerW, payload, theme, { compact: true });
          }
          cy += 16;

          const availH = H - cy - pad - 24;
          const gap = items.length > 50 ? 6 : 8;
          const capH = showArtistCap ? 24 : 0;
          const cols = pickOptimalGridCols(items.length, innerW, availH, gap, capH, 3, 10);
          const rows = Math.ceil(items.length / cols);
          const tileSize = Math.max(36, Math.min(
            Math.floor((innerW - gap * (cols - 1)) / cols),
            Math.floor((availH - gap * (rows - 1)) / rows) - capH
          ));
          const gridW = cols * tileSize + (cols - 1) * gap;
          const gridH = rows * (tileSize + capH) + (rows - 1) * gap;
          const gx = pad + Math.floor((innerW - gridW) / 2);
          const gy = cy + Math.max(0, Math.floor((availH - gridH) / 2));

          items.forEach((item, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const tx = gx + c * (tileSize + gap);
            const ty = gy + r * (tileSize + capH + gap);
            drawCover(ctx, images.get(item.rank), tx, ty, tileSize, 0, theme);
            if (options.showRanks && tileSize >= 64) {
              drawRankBadge(ctx, item.rank, tx, ty, tileSize, theme);
            }
            if (showArtistCap) {
              drawArtistTileCaption(ctx, item, tx, ty + tileSize, tileSize, theme, true);
            }
          });
          if (options.showFooter) {
            drawFooter(ctx, pad, H - pad - 18, innerW, theme, payload);
          }
        }
      };
    }

    const top10 = items.slice(0, 10);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        if (options.showHeader) {
          cy += drawHeader(ctx, pad, cy, innerW, { ...payload, items: top10 }, theme, { compact: true });
        }
        cy += 18;

        const radius = theme.id === "terminal" ? 2 : 6;
        // Left: #1 Hero Cover + #2/#3 Pair; Right: #4–#10 Ranked List + Covers
        const leftW = 452;
        const rightX = pad + leftW + 22;
        const rightW = innerW - leftW - 22;

        if (top10[0]) {
          const heroSize = leftW;
          drawCover(ctx, images.get(top10[0].rank), pad, cy, heroSize, radius, theme);
          if (options.showRanks) drawRankBadge(ctx, 1, pad, cy, heroSize, theme);

          // #1 Caption Bar
          const capY = cy + heroSize + 12;
          ctx.fillStyle = theme.accent;
          ctx.font = `700 10px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillText("NO. 01  ·  ALL-TIME CROWN", pad, capY);
          ctx.fillStyle = theme.ink;
          ctx.font = `400 28px ${theme.displayFont}`;
          ctx.fillText(truncate(ctx, isAlbums ? top10[0].title : top10[0].artist, leftW), pad, capY + 14);
          ctx.fillStyle = theme.inkMuted;
          ctx.font = `600 13px ${theme.bodyFont}`;
          const sub1 = isAlbums
            ? `${top10[0].artist}${top10[0].year ? ` · ${top10[0].year}` : ""}`
            : (top10[0].topAlbum ? `Signature: ${top10[0].topAlbum}` : `${top10[0].spinsCount || 0} logged spins`);
          ctx.fillText(truncate(ctx, sub1, leftW), pad, capY + 48);

          // #2 & #3 Thumbnails below #1 caption
          const pairY = capY + 78;
          const pairGap = 14;
          const pairSize = Math.floor((leftW - pairGap) / 2);
          [top10[1], top10[2]].forEach((it, idx) => {
            if (!it) return;
            const px = pad + idx * (pairSize + pairGap);
            drawCover(ctx, images.get(it.rank), px, pairY, pairSize, radius, theme);
            if (options.showRanks) drawRankBadge(ctx, it.rank, px, pairY, pairSize, theme);
            ctx.fillStyle = theme.ink;
            ctx.font = `700 12px ${theme.bodyFont}`;
            ctx.textBaseline = "top";
            ctx.fillText(truncate(ctx, isAlbums ? it.title : it.artist, pairSize), px, pairY + pairSize + 7);
            ctx.fillStyle = theme.inkMuted;
            ctx.font = `600 10.5px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, isAlbums ? it.artist : `${it.spinsCount || 0} spins`, pairSize), px, pairY + pairSize + 24);
          });
        }

        // Right Column: #4 to #10 clean archival list with covers
        const listItems = top10.slice(3, 10);
        const listCardH = H - cy - pad - 34;
        roundRect(ctx, rightX, cy, rightW, listCardH, theme.id === "terminal" ? 2 : 8);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const rowPad = 14;
        const rowH = Math.floor((listCardH - rowPad * 2) / Math.max(1, listItems.length));
        const thumbS = Math.min(78, rowH - 16);

        listItems.forEach((item, i) => {
          const ry = cy + rowPad + i * rowH;
          if (i > 0) {
            ctx.fillStyle = theme.rule;
            ctx.fillRect(rightX + 14, ry, rightW - 28, 1);
          }
          const imgY = ry + Math.floor((rowH - thumbS) / 2);
          drawCover(ctx, images.get(item.rank), rightX + 14, imgY, thumbS, 4, theme);

          const tx = rightX + 14 + thumbS + 14;
          const tw = rightW - (thumbS + 42);
          ctx.fillStyle = theme.accent;
          ctx.font = `700 11px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillText(`#${String(item.rank).padStart(2, "0")}`, tx, imgY + 6);

          ctx.fillStyle = theme.ink;
          ctx.font = `700 15px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, isAlbums ? item.title : item.artist, tw), tx, imgY + 23);

          ctx.fillStyle = theme.inkMuted;
          ctx.font = `500 12px ${theme.bodyFont}`;
          const sub = isAlbums
            ? `${item.artist}${item.year ? ` (${item.year})` : ""}`
            : (item.topAlbum || `${item.spinsCount || 0} spins`);
          ctx.fillText(truncate(ctx, sub, tw), tx, imgY + 45);
        });

        if (options.showFooter) {
          drawFooter(ctx, pad, H - pad - 22, innerW, theme, { ...payload, items: top10 });
        }
      }
    };
  }

  // ==========================================================================
  // FORMAT 4: VERTICAL STORY 9:16 (1080 x 1920 @2x — IG Safe-Zone Optimized)
  // Top 220px & Bottom 210px kept clear for Instagram header & reply bar.
  // ==========================================================================
  function layoutStory(payload, theme, options) {
    const W = 1080;
    const H = 1920;
    const sidePad = 42;
    const topSafe = 220;
    const bottomSafe = 210;
    const innerW = W - sidePad * 2;
    const items = payload.items;
    const isAlbums = payload.dataset === "albums";
    const isArtists = !isAlbums;
    const showArtistCap = isArtists && options.showArtistMeta && items.length <= 50;

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = topSafe;
        if (options.showHeader) {
          cy += drawHeader(ctx, sidePad, cy, innerW, payload, theme, { storyHero: true });
        }
        cy += 20;

        const footerH = 26;
        const top3StripH = items.length > 10 ? 138 : 0;
        const safeBottomY = H - bottomSafe;
        const availGridH = safeBottomY - footerH - (top3StripH ? top3StripH + 16 : 0) - cy;

        // Dynamically pick the column count that maximizes square tile size inside IG safe zone
        const count = items.length;
        const gap = count > 60 ? 6 : count > 25 ? 8 : 12;
        const capH = showArtistCap ? 26 : 0;
        const cols = count === 100
          ? 10
          : pickOptimalGridCols(count, innerW, availGridH, gap, capH, count <= 4 ? 2 : 3, count > 60 ? 10 : 8);
        const rows = Math.max(1, Math.ceil(count / cols));
        const maxTileW = Math.floor((innerW - gap * (cols - 1)) / cols);
        const maxTileH = Math.floor((availGridH - gap * (rows - 1)) / rows) - capH;
        const tileSize = Math.max(40, Math.min(maxTileW, maxTileH));

        const gridTotalW = cols * tileSize + (cols - 1) * gap;
        const gridTotalH = rows * (tileSize + capH) + (rows - 1) * gap;
        const startX = sidePad + Math.floor((innerW - gridTotalW) / 2);
        const startY = cy + Math.max(0, Math.floor((availGridH - gridTotalH) / 2));

        items.forEach((item, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const tx = startX + c * (tileSize + gap);
          const ty = startY + r * (tileSize + capH + gap);
          drawCover(ctx, images.get(item.rank), tx, ty, tileSize, 0, theme);
          if (options.showRanks && tileSize >= 64) {
            drawRankBadge(ctx, item.rank, tx, ty, tileSize, theme);
          }
          if (showArtistCap) {
            drawArtistTileCaption(ctx, item, tx, ty + tileSize, tileSize, theme, true);
          }
        });

        // Compact Top-3 Podium Strip inside IG safe zone
        if (top3StripH > 0) {
          const stripY = safeBottomY - footerH - top3StripH - 8;
          roundRect(ctx, sidePad, stripY, innerW, top3StripH, theme.id === "terminal" ? 2 : 8);
          ctx.fillStyle = theme.cardBg;
          ctx.fill();
          ctx.strokeStyle = theme.cardBorder;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = theme.accent;
          ctx.font = `700 10px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillText(isAlbums ? "TOP 3 ALBUMS" : "TOP 3 ARTISTS", sidePad + 14, stripY + 11);

          const colW = Math.floor((innerW - 28 - 20) / 3);
          items.slice(0, 3).forEach((item, i) => {
            const cx = sidePad + 14 + i * (colW + 10);
            const rowY = stripY + 34;
            const thumbS = 84;
            drawCover(ctx, images.get(item.rank), cx, rowY, thumbS, 0, theme);
            const tx = cx + thumbS + 10;
            const tw = colW - thumbS - 12;
            ctx.fillStyle = theme.accent;
            ctx.font = `700 10.5px ${theme.monoFont}`;
            ctx.fillText(`#0${item.rank}`, tx, rowY + 4);
            ctx.fillStyle = theme.ink;
            ctx.font = `700 13.5px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, isAlbums ? item.title : item.artist, tw), tx, rowY + 22);
            ctx.fillStyle = theme.inkMuted;
            ctx.font = `500 11px ${theme.bodyFont}`;
            const sub = isAlbums ? `${item.artist}${item.year ? ` (${item.year})` : ""}` : formatArtistStatsSub(item);
            ctx.fillText(truncate(ctx, sub, tw), tx, rowY + 42);
          });
        }

        if (options.showFooter) {
          drawFooter(ctx, sidePad, safeBottomY - footerH + 4, innerW, theme, payload);
        }
      }
    };
  }

  // ==========================================================================
  // FORMAT 5: DESKTOP WALLPAPER 16:9 (2560 x 1440 @1x QHD)
  // ==========================================================================
  function layoutWallpaper(payload, theme, options) {
    const W = 2560;
    const H = 1440;
    const pad = 52;
    const innerW = W - pad * 2;
    const items = payload.items;
    const isAlbums = payload.dataset === "albums";
    const isArtists = !isAlbums;
    const showArtistCap = isArtists && options.showArtistMeta;
    const radius = theme.id === "terminal" ? 2 : 5;

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);

        if (options.showLegend) {
          // Split 16:9 Wallpaper: Left = crisp cover mosaic, Right = Masthead + Ranked Legend
          const leftW = 1220;
          const rightX = pad + leftW + 38;
          const rightW = innerW - leftW - 38;
          const availH = H - pad * 2 - 26;

          const count = items.length;
          const capH = showArtistCap ? 26 : 0;
          const gap = count >= 50 ? 8 : 10;
          const cols = count === 100
            ? 10
            : count === 50
            ? 10
            : pickOptimalGridCols(count, leftW, availH, gap, capH, count <= 4 ? 2 : 3, 10, true);
          const rows = Math.max(1, Math.ceil(count / cols));
          const tileSize = Math.min(
            Math.floor((leftW - gap * (cols - 1)) / cols),
            Math.floor((availH - gap * (rows - 1)) / rows) - capH
          );
          const gridW = cols * tileSize + (cols - 1) * gap;
          const gridH = rows * (tileSize + capH) + (rows - 1) * gap;
          const gx = pad + Math.floor((leftW - gridW) / 2);
          const gy = pad + Math.floor((availH - gridH) / 2);

          items.forEach((item, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const tx = gx + c * (tileSize + gap);
            const ty = gy + r * (tileSize + capH + gap);
            drawCover(ctx, images.get(item.rank), tx, ty, tileSize, radius, theme);
            if (options.showRanks && tileSize >= 64) {
              drawRankBadge(ctx, item.rank, tx, ty, tileSize, theme);
            }
            if (showArtistCap) {
              drawArtistTileCaption(ctx, item, tx, ty + tileSize, tileSize, theme, true);
            }
          });

          let ry = pad;
          if (options.showHeader) {
            ry += drawHeader(ctx, rightX, ry, rightW, payload, theme);
          }
          ry += 20;
          const legendCols = count <= 25 ? 1 : count <= 50 ? 2 : 3;
          const legendAvailH = H - pad - 34 - ry;
          const legendRows = Math.ceil(count / legendCols);
          const rowH = Math.max(16, Math.min(24, Math.floor((legendAvailH - 52) / Math.max(1, legendRows))));
          drawLegendBlock(ctx, rightX, ry, rightW, items, isAlbums, theme, { cols: legendCols, rowH });
          if (options.showFooter) {
            drawFooter(ctx, pad, H - pad - 18, innerW, theme, payload);
          }
        } else {
          // Full-Bleed Widescreen 16:9 Wallpaper (20x5 for Top 100 / 10x5 for Top 50)
          let cy = pad;
          if (options.showHeader) {
            cy += drawHeader(ctx, pad, cy, innerW, payload, theme, { compact: true });
          }
          cy += 22;
          const availH = H - cy - pad - 28;
          const count = items.length;
          const capH = showArtistCap ? 28 : 0;
          const gap = count > 60 ? 8 : 12;
          const cols = count === 100
            ? 20
            : count === 50
            ? 10
            : pickOptimalGridCols(count, innerW, availH, gap, capH, count <= 4 ? 2 : 4, count > 50 ? 20 : 12, true);
          const rows = Math.max(1, Math.ceil(count / cols));
          const tileSize = Math.min(
            Math.floor((innerW - gap * (cols - 1)) / cols),
            Math.floor((availH - gap * (rows - 1)) / rows) - capH
          );
          const gridW = cols * tileSize + (cols - 1) * gap;
          const gridH = rows * (tileSize + capH) + (rows - 1) * gap;
          const gx = pad + Math.floor((innerW - gridW) / 2);
          const gy = cy + Math.floor((availH - gridH) / 2);

          items.forEach((item, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const tx = gx + c * (tileSize + gap);
            const ty = gy + r * (tileSize + capH + gap);
            drawCover(ctx, images.get(item.rank), tx, ty, tileSize, radius, theme);
            if (options.showRanks && tileSize >= 64) {
              drawRankBadge(ctx, item.rank, tx, ty, tileSize, theme);
            }
            if (showArtistCap) {
              drawArtistTileCaption(ctx, item, tx, ty + tileSize, tileSize, theme, true);
            }
          });
          if (options.showFooter) {
            drawFooter(ctx, pad, H - pad - 18, innerW, theme, payload);
          }
        }
      }
    };
  }

  // ==========================================================================
  // PUBLIC API: renderPoster(canvas, payload, options)
  // ==========================================================================
  async function renderPoster(canvas, payload, options = {}) {
    if (!canvas || !payload) return { width: 0, height: 0 };
    const theme = getTheme(options.theme || "aero");
    const format = ["poster", "topster", "square", "story", "wallpaper"].includes(options.format)
      ? options.format
      : "poster";
    // Wallpaper is natively 2560x1440 QHD at 1x (keeps canvas memory fast & crisp)
    const scale = format === "wallpaper" ? 1 : (Number(options.scale) || 2);
    const showLegend = options.showLegend !== false;
    const showRanks = options.showRanks !== false;
    const showArtistMeta = options.showArtistMeta !== false;
    const showHeader = options.showHeader !== false;
    const showFooter = options.showFooter !== false;

    const cleanItems = Array.isArray(payload.items) ? payload.items : [];
    const safePayload = {
      dataset: payload.dataset === "artists" ? "artists" : "albums",
      title: payload.title || "",
      editionLabel: payload.editionLabel || "",
      editionDate: payload.editionDate || "",
      items: cleanItems
    };

    await ensureExportFonts();
    const opts = { showLegend, showRanks, showArtistMeta, showHeader, showFooter };
    const layout =
      format === "topster"
        ? layoutTopster(safePayload, theme, opts)
        : format === "square"
        ? layoutSquare(safePayload, theme, opts)
        : format === "story"
        ? layoutStory(safePayload, theme, opts)
        : format === "wallpaper"
        ? layoutWallpaper(safePayload, theme, opts)
        : layoutPoster(safePayload, theme, opts);

    const neededItems = cleanItems;

    const images = await preloadImages(neededItems);

    canvas.width = Math.round(layout.width * scale);
    canvas.height = Math.round(layout.height * scale);
    canvas.dataset.logicalWidth = String(layout.width);
    canvas.dataset.logicalHeight = String(layout.height);

    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    layout.draw(ctx, images);
    ctx.restore();

    return {
      width: canvas.width,
      height: canvas.height,
      logicalWidth: layout.width,
      logicalHeight: layout.height,
      scale
    };
  }

  window.SosaTop100Export = {
    THEMES,
    renderPoster
  };
})();
