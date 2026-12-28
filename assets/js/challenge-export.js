/* ==========================================================================
   SosaSpins Challenge Export Studio — Deterministic Canvas 2D Poster Engine
   Themes : "aero" (Aero Liner-Notes: Baskervville + Plus Jakarta Sans + Noto Sans Mono)
            "terminal" (Retro CRT / DOS: Pure IBM Plex Mono + P1 Phosphor Green)
   Formats: "sheet" (Archive Sheet, 1180 x auto @ 2x)
            "story" (Instagram Story 9:16, 1080 x 1920 @ 2x)
   Domain : sosaspeaks.org
   ========================================================================== */
(function () {
  "use strict";

  const FALLBACK_PLACEHOLDER = "assets/images/spins/placeholder.png";
  const GENRE_PALETTE_AERO = ["#059669", "#0284c7", "#d97706", "#0d9488", "#475569"];
  const MONTHS_UPPER = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  const _coverCache = new Map();
  let _placeholderImg = null;
  let _fontsLoadedPromise = null;

  function ensureExportFonts() {
    if (_fontsLoadedPromise) return _fontsLoadedPromise;
    if (!document.fonts || typeof document.fonts.load !== "function") {
      _fontsLoadedPromise = Promise.resolve();
      return _fontsLoadedPromise;
    }
    const specs = [
      '400 56px "Baskervville"',
      'italic 400 56px "Baskervville"',
      '500 14px "Plus Jakarta Sans"',
      '600 14px "Plus Jakarta Sans"',
      '700 14px "Plus Jakarta Sans"',
      '500 12px "Noto Sans Mono"',
      '600 12px "Noto Sans Mono"',
      '700 12px "Noto Sans Mono"',
      '400 14px "IBM Plex Mono"',
      '600 14px "IBM Plex Mono"',
      '700 44px "IBM Plex Mono"'
    ];
    _fontsLoadedPromise = Promise.allSettled([
      document.fonts.ready,
      ...specs.map((s) => document.fonts.load(s))
    ]).then(() => undefined);
    return _fontsLoadedPromise;
  }

  function loadSingleImage(url, useCors = true) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors) img.crossOrigin = "anonymous";
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("Image load timeout"));
        }
      }, 9000);
      img.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error("Image load error"));
      };
      img.src = url;
    });
  }

  async function getPlaceholderImg() {
    if (_placeholderImg) return _placeholderImg;
    try {
      _placeholderImg = await loadSingleImage(FALLBACK_PLACEHOLDER, true);
    } catch (_) {
      _placeholderImg = null;
    }
    return _placeholderImg;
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
    if (clean.startsWith("../assets/")) clean = clean.replace(/^\.\.\//, "");

    const thumb = typeof shared.getCoverThumbUrl === "function" ? shared.getCoverThumbUrl(clean) : clean;
    const candidates = [thumb, clean].filter((u, i, arr) => u && arr.indexOf(u) === i);
    const cacheKey = candidates[0];
    if (_coverCache.has(cacheKey)) return _coverCache.get(cacheKey);

    const localDev = isLocalOrigin();
    const isSameOriginRelative = !/^https?:\/\//i.test(clean);
    const promise = (async () => {
      if (!localDev || isSameOriginRelative) {
        // Production (CORS-enabled R2) & same-origin assets: CORS fetch -> ObjectURL uses 1-year immutable HTTP cache
        for (const url of candidates) {
          try {
            const res = await fetch(url, { mode: "cors", cache: "default" });
            if (res.ok) {
              const blob = await res.blob();
              const objUrl = URL.createObjectURL(blob);
              try {
                const img = await loadSingleImage(objUrl, false);
                return img;
              } finally {
                setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
              }
            }
          } catch (_) {}

          try {
            return await loadSingleImage(url, true);
          } catch (_) {}
        }
      } else {
        // Local dev (Live Server): R2 omits ACAO for 127.0.0.1/localhost, so load via warm non-CORS <img> directly
        for (const url of candidates) {
          try {
            return await loadSingleImage(url, false);
          } catch (_) {}
        }
      }

      return getPlaceholderImg();
    })();

    _coverCache.set(cacheKey, promise);
    return promise;
  }

  async function preloadAllCovers(items) {
    const uniqueUrls = Array.from(new Set(items.map((it) => it.cover).filter(Boolean)));
    await Promise.all([getPlaceholderImg(), ...uniqueUrls.map((u) => loadCoverSafe(u))]);
  }

  function fmtRating(r) {
    if (r === null || r === undefined || r === "" || isNaN(Number(r))) return "—";
    const num = Number(r);
    return num % 1 === 0 ? num.toFixed(1) : String(num);
  }

  function fmtDateLabel(ts, style) {
    if (!ts || !Number.isFinite(ts) || ts >= Number.MAX_SAFE_INTEGER - 1000) {
      return style === "slash" ? "--/--" : "QUEUED";
    }
    const dt = new Date(ts);
    const dd = String(dt.getDate()).padStart(2, "0");
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    return style === "slash" ? `${mm}/${dd}` : `${MONTHS_UPPER[dt.getMonth()]} ${dd}`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (rad <= 0) {
      ctx.rect(x, y, w, h);
      ctx.closePath();
      return;
    }
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawCoverSquare(ctx, img, x, y, size, radius, fallbackBg) {
    ctx.save();
    roundRectPath(ctx, x, y, size, size, radius);
    ctx.clip();
    ctx.fillStyle = fallbackBg || "#e2e8f0";
    ctx.fillRect(x, y, size, size);
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(size / iw, size / ih);
      const sw = size / scale;
      const sh = size / scale;
      const sx = (iw - sw) / 2;
      const sy = (ih - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, x, y, size, size);
    }
    ctx.restore();
  }

  function starPath(ctx, cx, cy, outerR) {
    const innerR = outerR * 0.43;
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

  function drawStarRow(ctx, x, cy, rating, { size = 10, gap = 1.5, fill = "#059669", empty = "rgba(100,116,139,0.28)" } = {}) {
    const val = (rating === null || rating === undefined || rating === "" || isNaN(Number(rating))) ? 0 : Number(rating);
    const outerR = size / 2;
    for (let i = 0; i < 5; i++) {
      const cx = x + outerR + i * (size + gap);
      const starIndex = i + 1;
      if (val >= starIndex) {
        starPath(ctx, cx, cy, outerR);
        ctx.fillStyle = fill;
        ctx.fill();
      } else if (val >= starIndex - 0.5) {
        // Draw empty base, then clip left half for exact crisp half-star
        starPath(ctx, cx, cy, outerR);
        ctx.fillStyle = empty;
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - outerR - 0.5, cy - outerR - 0.5, outerR + 0.5, size + 1);
        ctx.clip();
        starPath(ctx, cx, cy, outerR);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
      } else {
        starPath(ctx, cx, cy, outerR);
        ctx.fillStyle = empty;
        ctx.fill();
      }
    }
    return 5 * size + 4 * gap;
  }

  function truncateText(ctx, text, maxW) {
    const str = String(text || "");
    if (ctx.measureText(str).width <= maxW) return str;
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(str.slice(0, mid) + "…").width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return str.slice(0, Math.max(1, lo)) + "…";
  }

  function wrapLines(ctx, text, maxW, maxLines = 3) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxW || !current) {
        current = test;
      } else {
        lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) {
          const rest = [current, ...words.slice(i + 1)].join(" ");
          lines.push(truncateText(ctx, rest, maxW));
          return lines;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function asciiBar(count, maxVal, width = 8) {
    const filled = Math.max(1, Math.round((count / Math.max(1, maxVal)) * width));
    return "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
  }

  function drawDottedLine(ctx, x1, y, x2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawDashedLine(ctx, x1, y, x2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawAeroOrb(ctx, cx, cy, r) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    grad.addColorStop(0, "#d1fae5");
    grad.addColorStop(0.45, "#10b981");
    grad.addColorStop(0.88, "#0284c7");
    grad.addColorStop(1, "#075985");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();
    ctx.restore();
  }

  function drawAeroWindowButtons(ctx, rightX, centerY) {
    const h = 20;
    const y = centerY - h / 2;
    const wMin = 27;
    const wMax = 27;
    const wClose = 40;
    const totalW = wMin + wMax + wClose;
    const x = rightX - totalW;

    ctx.save();
    roundRectPath(ctx, x, y, totalW, h, 4);
    ctx.clip();

    const stdGrad = ctx.createLinearGradient(0, y, 0, y + h);
    stdGrad.addColorStop(0, "rgba(255,255,255,0.9)");
    stdGrad.addColorStop(0.48, "rgba(214,234,248,0.72)");
    stdGrad.addColorStop(0.52, "rgba(178,212,236,0.74)");
    stdGrad.addColorStop(1, "rgba(210,234,248,0.86)");
    ctx.fillStyle = stdGrad;
    ctx.fillRect(x, y, wMin + wMax, h);

    const closeGrad = ctx.createLinearGradient(0, y, 0, y + h);
    closeGrad.addColorStop(0, "#f5a69d");
    closeGrad.addColorStop(0.48, "#e16557");
    closeGrad.addColorStop(0.52, "#c73526");
    closeGrad.addColorStop(1, "#e26d61");
    ctx.fillStyle = closeGrad;
    ctx.fillRect(x + wMin + wMax, y, wClose, h);

    ctx.strokeStyle = "rgba(46, 94, 136, 0.38)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + wMin + 0.5, y);
    ctx.lineTo(x + wMin + 0.5, y + h);
    ctx.moveTo(x + wMin + wMax + 0.5, y);
    ctx.lineTo(x + wMin + wMax + 0.5, y + h);
    ctx.stroke();

    // Glyphs
    ctx.strokeStyle = "#103252";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 13);
    ctx.lineTo(x + 18, y + 13);
    ctx.stroke();

    ctx.strokeRect(x + wMin + 9, y + 6.5, 9, 7);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.7;
    const cx = x + wMin + wMax + wClose / 2;
    const cy = y + h / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 3.5);
    ctx.lineTo(cx + 4, cy + 3.5);
    ctx.moveTo(cx + 4, cy - 3.5);
    ctx.lineTo(cx - 4, cy + 3.5);
    ctx.stroke();
    ctx.restore();

    roundRectPath(ctx, x, y, totalW, h, 4);
    ctx.strokeStyle = "rgba(46, 94, 136, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawDosWindowButtons(ctx, rightX, centerY) {
    const labels = ["_", "□", "X"];
    const w = 22;
    const h = 20;
    const gap = 4;
    const y = centerY - h / 2;
    const startX = rightX - (labels.length * w + (labels.length - 1) * gap);

    ctx.save();
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    labels.forEach((lbl, i) => {
      const bx = startX + i * (w + gap);
      ctx.fillStyle = "#040e04";
      ctx.fillRect(bx, y, w, h);
      ctx.strokeStyle = "#28e028";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.75, y + 0.75, w - 1.5, h - 1.5);
      ctx.fillStyle = "#55ff55";
      ctx.fillText(lbl, bx + w / 2, centerY + 0.5);
    });
    ctx.restore();
  }

  // ==========================================================================
  // RENDERER 1: AERO LINER-NOTES — ARCHIVE SHEET (1180 x auto)
  // ==========================================================================
  async function renderAeroSheet(ctx, data, images) {
    const W = 1180;
    const outerPad = 26;
    const winX = outerPad;
    const winY = outerPad;
    const winW = W - outerPad * 2;
    const tbH = 40;
    const addrH = 30;
    const innerPadX = 26;
    const paperX = winX + 8;
    const paperW = winW - 16;
    const contentX = paperX + innerPadX;
    const contentW = paperW - innerPadX * 2;

    const disc = data.discoveryItems;
    const recal = data.recalItems;
    const cols = 6;
    const gapX = 11;
    const gapY = 14;
    const metaH = 19;
    const tileW = (contentW - gapX * (cols - 1)) / cols;
    const discRows = disc.length > 0 ? Math.ceil(disc.length / cols) : 1;

    const mastheadH = 144;
    const secHeadH = 32;
    const gridH = disc.length > 0 ? (discRows * (tileW + metaH) + (discRows - 1) * gapY) : 100;

    const recalCols = Math.min(3, Math.max(1, recal.length));
    const recalRows = recal.length > 0 ? Math.ceil(recal.length / 3) : 0;
    const recalCardH = 92;
    const recalRowGap = 12;
    const recalBoxH = recal.length > 0
      ? (14 + 34 + recalRows * recalCardH + (recalRows - 1) * recalRowGap + 14)
      : 0;
    const recalGapTop = recal.length > 0 ? 18 : 0;

    // Pre-measure 5-star footer text
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    const fivesStr = data.fiveStars.length
      ? data.fiveStars.map((f) => `${f.artist} — ${f.title}`).join("  /  ")
      : `Tracked on sosaspeaks.org/challenge`;
    const fivesLines = wrapLines(ctx, fivesStr, contentW - 210, 3);
    const footerH = 16 + 18 + fivesLines.length * 17 + 8;

    const paperTopY = winY + tbH + addrH;
    const paperH = 18 + mastheadH + secHeadH + gridH + recalGapTop + recalBoxH + 14 + footerH + 16;
    const winH = tbH + addrH + paperH + 8;
    const H = Math.ceil(winY + winH + outerPad);

    return {
      width: W,
      height: H,
      draw: (c) => {
        // 1. Luminous Mint-Sky Frutiger Aero Backdrop
        const bgGrad = c.createLinearGradient(0, 0, W * 0.45, H);
        bgGrad.addColorStop(0, "#cbeee8");
        bgGrad.addColorStop(0.5, "#bae0fb");
        bgGrad.addColorStop(1, "#d4eff8");
        c.fillStyle = bgGrad;
        c.fillRect(0, 0, W, H);

        const glow1 = c.createRadialGradient(W * 0.15, 0, 20, W * 0.15, 0, W * 0.65);
        glow1.addColorStop(0, "rgba(110, 231, 183, 0.72)");
        glow1.addColorStop(1, "rgba(110, 231, 183, 0)");
        c.fillStyle = glow1;
        c.fillRect(0, 0, W, H * 0.55);

        const glow2 = c.createRadialGradient(W * 0.88, H, 20, W * 0.88, H, W * 0.65);
        glow2.addColorStop(0, "rgba(56, 189, 248, 0.58)");
        glow2.addColorStop(1, "rgba(56, 189, 248, 0)");
        c.fillStyle = glow2;
        c.fillRect(0, H * 0.45, W, H * 0.55);

        // 2. Windows 7 Aero Glass Outer Window Frame
        c.save();
        c.shadowColor = "rgba(10, 42, 74, 0.24)";
        c.shadowBlur = 46;
        c.shadowOffsetY = 18;
        roundRectPath(c, winX, winY, winW, winH, 11);
        const winGrad = c.createLinearGradient(0, winY, 0, winY + winH);
        winGrad.addColorStop(0, "rgba(186, 228, 252, 0.94)");
        winGrad.addColorStop(1, "rgba(209, 238, 252, 0.86)");
        c.fillStyle = winGrad;
        c.fill();
        c.restore();

        roundRectPath(c, winX, winY, winW, winH, 11);
        c.strokeStyle = "rgba(48, 108, 158, 0.52)";
        c.lineWidth = 1.5;
        c.stroke();

        roundRectPath(c, winX + 1, winY + 1, winW - 2, winH - 2, 10);
        c.strokeStyle = "rgba(255, 255, 255, 0.9)";
        c.lineWidth = 1;
        c.stroke();

        // 3. Glossy Vista/7 Reflection Titlebar
        c.save();
        roundRectPath(c, winX + 1, winY + 1, winW - 2, tbH, 10);
        c.clip();
        const tbGrad = c.createLinearGradient(0, winY, 0, winY + tbH);
        tbGrad.addColorStop(0, "rgba(255, 255, 255, 0.86)");
        tbGrad.addColorStop(0.46, "rgba(216, 242, 255, 0.68)");
        tbGrad.addColorStop(0.49, "rgba(147, 206, 244, 0.62)");
        tbGrad.addColorStop(1, "rgba(182, 226, 250, 0.8)");
        c.fillStyle = tbGrad;
        c.fillRect(winX, winY, winW, tbH);
        c.restore();

        c.strokeStyle = "rgba(58, 114, 160, 0.42)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(winX, winY + tbH + 0.5);
        c.lineTo(winX + winW, winY + tbH + 0.5);
        c.stroke();

        const tbCy = winY + tbH / 2;
        drawAeroOrb(c, winX + 24, tbCy, 9.5);

        c.save();
        c.font = '700 13px "Plus Jakarta Sans", sans-serif';
        c.fillStyle = "#0a2540";
        c.shadowColor = "rgba(255, 255, 255, 0.98)";
        c.shadowBlur = 8;
        c.textBaseline = "middle";
        c.fillText(`SosaSpins — ${data.windowTitle}`, winX + 42, tbCy + 0.5);
        c.restore();

        // Domain pill + Aero window buttons
        drawAeroWindowButtons(c, winX + winW - 12, tbCy);
        const domTxt = "sosaspeaks.org";
        c.font = '700 10.5px "Noto Sans Mono", monospace';
        const domW = c.measureText(domTxt).width + 20;
        const domX = winX + winW - 12 - 94 - 12 - domW;
        roundRectPath(c, domX, tbCy - 10, domW, 20, 10);
        const domGrad = c.createLinearGradient(0, tbCy - 10, 0, tbCy + 10);
        domGrad.addColorStop(0, "rgba(255,255,255,0.92)");
        domGrad.addColorStop(1, "rgba(226,247,241,0.82)");
        c.fillStyle = domGrad;
        c.fill();
        c.strokeStyle = "rgba(16, 185, 129, 0.48)";
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = "#065f46";
        c.textBaseline = "middle";
        c.fillText(domTxt, domX + 10, tbCy + 0.5);

        // 4. Vista Explorer Breadcrumb Address Bar
        const addrY = winY + tbH;
        const addrGrad = c.createLinearGradient(0, addrY, 0, addrY + addrH);
        addrGrad.addColorStop(0, "rgba(244, 250, 255, 0.94)");
        addrGrad.addColorStop(1, "rgba(224, 240, 252, 0.88)");
        c.fillStyle = addrGrad;
        c.fillRect(winX + 1, addrY + 1, winW - 2, addrH - 1);

        c.strokeStyle = "rgba(114, 160, 198, 0.45)";
        c.beginPath();
        c.moveTo(winX + 1, addrY + addrH + 0.5);
        c.lineTo(winX + winW - 1, addrY + addrH + 0.5);
        c.stroke();

        const crumbTxt = `Archive  ▸  ${data.yearLabel}  ▸  ${data.monthName}  ▸  ${data.totalCount} Records`;
        c.font = '600 10px "Noto Sans Mono", monospace';
        const crumbW = c.measureText(crumbTxt).width + 20;
        roundRectPath(c, winX + 14, addrY + 5, crumbW, 20, 4);
        c.fillStyle = "rgba(255, 255, 255, 0.9)";
        c.fill();
        c.strokeStyle = "rgba(124, 168, 204, 0.55)";
        c.stroke();
        c.fillStyle = "#163a5c";
        c.textBaseline = "middle";
        c.fillText(crumbTxt, winX + 24, addrY + 15.5);

        c.textAlign = "right";
        c.fillStyle = "#476885";
        c.fillText(data.sortBadgeText, winX + winW - 16, addrY + 15.5);
        c.textAlign = "left";

        // 5. Crisp Inner Explorer Paper Canvas
        roundRectPath(c, paperX, paperTopY, paperW, paperH, 7);
        const paperGrad = c.createLinearGradient(0, paperTopY, 0, paperTopY + paperH);
        paperGrad.addColorStop(0, "#ffffff");
        paperGrad.addColorStop(0.45, "#f7fbff");
        paperGrad.addColorStop(1, "#f1f8fd");
        c.fillStyle = paperGrad;
        c.fill();
        c.strokeStyle = "rgba(102, 149, 188, 0.48)";
        c.lineWidth = 1;
        c.stroke();

        // 6. Flush-Top Masthead (Left: Baskervville Month Title | Right: Explorer Details Ledger — ZERO KPIs!)
        let y = paperTopY + 20;
        const leftColW = contentW * 0.51;
        const rightColX = contentX + leftColW + 22;
        const rightColW = contentW - leftColW - 22;

        // Eyebrow + Completion Chip
        c.font = '700 10px "Noto Sans Mono", monospace';
        c.fillStyle = "#0369a1";
        c.textBaseline = "middle";
        const eyebrow = data.kickerText.toUpperCase();
        c.fillText(eyebrow, contentX, y + 8);
        const eyeW = c.measureText(eyebrow).width;

        const chipTxt = data.statusPillText;
        c.font = '700 9.5px "Noto Sans Mono", monospace';
        const chipW = c.measureText(chipTxt).width + 18;
        const chipX = contentX + eyeW + 10;
        roundRectPath(c, chipX, y - 1, chipW, 18, 9);
        const chipGrad = c.createLinearGradient(0, y - 1, 0, y + 17);
        chipGrad.addColorStop(0, "#ecfdf5");
        chipGrad.addColorStop(1, "#c8f7df");
        c.fillStyle = chipGrad;
        c.fill();
        c.strokeStyle = "#34d399";
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = "#065f46";
        c.fillText(chipTxt, chipX + 9, y + 8);

        // Baskervville Month Title (A1!)
        c.textBaseline = "alphabetic";
        c.font = '400 56px "Baskervville", Georgia, serif';
        c.fillStyle = "#0a2036";
        const mMain = data.monthName;
        c.fillText(mMain, contentX, y + 76);
        const mMainW = c.measureText(mMain).width;

        if (data.yearShort) {
          c.font = 'italic 400 56px "Baskervville", Georgia, serif';
          c.fillStyle = "#059669";
          c.fillText(` ${data.yearShort}`, contentX + mMainW, y + 76);
        }

        // Liner-notes prose line
        c.font = '500 13px "Plus Jakarta Sans", sans-serif';
        c.fillStyle = "#334155";
        c.fillText(data.subtitleProse, contentX, y + 108);

        // Right Column: Vertical Hairline + Windows Explorer Details Ledger (No KPI boxes!)
        c.strokeStyle = "rgba(124, 168, 204, 0.45)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(rightColX - 18, y);
        c.lineTo(rightColX - 18, y + mastheadH - 22);
        c.stroke();

        const ledgerRows = [
          { k: "COMPLETED", v: data.completedLedgerText, em: true },
          { k: "TIME LISTENED", v: data.runtimeLedgerText, em: false },
          { k: "MEAN SCORE", v: data.meanLedgerText, em: false }
        ];
        let ly = y + 6;
        ledgerRows.forEach((row, idx) => {
          c.font = '600 10.5px "Noto Sans Mono", monospace';
          c.fillStyle = "#546e85";
          c.textBaseline = "middle";
          c.textAlign = "left";
          c.fillText(row.k, rightColX, ly + 4);

          c.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
          c.fillStyle = row.em ? "#047857" : "#0f172a";
          c.textAlign = "right";
          c.fillText(row.v, rightColX + rightColW, ly + 4);
          c.textAlign = "left";

          if (idx < ledgerRows.length - 1) {
            drawDottedLine(c, rightColX, ly + 17, rightColX + rightColW, "rgba(124, 168, 204, 0.48)");
          }
          ly += 24;
        });

        // Proportional Genre Bar + Legend
        if (data.topGenres.length > 0) {
          const barY = ly + 6;
          const barH = 9;
          roundRectPath(c, rightColX, barY, rightColW, barH, 4.5);
          c.fillStyle = "rgba(199, 224, 244, 0.62)";
          c.fill();
          c.strokeStyle = "rgba(132, 174, 208, 0.5)";
          c.stroke();

          const gSum = data.topGenres.reduce((s, g) => s + g[1], 0) || 1;
          const segGap = 2.5;
          const usableW = rightColW - 3 - segGap * (data.topGenres.length - 1);
          let sx = rightColX + 1.5;
          data.topGenres.forEach(([, count], i) => {
            const sw = Math.max(8, (count / gSum) * usableW);
            roundRectPath(c, sx, barY + 1.5, sw, barH - 3, 3);
            c.fillStyle = GENRE_PALETTE_AERO[i % GENRE_PALETTE_AERO.length];
            c.fill();
            sx += sw + segGap;
          });

          // Wrapping Legend
          c.font = '600 10px "Noto Sans Mono", monospace';
          let gx = rightColX;
          let gy = barY + 23;
          data.topGenres.forEach(([gName, count], i) => {
            const lbl = `${gName} (${count})`;
            const itemW = 12 + c.measureText(lbl).width + 12;
            if (gx + itemW > rightColX + rightColW + 4 && gx > rightColX) {
              gx = rightColX;
              gy += 16;
            }
            c.beginPath();
            c.arc(gx + 3.5, gy, 3.5, 0, Math.PI * 2);
            c.fillStyle = GENRE_PALETTE_AERO[i % GENRE_PALETTE_AERO.length];
            c.fill();
            c.fillStyle = "#2d4760";
            c.textBaseline = "middle";
            c.fillText(lbl, gx + 11, gy + 0.5);
            gx += itemW;
          });
        }

        // Masthead bottom divider
        y += mastheadH;
        c.strokeStyle = "rgba(124, 168, 204, 0.48)";
        c.beginPath();
        c.moveTo(contentX, y);
        c.lineTo(contentX + contentW, y);
        c.stroke();

        // 7. Section Header + Chronological New Releases Grid
        c.font = '700 10px "Noto Sans Mono", monospace';
        c.fillStyle = "#365775";
        c.textBaseline = "middle";
        c.fillText(data.mainSectionLabel.toUpperCase(), contentX, y + 17);
        c.textAlign = "right";
        c.fillText("CHRONOLOGICAL BY SPIN DATE", contentX + contentW, y + 17);
        c.textAlign = "left";
        y += secHeadH;

        if (disc.length === 0) {
          c.font = '600 14px "Plus Jakarta Sans", sans-serif';
          c.fillStyle = "#64748b";
          c.textAlign = "center";
          c.fillText("No albums in this view yet.", contentX + contentW / 2, y + 48);
          c.textAlign = "left";
        } else {
          disc.forEach((album, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const tx = contentX + col * (tileW + gapX);
            const ty = y + row * (tileW + metaH + gapY);
            const isFive = Number(album.rating) === 5;
            const img = images.get(album.cover) || _placeholderImg;

            c.save();
            c.shadowColor = isFive ? "rgba(180, 83, 9, 0.2)" : "rgba(15, 45, 78, 0.12)";
            c.shadowBlur = isFive ? 10 : 6;
            c.shadowOffsetY = 2;
            roundRectPath(c, tx, ty, tileW, tileW, 5);
            c.fillStyle = "#e2e8f0";
            c.fill();
            c.restore();

            drawCoverSquare(c, img, tx, ty, tileW, 5, "#e2e8f0");

            roundRectPath(c, tx, ty, tileW, tileW, 5);
            c.strokeStyle = isFive ? "#eab308" : "rgba(25, 55, 88, 0.2)";
            c.lineWidth = isFive ? 2.2 : 1;
            c.stroke();

            // Under-cover metadata: Spin Date (left) + Stars + Number (right)
            const my = ty + tileW + 12;
            c.font = '600 10px "Noto Sans Mono", monospace';
            c.fillStyle = "#546e85";
            c.textBaseline = "middle";
            c.fillText(fmtDateLabel(album.spinTs, "short"), tx + 1, my);

            const scoreStr = fmtRating(album.rating);
            c.font = '700 10.5px "Noto Sans Mono", monospace';
            const scoreW = c.measureText(scoreStr).width;
            c.fillStyle = isFive ? "#047857" : "#0f172a";
            c.textAlign = "right";
            c.fillText(scoreStr, tx + tileW - 1, my);
            c.textAlign = "left";

            const starRowW = 5 * 10.5 + 4 * 1.4;
            drawStarRow(c, tx + tileW - 1 - scoreW - 5 - starRowW, my - 0.5, album.rating, {
              size: 10.5,
              gap: 1.4,
              fill: isFive ? "#eab308" : "#059669",
              empty: "rgba(100, 116, 139, 0.25)"
            });
          });
        }

        y += gridH;

        // 8. Dedicated Amber Recalibrated Relistens Showcase
        if (recal.length > 0) {
          y += recalGapTop;
          roundRectPath(c, contentX, y, contentW, recalBoxH, 9);
          const recBg = c.createLinearGradient(0, y, 0, y + recalBoxH);
          recBg.addColorStop(0, "rgba(255, 251, 235, 0.98)");
          recBg.addColorStop(1, "rgba(254, 243, 199, 0.62)");
          c.fillStyle = recBg;
          c.fill();
          c.strokeStyle = "rgba(217, 119, 6, 0.48)";
          c.lineWidth = 1.2;
          c.stroke();

          // Recalibrate Header Pill
          const rBadge = `↻ RECALIBRATED RELISTENS (${recal.length})`;
          c.font = '700 10.5px "Noto Sans Mono", monospace';
          const rBadgeW = c.measureText(rBadge).width + 22;
          roundRectPath(c, contentX + 14, y + 11, rBadgeW, 22, 11);
          const rPillGrad = c.createLinearGradient(0, y + 11, 0, y + 33);
          rPillGrad.addColorStop(0, "#fef9c3");
          rPillGrad.addColorStop(1, "#fde68a");
          c.fillStyle = rPillGrad;
          c.fill();
          c.strokeStyle = "#f59e0b";
          c.stroke();
          c.fillStyle = "#92400e";
          c.textBaseline = "middle";
          c.fillText(rBadge, contentX + 25, y + 22.5);

          c.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
          c.textAlign = "right";
          c.fillText("Revisited & Re-scored This Month", contentX + contentW - 14, y + 22.5);
          c.textAlign = "left";

          const innerW = contentW - 28;
          const cardGap = 13;
          const cardW = (innerW - cardGap * (recalCols - 1)) / recalCols;
          const cardsStartY = y + 44;

          recal.forEach((album, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const rowItems = Math.min(3, recal.length - row * 3);
            const rowTotalW = rowItems * cardW + (rowItems - 1) * cardGap;
            const rowOffsetX = (innerW - rowTotalW) / 2;
            const cx = contentX + 14 + rowOffsetX + col * (cardW + cardGap);
            const cy = cardsStartY + row * (recalCardH + recalRowGap);

            roundRectPath(c, cx, cy, cardW, recalCardH, 7);
            c.fillStyle = "rgba(255, 255, 255, 0.92)";
            c.fill();
            c.strokeStyle = "rgba(217, 119, 6, 0.36)";
            c.lineWidth = 1;
            c.stroke();

            const thumbSize = 76;
            const img = images.get(album.cover) || _placeholderImg;
            drawCoverSquare(c, img, cx + 8, cy + 8, thumbSize, 5, "#fef3c7");
            roundRectPath(c, cx + 8, cy + 8, thumbSize, thumbSize, 5);
            c.strokeStyle = "#f59e0b";
            c.lineWidth = 1.5;
            c.stroke();

            const tx = cx + 8 + thumbSize + 11;
            const maxTextW = cardW - thumbSize - 28;

            c.font = '700 13px "Plus Jakarta Sans", sans-serif';
            c.fillStyle = "#0f172a";
            c.textBaseline = "top";
            c.fillText(truncateText(c, album.title, maxTextW), tx, cy + 10);

            c.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
            c.fillStyle = "#64748b";
            c.fillText(truncateText(c, album.artist, maxTextW), tx, cy + 28);

            // Shift badge
            const shiftText = album.prev_rating != null && album.rating != null
              ? `↻ ${fmtRating(album.prev_rating)} → ${fmtRating(album.rating)}${album.relisten_reason ? ` · ${album.relisten_reason}` : ""}`
              : `↻ ${album.relisten_reason || "Recalibrate"}`;
            c.font = '700 10px "Noto Sans Mono", monospace';
            const cleanShift = truncateText(c, shiftText, maxTextW - 12);
            const sw = Math.min(maxTextW, c.measureText(cleanShift).width + 12);
            roundRectPath(c, tx, cy + 47, sw, 17, 4);
            c.fillStyle = "#fef3c7";
            c.fill();
            c.strokeStyle = "#fcd34d";
            c.lineWidth = 1;
            c.stroke();
            c.fillStyle = "#92400e";
            c.textBaseline = "middle";
            c.fillText(cleanShift, tx + 6, cy + 56);

            // Date + Stars + Score
            const my = cy + 75;
            const dtStr = fmtDateLabel(album.spinTs, "short");
            c.font = '600 10px "Noto Sans Mono", monospace';
            c.fillStyle = "#78350f";
            c.fillText(dtStr, tx, my);
            const dtW = c.measureText(dtStr).width;
            const starsW = drawStarRow(c, tx + dtW + 8, my - 0.5, album.rating, {
              size: 11,
              gap: 1.5,
              fill: "#eab308",
              empty: "rgba(180, 83, 9, 0.22)"
            });
            c.font = '700 10.5px "Noto Sans Mono", monospace';
            c.fillStyle = "#78350f";
            c.fillText(fmtRating(album.rating), tx + dtW + 8 + starsW + 5, my);
          });

          y += recalBoxH;
        }

        // 9. Footer — Crowned 5.0★ Highlights + sosaspeaks.org Colophon
        y += 14;
        c.strokeStyle = "rgba(124, 168, 204, 0.45)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(contentX, y);
        c.lineTo(contentX + contentW, y);
        c.stroke();

        c.font = '700 9.5px "Noto Sans Mono", monospace';
        c.fillStyle = "#047857";
        c.textBaseline = "top";
        c.fillText(
          data.fiveStars.length ? `★ CROWNED 5.0 RECORDS THIS MONTH (${data.fiveStars.length})` : "★ SOSASPINS LISTENING LOG",
          contentX,
          y + 12
        );

        c.font = '500 12px "Plus Jakarta Sans", sans-serif';
        c.fillStyle = "#1e293b";
        fivesLines.forEach((line, i) => {
          c.fillText(line, contentX, y + 29 + i * 17);
        });

        c.textAlign = "right";
        c.font = '700 11.5px "Noto Sans Mono", monospace';
        c.fillStyle = "#0a2540";
        c.fillText("SOSASPINS ARCHIVE", contentX + contentW, y + 14);
        c.font = '600 10.5px "Noto Sans Mono", monospace';
        c.fillStyle = "#475569";
        c.fillText("sosaspeaks.org/challenge", contentX + contentW, y + 31);
        c.textAlign = "left";
      }
    };
  }

  // ==========================================================================
  // RENDERER 2: RETRO CRT / DOS TERMINAL — ARCHIVE SHEET (T4: Pure IBM Plex Mono)
  // ==========================================================================
  async function renderTerminalSheet(ctx, data, images) {
    const W = 1180;
    const outerPad = 24;
    const boxX = outerPad;
    const boxY = outerPad;
    const boxW = W - outerPad * 2;
    const tbH = 36;
    const padX = 24;
    const contentX = boxX + padX;
    const contentW = boxW - padX * 2;

    const disc = data.discoveryItems;
    const recal = data.recalItems;
    const cols = 6;
    const gapX = 10;
    const gapY = 13;
    const metaH = 18;
    const tileW = (contentW - gapX * (cols - 1)) / cols;
    const discRows = disc.length > 0 ? Math.ceil(disc.length / cols) : 1;

    const headH = 128;
    const secRuleH = 32;
    const gridH = disc.length > 0 ? (discRows * (tileW + metaH) + (discRows - 1) * gapY) : 90;

    const recalCols = Math.min(3, Math.max(1, recal.length));
    const recalRows = recal.length > 0 ? Math.ceil(recal.length / 3) : 0;
    const recalCardH = 88;
    const recalRowGap = 12;
    const recalBlockH = recal.length > 0
      ? (34 + recalRows * recalCardH + (recalRows - 1) * recalRowGap)
      : 0;

    ctx.font = '400 11px "IBM Plex Mono", monospace';
    const fivesStr = data.fiveStars.length
      ? data.fiveStars.map((f) => `${f.artist} — ${f.title}`).join("  |  ")
      : "SOSASPEAKS.ORG // ARCHIVE VERIFIED";
    const fivesLines = wrapLines(ctx, fivesStr, contentW - 230, 3);
    const footerH = 14 + 16 + fivesLines.length * 16 + 10;

    const boxH = tbH + 20 + headH + secRuleH + gridH + (recal.length ? 10 + recalBlockH : 0) + 16 + footerH + 14;
    const H = Math.ceil(boxY + boxH + outerPad);

    return {
      width: W,
      height: H,
      draw: (c) => {
        // Deep CRT Phosphor Black
        c.fillStyle = "#020602";
        c.fillRect(0, 0, W, H);

        // Outer Frame
        c.fillStyle = "#040b04";
        c.fillRect(boxX, boxY, boxW, boxH);
        const crtGlow = c.createRadialGradient(W / 2, H * 0.25, 40, W / 2, H * 0.4, W * 0.75);
        crtGlow.addColorStop(0, "rgba(0, 255, 51, 0.06)");
        crtGlow.addColorStop(1, "rgba(0, 255, 51, 0)");
        c.fillStyle = crtGlow;
        c.fillRect(boxX, boxY, boxW, boxH);

        c.strokeStyle = "#28e028";
        c.lineWidth = 2;
        c.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);

        // Classic DOS Title Bar (Pure IBM Plex Mono + Square [ _ ][ □ ][ X ])
        c.fillStyle = "#0f380f";
        c.fillRect(boxX + 2, boxY + 2, boxW - 4, tbH - 2);
        c.strokeStyle = "#28e028";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(boxX + 1, boxY + tbH);
        c.lineTo(boxX + boxW - 1, boxY + tbH);
        c.stroke();

        const tbCy = boxY + tbH / 2;
        c.save();
        c.font = '700 13px "IBM Plex Mono", monospace';
        c.fillStyle = "#80ff80";
        c.shadowColor = "rgba(51, 255, 51, 0.65)";
        c.shadowBlur = 7;
        c.textBaseline = "middle";
        c.fillText(`C:\\SOSASPINS\\CHALLENGE.EXE — ${data.catalogCode}.LOG`, boxX + 14, tbCy + 0.5);
        c.restore();

        drawDosWindowButtons(c, boxX + boxW - 10, tbCy);
        c.font = '700 11px "IBM Plex Mono", monospace';
        c.fillStyle = "#ffb000";
        c.textAlign = "right";
        c.textBaseline = "middle";
        c.fillText("SOSASPEAKS.ORG", boxX + boxW - 96, tbCy + 0.5);
        c.textAlign = "left";

        // Header: Left T4 Pure IBM Plex Mono Title | Right Stdout Ledger (Zero KPI Boxes!)
        let y = boxY + tbH + 20;
        const leftW = contentW * 0.46;
        const rightX = contentX + leftW + 22;
        const rightW = contentW - leftW - 22;

        c.font = '500 11px "IBM Plex Mono", monospace';
        c.fillStyle = "#22b822";
        c.textBaseline = "top";
        c.fillText(`C:\\SOSASPINS> CHALLENGE /M:${data.catalogCode} /O:D`, contentX, y);

        c.save();
        c.font = '700 44px "IBM Plex Mono", monospace';
        c.fillStyle = "#4dff4d";
        c.shadowColor = "rgba(51, 255, 51, 0.5)";
        c.shadowBlur = 12;
        const mUpper = data.monthName.toUpperCase();
        c.fillText(mUpper, contentX, y + 22);
        const mw = c.measureText(mUpper).width;
        if (data.yearShort) {
          c.fillStyle = "#ffb000";
          c.shadowColor = "rgba(255, 176, 0, 0.45)";
          c.fillText(` ${data.yearShort}`, contentX + mw, y + 22);
        }
        c.restore();

        c.font = '500 11.5px "IBM Plex Mono", monospace';
        c.fillStyle = "#26c226";
        c.fillText(`${data.subtitleTerminal} // SORT: SPIN_DATE`, contentX, y + 78);

        // Right Stdout Block
        c.save();
        c.strokeStyle = "#1f731f";
        c.lineWidth = 1;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(rightX - 18, y);
        c.lineTo(rightX - 18, y + headH - 18);
        c.stroke();
        c.restore();

        const kvRows = [
          { k: "STATUS  :", v: data.statusTerminalText, col: "#4dff4d", glow: true },
          { k: "RUNTIME :", v: data.runtimeLedgerText.toUpperCase(), col: "#a8ffa8", glow: false },
          { k: "RATING  :", v: data.meanTerminalText, col: "#ffb000", glow: false }
        ];
        let ky = y + 2;
        kvRows.forEach((r) => {
          c.font = '600 11.5px "IBM Plex Mono", monospace';
          c.fillStyle = "#25a825";
          c.fillText(r.k, rightX, ky);
          c.save();
          c.font = '700 12px "IBM Plex Mono", monospace';
          c.fillStyle = r.col;
          if (r.glow) {
            c.shadowColor = "rgba(51, 255, 51, 0.45)";
            c.shadowBlur = 6;
          }
          c.textAlign = "right";
          c.fillText(r.v, rightX + rightW, ky);
          c.restore();
          ky += 21;
        });

        // ASCII Block Genre Meters
        if (data.topGenres.length > 0) {
          drawDashedLine(c, rightX, ky + 3, rightX + rightW, "#185718");
          const maxG = data.topGenres[0][1] || 1;
          const gColW = (rightW - 18) / 2;
          data.topGenres.slice(0, 4).forEach(([gName, count], i) => {
            const gx = rightX + (i % 2) * (gColW + 18);
            const gy = ky + 12 + Math.floor(i / 2) * 18;
            c.font = '500 10.5px "IBM Plex Mono", monospace';
            c.fillStyle = "#8cff8c";
            c.fillText(truncateText(c, gName.toUpperCase(), gColW - 86), gx, gy);

            c.textAlign = "right";
            c.fillStyle = "#33ff33";
            c.fillText(`${asciiBar(count, maxG, 8)} ${String(count).padStart(2, "0")}`, gx + gColW, gy);
            c.textAlign = "left";
          });
        }

        // Divider
        y += headH;
        c.strokeStyle = "#1b661b";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(contentX, y);
        c.lineTo(contentX + contentW, y);
        c.stroke();

        // Section Rule: NEW_RELEASES
        c.font = '700 11px "IBM Plex Mono", monospace';
        c.fillStyle = "#4dff4d";
        c.textBaseline = "middle";
        const leftLbl = `[ ${data.terminalSectionLabel} ]`;
        const rightLbl = "CHRONOLOGICAL";
        c.fillText(leftLbl, contentX, y + 17);
        c.textAlign = "right";
        c.fillText(rightLbl, contentX + contentW, y + 17);
        c.textAlign = "left";
        const lw = c.measureText(leftLbl).width;
        const rw = c.measureText(rightLbl).width;
        c.strokeStyle = "#1a611a";
        c.beginPath();
        c.moveTo(contentX + lw + 12, y + 17);
        c.lineTo(contentX + contentW - rw - 12, y + 17);
        c.stroke();

        y += secRuleH;

        // Subtle CRT Scanlines behind/around covers (keeps artwork crisp & vivid!)
        c.fillStyle = "rgba(0, 0, 0, 0.24)";
        for (let sy = boxY + tbH + 2; sy < boxY + boxH - 2; sy += 3) {
          c.fillRect(boxX + 2, sy, boxW - 4, 1);
        }

        // Main Album Grid
        disc.forEach((album, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const tx = contentX + col * (tileW + gapX);
          const ty = y + row * (tileW + metaH + gapY);
          const isFive = Number(album.rating) === 5;
          const img = images.get(album.cover) || _placeholderImg;

          drawCoverSquare(c, img, tx, ty, tileW, 0, "#071407");
          c.save();
          if (isFive) {
            c.shadowColor = "rgba(255, 176, 0, 0.45)";
            c.shadowBlur = 9;
          }
          c.strokeStyle = isFive ? "#ffb000" : "#1e6e1e";
          c.lineWidth = isFive ? 2 : 1.5;
          c.strokeRect(tx + 0.75, ty + 0.75, tileW - 1.5, tileW - 1.5);
          c.restore();

          const my = ty + tileW + 11;
          c.font = '500 10px "IBM Plex Mono", monospace';
          c.fillStyle = "#2bc42b";
          c.textBaseline = "middle";
          c.fillText(fmtDateLabel(album.spinTs, "slash"), tx, my);

          const scoreStr = fmtRating(album.rating);
          c.font = '700 10.5px "IBM Plex Mono", monospace';
          const scoreW = c.measureText(scoreStr).width;
          c.fillStyle = isFive ? "#ffb000" : "#b8ffb8";
          c.textAlign = "right";
          c.fillText(scoreStr, tx + tileW, my);
          c.textAlign = "left";

          const starRowW = 5 * 10 + 4 * 1.3;
          drawStarRow(c, tx + tileW - scoreW - 5 - starRowW, my - 0.5, album.rating, {
            size: 10,
            gap: 1.3,
            fill: isFive ? "#ffb000" : "#33ff33",
            empty: "rgba(51, 255, 51, 0.22)"
          });
        });

        y += gridH;

        // Amber P3 Phosphor RECALIBRATE_LOG
        if (recal.length > 0) {
          y += 10;
          c.font = '700 11px "IBM Plex Mono", monospace';
          c.fillStyle = "#ffb000";
          c.textBaseline = "middle";
          const rlLeft = `[ ↻ RECALIBRATE_LOG :: ${recal.length} RELISTENS ]`;
          const rlRight = "SCORE SHIFTS";
          c.fillText(rlLeft, contentX, y + 14);
          c.textAlign = "right";
          c.fillText(rlRight, contentX + contentW, y + 14);
          c.textAlign = "left";
          c.strokeStyle = "#734d00";
          c.beginPath();
          c.moveTo(contentX + c.measureText(rlLeft).width + 12, y + 14);
          c.lineTo(contentX + contentW - c.measureText(rlRight).width - 12, y + 14);
          c.stroke();

          const innerY = y + 32;
          const cardGap = 12;
          const cardW = (contentW - cardGap * (recalCols - 1)) / recalCols;

          recal.forEach((album, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const rowItems = Math.min(3, recal.length - row * 3);
            const rowTotalW = rowItems * cardW + (rowItems - 1) * cardGap;
            const rowOffsetX = (contentW - rowTotalW) / 2;
            const cx = contentX + rowOffsetX + col * (cardW + cardGap);
            const cy = innerY + row * (recalCardH + recalRowGap);

            c.fillStyle = "#0f0b02";
            c.fillRect(cx, cy, cardW, recalCardH);
            c.strokeStyle = "#b37b00";
            c.lineWidth = 1.5;
            c.strokeRect(cx + 0.75, cy + 0.75, cardW - 1.5, recalCardH - 1.5);

            const thumbSize = 72;
            const img = images.get(album.cover) || _placeholderImg;
            drawCoverSquare(c, img, cx + 8, cy + 8, thumbSize, 0, "#1c1404");
            c.strokeStyle = "#ffb000";
            c.lineWidth = 1.5;
            c.strokeRect(cx + 8, cy + 8, thumbSize, thumbSize);

            const tx = cx + 8 + thumbSize + 10;
            const maxW = cardW - thumbSize - 26;
            c.textBaseline = "top";
            c.font = '700 12.5px "IBM Plex Mono", monospace';
            c.fillStyle = "#ffe4a3";
            c.fillText(truncateText(c, album.title, maxW), tx, cy + 9);

            c.font = '400 10px "IBM Plex Mono", monospace';
            c.fillStyle = "#cc9a2e";
            c.fillText(truncateText(c, `${album.artist} · ${fmtDateLabel(album.spinTs, "slash")}`, maxW), tx, cy + 28);

            const shiftTxt = album.prev_rating != null && album.rating != null
              ? `↻ ${fmtRating(album.prev_rating)} → ${fmtRating(album.rating)}${album.relisten_reason ? ` [${album.relisten_reason.toUpperCase()}]` : ""}`
              : `↻ ${(album.relisten_reason || "RECALIBRATE").toUpperCase()}`;
            c.font = '700 10.5px "IBM Plex Mono", monospace';
            c.fillStyle = "#ffb000";
            c.fillText(truncateText(c, shiftTxt, maxW), tx, cy + 45);

            const starsW = drawStarRow(c, tx, cy + 69, album.rating, {
              size: 11,
              gap: 1.5,
              fill: "#ffb000",
              empty: "rgba(255, 176, 0, 0.25)"
            });
            c.textBaseline = "middle";
            c.font = '700 11px "IBM Plex Mono", monospace';
            c.fillStyle = "#ffb000";
            c.fillText(fmtRating(album.rating), tx + starsW + 6, cy + 69.5);
          });

          y += recalBlockH;
        }

        // Footer
        y += 16;
        c.strokeStyle = "#1b661b";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(contentX, y);
        c.lineTo(contentX + contentW, y);
        c.stroke();

        c.textBaseline = "top";
        c.font = '700 10px "IBM Plex Mono", monospace';
        c.fillStyle = "#ffb000";
        c.fillText(data.fiveStars.length ? `> CROWNED_5.0_ARCHIVE (${data.fiveStars.length})` : "> SOSASPINS_ARCHIVE_LOG", contentX, y + 11);

        c.font = '400 11px "IBM Plex Mono", monospace';
        c.fillStyle = "#9eff9e";
        fivesLines.forEach((line, i) => {
          c.fillText(line, contentX, y + 27 + i * 16);
        });

        c.textAlign = "right";
        c.font = '700 11px "IBM Plex Mono", monospace';
        c.fillStyle = "#4dff4d";
        c.fillText("SOSASPINS // V2.6", contentX + contentW, y + 12);
        c.fillStyle = "#ffb000";
        c.fillText("SOSASPEAKS.ORG/CHALLENGE", contentX + contentW, y + 29);
        c.textAlign = "left";
      }
    };
  }

  // ==========================================================================
  // RENDERER 3: INSTAGRAM STORY 9:16 (1080 x 1920 — Both Aero & Terminal!)
  // ==========================================================================
  async function renderStory(ctx, data, images, theme) {
    const W = 1080;
    const H = 1920;
    const isTerm = theme === "terminal";

    // IG Stories Safe Zones (top username bar + bottom reply bar)
    const padTop = 94;
    const padBottom = 108;
    const padSide = 22;

    const winX = padSide;
    const winY = padTop;
    const winW = W - padSide * 2;
    const winH = H - padTop - padBottom;
    const tbH = 44;

    const paperX = isTerm ? winX : winX + 8;
    const paperY = isTerm ? winY + tbH : winY + tbH;
    const paperW = isTerm ? winW : winW - 16;
    const paperH = isTerm ? winH - tbH : winH - tbH - 8;

    const contentX = paperX + 20;
    const contentW = paperW - 40;

    const disc = data.discoveryItems;
    const recal = data.recalItems;

    // Header + Genre + Recalibrate + Footer vertical budgets
    const headerH = 98;
    const genreH = data.topGenres.length > 0 ? 54 : 8;
    const secHeadH = 28;
    const recalRows = recal.length > 0 ? Math.min(2, Math.ceil(recal.length / 3)) : 0;
    const recalRowH = 72;
    const recalH = recal.length > 0 ? (36 + recalRows * recalRowH + (recalRows - 1) * 8 + 10) : 0;
    const footH = 38;

    const availGridH = paperH - 16 - headerH - genreH - secHeadH - (recalH ? recalH + 12 : 0) - footH - 12;

    // Auto-select columns (6 for <=36, 7 for 37-49, 8 for 50+) & optimal tile square size!
    let cols = 6;
    if (disc.length > 49) cols = 8;
    else if (disc.length > 36) cols = 7;

    const rows = Math.max(1, Math.ceil(disc.length / cols));
    const gapX = cols >= 7 ? 7 : 9;
    const metaH = 22;

    const maxTileByW = (contentW - gapX * (cols - 1)) / cols;
    const maxTileByH = (availGridH - 10 * (rows - 1) - rows * metaH) / rows;
    const tileW = Math.floor(Math.max(60, Math.min(maxTileByW, maxTileByH)));
    const extraY = Math.max(0, availGridH - rows * (tileW + metaH));
    const gapY = rows > 1
      ? Math.min(22, Math.max(10, Math.floor(extraY / (rows + 0.5))))
      : 10;
    const actualGridW = cols * tileW + (cols - 1) * gapX;
    const actualGridH = rows * (tileW + metaH) + (rows - 1) * gapY;
    const gridOffsetX = contentX + (contentW - actualGridW) / 2;

    return {
      width: W,
      height: H,
      draw: (c) => {
        if (!isTerm) {
          // AERO STORY BACKGROUND
          const bgGrad = c.createLinearGradient(0, 0, W * 0.4, H);
          bgGrad.addColorStop(0, "#cbeee8");
          bgGrad.addColorStop(0.5, "#bae0fb");
          bgGrad.addColorStop(1, "#d4eff8");
          c.fillStyle = bgGrad;
          c.fillRect(0, 0, W, H);

          const g1 = c.createRadialGradient(W * 0.14, H * 0.04, 20, W * 0.14, H * 0.04, W * 0.85);
          g1.addColorStop(0, "rgba(110, 231, 183, 0.78)");
          g1.addColorStop(1, "rgba(110, 231, 183, 0)");
          c.fillStyle = g1;
          c.fillRect(0, 0, W, H * 0.45);

          const g2 = c.createRadialGradient(W * 0.88, H * 0.96, 20, W * 0.88, H * 0.96, W * 0.85);
          g2.addColorStop(0, "rgba(56, 189, 248, 0.65)");
          g2.addColorStop(1, "rgba(56, 189, 248, 0)");
          c.fillStyle = g2;
          c.fillRect(0, H * 0.55, W, H * 0.45);

          // Aero Window
          c.save();
          c.shadowColor = "rgba(10, 42, 74, 0.24)";
          c.shadowBlur = 48;
          c.shadowOffsetY = 18;
          roundRectPath(c, winX, winY, winW, winH, 14);
          const wGrad = c.createLinearGradient(0, winY, 0, winY + winH);
          wGrad.addColorStop(0, "rgba(186, 228, 252, 0.94)");
          wGrad.addColorStop(1, "rgba(209, 238, 252, 0.86)");
          c.fillStyle = wGrad;
          c.fill();
          c.restore();

          roundRectPath(c, winX, winY, winW, winH, 14);
          c.strokeStyle = "rgba(48, 108, 158, 0.52)";
          c.lineWidth = 1.5;
          c.stroke();

          // Title Bar
          c.save();
          roundRectPath(c, winX + 1, winY + 1, winW - 2, tbH, 13);
          c.clip();
          const tbGrad = c.createLinearGradient(0, winY, 0, winY + tbH);
          tbGrad.addColorStop(0, "rgba(255,255,255,0.88)");
          tbGrad.addColorStop(0.46, "rgba(216,242,255,0.68)");
          tbGrad.addColorStop(0.49, "rgba(147,206,244,0.64)");
          tbGrad.addColorStop(1, "rgba(182,226,250,0.82)");
          c.fillStyle = tbGrad;
          c.fillRect(winX, winY, winW, tbH);
          c.restore();

          const tbCy = winY + tbH / 2;
          drawAeroOrb(c, winX + 26, tbCy, 10);
          c.save();
          c.font = '700 15px "Plus Jakarta Sans", sans-serif';
          c.fillStyle = "#0a2540";
          c.shadowColor = "#ffffff";
          c.shadowBlur = 8;
          c.textBaseline = "middle";
          c.fillText(`SosaSpins — ${data.monthName} ${data.yearLabel}`, winX + 46, tbCy + 0.5);
          c.restore();

          drawAeroWindowButtons(c, winX + winW - 14, tbCy);
          const domTxt = "sosaspeaks.org";
          c.font = '700 12px "Noto Sans Mono", monospace';
          const domW = c.measureText(domTxt).width + 22;
          const domX = winX + winW - 14 - 94 - 12 - domW;
          roundRectPath(c, domX, tbCy - 11, domW, 22, 11);
          c.fillStyle = "rgba(255,255,255,0.9)";
          c.fill();
          c.strokeStyle = "rgba(16, 185, 129, 0.5)";
          c.stroke();
          c.fillStyle = "#065f46";
          c.fillText(domTxt, domX + 11, tbCy + 0.5);

          // Inner Paper
          roundRectPath(c, paperX, paperY, paperW, paperH, 9);
          const pGrad = c.createLinearGradient(0, paperY, 0, paperY + paperH);
          pGrad.addColorStop(0, "#ffffff");
          pGrad.addColorStop(0.55, "#f7fbff");
          pGrad.addColorStop(1, "#f1f8fd");
          c.fillStyle = pGrad;
          c.fill();
          c.strokeStyle = "rgba(102, 149, 188, 0.48)";
          c.lineWidth = 1;
          c.stroke();
        } else {
          // RETRO CRT STORY BACKGROUND
          c.fillStyle = "#020602";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#040b04";
          c.fillRect(winX, winY, winW, winH);
          c.strokeStyle = "#28e028";
          c.lineWidth = 2;
          c.strokeRect(winX + 1, winY + 1, winW - 2, winH - 2);

          c.fillStyle = "#0f380f";
          c.fillRect(winX + 2, winY + 2, winW - 4, tbH - 2);
          c.strokeStyle = "#28e028";
          c.beginPath();
          c.moveTo(winX + 1, winY + tbH);
          c.lineTo(winX + winW - 1, winY + tbH);
          c.stroke();

          const tbCy = winY + tbH / 2;
          c.save();
          c.font = '700 14px "IBM Plex Mono", monospace';
          c.fillStyle = "#80ff80";
          c.shadowColor = "rgba(51,255,51,0.65)";
          c.shadowBlur = 7;
          c.textBaseline = "middle";
          c.fillText(`C:\\SOSASPINS\\${data.catalogCode}.LOG`, winX + 16, tbCy + 0.5);
          c.restore();

          drawDosWindowButtons(c, winX + winW - 12, tbCy);
          c.font = '700 12px "IBM Plex Mono", monospace';
          c.fillStyle = "#ffb000";
          c.textAlign = "right";
          c.textBaseline = "middle";
          c.fillText("SOSASPEAKS.ORG", winX + winW - 98, tbCy + 0.5);
          c.textAlign = "left";

          // Subtle scanlines
          c.fillStyle = "rgba(0, 0, 0, 0.24)";
          for (let sy = winY + tbH + 2; sy < winY + winH - 2; sy += 3) {
            c.fillRect(winX + 2, sy, winW - 4, 1);
          }
        }

        // STORY HEADER (Flush-Top, Enlarged Phone-Legible Numbers, ZERO KPI Cards!)
        let y = paperY + 16;
        if (!isTerm) {
          c.font = '700 12.5px "Noto Sans Mono", monospace';
          c.fillStyle = "#0369a1";
          c.textBaseline = "top";
          c.fillText(data.kickerText.toUpperCase(), contentX, y);

          c.textBaseline = "alphabetic";
          c.font = '400 60px "Baskervville", Georgia, serif';
          c.fillStyle = "#0a2036";
          c.fillText(data.monthName, contentX, y + 72);
          const mw = c.measureText(data.monthName).width;
          if (data.yearShort) {
            c.font = 'italic 400 60px "Baskervville", Georgia, serif';
            c.fillStyle = "#059669";
            c.fillText(` ${data.yearShort}`, contentX + mw, y + 72);
          }

          // Right-aligned large liner-notes readout (NO KPI boxes!)
          c.textAlign = "right";
          c.textBaseline = "top";
          c.font = '700 20px "Noto Sans Mono", monospace';
          c.fillStyle = "#047857";
          const line1 = `${data.completedCount}/${data.targetTotal} Spun · ${data.runtimeShort} · ${data.meanShort}★`;
          c.fillText(line1, contentX + contentW, y + 4);

          c.font = '600 14.5px "Plus Jakarta Sans", sans-serif';
          c.fillStyle = "#475569";
          c.fillText(data.storySubline, contentX + contentW, y + 34);

          const pillTxt = data.statusPillText;
          c.font = '700 12.5px "Noto Sans Mono", monospace';
          const pw = c.measureText(pillTxt).width + 22;
          roundRectPath(c, contentX + contentW - pw, y + 58, pw, 24, 12);
          c.fillStyle = "#d1fae5";
          c.fill();
          c.strokeStyle = "#34d399";
          c.lineWidth = 1.2;
          c.stroke();
          c.fillStyle = "#065f46";
          c.textBaseline = "middle";
          c.fillText(pillTxt, contentX + contentW - 11, y + 70.5);
          c.textAlign = "left";

          c.strokeStyle = "rgba(124, 168, 204, 0.42)";
          c.beginPath();
          c.moveTo(contentX, y + headerH - 6);
          c.lineTo(contentX + contentW, y + headerH - 6);
          c.stroke();
        } else {
          c.font = '500 12px "IBM Plex Mono", monospace';
          c.fillStyle = "#22b822";
          c.textBaseline = "top";
          c.fillText(`> CHALLENGE /M:${data.catalogCode} /O:D`, contentX, y);

          c.save();
          c.font = '700 44px "IBM Plex Mono", monospace';
          c.fillStyle = "#4dff4d";
          c.shadowColor = "rgba(51, 255, 51, 0.5)";
          c.shadowBlur = 10;
          const mu = data.monthName.toUpperCase();
          c.fillText(mu, contentX, y + 22);
          const mw = c.measureText(mu).width;
          if (data.yearShort) {
            c.fillStyle = "#ffb000";
            c.fillText(` ${data.yearShort}`, contentX + mw, y + 22);
          }
          c.restore();

          c.textAlign = "right";
          c.font = '700 19px "IBM Plex Mono", monospace';
          c.fillStyle = "#4dff4d";
          c.fillText(`${data.completedCount}/${data.targetTotal} · ${data.runtimeShort.toUpperCase()}`, contentX + contentW, y + 4);
          c.font = '700 17px "IBM Plex Mono", monospace';
          c.fillStyle = "#ffb000";
          c.fillText(`${data.meanShort}★ MEAN · ${data.fiveStars.length}× 5.0★`, contentX + contentW, y + 32);
          c.font = '500 13px "IBM Plex Mono", monospace';
          c.fillStyle = "#8cff8c";
          c.fillText(data.storySubline.toUpperCase(), contentX + contentW, y + 60);
          c.textAlign = "left";

          c.strokeStyle = "#1b661b";
          c.beginPath();
          c.moveTo(contentX, y + headerH - 6);
          c.lineTo(contentX + contentW, y + headerH - 6);
          c.stroke();
        }

        y += headerH;

        // GENRE BREAKDOWN BAR + LARGE LEGIBLE STORY LEGEND
        if (data.topGenres.length > 0) {
          const barY = y + 4;
          const barH = 12;
          const gSum = data.topGenres.reduce((s, g) => s + g[1], 0) || 1;
          if (!isTerm) {
            roundRectPath(c, contentX, barY, contentW, barH, 6);
            c.fillStyle = "rgba(199, 224, 244, 0.65)";
            c.fill();
            c.strokeStyle = "rgba(132, 174, 208, 0.55)";
            c.stroke();

            const segGap = 3;
            const usableW = contentW - 4 - segGap * (data.topGenres.length - 1);
            let sx = contentX + 2;
            data.topGenres.forEach(([, count], i) => {
              const sw = Math.max(12, (count / gSum) * usableW);
              roundRectPath(c, sx, barY + 2, sw, barH - 4, 4);
              c.fillStyle = GENRE_PALETTE_AERO[i % GENRE_PALETTE_AERO.length];
              c.fill();
              sx += sw + segGap;
            });

            c.font = '700 14.5px "Noto Sans Mono", monospace';
            let gx = contentX;
            const gy = barY + 28;
            data.topGenres.forEach(([gName, count], i) => {
              const lbl = `${gName} (${count})`;
              const iw = 14 + c.measureText(lbl).width + 16;
              if (gx + iw > contentX + contentW + 4) return;
              c.beginPath();
              c.arc(gx + 5, gy, 4.5, 0, Math.PI * 2);
              c.fillStyle = GENRE_PALETTE_AERO[i % GENRE_PALETTE_AERO.length];
              c.fill();
              c.fillStyle = "#1e3a5f";
              c.textBaseline = "middle";
              c.fillText(lbl, gx + 14, gy + 0.5);
              gx += iw;
            });
          } else {
            const maxG = data.topGenres[0][1] || 1;
            c.font = '600 14px "IBM Plex Mono", monospace';
            c.textBaseline = "middle";
            const colW = (contentW - 24) / 2;
            data.topGenres.slice(0, 4).forEach(([gName, count], i) => {
              const gx = contentX + (i % 2) * (colW + 24);
              const gy = barY + 10 + Math.floor(i / 2) * 22;
              c.fillStyle = "#8cff8c";
              c.fillText(truncateText(c, gName.toUpperCase(), colW - 120), gx, gy);
              c.textAlign = "right";
              c.fillStyle = "#33ff33";
              c.fillText(`${asciiBar(count, maxG, 8)} ${String(count).padStart(2, "0")}`, gx + colW, gy);
              c.textAlign = "left";
            });
          }
        }

        y += genreH;

        // Crisp Section Label above Story Grid
        c.textBaseline = "middle";
        if (!isTerm) {
          c.font = '700 11.5px "Noto Sans Mono", monospace';
          c.fillStyle = "#365775";
          c.fillText(data.mainSectionLabel.toUpperCase(), contentX, y + 14);
          c.textAlign = "right";
          c.fillText("CHRONOLOGICAL BY SPIN DATE", contentX + contentW, y + 14);
          c.textAlign = "left";
        } else {
          c.font = '700 12px "IBM Plex Mono", monospace';
          c.fillStyle = "#4dff4d";
          const slL = `[ ${data.terminalSectionLabel} ]`;
          const slR = "CHRONOLOGICAL";
          c.fillText(slL, contentX, y + 14);
          c.textAlign = "right";
          c.fillText(slR, contentX + contentW, y + 14);
          c.textAlign = "left";
          c.strokeStyle = "#1a611a";
          c.beginPath();
          c.moveTo(contentX + c.measureText(slL).width + 12, y + 14);
          c.lineTo(contentX + contentW - c.measureText(slR).width - 12, y + 14);
          c.stroke();
        }
        y += secHeadH;

        // Vertically center the grid cleanly in the remaining band
        const gridStartY = y + Math.max(4, Math.floor((availGridH - actualGridH) / 2));

        // MAIN STORY GRID
        disc.forEach((album, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const tx = gridOffsetX + col * (tileW + gapX);
          const ty = gridStartY + row * (tileW + metaH + gapY);
          const isFive = Number(album.rating) === 5;
          const img = images.get(album.cover) || _placeholderImg;

          drawCoverSquare(c, img, tx, ty, tileW, isTerm ? 0 : 5, isTerm ? "#071407" : "#e2e8f0");
          if (!isTerm) {
            roundRectPath(c, tx, ty, tileW, tileW, 5);
            c.strokeStyle = isFive ? "#eab308" : "rgba(25, 55, 88, 0.22)";
            c.lineWidth = isFive ? 2.2 : 1;
            c.stroke();
          } else {
            c.strokeStyle = isFive ? "#ffb000" : "#1e6e1e";
            c.lineWidth = isFive ? 2 : 1.5;
            c.strokeRect(tx + 0.75, ty + 0.75, tileW - 1.5, tileW - 1.5);
          }

          // Enlarged Phone-Legible Date + Stars + Number
          const my = ty + tileW + 12;
          const dateFontSz = cols >= 7 ? 10.5 : 11.5;
          const numFontSz = cols >= 7 ? 11.5 : 12.5;
          const starSz = cols >= 7 ? 10 : 12;

          c.font = isTerm
            ? `600 ${dateFontSz}px "IBM Plex Mono", monospace`
            : `600 ${dateFontSz}px "Noto Sans Mono", monospace`;
          c.fillStyle = isTerm ? "#2bc42b" : "#546e85";
          c.textBaseline = "middle";
          c.fillText(fmtDateLabel(album.spinTs, "slash"), tx, my);

          const scoreStr = fmtRating(album.rating);
          c.font = isTerm
            ? `700 ${numFontSz}px "IBM Plex Mono", monospace`
            : `700 ${numFontSz}px "Noto Sans Mono", monospace`;
          const scoreW = c.measureText(scoreStr).width;
          c.fillStyle = isTerm
            ? (isFive ? "#ffb000" : "#b8ffb8")
            : (isFive ? "#047857" : "#0f172a");
          c.textAlign = "right";
          c.fillText(scoreStr, tx + tileW, my);
          c.textAlign = "left";

          const sGap = cols >= 7 ? 1.1 : 1.5;
          const starRowW = 5 * starSz + 4 * sGap;
          drawStarRow(c, tx + tileW - scoreW - 4 - starRowW, my - 0.5, album.rating, {
            size: starSz,
            gap: sGap,
            fill: isTerm ? (isFive ? "#ffb000" : "#33ff33") : (isFive ? "#eab308" : "#059669"),
            empty: isTerm ? "rgba(51,255,51,0.22)" : "rgba(100,116,139,0.25)"
          });
        });

        // BOTTOM RECALIBRATE STRIP
        const footY = paperY + paperH - footH;
        if (recal.length > 0) {
          const ry = footY - recalH - 10;
          if (!isTerm) {
            roundRectPath(c, contentX, ry, contentW, recalH, 9);
            const rGrad = c.createLinearGradient(0, ry, 0, ry + recalH);
            rGrad.addColorStop(0, "#fffbeb");
            rGrad.addColorStop(1, "#fef3c7");
            c.fillStyle = rGrad;
            c.fill();
            c.strokeStyle = "rgba(217, 119, 6, 0.52)";
            c.lineWidth = 1.5;
            c.stroke();

            c.font = '700 13px "Noto Sans Mono", monospace';
            c.fillStyle = "#92400e";
            c.textBaseline = "middle";
            c.fillText(`↻ RECALIBRATED RELISTENS (${recal.length})`, contentX + 12, ry + 18);
            c.textAlign = "right";
            c.fillText("REVISITED THIS MONTH", contentX + contentW - 12, ry + 18);
            c.textAlign = "left";
          } else {
            c.fillStyle = "#0f0b02";
            c.fillRect(contentX, ry, contentW, recalH);
            c.strokeStyle = "#b37b00";
            c.lineWidth = 1.5;
            c.strokeRect(contentX + 0.75, ry + 0.75, contentW - 1.5, recalH - 1.5);

            c.font = '700 13px "IBM Plex Mono", monospace';
            c.fillStyle = "#ffb000";
            c.textBaseline = "middle";
            c.fillText(`[ ↻ RECALIBRATE_LOG :: ${recal.length} ]`, contentX + 12, ry + 18);
            c.textAlign = "right";
            c.fillText("SCORE SHIFTS", contentX + contentW - 12, ry + 18);
            c.textAlign = "left";
          }

          const innerW = contentW - 24;
          const rCols = Math.min(3, recal.length);
          const cardGap = 10;
          const cardW = (innerW - cardGap * (rCols - 1)) / rCols;

          recal.slice(0, 6).forEach((album, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const rowItems = Math.min(3, Math.min(6, recal.length) - row * 3);
            const rowTotalW = rowItems * cardW + (rowItems - 1) * cardGap;
            const rowOffX = (innerW - rowTotalW) / 2;
            const cx = contentX + 12 + rowOffX + col * (cardW + cardGap);
            const cy = ry + 34 + row * (recalRowH + 8);

            if (!isTerm) {
              roundRectPath(c, cx, cy, cardW, recalRowH, 6);
              c.fillStyle = "rgba(255, 255, 255, 0.94)";
              c.fill();
              c.strokeStyle = "rgba(217, 119, 6, 0.38)";
              c.lineWidth = 1;
              c.stroke();
            } else {
              c.fillStyle = "#171104";
              c.fillRect(cx, cy, cardW, recalRowH);
              c.strokeStyle = "#8c6208";
              c.lineWidth = 1;
              c.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, recalRowH - 1);
            }

            const tSz = 54;
            const img = images.get(album.cover) || _placeholderImg;
            drawCoverSquare(c, img, cx + 7, cy + 7, tSz, isTerm ? 0 : 4, "#fef3c7");
            c.strokeStyle = isTerm ? "#ffb000" : "#f59e0b";
            c.lineWidth = 1.5;
            if (isTerm) c.strokeRect(cx + 7, cy + 7, tSz, tSz);
            else {
              roundRectPath(c, cx + 7, cy + 7, tSz, tSz, 4);
              c.stroke();
            }

            const tx = cx + 7 + tSz + 9;
            const maxW = cardW - tSz - 24;
            c.textBaseline = "top";
            c.font = isTerm ? '700 13px "IBM Plex Mono", monospace' : '700 13px "Plus Jakarta Sans", sans-serif';
            c.fillStyle = isTerm ? "#ffe4a3" : "#0f172a";
            c.fillText(truncateText(c, album.title, maxW), tx, cy + 8);

            const shift = album.prev_rating != null && album.rating != null
              ? `↻ ${fmtRating(album.prev_rating)}→${fmtRating(album.rating)} · ${fmtDateLabel(album.spinTs, "slash")}`
              : `↻ ${fmtDateLabel(album.spinTs, "slash")} · ${fmtRating(album.rating)}`;
            c.font = isTerm ? '700 12px "IBM Plex Mono", monospace' : '700 12px "Noto Sans Mono", monospace';
            c.fillStyle = isTerm ? "#ffb000" : "#b45309";
            c.fillText(truncateText(c, shift, maxW), tx, cy + 27);

            const sw = drawStarRow(c, tx, cy + 51, album.rating, {
              size: 12.5,
              gap: 1.5,
              fill: isTerm ? "#ffb000" : "#eab308",
              empty: isTerm ? "rgba(255,176,0,0.25)" : "rgba(180,83,9,0.22)"
            });
            c.textBaseline = "middle";
            c.font = isTerm ? '700 12px "IBM Plex Mono", monospace' : '700 12px "Noto Sans Mono", monospace';
            c.fillStyle = isTerm ? "#ffb000" : "#78350f";
            c.fillText(fmtRating(album.rating), tx + sw + 5, cy + 51.5);
          });
        }

        // STORY FOOTER
        c.strokeStyle = isTerm ? "#1b661b" : "rgba(124, 168, 204, 0.45)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(contentX, footY);
        c.lineTo(contentX + contentW, footY);
        c.stroke();

        c.font = isTerm ? '700 13.5px "IBM Plex Mono", monospace' : '700 13.5px "Noto Sans Mono", monospace';
        c.textBaseline = "middle";
        c.fillStyle = isTerm ? "#4dff4d" : "#047857";
        c.fillText("★ SORTED BY SPIN DATE", contentX, footY + 20);
        c.textAlign = "right";
        c.fillStyle = isTerm ? "#ffb000" : "#0a2540";
        c.fillText("sosaspeaks.org/challenge", contentX + contentW, footY + 20);
        c.textAlign = "left";
      }
    };
  }

  // ==========================================================================
  // PUBLIC API: renderPoster(canvas, payload, { theme, format, scale })
  // ==========================================================================
  async function renderPoster(canvas, payload, options = {}) {
    const theme = options.theme === "terminal" ? "terminal" : "aero";
    const format = options.format === "story" ? "story" : "sheet";
    const scale = Number(options.scale) || 2;

    const allItems = [...(payload.discoveryItems || []), ...(payload.recalItems || [])];
    await Promise.all([ensureExportFonts(), preloadAllCovers(allItems)]);

    const images = new Map();
    for (const item of allItems) {
      if (item.cover) {
        images.set(item.cover, await loadCoverSafe(item.cover));
      }
    }

    // Measure & layout pass using a scratch context
    const measureCtx = canvas.getContext("2d");
    let plan;
    if (format === "story") {
      plan = await renderStory(measureCtx, payload, images, theme);
    } else if (theme === "terminal") {
      plan = await renderTerminalSheet(measureCtx, payload, images);
    } else {
      plan = await renderAeroSheet(measureCtx, payload, images);
    }

    canvas.width = Math.round(plan.width * scale);
    canvas.height = Math.round(plan.height * scale);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    plan.draw(ctx);

    return {
      logicalWidth: plan.width,
      logicalHeight: plan.height,
      pixelWidth: canvas.width,
      pixelHeight: canvas.height
    };
  }

  window.SosaChallengeExport = {
    renderPoster,
    clearCoverCache: () => _coverCache.clear()
  };
})();
