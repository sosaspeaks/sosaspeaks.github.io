// ============================================================================
// SosaSpins Song of the Day — Export Studio Renderer (Day & Week)
// Pure Canvas 2D renderer with 4 themes (Aero, Retro CRT, Editorial, Obsidian)
// Supports Single Day (1:1, 9:16 IG Story, 16:9 Card) and
// Single Week (Week Poster, 1:1 Social, 9:16 IG Story).
// Lazy-loaded on demand from sotd.js.
// ============================================================================
(function () {
  "use strict";

  const THEMES = {
    aero: {
      id: "aero",
      label: "Aero Liner Notes",
      bgTop: "#eef6fc",
      bgBottom: "#d8eaf7",
      cardBg: "rgba(255, 255, 255, 0.88)",
      cardBorder: "rgba(116, 166, 212, 0.58)",
      headerBgTop: "rgba(255, 255, 255, 0.94)",
      headerBgBottom: "rgba(218, 238, 252, 0.86)",
      ink: "#0f172a",
      inkMuted: "#475569",
      inkFaint: "#64748b",
      accent: "#059669",
      accentSoft: "rgba(16, 185, 129, 0.14)",
      rule: "rgba(100, 145, 186, 0.34)",
      tileBorder: "rgba(15, 23, 42, 0.16)",
      tileMat: "#dce7f0",
      badgeBg: "rgba(15, 23, 42, 0.86)",
      badgeText: "#ffffff",
      displayFont: '"Instrument Serif", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "aero"
    },
    terminal: {
      id: "terminal",
      label: "Retro CRT",
      bgTop: "#06110c",
      bgBottom: "#030907",
      cardBg: "rgba(9, 25, 17, 0.92)",
      cardBorder: "rgba(51, 255, 153, 0.42)",
      headerBgTop: "#091b12",
      headerBgBottom: "#07140d",
      ink: "#b7ffd8",
      inkMuted: "#5cd69a",
      inkFaint: "#369467",
      accent: "#33ff99",
      accentSoft: "rgba(51, 255, 153, 0.14)",
      rule: "rgba(51, 255, 153, 0.28)",
      tileBorder: "rgba(51, 255, 153, 0.45)",
      tileMat: "#081910",
      badgeBg: "rgba(4, 15, 9, 0.92)",
      badgeText: "#33ff99",
      displayFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      bodyFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "dos"
    },
    editorial: {
      id: "editorial",
      label: "Editorial Print",
      bgTop: "#f7f4ec",
      bgBottom: "#efeae0",
      cardBg: "#fbf9f4",
      cardBorder: "rgba(28, 25, 23, 0.16)",
      headerBgTop: "#fbf9f4",
      headerBgBottom: "#f4efe4",
      ink: "#141413",
      inkMuted: "#57534e",
      inkFaint: "#78716c",
      accent: "#9f1239",
      accentSoft: "rgba(159, 18, 57, 0.1)",
      rule: "rgba(20, 20, 19, 0.18)",
      tileBorder: "rgba(20, 20, 19, 0.16)",
      tileMat: "#e7e2d7",
      badgeBg: "rgba(20, 20, 19, 0.88)",
      badgeText: "#fbf9f4",
      displayFont: '"Instrument Serif", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "editorial"
    },
    obsidian: {
      id: "obsidian",
      label: "Obsidian Studio",
      bgTop: "#111317",
      bgBottom: "#090a0d",
      cardBg: "rgba(22, 25, 31, 0.94)",
      cardBorder: "rgba(255, 255, 255, 0.1)",
      headerBgTop: "#171a21",
      headerBgBottom: "#12151b",
      ink: "#f4f4f5",
      inkMuted: "#a1a1aa",
      inkFaint: "#71717a",
      accent: "#34d399",
      accentSoft: "rgba(52, 211, 153, 0.14)",
      rule: "rgba(255, 255, 255, 0.1)",
      tileBorder: "rgba(255, 255, 255, 0.14)",
      tileMat: "#1a1d24",
      badgeBg: "rgba(9, 10, 13, 0.88)",
      badgeText: "#f4f4f5",
      displayFont: '"Instrument Serif", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "obsidian"
    }
  };

  const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const FULL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const FULL_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const imageCache = new Map();
  let placeholderImgPromise = null;

  function getTheme(id) {
    return THEMES[id] || THEMES.aero;
  }

  function parseIsoDate(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }

  function formatFullDate(iso) {
    const d = parseIsoDate(iso);
    if (!d) return String(iso || "");
    return `${FULL_DAYS[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  function formatShortDate(iso) {
    const d = parseIsoDate(iso);
    if (!d) return String(iso || "");
    return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  function formatMonthDay(iso) {
    const d = parseIsoDate(iso);
    if (!d) return String(iso || "");
    return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
  }

  function formatWeekRange(days) {
    if (!Array.isArray(days) || !days.length) return "";
    const first = parseIsoDate(days[0].iso);
    const last = parseIsoDate(days[days.length - 1].iso);
    if (!first || !last) return "";
    if (first.getFullYear() !== last.getFullYear()) {
      return `${SHORT_MONTHS[first.getMonth()]} ${first.getDate()}, ${first.getFullYear()} – ${SHORT_MONTHS[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
    }
    if (first.getMonth() === last.getMonth()) {
      return `${FULL_MONTHS[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
    }
    return `${SHORT_MONTHS[first.getMonth()]} ${first.getDate()} – ${SHORT_MONTHS[last.getMonth()]} ${last.getDate()}, ${first.getFullYear()}`;
  }

  async function ensureExportFonts() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.race([
        Promise.allSettled([
          document.fonts.load('400 44px "Instrument Serif"'),
          document.fonts.load('700 14px "Plus Jakarta Sans"'),
          document.fonts.load('600 12px "IBM Plex Mono"')
        ]),
        new Promise((r) => setTimeout(r, 900))
      ]);
    } catch (_) {}
  }

  function getPlaceholderImg() {
    if (placeholderImgPromise) return placeholderImgPromise;
    placeholderImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "assets/images/spins/placeholder.png";
    });
    return placeholderImgPromise;
  }

  function isLocalOrigin() {
    const h = window.location && window.location.hostname ? window.location.hostname : "";
    return (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "[::1]" ||
      (window.location && window.location.protocol === "file:")
    );
  }

  function loadSingleImage(url, useCors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors) img.crossOrigin = "anonymous";
      img.decoding = "async";
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          reject(new Error("timeout"));
        }
      }, 4500);
      img.onload = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (img.naturalWidth > 0) resolve(img);
        else reject(new Error("empty"));
      };
      img.onerror = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(new Error("error"));
      };
      img.src = url;
    });
  }

  async function fetchImageFast(url, timeoutMs = 4500) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        mode: "cors",
        cache: "default",
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) throw new Error("http");
      const blob = await res.blob();
      if (typeof createImageBitmap === "function") {
        return await createImageBitmap(blob);
      }
      const objUrl = URL.createObjectURL(blob);
      try {
        return await loadSingleImage(objUrl, false);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function loadCoverSafe(url) {
    const raw = String(url || "").trim();
    if (!raw) return getPlaceholderImg();
    const isLocal = isLocalOrigin();
    const cacheKey = `${isLocal ? "local" : "prod"}::${raw}`;
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

    const isHttp = /^https?:\/\//i.test(raw);
    const p = (async () => {
      if (!isHttp) {
        try {
          return await loadSingleImage(raw, false);
        } catch (_) {
          return getPlaceholderImg();
        }
      }
      if (!isLocal) {
        try {
          return await fetchImageFast(raw, 4500);
        } catch (_) {}
        try {
          return await loadSingleImage(raw, true);
        } catch (_) {}
      } else {
        try {
          return await loadSingleImage(raw, true);
        } catch (_) {}
        try {
          return await loadSingleImage(raw, false);
        } catch (_) {}
      }
      return getPlaceholderImg();
    })();
    imageCache.set(cacheKey, p);
    return p;
  }

  async function preloadCovers(urls) {
    const out = new Map();
    const unique = Array.from(new Set(urls.filter(Boolean)));
    await Promise.all(
      unique.map(async (u) => {
        out.set(u, await loadCoverSafe(u));
      })
    );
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

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) {
          const rest = [current, ...words.slice(i + 1)].join(" ");
          lines.push(truncate(ctx, rest, maxW));
          return lines;
        }
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    return lines;
  }

  function computeCrc(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return ((h >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
  }

  function drawCover(ctx, img, x, y, size, theme) {
    // Sharp corners (radius = 0)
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

  function drawEmptySlot(ctx, x, y, size, dayLabel, theme) {
    ctx.save();
    ctx.fillStyle = theme.tileMat;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    ctx.setLineDash([]);

    ctx.fillStyle = theme.inkFaint;
    ctx.font = `600 ${Math.max(10, Math.min(13, Math.round(size * 0.08)))}px ${theme.monoFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(dayLabel || "—", x + size / 2, y + size / 2 - 7);
    ctx.font = `500 ${Math.max(9, Math.min(11, Math.round(size * 0.065)))}px ${theme.monoFont}`;
    ctx.fillText("UNLOGGED", x + size / 2, y + size / 2 + 10);
    ctx.restore();
  }

  function drawBackground(ctx, w, h, theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (theme.id === "terminal") {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
      ctx.restore();
    } else if (theme.id === "editorial") {
      ctx.save();
      ctx.strokeStyle = "rgba(20, 20, 19, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(18.5, 18.5, w - 37, h - 37);
      ctx.restore();
    }
  }

  function drawHeader(ctx, x, y, w, meta, theme, opts = {}) {
    const { compact = false, storyHero = false } = opts;
    const headerH = storyHero ? 136 : (compact ? 108 : 124);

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
      ctx.fillText(truncate(ctx, `SOSASPEAKS.ORG/SOTD  ·  ${meta.dateTag}`, bwX - (orbX + orbR + 20)), orbX + orbR + 10, orbY);

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 48 : (compact ? 32 : 40);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, meta.title, w - 40), x + 20, y + (compact ? 42 : 44));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, meta.statsLine, w - 40), x + 20, y + headerH - 12);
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
      ctx.fillText(truncate(ctx, meta.dosPath, w - 126), x + 12, y + 11);
      ctx.textAlign = "right";
      ctx.fillText("[ _ ][ □ ][ X ]", x + w - 10, y + 11);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 32 : (compact ? 22 : 28);
      ctx.font = `700 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, `> ${meta.title.toUpperCase()}`, w - 28), x + 14, y + (compact ? 38 : 42));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, meta.dosStatus, w - 28), x + 14, y + headerH - 14);
    } else if (theme.chrome === "editorial") {
      ctx.fillStyle = theme.ink;
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y + 5, w, 0.75);

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10px ${theme.monoFont}`;
      ctx.textBaseline = "top";
      ctx.fillText("SOSASPEAKS.ORG/SOTD", x, y + 13);
      ctx.textAlign = "right";
      ctx.fillText(meta.dateTag, x + w, y + 13);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 50 : (compact ? 34 : 42);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, meta.title, w - 16), x, y + (compact ? 36 : 38));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, meta.statsLine, w), x, y + headerH - 12);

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
      ctx.fillText("SOSASPEAKS.ORG/SOTD", x + 18, y + 14);
      ctx.textAlign = "right";
      ctx.fillText(meta.dateTag, x + w - 18, y + 14);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.ink;
      const titlePx = storyHero ? 48 : (compact ? 32 : 40);
      ctx.font = `400 ${titlePx}px ${theme.displayFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, meta.title, w - 36), x + 18, y + (compact ? 38 : 40));

      ctx.fillStyle = theme.inkMuted;
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "bottom";
      ctx.fillText(truncate(ctx, meta.statsLine, w - 36), x + 18, y + headerH - 13);
    }
    ctx.restore();
    return headerH;
  }

  function drawFooter(ctx, x, y, w, meta, theme) {
    ctx.save();
    ctx.fillStyle = theme.rule;
    ctx.fillRect(x, y, w, 1);
    ctx.font = `600 10px ${theme.monoFont}`;
    ctx.fillStyle = theme.inkFaint;
    ctx.textBaseline = "top";
    if (theme.chrome === "dos") {
      ctx.fillText("C:\\SOSASPEAKS\\SOTD> EXPORT --PNG --OK", x, y + 8);
      ctx.textAlign = "right";
      ctx.fillText(meta.dosFooter, x + w, y + 8);
    } else {
      ctx.fillText("sosaspeaks.org/sotd", x, y + 8);
      ctx.textAlign = "right";
      ctx.fillText(meta.footerRight, x + w, y + 8);
    }
    ctx.restore();
  }

  function buildDayMeta(entry, iso) {
    const dateStr = formatShortDate(iso).toUpperCase();
    const fullDate = formatFullDate(iso);
    const hasEntry = !!entry;
    const parts = [];
    if (hasEntry && entry.release_year) parts.push(`RELEASED ${entry.release_year}`);
    if (hasEntry && entry.album) parts.push(entry.album.toUpperCase());
    if (!parts.length) parts.push(fullDate.toUpperCase());
    const crc = computeCrc(`${iso}:${entry ? entry.title : ""}:${entry ? entry.artist : ""}`);
    return {
      title: "Song of the Day",
      dateTag: dateStr,
      statsLine: parts.join(" · "),
      dosPath: `C:\\SOSASPEAKS\\SOTD\\${iso || "DAY"}.DAT`,
      dosStatus: `STATUS: ${hasEntry ? "OK" : "EMPTY"} // ${dateStr} // CRC:${crc}`,
      dosFooter: `MEM 640K OK · 1 TRACK · BAUD 9600 · EOF`,
      footerRight: `${fullDate.toUpperCase()}`
    };
  }

  function buildWeekMeta(days) {
    const logged = days.filter((d) => !!d.entry);
    const artistSet = new Set(logged.map((d) => String(d.entry.artist || "").trim().toLowerCase()).filter(Boolean));
    const years = logged
      .map((d) => parseInt(d.entry.release_year, 10))
      .filter((y) => Number.isFinite(y) && y >= 1900 && y <= 2100);
    const rangeStr = formatWeekRange(days);
    const startIso = days[0] ? days[0].iso : "";
    const parts = [`${logged.length}/7 DAYS LOGGED`];
    if (artistSet.size > 0) parts.push(`${artistSet.size} ARTISTS`);
    if (years.length > 0) {
      const minY = Math.min(...years);
      const maxY = Math.max(...years);
      parts.push(minY === maxY ? String(minY) : `${minY}–${maxY}`);
    }
    const crc = computeCrc(logged.map((d) => `${d.iso}:${d.entry.title}`).join("|"));
    return {
      title: "Songs of the Week",
      dateTag: rangeStr.toUpperCase(),
      statsLine: parts.join(" · "),
      dosPath: `C:\\SOSASPEAKS\\SOTD\\WEEK_${startIso || "LOG"}.DAT`,
      dosStatus: `STATUS: OK // ${logged.length}/7 TRACKS // ${artistSet.size} ARTISTS // CRC:${crc}`,
      dosFooter: `MEM 640K OK · ${logged.length} TRACKS · BAUD 9600 · EOF`,
      footerRight: `${logged.length}/7 LOGGED  ·  ${rangeStr.toUpperCase()}`
    };
  }

  function hasRichSpinMeta(entry, options) {
    if (!options || options.showAlbumInfo === false || !entry || !entry.spinMeta) return false;
    const m = entry.spinMeta;
    return !!(
      (Array.isArray(m.genres) && m.genres.length) ||
      (Array.isArray(m.descriptors) && m.descriptors.length) ||
      (m.rating && Number(m.rating) > 0) ||
      m.runtime
    );
  }

  function drawStarPath(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStarsRow(ctx, x, y, rating, starSize, theme, align = "left") {
    const val = Math.max(0, Math.min(5, Number(rating) || 0));
    if (!val) return 0;
    const gap = Math.max(2, Math.round(starSize * 0.2));
    const totalW = 5 * starSize + 4 * gap;
    const startX = align === "right" ? x - totalW : align === "center" ? x - totalW / 2 : x;
    const fillCol = theme.id === "terminal" ? theme.accent : (theme.id === "obsidian" ? "#fbbf24" : "#d97706");
    const emptyCol = theme.id === "terminal" ? "rgba(51, 255, 153, 0.24)" : (theme.id === "obsidian" ? "rgba(255, 255, 255, 0.18)" : "rgba(15, 23, 42, 0.16)");

    ctx.save();
    for (let i = 0; i < 5; i++) {
      const cx = startX + i * (starSize + gap) + starSize / 2;
      const cy = y + starSize / 2;
      const outerR = starSize / 2;
      const innerR = outerR * 0.44;
      const diff = val - i;

      // Empty base star
      drawStarPath(ctx, cx, cy, outerR, innerR);
      ctx.fillStyle = emptyCol;
      ctx.fill();

      if (diff >= 0.75) {
        drawStarPath(ctx, cx, cy, outerR, innerR);
        ctx.fillStyle = fillCol;
        ctx.fill();
      } else if (diff >= 0.25) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(startX + i * (starSize + gap), y - 1, starSize / 2, starSize + 2);
        ctx.clip();
        drawStarPath(ctx, cx, cy, outerR, innerR);
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    return totalW;
  }

  function drawAlbumDossierBox(ctx, x, y, w, h, entry, theme) {
    const m = entry && entry.spinMeta;
    if (!m) return;
    const genres = Array.isArray(m.genres) ? m.genres.slice(0, 4) : [];
    const secGenres = Array.isArray(m.secondary_genres) ? m.secondary_genres.slice(0, 2) : [];
    const descriptors = Array.isArray(m.descriptors) ? m.descriptors.slice(0, 6) : [];
    const rating = m.rating && Number(m.rating) > 0 ? Number(m.rating) : null;
    const runtime = m.runtime ? String(m.runtime).trim() : "";

    ctx.save();
    if (theme.chrome === "dos") {
      ctx.fillStyle = "rgba(51, 255, 153, 0.06)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(51, 255, 153, 0.36)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.setLineDash([]);

      let ty = y + 14;
      ctx.textBaseline = "top";
      ctx.fillStyle = theme.accent;
      ctx.font = `700 11px ${theme.monoFont}`;
      const hdrLeft = [m.type ? m.type.toUpperCase() : "ALBUM", runtime ? `RUNTIME ${runtime.toUpperCase()}` : ""].filter(Boolean).join(" // ");
      ctx.fillText(truncate(ctx, `> ${hdrLeft}`, w - 150), x + 14, ty);
      if (rating) {
        drawStarsRow(ctx, x + w - 14, ty - 1, rating, 13, theme, "right");
      }
      ty += 24;

      if (genres.length || secGenres.length) {
        ctx.fillStyle = theme.ink;
        ctx.font = `600 11.5px ${theme.monoFont}`;
        const gLine = `GENRES: ${[...genres, ...secGenres].join(" / ").toUpperCase()}`;
        ctx.fillText(truncate(ctx, gLine, w - 28), x + 14, ty);
        ty += 21;
      }
      if (descriptors.length && ty + 16 < y + h) {
        ctx.fillStyle = theme.inkMuted;
        ctx.font = `500 11px ${theme.monoFont}`;
        ctx.fillText(truncate(ctx, `DESC:   ${descriptors.join(" · ").toUpperCase()}`, w - 28), x + 14, ty);
      }
      ctx.restore();
      return;
    }

    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = theme.id === "obsidian"
      ? "rgba(255, 255, 255, 0.04)"
      : theme.id === "editorial"
      ? "rgba(20, 20, 19, 0.035)"
      : "rgba(226, 242, 254, 0.65)";
    ctx.fill();
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 1;
    ctx.stroke();

    let ty = y + 14;
    ctx.textBaseline = "top";
    ctx.fillStyle = theme.accent;
    ctx.font = `700 10.5px ${theme.monoFont}`;
    const kicker = [
      entry.album ? `FROM ${entry.album.toUpperCase()}` : "ALBUM METADATA",
      runtime ? runtime.toUpperCase() : ""
    ].filter(Boolean).join("  ·  ");
    ctx.fillText(truncate(ctx, kicker, w - 140), x + 16, ty);

    if (rating) {
      drawStarsRow(ctx, x + w - 16, ty - 2, rating, 14, theme, "right");
    }
    ty += 26;

    // Genre pills
    const allTags = [
      ...genres.map((g) => ({ text: g, sec: false })),
      ...secGenres.map((g) => ({ text: g, sec: true }))
    ];
    if (allTags.length) {
      let px = x + 16;
      const maxX = x + w - 16;
      const pillH = 24;
      for (const tag of allTags) {
        ctx.font = `${tag.sec ? "italic 600" : "700"} 11.5px ${theme.bodyFont}`;
        const tw = Math.ceil(ctx.measureText(tag.text).width);
        const pw = tw + 18;
        if (px + pw > maxX) break;
        roundRect(ctx, px, ty, pw, pillH, 999);
        ctx.fillStyle = theme.id === "obsidian"
          ? "rgba(255, 255, 255, 0.08)"
          : "#ffffff";
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        if (tag.sec) ctx.setLineDash([3, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tag.sec ? theme.inkMuted : theme.ink;
        ctx.textBaseline = "middle";
        ctx.fillText(tag.text, px + 9, ty + pillH / 2 + 0.5);
        px += pw + 7;
      }
      ty += pillH + 10;
    }

    if (descriptors.length && ty + 14 < y + h) {
      ctx.fillStyle = theme.inkMuted;
      ctx.font = `500 11.5px ${theme.monoFont}`;
      ctx.textBaseline = "top";
      ctx.fillText(truncate(ctx, descriptors.join(" · "), w - 32), x + 16, ty);
    }

    ctx.restore();
  }

  // ==========================================================================
  // DAY FORMAT 1: SQUARE 1:1 (1080 x 1080 @2x)
  // ==========================================================================
  function layoutDaySquare(payload, theme, options) {
    const W = 1080;
    const H = 1080;
    const pad = 40;
    const innerW = W - pad * 2;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const meta = buildDayMeta(entry, iso);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        cy += drawHeader(ctx, pad, cy, innerW, meta, theme, { compact: true });
        cy += 24;

        const footerH = 26;
        const cardH = H - cy - pad - footerH - 14;
        roundRect(ctx, pad, cy, innerW, cardH, theme.id === "terminal" ? 2 : 10);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const hasNote = options.showNotes && entry && entry.note && entry.note.trim();
        const richMeta = hasRichSpinMeta(entry, options);

        if (entry && richMeta) {
          // Top Split (Cover Left + Typography Right) + Full-Width Album Dossier Below
          const innerPad = 34;
          const dossierH = 128;
          const topAvailH = cardH - innerPad * 2 - dossierH - 26;
          const coverSize = Math.min(460, topAvailH);
          const coverX = pad + innerPad;
          const coverY = cy + innerPad + Math.max(0, Math.floor((topAvailH - coverSize) / 2));

          drawCover(ctx, images.get(entry.cover_url), coverX, coverY, coverSize, theme);

          const rx = coverX + coverSize + 34;
          const rw = pad + innerW - rx - innerPad;
          let ty = coverY + 12;

          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.font = `700 12px ${theme.monoFont}`;
          ctx.fillText(formatFullDate(iso).toUpperCase(), rx, ty);
          ty += 28;

          ctx.fillStyle = theme.ink;
          const songPx = theme.id === "terminal" ? 30 : 48;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          const titleLines = wrapLines(ctx, entry.title || "Untitled", rw, 2);
          titleLines.forEach((ln) => {
            ctx.fillText(ln, rx, ty);
            ty += songPx + 4;
          });
          ty += 8;

          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 20px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", rw), rx, ty);
          ty += 30;

          const albumLine = entry.album
            ? `${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`
            : (entry.release_year ? String(entry.release_year) : "");
          if (albumLine) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 13.5px ${theme.monoFont}`;
            ctx.fillText(truncate(ctx, albumLine, rw), rx, ty);
            ty += 28;
          }

          if (hasNote) {
            ty += 8;
            ctx.fillStyle = theme.inkMuted;
            ctx.font = `italic 500 16px ${theme.bodyFont}`;
            const noteLines = wrapLines(ctx, `“${entry.note.trim()}”`, rw, 4);
            noteLines.forEach((ln) => {
              ctx.fillText(ln, rx, ty);
              ty += 23;
            });
          }
          ctx.restore();

          drawAlbumDossierBox(
            ctx,
            pad + innerPad,
            cy + cardH - innerPad - dossierH,
            innerW - innerPad * 2,
            dossierH,
            entry,
            theme
          );
        } else if (entry) {
          const coverSize = hasNote ? 486 : 540;
          const coverX = pad + Math.floor((innerW - coverSize) / 2);
          const coverY = cy + 32;
          drawCover(ctx, images.get(entry.cover_url), coverX, coverY, coverSize, theme);

          const textY = coverY + coverSize + 24;
          const textW = innerW - 72;
          const centerX = pad + innerW / 2;

          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "top";

          ctx.fillStyle = theme.accent;
          ctx.font = `700 11px ${theme.monoFont}`;
          ctx.fillText(formatFullDate(iso).toUpperCase(), centerX, textY);

          ctx.fillStyle = theme.ink;
          const songFontSize = theme.id === "terminal" ? 30 : 44;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songFontSize}px ${theme.displayFont}`;
          ctx.fillText(truncate(ctx, entry.title || "Untitled", textW), centerX, textY + 20);

          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 17px ${theme.bodyFont}`;
          const subLine = [
            entry.artist || "",
            entry.album ? `${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}` : (entry.release_year ? String(entry.release_year) : "")
          ].filter(Boolean).join("  ·  ");
          ctx.fillText(truncate(ctx, subLine, textW), centerX, textY + (theme.id === "terminal" ? 62 : 72));

          if (hasNote) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `italic 500 14.5px ${theme.bodyFont}`;
            const noteLines = wrapLines(ctx, `“${entry.note.trim()}”`, textW - 24, 3);
            const noteStartY = textY + (theme.id === "terminal" ? 96 : 106);
            noteLines.forEach((ln, idx) => {
              ctx.fillText(ln, centerX, noteStartY + idx * 21);
            });
          }
          ctx.restore();
        } else {
          const coverSize = 520;
          const coverX = pad + Math.floor((innerW - coverSize) / 2);
          drawEmptySlot(ctx, coverX, cy + 32, coverSize, formatShortDate(iso).toUpperCase(), theme);
        }

        drawFooter(ctx, pad, H - pad - footerH + 4, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // DAY FORMAT 2: STORY 9:16 (1080 x 1920 @2x — IG Safe Zones)
  // ==========================================================================
  function layoutDayStory(payload, theme, options) {
    const W = 1080;
    const H = 1920;
    const sidePad = 48;
    const topSafe = 220;
    const bottomSafe = 210;
    const innerW = W - sidePad * 2;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const meta = buildDayMeta(entry, iso);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = topSafe;
        cy += drawHeader(ctx, sidePad, cy, innerW, meta, theme, { storyHero: true });
        cy += 28;

        const footerH = 26;
        const safeBottomY = H - bottomSafe;
        const cardH = safeBottomY - footerH - 16 - cy;

        roundRect(ctx, sidePad, cy, innerW, cardH, theme.id === "terminal" ? 2 : 12);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const richMeta = hasRichSpinMeta(entry, options);
        const dossierH = richMeta ? 132 : 0;
        const coverSize = Math.min(richMeta ? 640 : 760, innerW - 88);
        const coverX = sidePad + Math.floor((innerW - coverSize) / 2);
        const coverY = cy + 38;

        if (entry) {
          drawCover(ctx, images.get(entry.cover_url), coverX, coverY, coverSize, theme);

          const infoY = coverY + coverSize + 30;
          const textW = innerW - 88;
          const centerX = sidePad + innerW / 2;

          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "top";

          ctx.fillStyle = theme.accent;
          ctx.font = `700 13px ${theme.monoFont}`;
          ctx.fillText(formatFullDate(iso).toUpperCase(), centerX, infoY);

          ctx.fillStyle = theme.ink;
          const songPx = theme.id === "terminal" ? 36 : 54;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          const titleLines = wrapLines(ctx, entry.title || "Untitled", textW, 2);
          titleLines.forEach((ln, i) => {
            ctx.fillText(ln, centerX, infoY + 24 + i * (songPx + 4));
          });

          const afterTitleY = infoY + 24 + titleLines.length * (songPx + 4) + 10;
          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 22px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", textW), centerX, afterTitleY);

          const albumLine = entry.album
            ? `${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`
            : (entry.release_year ? String(entry.release_year) : "");
          if (albumLine) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 15px ${theme.monoFont}`;
            ctx.fillText(truncate(ctx, albumLine, textW), centerX, afterTitleY + 32);
          }

          if (options.showNotes && entry.note && entry.note.trim()) {
            const noteY = afterTitleY + (albumLine ? 68 : 44);
            ctx.fillStyle = theme.rule;
            ctx.fillRect(centerX - 60, noteY - 12, 120, 1);

            ctx.fillStyle = theme.inkMuted;
            ctx.font = `italic 500 17.5px ${theme.bodyFont}`;
            const noteLines = wrapLines(ctx, `“${entry.note.trim()}”`, textW - 20, richMeta ? 3 : 4);
            noteLines.forEach((ln, idx) => {
              ctx.fillText(ln, centerX, noteY + idx * 25);
            });
          }
          ctx.restore();

          if (richMeta) {
            drawAlbumDossierBox(
              ctx,
              sidePad + 36,
              cy + cardH - 30 - dossierH,
              innerW - 72,
              dossierH,
              entry,
              theme
            );
          }
        } else {
          drawEmptySlot(ctx, coverX, coverY, coverSize, formatShortDate(iso).toUpperCase(), theme);
        }

        drawFooter(ctx, sidePad, safeBottomY - footerH + 4, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // DAY FORMAT 3: WIDESCREEN LINER CARD 16:9 (1600 x 900 @2x)
  // ==========================================================================
  function layoutDayCard(payload, theme, options) {
    const W = 1600;
    const H = 900;
    const pad = 46;
    const innerW = W - pad * 2;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const meta = buildDayMeta(entry, iso);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        cy += drawHeader(ctx, pad, cy, innerW, meta, theme, { compact: true });
        cy += 24;

        const footerH = 26;
        const cardH = H - cy - pad - footerH - 14;
        roundRect(ctx, pad, cy, innerW, cardH, theme.id === "terminal" ? 2 : 10);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const coverPad = 34;
        const coverSize = cardH - coverPad * 2;
        const coverX = pad + coverPad;
        const coverY = cy + coverPad;

        if (entry) {
          drawCover(ctx, images.get(entry.cover_url), coverX, coverY, coverSize, theme);

          const rx = coverX + coverSize + 44;
          const rw = pad + innerW - rx - 38;
          let ty = coverY + 18;

          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.font = `700 13px ${theme.monoFont}`;
          ctx.fillText(formatFullDate(iso).toUpperCase(), rx, ty);
          ty += 32;

          ctx.fillStyle = theme.ink;
          const songPx = theme.id === "terminal" ? 38 : 62;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          const titleLines = wrapLines(ctx, entry.title || "Untitled", rw, 2);
          titleLines.forEach((ln) => {
            ctx.fillText(ln, rx, ty);
            ty += songPx + 6;
          });
          ty += 12;

          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 24px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", rw), rx, ty);
          ty += 38;

          const albumLine = entry.album
            ? `${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`
            : (entry.release_year ? `Released ${entry.release_year}` : "");
          if (albumLine) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 15px ${theme.monoFont}`;
            ctx.fillText(truncate(ctx, albumLine, rw), rx, ty);
            ty += 36;
          }

          const richMeta = hasRichSpinMeta(entry, options);
          if (options.showNotes && entry.note && entry.note.trim()) {
            ty += 8;
            ctx.fillStyle = theme.rule;
            ctx.fillRect(rx, ty, Math.min(220, rw), 1);
            ty += 18;

            ctx.fillStyle = theme.inkMuted;
            ctx.font = `italic 500 18px ${theme.bodyFont}`;
            const noteLines = wrapLines(ctx, `“${entry.note.trim()}”`, rw, richMeta ? 3 : 5);
            noteLines.forEach((ln) => {
              ctx.fillText(ln, rx, ty);
              ty += 26;
            });
          }
          ctx.restore();

          if (richMeta) {
            const dossierH = 122;
            const dossierY = Math.max(ty + 14, coverY + coverSize - dossierH);
            if (dossierY + dossierH <= cy + cardH - 18) {
              drawAlbumDossierBox(ctx, rx, dossierY, rw, dossierH, entry, theme);
            }
          }
        } else {
          drawEmptySlot(ctx, coverX, coverY, coverSize, formatShortDate(iso).toUpperCase(), theme);
        }

        drawFooter(ctx, pad, H - pad - footerH + 4, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // WEEK FORMAT 1: WEEK POSTER (1440 x auto @2x)
  // 7-cover Sun–Sat strip + full 7-day tracklist card
  // ==========================================================================
  function layoutWeekPoster(payload, theme, options) {
    const W = 1440;
    const pad = 42;
    const innerW = W - pad * 2;
    const days = payload.days || [];
    const meta = buildWeekMeta(days);

    const cols = 7;
    const gap = 14;
    const tileSize = Math.floor((innerW - gap * (cols - 1)) / cols);
    const stripCapH = 44;
    const headerH = 124;
    const stripH = tileSize + stripCapH;

    const rowH = options.showNotes ? 76 : 56;
    const listCardH = 46 + days.length * rowH + 14;
    const footerH = 30;
    const H = pad + headerH + 24 + stripH + 24 + listCardH + 22 + footerH + pad - 12;

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        cy += drawHeader(ctx, pad, cy, innerW, meta, theme);
        cy += 24;

        // 7-day horizontal cover strip
        const stripTotalW = cols * tileSize + (cols - 1) * gap;
        const startX = pad + Math.floor((innerW - stripTotalW) / 2);

        days.forEach((d, idx) => {
          const tx = startX + idx * (tileSize + gap);
          const dayLbl = `${SHORT_DAYS[d.dayOfWeek]} ${formatMonthDay(d.iso).toUpperCase()}`;
          if (d.entry) {
            drawCover(ctx, images.get(d.entry.cover_url), tx, cy, tileSize, theme);
          } else {
            drawEmptySlot(ctx, tx, cy, tileSize, SHORT_DAYS[d.dayOfWeek], theme);
          }

          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.font = `700 10px ${theme.monoFont}`;
          ctx.fillText(dayLbl, tx, cy + tileSize + 8);
          ctx.fillStyle = d.entry ? theme.ink : theme.inkFaint;
          ctx.font = `700 12px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, d.entry ? d.entry.title : "—", tileSize), tx, cy + tileSize + 24);
          ctx.restore();
        });

        cy += stripH + 24;

        // 7-day full tracklist card
        roundRect(ctx, pad, cy, innerW, listCardH, theme.id === "terminal" ? 2 : 8);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.save();
        ctx.fillStyle = theme.accent;
        ctx.font = `700 10.5px ${theme.monoFont}`;
        ctx.textBaseline = "top";
        ctx.fillText("WEEKLY TRACKLIST  ·  SUNDAY – SATURDAY", pad + 18, cy + 14);
        ctx.fillStyle = theme.rule;
        ctx.fillRect(pad + 18, cy + 34, innerW - 36, 1);

        let ry = cy + 44;
        days.forEach((d, idx) => {
          if (idx > 0) {
            ctx.fillStyle = theme.rule;
            ctx.fillRect(pad + 18, ry, innerW - 36, 1);
          }
          const entry = d.entry;
          const midY = ry + (options.showNotes ? 20 : Math.floor(rowH / 2) - 8);

          // Day pill
          ctx.fillStyle = entry ? theme.accent : theme.inkFaint;
          ctx.font = `700 11px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillText(`${SHORT_DAYS[d.dayOfWeek]}  ${formatMonthDay(d.iso).toUpperCase()}`, pad + 20, midY);

          const textX = pad + 148;
          const textW = innerW - 170;
          if (entry) {
            ctx.fillStyle = theme.ink;
            ctx.font = `700 15px ${theme.bodyFont}`;
            const mainLine = `${entry.title}  —  ${entry.artist}`;
            ctx.fillText(truncate(ctx, mainLine, textW - 220), textX, midY - 2);

            const rightMeta = entry.album
              ? `${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`
              : (entry.release_year ? String(entry.release_year) : "");
            const spinMeta = options.showAlbumInfo ? entry.spinMeta : null;
            const starW = spinMeta && spinMeta.rating
              ? drawStarsRow(ctx, pad + innerW - 20, midY, spinMeta.rating, 12, theme, "right") + 10
              : 0;
            if (rightMeta) {
              ctx.textAlign = "right";
              ctx.fillStyle = theme.inkMuted;
              ctx.font = `600 11.5px ${theme.monoFont}`;
              ctx.fillText(truncate(ctx, rightMeta, 260), pad + innerW - 20 - starW, midY);
              ctx.textAlign = "left";
            }

            const genreStr = spinMeta && Array.isArray(spinMeta.genres) && spinMeta.genres.length
              ? spinMeta.genres.slice(0, 2).join(" · ")
              : "";
            if (options.showNotes && entry.note && entry.note.trim()) {
              ctx.fillStyle = theme.inkMuted;
              ctx.font = `italic 500 12.5px ${theme.bodyFont}`;
              const noteLine = genreStr ? `${genreStr}  —  “${entry.note.trim()}”` : `“${entry.note.trim()}”`;
              ctx.fillText(truncate(ctx, noteLine, textW), textX, midY + 22);
            } else if (genreStr) {
              ctx.fillStyle = theme.inkFaint;
              ctx.font = `600 10.5px ${theme.monoFont}`;
              ctx.fillText(truncate(ctx, genreStr, textW), textX, midY + 20);
            }
          } else {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `500 13px ${theme.monoFont}`;
            ctx.fillText("No song logged", textX, midY);
          }

          ry += rowH;
        });
        ctx.restore();

        cy += listCardH + 20;
        drawFooter(ctx, pad, cy, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // WEEK FORMAT 2: SQUARE 1:1 (1080 x 1080 @2x)
  // 7-day stacked cards with crisp cover thumbnails
  // ==========================================================================
  function layoutWeekSquare(payload, theme, options) {
    const W = 1080;
    const H = 1080;
    const pad = 34;
    const innerW = W - pad * 2;
    const days = payload.days || [];
    const meta = buildWeekMeta(days);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = pad;
        cy += drawHeader(ctx, pad, cy, innerW, meta, theme, { compact: true });
        cy += 18;

        const footerH = 24;
        const cardH = H - cy - pad - footerH - 12;
        roundRect(ctx, pad, cy, innerW, cardH, theme.id === "terminal" ? 2 : 10);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const padIn = 16;
        const rowH = Math.floor((cardH - padIn * 2) / 7);
        const thumbS = Math.min(92, rowH - 16);

        days.forEach((d, idx) => {
          const ry = cy + padIn + idx * rowH;
          if (idx > 0) {
            ctx.fillStyle = theme.rule;
            ctx.fillRect(pad + 16, ry, innerW - 32, 1);
          }
          const imgY = ry + Math.floor((rowH - thumbS) / 2);
          const imgX = pad + 18;

          if (d.entry) {
            drawCover(ctx, images.get(d.entry.cover_url), imgX, imgY, thumbS, theme);
          } else {
            drawEmptySlot(ctx, imgX, imgY, thumbS, SHORT_DAYS[d.dayOfWeek], theme);
          }

          const tx = imgX + thumbS + 18;
          const tw = innerW - (thumbS + 54);
          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = d.entry ? theme.accent : theme.inkFaint;
          ctx.font = `700 10.5px ${theme.monoFont}`;
          ctx.fillText(`${SHORT_DAYS[d.dayOfWeek]}  ·  ${formatMonthDay(d.iso).toUpperCase()}`, tx, imgY + 4);

          if (d.entry) {
            const sm = options.showAlbumInfo ? d.entry.spinMeta : null;
            if (sm && sm.rating) {
              drawStarsRow(ctx, pad + innerW - 20, imgY + 3, sm.rating, 11, theme, "right");
            }
            ctx.fillStyle = theme.ink;
            ctx.font = `700 19px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, d.entry.title || "Untitled", tw), tx, imgY + 22);

            ctx.fillStyle = theme.inkMuted;
            ctx.font = `600 13px ${theme.bodyFont}`;
            const gStr = sm && Array.isArray(sm.genres) && sm.genres.length ? sm.genres.slice(0, 2).join(" / ") : "";
            const sub = [
              d.entry.artist || "",
              d.entry.album ? `${d.entry.album}${d.entry.release_year ? ` (${d.entry.release_year})` : ""}` : (d.entry.release_year ? String(d.entry.release_year) : ""),
              gStr
            ].filter(Boolean).join("  ·  ");
            ctx.fillText(truncate(ctx, sub, tw), tx, imgY + 48);

            if (options.showNotes && d.entry.note && d.entry.note.trim() && thumbS >= 84) {
              ctx.fillStyle = theme.inkFaint;
              ctx.font = `italic 500 11.5px ${theme.bodyFont}`;
              ctx.fillText(truncate(ctx, `“${d.entry.note.trim()}”`, tw), tx, imgY + 69);
            }
          } else {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `500 14px ${theme.monoFont}`;
            ctx.fillText("No song logged", tx, imgY + 28);
          }
          ctx.restore();
        });

        drawFooter(ctx, pad, H - pad - footerH + 2, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // WEEK FORMAT 3: STORY 9:16 (1080 x 1920 @2x — IG Safe Zones)
  // 7 crisp horizontal agenda rows inside IG top/bottom safe zones
  // ==========================================================================
  function layoutWeekStory(payload, theme, options) {
    const W = 1080;
    const H = 1920;
    const sidePad = 42;
    const topSafe = 220;
    const bottomSafe = 210;
    const innerW = W - sidePad * 2;
    const days = payload.days || [];
    const meta = buildWeekMeta(days);

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        let cy = topSafe;
        cy += drawHeader(ctx, sidePad, cy, innerW, meta, theme, { storyHero: true });
        cy += 22;

        const footerH = 26;
        const safeBottomY = H - bottomSafe;
        const cardH = safeBottomY - footerH - 16 - cy;

        roundRect(ctx, sidePad, cy, innerW, cardH, theme.id === "terminal" ? 2 : 12);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        const padIn = 18;
        const rowH = Math.floor((cardH - padIn * 2) / 7);
        const thumbS = Math.min(138, rowH - 22);

        days.forEach((d, idx) => {
          const ry = cy + padIn + idx * rowH;
          if (idx > 0) {
            ctx.fillStyle = theme.rule;
            ctx.fillRect(sidePad + 18, ry, innerW - 36, 1);
          }
          const imgY = ry + Math.floor((rowH - thumbS) / 2);
          const imgX = sidePad + 20;

          if (d.entry) {
            drawCover(ctx, images.get(d.entry.cover_url), imgX, imgY, thumbS, theme);
          } else {
            drawEmptySlot(ctx, imgX, imgY, thumbS, SHORT_DAYS[d.dayOfWeek], theme);
          }

          const tx = imgX + thumbS + 20;
          const tw = innerW - (thumbS + 60);
          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = d.entry ? theme.accent : theme.inkFaint;
          ctx.font = `700 12px ${theme.monoFont}`;
          ctx.fillText(`${FULL_DAYS[d.dayOfWeek].toUpperCase()}  ·  ${formatMonthDay(d.iso).toUpperCase()}`, tx, imgY + 6);

          if (d.entry) {
            const sm = options.showAlbumInfo ? d.entry.spinMeta : null;
            if (sm && sm.rating) {
              drawStarsRow(ctx, sidePad + innerW - 22, imgY + 5, sm.rating, 13, theme, "right");
            }
            ctx.fillStyle = theme.ink;
            ctx.font = `700 24px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, d.entry.title || "Untitled", tw), tx, imgY + 28);

            ctx.fillStyle = theme.inkMuted;
            ctx.font = `600 16px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, d.entry.artist || "", tw), tx, imgY + 60);

            const gStr = sm && Array.isArray(sm.genres) && sm.genres.length ? sm.genres.slice(0, 2).join(" / ") : "";
            const albumStr = [
              d.entry.album
                ? `${d.entry.album}${d.entry.release_year ? ` (${d.entry.release_year})` : ""}`
                : (d.entry.release_year ? String(d.entry.release_year) : ""),
              gStr
            ].filter(Boolean).join("  ·  ");
            if (albumStr) {
              ctx.fillStyle = theme.inkFaint;
              ctx.font = `600 12.5px ${theme.monoFont}`;
              ctx.fillText(truncate(ctx, albumStr, tw), tx, imgY + 86);
            }

            if (options.showNotes && d.entry.note && d.entry.note.trim()) {
              ctx.fillStyle = theme.inkFaint;
              ctx.font = `italic 500 13px ${theme.bodyFont}`;
              ctx.fillText(truncate(ctx, `“${d.entry.note.trim()}”`, tw), tx, imgY + (albumStr ? 108 : 88));
            }
          } else {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `500 16px ${theme.monoFont}`;
            ctx.fillText("No song logged", tx, imgY + 38);
          }
          ctx.restore();
        });

        drawFooter(ctx, sidePad, safeBottomY - footerH + 4, innerW, meta, theme);
      }
    };
  }

  // ==========================================================================
  // PUBLIC API: renderPoster(canvas, payload, options)
  // ==========================================================================
  async function renderPoster(canvas, payload, options = {}) {
    if (!canvas || !payload) return { width: 0, height: 0 };
    const theme = getTheme(options.theme || "aero");
    const scope = payload.scope === "week" ? "week" : "day";
    const format = options.format || (scope === "week" ? "poster" : "square");
    const scale = Number(options.scale) || 2;
    const showNotes = options.showNotes !== false;
    const showAlbumInfo = options.showAlbumInfo !== false;

    await ensureExportFonts();
    const opts = { showNotes, showAlbumInfo };

    let layout;
    const urls = [];
    if (scope === "week") {
      (payload.days || []).forEach((d) => {
        if (d && d.entry && d.entry.cover_url) urls.push(d.entry.cover_url);
      });
      layout =
        format === "square"
          ? layoutWeekSquare(payload, theme, opts)
          : format === "story"
          ? layoutWeekStory(payload, theme, opts)
          : layoutWeekPoster(payload, theme, opts);
    } else {
      if (payload.entry && payload.entry.cover_url) urls.push(payload.entry.cover_url);
      layout =
        format === "story"
          ? layoutDayStory(payload, theme, opts)
          : format === "card"
          ? layoutDayCard(payload, theme, opts)
          : layoutDaySquare(payload, theme, opts);
    }

    const images = await preloadCovers(urls);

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

  window.SosaSotdExport = {
    THEMES,
    renderPoster
  };
})();
