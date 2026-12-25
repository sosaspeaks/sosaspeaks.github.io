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
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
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
      serifFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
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
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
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
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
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
          document.fonts.load('400 84px "Baskervville"'),
          document.fonts.load('italic 400 84px "Baskervville"'),
          document.fonts.load('italic 400 30px "Newsreader"'),
          document.fonts.load('700 36px "Plus Jakarta Sans"'),
          document.fonts.load('600 24px "IBM Plex Mono"')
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
  // UNIFIED MODERN HELPERS (Ambient Wash, Clean Aero Status-Bar Window, Pills)
  // ==========================================================================
  function drawCoverAmbientWash(ctx, W, H, coverImg, theme) {
    if (theme.id === "obsidian") {
      ctx.save();
      if (coverImg && coverImg.naturalWidth > 0) {
        try {
          ctx.globalAlpha = 0.34;
          ctx.filter = "blur(68px) saturate(1.35)";
          const sz = Math.max(W, H) * 0.92;
          ctx.drawImage(coverImg, (W - sz) / 2, H * 0.04, sz, sz);
          ctx.filter = "none";
          ctx.globalAlpha = 1;
        } catch (_) {
          ctx.filter = "none";
          ctx.globalAlpha = 1;
        }
      }
      // Smoothstep-style dark scrim for guaranteed text legibility
      const scrim = ctx.createLinearGradient(0, 0, 0, H);
      scrim.addColorStop(0, "rgba(10, 12, 16, 0.56)");
      scrim.addColorStop(0.36, "rgba(10, 12, 16, 0.42)");
      scrim.addColorStop(0.62, "rgba(10, 12, 16, 0.86)");
      scrim.addColorStop(0.84, "rgba(9, 10, 14, 0.96)");
      scrim.addColorStop(1, "rgba(9, 10, 14, 0.99)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } else if (theme.id === "aero") {
      ctx.save();
      const g1 = ctx.createRadialGradient(W * 0.18, H * 0.14, 20, W * 0.18, H * 0.14, W * 0.8);
      g1.addColorStop(0, "rgba(16, 185, 129, 0.32)");
      g1.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      const g2 = ctx.createRadialGradient(W * 0.84, H * 0.86, 20, W * 0.84, H * 0.86, W * 0.78);
      g2.addColorStop(0, "rgba(56, 189, 248, 0.30)");
      g2.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawAeroUnifiedWindow(ctx, x, y, w, h, titleText, footerLeft, footerRight, theme, opts = {}) {
    const tbH = opts.tbH || 62;
    const sbH = opts.sbH || 54;
    const rad = opts.radius || 16;
    const framePad = opts.framePad || 10;

    ctx.save();
    // Outer drop shadow
    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, x, y, w, h, rad);
    const frameGrad = ctx.createLinearGradient(0, y, 0, y + h);
    frameGrad.addColorStop(0, "rgba(255, 255, 255, 0.88)");
    frameGrad.addColorStop(1, "rgba(218, 236, 251, 0.94)");
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, w, h, rad);
    ctx.clip();

    // Top Titlebar (glossy Win7 split-horizon)
    const tbGrad = ctx.createLinearGradient(0, y, 0, y + tbH);
    tbGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    tbGrad.addColorStop(0.49, "rgba(232, 246, 255, 0.78)");
    tbGrad.addColorStop(0.50, "rgba(196, 224, 246, 0.82)");
    tbGrad.addColorStop(1, "rgba(220, 239, 253, 0.92)");
    ctx.fillStyle = tbGrad;
    ctx.fillRect(x, y, w, tbH);

    // Emerald Aero orb
    const orbR = Math.round(tbH * 0.2);
    const orbX = x + 28;
    const orbY = y + tbH / 2;
    const og = ctx.createRadialGradient(orbX - 3, orbY - 3, 1, orbX, orbY, orbR);
    og.addColorStop(0, "#6ee7b7");
    og.addColorStop(0.55, "#10b981");
    og.addColorStop(1, "#047857");
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fillStyle = og;
    ctx.fill();

    // Joined Win7 Min / Max / Close controls
    const bwH = Math.round(tbH * 0.48);
    const bwY = y + Math.round((tbH - bwH) / 2);
    const wMin = 38;
    const wMax = 38;
    const wClose = 56;
    const totalBW = wMin + wMax + wClose;
    const bwX = x + w - 18 - totalBW;

    ctx.save();
    roundRect(ctx, bwX, bwY, totalBW, bwH, 6);
    ctx.clip();
    const stdG = ctx.createLinearGradient(0, bwY, 0, bwY + bwH);
    stdG.addColorStop(0, "rgba(255,255,255,0.94)");
    stdG.addColorStop(0.48, "rgba(214,234,248,0.78)");
    stdG.addColorStop(0.52, "rgba(178,212,236,0.82)");
    stdG.addColorStop(1, "rgba(210,234,248,0.90)");
    ctx.fillStyle = stdG;
    ctx.fillRect(bwX, bwY, wMin + wMax, bwH);

    const clG = ctx.createLinearGradient(0, bwY, 0, bwY + bwH);
    clG.addColorStop(0, "#f5a69d");
    clG.addColorStop(0.48, "#e16557");
    clG.addColorStop(0.52, "#c73526");
    clG.addColorStop(1, "#e26d61");
    ctx.fillStyle = clG;
    ctx.fillRect(bwX + wMin + wMax, bwY, wClose, bwH);

    ctx.strokeStyle = "rgba(46, 94, 136, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bwX + wMin + 0.5, bwY);
    ctx.lineTo(bwX + wMin + 0.5, bwY + bwH);
    ctx.moveTo(bwX + wMin + wMax + 0.5, bwY);
    ctx.lineTo(bwX + wMin + wMax + 0.5, bwY + bwH);
    ctx.stroke();

    // Glyphs
    ctx.strokeStyle = "#103252";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bwX + 12, bwY + bwH - 9);
    ctx.lineTo(bwX + 26, bwY + bwH - 9);
    ctx.stroke();
    ctx.strokeRect(bwX + wMin + 12, bwY + 9, 13, bwH - 18);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.4;
    const clX = bwX + wMin + wMax + wClose / 2;
    const clY = bwY + bwH / 2;
    ctx.beginPath();
    ctx.moveTo(clX - 6, clY - 6);
    ctx.lineTo(clX + 6, clY + 6);
    ctx.moveTo(clX + 6, clY - 6);
    ctx.lineTo(clX - 6, clY + 6);
    ctx.stroke();
    ctx.restore();

    roundRect(ctx, bwX, bwY, totalBW, bwH, 6);
    ctx.strokeStyle = "rgba(46, 94, 136, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Titlebar label
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 ${opts.titlePx || 21}px ${theme.bodyFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(truncate(ctx, titleText, bwX - (orbX + orbR + 28)), orbX + orbR + 14, orbY + 1);

    // Titlebar bottom rule
    ctx.strokeStyle = "rgba(116, 166, 212, 0.58)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y + tbH + 0.5);
    ctx.lineTo(x + w, y + tbH + 0.5);
    ctx.stroke();

    // Inner clean white content surface (flush into bottom Aero Status Bar — no double border gap!)
    const innerX = x + framePad;
    const innerY = y + tbH;
    const innerW = w - framePad * 2;
    const innerH = h - tbH - sbH;

    ctx.fillStyle = "rgba(255, 255, 255, 0.97)";
    ctx.fillRect(innerX, innerY, innerW, innerH);
    ctx.strokeStyle = "rgba(130, 168, 202, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerX + 0.5, innerY);
    ctx.lineTo(innerX + 0.5, innerY + innerH);
    ctx.moveTo(innerX + innerW - 0.5, innerY);
    ctx.lineTo(innerX + innerW - 0.5, innerY + innerH);
    ctx.stroke();

    // Clean, solid Win7 Aero Status Bar flush at bottom of window
    const sbY = y + h - sbH;
    const sbGrad = ctx.createLinearGradient(0, sbY, 0, y + h);
    sbGrad.addColorStop(0, "rgba(226, 241, 253, 0.96)");
    sbGrad.addColorStop(0.5, "rgba(206, 229, 248, 0.96)");
    sbGrad.addColorStop(1, "rgba(196, 222, 244, 0.98)");
    ctx.fillStyle = sbGrad;
    ctx.fillRect(x, sbY, w, sbH);

    // Crisp specular top highlight on status bar
    ctx.fillStyle = "rgba(116, 166, 212, 0.62)";
    ctx.fillRect(x, sbY, w, 1.2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fillRect(x, sbY + 1.2, w, 1.2);

    ctx.font = `600 ${opts.statusPx || 20}px ${theme.monoFont}`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#047857";
    ctx.textAlign = "left";
    ctx.fillText(footerLeft, x + 26, sbY + sbH / 2 + 1);

    ctx.fillStyle = "#334155";
    ctx.textAlign = "right";
    ctx.fillText(footerRight, x + w - 26, sbY + sbH / 2 + 1);
    ctx.textAlign = "left";
    ctx.restore();

    // Crisp outer window border + inner white glass rim
    ctx.save();
    roundRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, rad);
    ctx.strokeStyle = "rgba(96, 142, 184, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    roundRect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(4, rad - 1));
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    return { x: innerX, y: innerY, w: innerW, h: innerH };
  }

  function drawDosUnifiedWindow(ctx, x, y, w, h, titleText, footerLeft, footerRight, theme, opts = {}) {
    const tbH = opts.tbH || 48;
    const sbH = opts.sbH || 46;

    ctx.save();
    ctx.fillStyle = theme.cardBg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    ctx.fillStyle = theme.accent;
    ctx.fillRect(x, y, w, tbH);
    ctx.fillStyle = "#041009";
    ctx.font = `700 ${opts.titlePx || 20}px ${theme.monoFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(truncate(ctx, titleText, w - 190), x + 22, y + tbH / 2 + 1);
    ctx.textAlign = "right";
    ctx.fillText("[ _ ][ □ ][ X ]", x + w - 20, y + tbH / 2 + 1);

    const sbY = y + h - sbH;
    ctx.fillStyle = "rgba(51, 255, 153, 0.1)";
    ctx.fillRect(x + 1, sbY, w - 2, sbH - 1);
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, sbY);
    ctx.lineTo(x + w, sbY);
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.font = `600 ${opts.statusPx || 19}px ${theme.monoFont}`;
    ctx.textAlign = "left";
    ctx.fillText(footerLeft, x + 22, sbY + sbH / 2 + 1);
    ctx.fillStyle = theme.inkMuted;
    ctx.textAlign = "right";
    ctx.fillText(footerRight, x + w - 22, sbY + sbH / 2 + 1);
    ctx.textAlign = "left";
    ctx.restore();

    return { x: x + 2, y: y + tbH, w: w - 4, h: h - tbH - sbH };
  }

  function drawLargeGenrePills(ctx, x, y, maxW, entry, theme, opts = {}) {
    const m = entry && entry.spinMeta;
    if (!m) return 0;
    const genres = Array.isArray(m.genres) ? m.genres.slice(0, opts.maxPrimary || 3) : [];
    const secGenres = Array.isArray(m.secondary_genres) ? m.secondary_genres.slice(0, opts.maxSecondary || 1) : [];
    const allTags = [
      ...genres.map((g) => ({ text: g, sec: false })),
      ...secGenres.map((g) => ({ text: g, sec: true }))
    ];
    if (!allTags.length) return 0;

    const fontSize = opts.fontSize || 23;
    const pillH = opts.pillH || 44;
    const padX = opts.padX || 20;
    const gap = opts.gap || 12;
    let px = x;
    const maxX = x + maxW;

    ctx.save();
    for (const tag of allTags) {
      ctx.font = `${tag.sec ? "italic 600" : "700"} ${fontSize}px ${theme.bodyFont}`;
      const tw = Math.ceil(ctx.measureText(tag.text).width);
      const pw = tw + padX * 2;
      if (px + pw > maxX) break;

      if (theme.id === "terminal") {
        ctx.fillStyle = tag.sec ? "transparent" : "rgba(51, 255, 153, 0.12)";
        ctx.fillRect(px, y, pw, pillH);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.5;
        if (tag.sec) ctx.setLineDash([5, 4]);
        ctx.strokeRect(px + 0.75, y + 0.75, pw - 1.5, pillH - 1.5);
        ctx.setLineDash([]);
        ctx.fillStyle = tag.sec ? theme.inkMuted : theme.ink;
      } else if (theme.id === "obsidian") {
        roundRect(ctx, px, y, pw, pillH, 999);
        ctx.fillStyle = tag.sec ? "transparent" : "rgba(255, 255, 255, 0.11)";
        ctx.fill();
        ctx.strokeStyle = tag.sec ? "rgba(255, 255, 255, 0.24)" : "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = 1.4;
        if (tag.sec) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tag.sec ? "#cbd5e1" : "#f8fafc";
      } else if (theme.id === "editorial") {
        roundRect(ctx, px, y, pw, pillH, 6);
        ctx.fillStyle = tag.sec ? "rgba(20, 20, 19, 0.08)" : "#141413";
        ctx.fill();
        ctx.fillStyle = tag.sec ? "#292524" : "#f7f4ec";
      } else {
        // Aero Glass glossy pill
        roundRect(ctx, px, y, pw, pillH, 999);
        const pg = ctx.createLinearGradient(0, y, 0, y + pillH);
        pg.addColorStop(0, tag.sec ? "#ffffff" : "#ffffff");
        pg.addColorStop(1, tag.sec ? "#eef6fc" : "#d1fae5");
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = tag.sec ? "rgba(100, 145, 186, 0.45)" : "rgba(16, 185, 129, 0.5)";
        ctx.lineWidth = 1.4;
        if (tag.sec) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tag.sec ? "#334155" : "#065f46";
      }

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(tag.text, px + padX, y + pillH / 2 + 1);
      px += pw + gap;
    }
    ctx.restore();
    return pillH;
  }

  // ==========================================================================
  // DAY FORMAT 1: SQUARE 1:1 (1080 x 1080 @2x — Tight High-Scale Layout)
  // ==========================================================================
  function layoutDaySquare(payload, theme, options) {
    const W = 1080;
    const H = 1080;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const dateShort = formatShortDate(iso).toUpperCase();
    const m = entry && entry.spinMeta;
    const ratingVal = options.showAlbumInfo && m && Number(m.rating) > 0 ? Number(m.rating) : 0;
    const footRight = [
      ratingVal ? `${ratingVal.toFixed(1)} / 5.0` : "",
      entry && entry.release_year ? String(entry.release_year) : dateShort
    ].filter(Boolean).join("  ·  ");

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        const coverImg = entry ? images.get(entry.cover_url) : null;
        drawBackground(ctx, W, H, theme);
        drawCoverAmbientWash(ctx, W, H, coverImg, theme);

        let box = { x: 52, y: 46, w: W - 104, h: H - 92 };
        const isFramed = theme.chrome === "aero" || theme.chrome === "dos";

        if (theme.chrome === "aero") {
          const inner = drawAeroUnifiedWindow(
            ctx, 36, 36, W - 72, H - 72,
            `Song of the Day — ${formatShortDate(iso)}`,
            "sosaspeaks.org/sotd",
            footRight,
            theme,
            { tbH: 52, sbH: 48, titlePx: 19, statusPx: 17 }
          );
          box = { x: inner.x + 30, y: inner.y + 26, w: inner.w - 60, h: inner.h - 46 };
        } else if (theme.chrome === "dos") {
          const inner = drawDosUnifiedWindow(
            ctx, 36, 36, W - 72, H - 72,
            `> SOTD // ${dateShort}`,
            "SOSASPEAKS.ORG/SOTD",
            footRight,
            theme,
            { tbH: 44, sbH: 42, titlePx: 17, statusPx: 16 }
          );
          box = { x: inner.x + 28, y: inner.y + 24, w: inner.w - 56, h: inner.h - 42 };
        }

        let cy = box.y;
        if (!isFramed) {
          ctx.save();
          ctx.font = `700 20px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.textAlign = "left";
          ctx.fillText("SONG OF THE DAY", box.x, cy);
          ctx.fillStyle = theme.inkMuted;
          ctx.textAlign = "right";
          ctx.fillText(dateShort, box.x + box.w, cy);
          ctx.textAlign = "left";
          if (theme.chrome === "editorial") {
            ctx.fillStyle = theme.ink;
            ctx.fillRect(box.x, cy + 32, box.w, 2.5);
            cy += 48;
          } else {
            cy += 38;
          }
          ctx.restore();
        }

        if (entry) {
          const hasNote = options.showNotes && entry.note && entry.note.trim();
          const hasPills = options.showAlbumInfo && m && ((m.genres && m.genres.length) || (m.secondary_genres && m.secondary_genres.length));
          const footReserve = isFramed ? 10 : 46;
          const coverSize = Math.min(480, Math.round(box.h * 0.56));
          drawCover(ctx, coverImg, box.x, cy, coverSize, theme);

          // Right side of cover: big song title, artist, album, stars
          const rx = box.x + coverSize + 36;
          const rw = box.x + box.w - rx;
          let ty = cy + 6;

          ctx.save();
          ctx.textBaseline = "top";
          const songPx = theme.id === "terminal" ? 40 : 64;
          ctx.fillStyle = theme.ink;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          const tLines = wrapLines(ctx, entry.title || "Untitled", rw, 3);
          for (const ln of tLines) {
            ctx.fillText(ln, rx, ty);
            ty += Math.round(songPx * 1.02);
          }

          ty += 14;
          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 30px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", rw), rx, ty);
          ty += 42;

          const albumParts = [];
          if (entry.album) albumParts.push(`${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`);
          else if (entry.release_year) albumParts.push(String(entry.release_year));
          if (options.showAlbumInfo && m && m.runtime) albumParts.push(String(m.runtime).trim());
          if (albumParts.length) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 20px ${theme.monoFont}`;
            for (const al of wrapLines(ctx, albumParts.join(" · "), rw, 2)) {
              ctx.fillText(al, rx, ty);
              ty += 28;
            }
          }

          if (ratingVal) {
            ty += 16;
            const sw = drawStarsRow(ctx, rx, ty, ratingVal, 26, theme, "left");
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `700 20px ${theme.monoFont}`;
            ctx.fillText(`${ratingVal.toFixed(1)}`, rx + sw + 14, ty + 3);
          }
          ctx.restore();

          // Below cover: full-width chunky genre pills + pull note
          let by = cy + coverSize + 28;
          if (hasPills) {
            by += drawLargeGenrePills(ctx, box.x, by, box.w, entry, theme, {
              fontSize: 20, pillH: 38, padX: 16, gap: 10, maxPrimary: 4, maxSecondary: 2
            }) + 20;
          }

          if (hasNote && by < box.y + box.h - footReserve - 36) {
            const availNoteH = (box.y + box.h - footReserve) - by;
            const notePx = 25;
            const noteLH = 35;
            const maxLines = Math.max(1, Math.min(3, Math.floor(availNoteH / noteLH)));
            ctx.save();
            ctx.font = `italic 400 ${notePx}px ${theme.serifFont || theme.bodyFont}`;
            ctx.textBaseline = "top";
            const nLines = wrapLines(ctx, `“${entry.note.trim()}”`, box.w - 26, maxLines);
            if (nLines.length) {
              ctx.fillStyle = theme.accent;
              ctx.fillRect(box.x, by + 4, 4, nLines.length * noteLH - 8);
              ctx.fillStyle = theme.inkMuted;
              nLines.forEach((nl, idx) => {
                ctx.fillText(nl, box.x + 20, by + idx * noteLH);
              });
            }
            ctx.restore();
          }
        } else {
          const cs = Math.min(540, box.h - 80);
          drawEmptySlot(ctx, box.x + Math.floor((box.w - cs) / 2), cy + 20, cs, dateShort, theme);
        }

        if (!isFramed) {
          const fy = box.y + box.h - 20;
          ctx.save();
          ctx.fillStyle = theme.rule;
          ctx.fillRect(box.x, fy - 18, box.w, 1.5);
          ctx.font = `600 19px ${theme.monoFont}`;
          ctx.textBaseline = "alphabetic";
          ctx.fillStyle = theme.inkFaint;
          ctx.textAlign = "left";
          ctx.fillText("SOSASPEAKS.ORG/SOTD", box.x, fy + 6);
          ctx.textAlign = "right";
          ctx.fillText(footRight, box.x + box.w, fy + 6);
          ctx.restore();
        }
      }
    };
  }

  // ==========================================================================
  // DAY FORMAT 2: STORY 9:16 (1080 x 1920 @2x — Concept 1 Full-Bleed Liner Notes)
  // Zero dead space · 2.4x larger metadata · Edge-commanding 90° cover art
  // ==========================================================================
  function layoutDayStory(payload, theme, options) {
    const W = 1080;
    const H = 1920;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const dateShort = formatShortDate(iso).toUpperCase();
    const m = entry && entry.spinMeta;
    const ratingVal = options.showAlbumInfo && m && Number(m.rating) > 0 ? Number(m.rating) : 0;
    const footRight = [
      ratingVal ? `${ratingVal.toFixed(1)} / 5.0` : "",
      entry && entry.release_year ? String(entry.release_year) : dateShort
    ].filter(Boolean).join("  ·  ");

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        const coverImg = entry ? images.get(entry.cover_url) : null;
        drawBackground(ctx, W, H, theme);
        drawCoverAmbientWash(ctx, W, H, coverImg, theme);

        const isFramed = theme.chrome === "aero" || theme.chrome === "dos";
        let box = { x: 60, y: 158, w: W - 120, h: H - 158 - 186 };

        if (theme.chrome === "aero") {
          const inner = drawAeroUnifiedWindow(
            ctx, 40, 152, W - 80, H - 152 - 182,
            `Song of the Day — ${formatShortDate(iso)}`,
            "sosaspeaks.org/sotd",
            footRight,
            theme,
            { tbH: 62, sbH: 56, titlePx: 22, statusPx: 21 }
          );
          box = { x: inner.x + 34, y: inner.y + 30, w: inner.w - 68, h: inner.h - 54 };
        } else if (theme.chrome === "dos") {
          const inner = drawDosUnifiedWindow(
            ctx, 40, 152, W - 80, H - 152 - 182,
            `> SONG OF THE DAY // ${dateShort}`,
            "SOSASPEAKS.ORG/SOTD",
            footRight,
            theme,
            { tbH: 52, sbH: 50, titlePx: 20, statusPx: 19 }
          );
          box = { x: inner.x + 34, y: inner.y + 28, w: inner.w - 68, h: inner.h - 52 };
        }

        let cy = box.y;

        // Sleek single-line top masthead (Obsidian & Editorial)
        if (!isFramed) {
          ctx.save();
          ctx.font = `700 24px ${theme.monoFont}`;
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.textAlign = "left";
          ctx.fillText("SONG OF THE DAY", box.x, cy);
          ctx.fillStyle = theme.inkMuted;
          ctx.textAlign = "right";
          ctx.fillText(dateShort, box.x + box.w, cy);
          ctx.textAlign = "left";
          if (theme.chrome === "editorial") {
            ctx.fillStyle = theme.ink;
            ctx.fillRect(box.x, cy + 38, box.w, 3);
            cy += 58;
          } else {
            cy += 46;
          }
          ctx.restore();
        }

        const coverSize = Math.min(box.w, isFramed ? 840 : 920);
        const coverX = box.x + Math.floor((box.w - coverSize) / 2);

        if (entry) {
          drawCover(ctx, coverImg, coverX, cy, coverSize, theme);
          cy += coverSize + (isFramed ? 32 : 38);

          // Huge Song Title (left-aligned, tight editorial leading)
          const songPx = theme.id === "terminal" ? 50 : 86;
          const songLH = Math.round(songPx * 1.0);
          ctx.save();
          ctx.textBaseline = "top";
          ctx.textAlign = "left";
          ctx.fillStyle = theme.ink;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          const titleLines = wrapLines(ctx, entry.title || "Untitled", box.w, 2);
          for (const ln of titleLines) {
            ctx.fillText(ln, box.x, cy);
            cy += songLH;
          }

          // Artist (left) + Vector Stars (right)
          cy += 14;
          const starW = ratingVal
            ? drawStarsRow(ctx, box.x + box.w, cy + 4, ratingVal, 32, theme, "right") + 24
            : 0;
          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 38px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", box.w - starW), box.x, cy);
          cy += 50;

          // Album (Year) · Runtime
          const metaParts = [];
          if (entry.album) metaParts.push(`${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`);
          else if (entry.release_year) metaParts.push(String(entry.release_year));
          if (options.showAlbumInfo && m && m.runtime) metaParts.push(String(m.runtime).trim());
          if (options.showAlbumInfo && m && m.type && m.type.toLowerCase() !== "album") {
            metaParts.push(String(m.type).toUpperCase());
          }
          if (metaParts.length) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 24px ${theme.monoFont}`;
            ctx.fillText(truncate(ctx, metaParts.join("  ·  "), box.w), box.x, cy);
            cy += 42;
          } else {
            cy += 12;
          }
          ctx.restore();

          // Chunky Genre Pills
          const hasPills = options.showAlbumInfo && m && ((m.genres && m.genres.length) || (m.secondary_genres && m.secondary_genres.length));
          if (hasPills) {
            cy += drawLargeGenrePills(ctx, box.x, cy, box.w, entry, theme, {
              fontSize: 23, pillH: 46, padX: 20, gap: 12, maxPrimary: 3, maxSecondary: 1
            }) + 26;
          }

          // Editorial Pull-Note
          const footReserve = isFramed ? 8 : 58;
          const availNoteH = (box.y + box.h - footReserve) - cy;
          if (options.showNotes && entry.note && entry.note.trim() && availNoteH >= 44) {
            const notePx = 30;
            const noteLH = 42;
            const maxLines = Math.max(1, Math.min(3, Math.floor(availNoteH / noteLH)));
            ctx.save();
            ctx.font = `italic 400 ${notePx}px ${theme.serifFont || theme.bodyFont}`;
            ctx.textBaseline = "top";
            const nLines = wrapLines(ctx, `“${entry.note.trim()}”`, box.w - 30, maxLines);
            if (nLines.length) {
              ctx.fillStyle = theme.accent;
              ctx.fillRect(box.x, cy + 5, 4.5, nLines.length * noteLH - 10);
              ctx.fillStyle = theme.inkMuted;
              nLines.forEach((nl, idx) => {
                ctx.fillText(nl, box.x + 24, cy + idx * noteLH);
              });
            }
            ctx.restore();
          }
        } else {
          drawEmptySlot(ctx, coverX, cy, coverSize, dateShort, theme);
        }

        // Bottom Colophon (Obsidian & Editorial; Aero/CRT use their built-in window status bar)
        if (!isFramed) {
          const fy = box.y + box.h - 22;
          ctx.save();
          ctx.fillStyle = theme.rule;
          ctx.fillRect(box.x, fy - 22, box.w, 1.5);
          ctx.font = `600 22px ${theme.monoFont}`;
          ctx.textBaseline = "alphabetic";
          ctx.fillStyle = theme.inkFaint;
          ctx.textAlign = "left";
          ctx.fillText("SOSASPEAKS.ORG/SOTD", box.x, fy + 8);
          ctx.textAlign = "right";
          ctx.fillText(footRight, box.x + box.w, fy + 8);
          ctx.restore();
        }
      }
    };
  }

  // ==========================================================================
  // DAY FORMAT 3: WIDESCREEN LINER CARD 16:9 (1600 x 900 @2x — High-Scale)
  // ==========================================================================
  function layoutDayCard(payload, theme, options) {
    const W = 1600;
    const H = 900;
    const entry = payload.entry;
    const iso = payload.dateIso || (entry && entry.entry_date) || "";
    const dateShort = formatShortDate(iso).toUpperCase();
    const m = entry && entry.spinMeta;
    const ratingVal = options.showAlbumInfo && m && Number(m.rating) > 0 ? Number(m.rating) : 0;
    const footRight = [
      ratingVal ? `${ratingVal.toFixed(1)} / 5.0` : "",
      entry && entry.release_year ? String(entry.release_year) : dateShort
    ].filter(Boolean).join("  ·  ");

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        const coverImg = entry ? images.get(entry.cover_url) : null;
        drawBackground(ctx, W, H, theme);
        drawCoverAmbientWash(ctx, W, H, coverImg, theme);

        const isFramed = theme.chrome === "aero" || theme.chrome === "dos";
        let box = { x: 64, y: 54, w: W - 128, h: H - 108 };

        if (theme.chrome === "aero") {
          const inner = drawAeroUnifiedWindow(
            ctx, 44, 40, W - 88, H - 80,
            `Song of the Day — ${formatShortDate(iso)}`,
            "sosaspeaks.org/sotd",
            footRight,
            theme,
            { tbH: 52, sbH: 48, titlePx: 19, statusPx: 18 }
          );
          box = { x: inner.x + 36, y: inner.y + 30, w: inner.w - 72, h: inner.h - 56 };
        } else if (theme.chrome === "dos") {
          const inner = drawDosUnifiedWindow(
            ctx, 44, 40, W - 88, H - 80,
            `> SONG OF THE DAY // ${dateShort}`,
            "SOSASPEAKS.ORG/SOTD",
            footRight,
            theme,
            { tbH: 44, sbH: 42, titlePx: 18, statusPx: 17 }
          );
          box = { x: inner.x + 34, y: inner.y + 28, w: inner.w - 68, h: inner.h - 52 };
        }

        const coverSize = Math.min(box.h - (isFramed ? 8 : 56), 680);
        const coverX = box.x;
        const coverY = box.y + Math.floor((box.h - (isFramed ? 0 : 48) - coverSize) / 2);

        if (entry) {
          drawCover(ctx, coverImg, coverX, coverY, coverSize, theme);

          const rx = coverX + coverSize + 52;
          const rw = box.x + box.w - rx;
          let ty = coverY + 6;

          ctx.save();
          ctx.textBaseline = "top";
          ctx.fillStyle = theme.accent;
          ctx.font = `700 22px ${theme.monoFont}`;
          ctx.fillText(`SONG OF THE DAY  ·  ${dateShort}`, rx, ty);
          ty += 42;

          const songPx = theme.id === "terminal" ? 48 : 80;
          ctx.fillStyle = theme.ink;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${songPx}px ${theme.displayFont}`;
          for (const ln of wrapLines(ctx, entry.title || "Untitled", rw, 2)) {
            ctx.fillText(ln, rx, ty);
            ty += Math.round(songPx * 1.02);
          }

          ty += 16;
          const starW = ratingVal ? drawStarsRow(ctx, rx + rw, ty + 4, ratingVal, 28, theme, "right") + 20 : 0;
          ctx.fillStyle = theme.inkMuted;
          ctx.font = `700 34px ${theme.bodyFont}`;
          ctx.fillText(truncate(ctx, entry.artist || "", rw - starW), rx, ty);
          ty += 48;

          const metaParts = [];
          if (entry.album) metaParts.push(`${entry.album}${entry.release_year ? ` (${entry.release_year})` : ""}`);
          else if (entry.release_year) metaParts.push(String(entry.release_year));
          if (options.showAlbumInfo && m && m.runtime) metaParts.push(String(m.runtime).trim());
          if (metaParts.length) {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 22px ${theme.monoFont}`;
            ctx.fillText(truncate(ctx, metaParts.join("  ·  "), rw), rx, ty);
            ty += 40;
          }
          ctx.restore();

          const hasPills = options.showAlbumInfo && m && ((m.genres && m.genres.length) || (m.secondary_genres && m.secondary_genres.length));
          if (hasPills) {
            ty += drawLargeGenrePills(ctx, rx, ty, rw, entry, theme, {
              fontSize: 21, pillH: 42, padX: 18, gap: 10, maxPrimary: 3, maxSecondary: 1
            }) + 24;
          }

          const maxBottom = coverY + coverSize;
          if (options.showNotes && entry.note && entry.note.trim() && maxBottom - ty >= 40) {
            const notePx = 26;
            const noteLH = 36;
            const maxL = Math.max(1, Math.min(3, Math.floor((maxBottom - ty) / noteLH)));
            ctx.save();
            ctx.font = `italic 400 ${notePx}px ${theme.serifFont || theme.bodyFont}`;
            ctx.textBaseline = "top";
            const nLines = wrapLines(ctx, `“${entry.note.trim()}”`, rw - 24, maxL);
            if (nLines.length) {
              ctx.fillStyle = theme.accent;
              ctx.fillRect(rx, ty + 4, 4, nLines.length * noteLH - 8);
              ctx.fillStyle = theme.inkMuted;
              nLines.forEach((nl, idx) => ctx.fillText(nl, rx + 20, ty + idx * noteLH));
            }
            ctx.restore();
          }
        } else {
          drawEmptySlot(ctx, coverX, coverY, coverSize, dateShort, theme);
        }

        if (!isFramed) {
          const fy = box.y + box.h - 14;
          ctx.save();
          ctx.fillStyle = theme.rule;
          ctx.fillRect(box.x, fy - 18, box.w, 1.5);
          ctx.font = `600 20px ${theme.monoFont}`;
          ctx.textBaseline = "alphabetic";
          ctx.fillStyle = theme.inkFaint;
          ctx.textAlign = "left";
          ctx.fillText("SOSASPEAKS.ORG/SOTD", box.x, fy + 6);
          ctx.textAlign = "right";
          ctx.fillText(footRight, box.x + box.w, fy + 6);
          ctx.restore();
        }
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
  // WEEK FORMAT 3: STORY 9:16 (1080 x 1920 @2x — Dense "7-Day Tape Log")
  // ==========================================================================
  function layoutWeekStory(payload, theme, options) {
    const W = 1080;
    const H = 1920;
    const days = payload.days || [];
    const meta = buildWeekMeta(days);
    const logged = days.filter((d) => !!d.entry);
    const rangeStr = formatWeekRange(days).toUpperCase();

    return {
      width: W,
      height: H,
      draw(ctx, images) {
        drawBackground(ctx, W, H, theme);
        const firstImg = logged[0] ? images.get(logged[0].entry.cover_url) : null;
        drawCoverAmbientWash(ctx, W, H, firstImg, theme);

        const isFramed = theme.chrome === "aero" || theme.chrome === "dos";
        let box = { x: 54, y: 152, w: W - 108, h: H - 152 - 184 };

        if (theme.chrome === "aero") {
          const inner = drawAeroUnifiedWindow(
            ctx, 38, 148, W - 76, H - 148 - 178,
            `Songs of the Week — ${formatWeekRange(days)}`,
            "sosaspeaks.org/sotd",
            `${logged.length}/7 LOGGED`,
            theme,
            { tbH: 60, sbH: 54, titlePx: 21, statusPx: 20 }
          );
          box = { x: inner.x + 26, y: inner.y + 22, w: inner.w - 52, h: inner.h - 40 };
        } else if (theme.chrome === "dos") {
          const inner = drawDosUnifiedWindow(
            ctx, 38, 148, W - 76, H - 148 - 178,
            `> SONGS OF THE WEEK // ${rangeStr}`,
            "SOSASPEAKS.ORG/SOTD",
            `${logged.length}/7 LOGGED`,
            theme,
            { tbH: 50, sbH: 48, titlePx: 19, statusPx: 18 }
          );
          box = { x: inner.x + 26, y: inner.y + 20, w: inner.w - 52, h: inner.h - 36 };
        }

        let cy = box.y;

        // Compact single-line header for Obsidian & Editorial
        if (!isFramed) {
          ctx.save();
          const titlePx = theme.id === "terminal" ? 44 : 74;
          ctx.font = `${theme.id === "terminal" ? "700" : "400"} ${titlePx}px ${theme.displayFont}`;
          ctx.fillStyle = theme.ink;
          ctx.textBaseline = "alphabetic";
          ctx.textAlign = "left";
          ctx.fillText("Songs of the Week", box.x, cy + titlePx - 8);

          ctx.font = `700 22px ${theme.monoFont}`;
          ctx.fillStyle = theme.accent;
          ctx.textAlign = "right";
          ctx.fillText(`${rangeStr}  ·  ${logged.length}/7`, box.x + box.w, cy + titlePx - 12);
          ctx.textAlign = "left";

          ctx.fillStyle = theme.chrome === "editorial" ? theme.ink : theme.rule;
          ctx.fillRect(box.x, cy + titlePx + 10, box.w, theme.chrome === "editorial" ? 2.5 : 1.5);
          ctx.restore();
          cy += titlePx + 28;
        }

        const footReserve = isFramed ? 4 : 52;
        const listH = (box.y + box.h - footReserve) - cy;
        const rowGap = 16;
        const rowH = Math.floor((listH - rowGap * 6) / 7);
        const thumbS = Math.min(150, rowH - 22);

        days.forEach((d, idx) => {
          const ry = cy + idx * (rowH + rowGap);

          // Row surface card
          ctx.save();
          roundRect(ctx, box.x, ry, box.w, rowH, theme.id === "terminal" ? 2 : 10);
          ctx.fillStyle = theme.id === "obsidian"
            ? "rgba(255, 255, 255, 0.055)"
            : theme.id === "editorial"
            ? "#fbf9f4"
            : theme.id === "aero"
            ? "rgba(241, 248, 254, 0.92)"
            : "rgba(51, 255, 153, 0.05)";
          ctx.fill();
          ctx.strokeStyle = theme.id === "obsidian"
            ? "rgba(255, 255, 255, 0.1)"
            : theme.rule;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Left day label column (MON–SUN)
          const dayColW = 84;
          ctx.font = `700 22px ${theme.monoFont}`;
          ctx.fillStyle = d.entry ? theme.accent : theme.inkFaint;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(SHORT_DAYS[d.dayOfWeek], box.x + dayColW / 2 + 4, ry + rowH / 2);
          ctx.textAlign = "left";

          // Crisp 90° cover art
          const imgX = box.x + dayColW + 8;
          const imgY = ry + Math.floor((rowH - thumbS) / 2);
          if (d.entry) {
            drawCover(ctx, images.get(d.entry.cover_url), imgX, imgY, thumbS, theme);
          } else {
            drawEmptySlot(ctx, imgX, imgY, thumbS, SHORT_DAYS[d.dayOfWeek], theme);
          }

          // Track text column
          const tx = imgX + thumbS + 26;
          const tw = box.x + box.w - tx - 24;

          if (d.entry) {
            const sm = options.showAlbumInfo ? d.entry.spinMeta : null;
            const hasRating = sm && Number(sm.rating) > 0;
            const hasNote = options.showNotes && d.entry.note && d.entry.note.trim();

            const blockH = hasNote ? 106 : 74;
            let ty = ry + Math.floor((rowH - blockH) / 2);

            ctx.textBaseline = "top";
            const starW = hasRating
              ? drawStarsRow(ctx, box.x + box.w - 22, ty + 6, sm.rating, 20, theme, "right") + 16
              : 0;

            ctx.fillStyle = theme.ink;
            ctx.font = `700 33px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, d.entry.title || "Untitled", tw - starW), tx, ty);
            ty += 42;

            const artistAlbum = [
              d.entry.artist || "",
              d.entry.album
                ? `${d.entry.album}${d.entry.release_year ? ` (${d.entry.release_year})` : ""}`
                : (d.entry.release_year ? String(d.entry.release_year) : "")
            ].filter(Boolean).join("  ·  ");
            ctx.fillStyle = theme.inkMuted;
            ctx.font = `600 24px ${theme.bodyFont}`;
            ctx.fillText(truncate(ctx, artistAlbum, tw), tx, ty);

            if (hasNote) {
              ty += 34;
              ctx.fillStyle = theme.inkFaint;
              ctx.font = `italic 400 21px ${theme.serifFont || theme.bodyFont}`;
              ctx.fillText(truncate(ctx, `“${d.entry.note.trim()}”`, tw), tx, ty);
            }
          } else {
            ctx.fillStyle = theme.inkFaint;
            ctx.font = `600 24px ${theme.monoFont}`;
            ctx.textBaseline = "middle";
            ctx.fillText("No song logged", tx, ry + rowH / 2);
          }
          ctx.restore();
        });

        if (!isFramed) {
          const fy = box.y + box.h - 18;
          ctx.save();
          ctx.fillStyle = theme.rule;
          ctx.fillRect(box.x, fy - 20, box.w, 1.5);
          ctx.font = `600 21px ${theme.monoFont}`;
          ctx.textBaseline = "alphabetic";
          ctx.fillStyle = theme.inkFaint;
          ctx.textAlign = "left";
          ctx.fillText("SOSASPEAKS.ORG/SOTD", box.x, fy + 8);
          ctx.textAlign = "right";
          ctx.fillText(meta.statsLine, box.x + box.w, fy + 8);
          ctx.restore();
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
