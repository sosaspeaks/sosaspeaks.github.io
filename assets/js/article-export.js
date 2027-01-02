// ============================================================================
// SosaSpeaks Writing Studio — Article Export Studio (Canvas 2D Renderer)
// Supports 3 aspect formats (9:16 IG Story, 4:5 Feed, 1:1 Square),
// 5 themes (Editorial Print, Aero Glass, Literary Chapbook, Obsidian, Retro CRT),
// 4 layouts (Essay, Poetry, Study, Minimal), 3 Poetry hero styles, and automatic hero-tint sync.
// Lazy-loaded on demand from studio.js.
// ============================================================================
(function () {
  "use strict";

  const FORMATS = {
    story: { id: "story", label: "Story 9:16", w: 540, h: 960, scale: 2 },
    post: { id: "post", label: "Post 4:5", w: 540, h: 675, scale: 2 },
    square: { id: "square", label: "Square 1:1", w: 540, h: 540, scale: 2 }
  };

  const THEMES = {
    editorial: {
      id: "editorial",
      label: "Editorial Print",
      isDark: false,
      bgTop: "#f8f5ee",
      bgBottom: "#efe9dc",
      surface: "#fbf9f4",
      ink: "#141413",
      inkMuted: "#57534e",
      inkFaint: "#78716c",
      accent: "#9f1239",
      rule: "rgba(20, 20, 19, 0.18)",
      ruleStrong: "#141413",
      photoBorder: "rgba(20, 20, 19, 0.16)",
      photoMat: "#e7e2d7",
      starColor: "#d97706",
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "editorial"
    },
    aero: {
      id: "aero",
      label: "Aero Glass",
      isDark: false,
      bgTop: "#dff0fb",
      bgBottom: "#c4e0f4",
      surface: "rgba(255, 255, 255, 0.95)",
      ink: "#0f172a",
      inkMuted: "#334155",
      inkFaint: "#64748b",
      accent: "#059669",
      rule: "rgba(122, 166, 206, 0.42)",
      ruleStrong: "rgba(105, 148, 188, 0.55)",
      photoBorder: "rgba(15, 23, 42, 0.15)",
      photoMat: "#dce7f0",
      starColor: "#d97706",
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "aero"
    },
    chapbook: {
      id: "chapbook",
      label: "Literary Chapbook",
      isDark: false,
      bgTop: "#fdfbf7",
      bgBottom: "#f3ede1",
      surface: "#fcfaf4",
      ink: "#1c1917",
      inkMuted: "#44403c",
      inkFaint: "#78716c",
      accent: "#047857",
      rule: "rgba(28, 25, 23, 0.16)",
      ruleStrong: "rgba(28, 25, 23, 0.36)",
      photoBorder: "rgba(28, 25, 23, 0.14)",
      photoMat: "#ebe4d6",
      starColor: "#b45309",
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "chapbook"
    },
    obsidian: {
      id: "obsidian",
      label: "Obsidian Studio",
      isDark: true,
      bgTop: "#13161d",
      bgBottom: "#090b0f",
      surface: "#171b23",
      ink: "#f4f4f5",
      inkMuted: "#d4d4d8",
      inkFaint: "#a1a1aa",
      accent: "#34d399",
      rule: "rgba(255, 255, 255, 0.13)",
      ruleStrong: "rgba(255, 255, 255, 0.28)",
      photoBorder: "rgba(255, 255, 255, 0.14)",
      photoMat: "#1a1e26",
      starColor: "#fbbf24",
      displayFont: '"Baskervville", Georgia, "Times New Roman", serif',
      serifFont: '"Newsreader", Georgia, "Times New Roman", serif',
      bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "obsidian"
    },
    terminal: {
      id: "terminal",
      label: "Retro CRT",
      isDark: true,
      bgTop: "#06110c",
      bgBottom: "#030907",
      surface: "rgba(9, 25, 17, 0.94)",
      ink: "#c8ffe2",
      inkMuted: "#74e4ad",
      inkFaint: "#41a475",
      accent: "#33ff99",
      rule: "rgba(51, 255, 153, 0.28)",
      ruleStrong: "rgba(51, 255, 153, 0.55)",
      photoBorder: "rgba(51, 255, 153, 0.45)",
      photoMat: "#081910",
      starColor: "#33ff99",
      displayFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      serifFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      bodyFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      monoFont: '"IBM Plex Mono", "Noto Sans Mono", monospace',
      chrome: "dos"
    }
  };

  const SHORT_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const imageCache = new Map();

  function parseHexRgb(hex) {
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(clean)) {
      return {
        r: parseInt(clean[0] + clean[0], 16),
        g: parseInt(clean[1] + clean[1], 16),
        b: parseInt(clean[2] + clean[2], 16)
      };
    }
    if (/^[0-9a-f]{6}$/i.test(clean)) {
      return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16)
      };
    }
    return null;
  }

  function rgba(rgb, alpha) {
    if (!rgb) return `rgba(16, 185, 129, ${alpha})`;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function adjustAccentForMode(hex, isDark) {
    const rgb = parseHexRgb(hex);
    if (!rgb) return null;
    // Ensure readable contrast on light/dark backgrounds
    const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    if (isDark && lum < 0.48) {
      const mix = (c) => Math.min(255, Math.round(c + (255 - c) * 0.42));
      return `rgb(${mix(rgb.r)}, ${mix(rgb.g)}, ${mix(rgb.b)})`;
    }
    if (!isDark && lum > 0.62) {
      const mix = (c) => Math.max(0, Math.round(c * 0.62));
      return `rgb(${mix(rgb.r)}, ${mix(rgb.g)}, ${mix(rgb.b)})`;
    }
    return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  }

  function resolveTheme(themeId, opts) {
    const base = THEMES[themeId] || THEMES.editorial;
    const t = { ...base };
    if (opts && opts.useHeroTint && opts.heroTintColor && themeId !== "terminal") {
      const adjusted = adjustAccentForMode(opts.heroTintColor, t.isDark);
      if (adjusted) {
        t.accent = adjusted;
        t.tintRgb = parseHexRgb(opts.heroTintColor);
      }
    }
    if (!t.tintRgb) {
      t.tintRgb = parseHexRgb(t.accent) || { r: 16, g: 185, b: 129 };
    }
    return t;
  }

  function stripTags(html) {
    return String(html || "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&ldquo;|&rdquo;/gi, '"')
      .replace(/&lsquo;|&rsquo;/gi, "'")
      .replace(/&mdash;/gi, "—")
      .replace(/&ndash;/gi, "–")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
  }

  function normalizeInlineText(str) {
    return stripTags(str).replace(/\s+/g, " ").trim();
  }

  function formatDisplayDate(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "";
    const monthIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    return `${SHORT_MONTHS[monthIdx]} ${parseInt(m[3], 10)}, ${m[1]}`;
  }

  // Auto-extract excerpt candidates from active Writing Studio article
  function extractExcerpts(article = {}) {
    const subtitle = normalizeInlineText(article.subtitle || "");
    const html = String(article.body_html || "");
    const postType = article.post_type || "standard";

    // Extract first quote block (<p class="quote-text"> or <blockquote>)
    let quote1 = "";
    const quoteMatch = html.match(/<(?:p[^>]*class=["'][^"']*quote-text[^"']*["'][^>]*|blockquote[^>]*)>([\s\S]*?)<\/(?:p|blockquote)>/i);
    if (quoteMatch && quoteMatch[1]) {
      quote1 = normalizeInlineText(quoteMatch[1]).replace(/^[“"]+|[”"]+$/g, "").trim();
    }

    // Extract opening stanza (poetry) or opening paragraph (prose)
    let opening = "";
    if (postType === "poetry") {
      const stanzaMatch = html.match(/<div[^>]*class=["'][^"']*poem-stanza[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
      if (stanzaMatch && stanzaMatch[1]) {
        const lines = stripTags(stanzaMatch[1])
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 8);
        opening = lines.join("\n");
      } else {
        // Plain-text poetry mode: first 1-2 stanzas
        const plain = stripTags(html).trim();
        const blocks = plain.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
        const picked = [];
        let lineCount = 0;
        for (const blk of blocks) {
          const lines = blk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          if (!lines.length) continue;
          if (picked.length > 0 && lineCount + lines.length > 8) break;
          picked.push(lines.slice(0, Math.max(1, 8 - lineCount)).join("\n"));
          lineCount += lines.length;
          if (lineCount >= 7) break;
        }
        opening = picked.join("\n\n");
      }
    } else {
      const pMatch = html.match(/<p[^>]*class=["'][^"']*post-text[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)
        || html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const raw = pMatch ? normalizeInlineText(pMatch[1]) : normalizeInlineText(html);
      if (raw) {
        // Take up to ~175 chars cleanly at sentence or word boundary
        if (raw.length <= 175) {
          opening = raw;
        } else {
          const cut = raw.slice(0, 175);
          const sentEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
          if (sentEnd > 70) {
            opening = cut.slice(0, sentEnd + 1).trim();
          } else {
            opening = cut.slice(0, cut.lastIndexOf(" ")).trim() + "…";
          }
        }
      }
    }

    return {
      subtitle,
      quote1,
      opening
    };
  }

  async function ensureExportFonts() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.race([
        Promise.allSettled([
          document.fonts.load('400 44px "Baskervville"'),
          document.fonts.load('italic 400 44px "Baskervville"'),
          document.fonts.load('400 18px "Newsreader"'),
          document.fonts.load('italic 400 18px "Newsreader"'),
          document.fonts.load('700 14px "Plus Jakarta Sans"'),
          document.fonts.load('600 12px "IBM Plex Mono"')
        ]),
        new Promise((r) => setTimeout(r, 1100))
      ]);
    } catch (_) {}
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

  function loadImageRaw(url, useCors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = url;
    });
  }

  async function loadImage(url) {
    const clean = String(url || "").trim();
    if (!clean) return null;
    if (imageCache.has(clean)) return imageCache.get(clean);

    const isRemote = /^https?:\/\//i.test(clean);
    // Prefer CORS fetch -> Blob -> ObjectURL so R2 covers avoid stale non-CORS browser cache
    if (isRemote && typeof fetch === "function") {
      try {
        const res = await fetch(clean, { mode: "cors", credentials: "omit", cache: "no-store" });
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 0) {
            const objUrl = URL.createObjectURL(blob);
            try {
              const img = await loadImageRaw(objUrl, false);
              imageCache.set(clean, img);
              return img;
            } finally {
              URL.revokeObjectURL(objUrl);
            }
          }
        }
      } catch (_) {}
    }

    const tryCors = isRemote && !isLocalOrigin();
    try {
      const img = await loadImageRaw(clean, tryCors);
      imageCache.set(clean, img);
      return img;
    } catch (_) {
      if (tryCors) {
        try {
          const img = await loadImageRaw(clean, false);
          imageCache.set(clean, img);
          return img;
        } catch (__) {
          return null;
        }
      }
      return null;
    }
  }

  // ---- CANVAS PRIMITIVES ----
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const str = String(text || "").trim();
    if (!str) return [];
    const words = str.split(/\s+/);
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
        if (maxLines && lines.length >= maxLines) {
          // Ellipsize last line
          let last = lines[lines.length - 1];
          while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
            last = last.slice(0, -1).trim();
          }
          lines[lines.length - 1] = `${last}…`;
          return lines;
        }
      }
    }
    if (current) {
      if (maxLines && lines.length >= maxLines) {
        let last = lines[lines.length - 1];
        while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
          last = last.slice(0, -1).trim();
        }
        lines[lines.length - 1] = `${last}…`;
      } else {
        lines.push(current);
      }
    }
    return lines;
  }

  function wrapPoemLines(ctx, text, maxWidth, maxTotalLines) {
    const rawLines = String(text || "").replace(/\r/g, "").split("\n");
    const out = [];
    for (const raw of rawLines) {
      if (!raw.trim()) {
        out.push("");
        if (out.length >= maxTotalLines) break;
        continue;
      }
      const wrapped = wrapLines(ctx, raw.trim(), maxWidth, maxTotalLines - out.length);
      for (const wl of wrapped) {
        out.push(wl);
        if (out.length >= maxTotalLines) break;
      }
      if (out.length >= maxTotalLines) break;
    }
    while (out.length && out[out.length - 1] === "") out.pop();
    return out;
  }

  function drawCoverPhoto(ctx, img, x, y, w, h, focal = "center", borderColor = null) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = w / h;
      let drawW, drawH, drawX, drawY;
      if (imgRatio > boxRatio) {
        drawH = h;
        drawW = h * imgRatio;
        drawX = x + (w - drawW) / 2;
        drawY = y;
      } else {
        drawW = w;
        drawH = w / imgRatio;
        drawX = x;
        if (focal === "top") drawY = y;
        else if (focal === "bottom") drawY = y + (h - drawH);
        else drawY = y + (h - drawH) / 2;
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
      // Subtle empty mat placeholder if image unavailable
      ctx.fillStyle = "rgba(120, 130, 145, 0.14)";
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();

    if (borderColor) {
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.restore();
    }
  }

  function drawStarPath(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStarsRow(ctx, x, y, rating, color, emptyColor, size = 14) {
    const val = Math.max(0, Math.min(5, Number(rating) || 0));
    const gap = size * 0.34;
    const outerR = size * 0.5;
    const innerR = outerR * 0.44;
    for (let i = 0; i < 5; i++) {
      const cx = x + i * (size + gap) + outerR;
      const cy = y + outerR;
      const fillAmt = Math.max(0, Math.min(1, val - i));

      // Empty star base
      ctx.save();
      drawStarPath(ctx, cx, cy, outerR, innerR);
      ctx.fillStyle = emptyColor;
      ctx.fill();
      ctx.restore();

      if (fillAmt > 0) {
        ctx.save();
        if (fillAmt < 1) {
          ctx.beginPath();
          ctx.rect(cx - outerR, cy - outerR, outerR * 2 * fillAmt, outerR * 2);
          ctx.clip();
        }
        drawStarPath(ctx, cx, cy, outerR, innerR);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }
    }
    return 5 * size + 4 * gap;
  }

  function mixRgb(rgb, target, t) {
    return {
      r: Math.round(rgb.r + (target.r - rgb.r) * t),
      g: Math.round(rgb.g + (target.g - rgb.g) * t),
      b: Math.round(rgb.b + (target.b - rgb.b) * t)
    };
  }

  function rgbCss(rgb, alpha = 1) {
    return alpha >= 1
      ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
      : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function measureTrackedText(ctx, text, tracking) {
    const str = String(text || "");
    if (!str.length) return 0;
    let w = 0;
    for (let i = 0; i < str.length; i++) {
      w += ctx.measureText(str[i]).width;
      if (i < str.length - 1) w += tracking;
    }
    return w;
  }

  function fillTrackedText(ctx, text, startX, y, tracking) {
    const str = String(text || "");
    let x = startX;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + tracking;
    }
  }

  // SE-1: Glossy Aero Study Pill Badge centered above the cover
  function drawAeroStudyPill(ctx, centerX, topY, label, theme, compact = false) {
    const text = String(label || "A SOSA STUDY").toUpperCase();
    const fontSize = compact ? 10 : 11.5;
    const tracking = compact ? 1.5 : 1.9;
    const padX = compact ? 16 : 20;
    const pillH = compact ? 24 : 28;

    ctx.save();
    ctx.font = `800 ${fontSize}px ${theme.bodyFont}`;
    const textW = measureTrackedText(ctx, text, tracking);
    const pillW = Math.ceil(textW + padX * 2);
    const x = Math.round(centerX - pillW / 2);
    const y = Math.round(topY);
    const rad = pillH / 2;

    if (theme.chrome === "dos") {
      roundRectPath(ctx, x, y, pillW, pillH, 4);
      ctx.fillStyle = "rgba(51, 255, 153, 0.14)";
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.font = `700 ${fontSize}px ${theme.monoFont}`;
      const monoW = measureTrackedText(ctx, text, tracking);
      ctx.fillStyle = theme.accent;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      fillTrackedText(ctx, text, x + (pillW - monoW) / 2, y + pillH / 2 + 0.5, tracking);
      ctx.restore();
      return pillH;
    }

    const baseRgb = theme.tintRgb || { r: 16, g: 185, b: 129 };
    const topRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.34);
    const midHiRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.04);
    const midLoRgb = mixRgb(baseRgb, { r: 0, g: 0, b: 0 }, 0.18);
    const botRgb = mixRgb(baseRgb, { r: 0, g: 0, b: 0 }, 0.32);
    const borderRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.58);

    // Outer ambient glow + jewel fill
    ctx.save();
    ctx.shadowColor = rgbCss(baseRgb, theme.isDark ? 0.44 : 0.32);
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    roundRectPath(ctx, x, y, pillW, pillH, rad);
    const grad = ctx.createLinearGradient(0, y, 0, y + pillH);
    grad.addColorStop(0, rgbCss(topRgb));
    grad.addColorStop(0.48, rgbCss(midHiRgb));
    grad.addColorStop(0.51, rgbCss(midLoRgb));
    grad.addColorStop(1, rgbCss(botRgb));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Specular upper glass sheen
    ctx.save();
    roundRectPath(ctx, x + 2, y + 1.5, pillW - 4, pillH * 0.48, rad);
    const sheen = ctx.createLinearGradient(0, y + 1.5, 0, y + pillH * 0.52);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0.06)");
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.restore();

    // Crisp jewel rim
    roundRectPath(ctx, x + 0.5, y + 0.5, pillW - 1, pillH - 1, rad);
    ctx.strokeStyle = rgbCss(borderRgb, 0.68);
    ctx.lineWidth = 1;
    ctx.stroke();

    // Crisp white tracked label
    ctx.save();
    ctx.font = `800 ${fontSize}px ${theme.bodyFont}`;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.36)";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    fillTrackedText(ctx, text, x + (pillW - textW) / 2, y + pillH / 2 + 0.5, tracking);
    ctx.restore();

    ctx.restore();
    return pillH;
  }

  // ---- BACKGROUND & CHROME ----
  function drawBackdrop(ctx, w, h, theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (theme.chrome === "aero") {
      // Soft ambient emerald/tint + sky orbs
      const g1 = ctx.createRadialGradient(w * 0.18, h * 0.14, 10, w * 0.18, h * 0.14, w * 0.72);
      g1.addColorStop(0, rgba(theme.tintRgb, 0.34));
      g1.addColorStop(1, rgba(theme.tintRgb, 0));
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.86, h * 0.82, 10, w * 0.86, h * 0.82, w * 0.68);
      g2.addColorStop(0, "rgba(56, 189, 248, 0.30)");
      g2.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    } else if (theme.chrome === "obsidian") {
      // Subtle ambient radial halo behind top-center
      const g = ctx.createRadialGradient(w * 0.5, h * 0.32, 10, w * 0.5, h * 0.32, w * 0.75);
      g.addColorStop(0, rgba(theme.tintRgb, 0.24));
      g.addColorStop(0.55, rgba(theme.tintRgb, 0.05));
      g.addColorStop(1, rgba(theme.tintRgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (theme.chrome === "dos") {
      // Subtle CRT scanlines
      ctx.save();
      ctx.fillStyle = "rgba(51, 255, 153, 0.032)";
      for (let sy = 0; sy < h; sy += 4) {
        ctx.fillRect(0, sy, w, 1);
      }
      ctx.restore();
    } else if (theme.chrome === "chapbook" && theme.tintRgb) {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.2, 20, w * 0.5, h * 0.2, w * 0.85);
      g.addColorStop(0, rgba(theme.tintRgb, 0.07));
      g.addColorStop(1, rgba(theme.tintRgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawAeroWindowChrome(ctx, x, y, w, h, titleText, theme) {
    ctx.save();
    // Drop shadow
    ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, x, y, w, h, 10);
    const frameGrad = ctx.createLinearGradient(0, y, 0, y + h);
    frameGrad.addColorStop(0, "rgba(255, 255, 255, 0.86)");
    frameGrad.addColorStop(1, "rgba(222, 238, 252, 0.90)");
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.restore();

    // Outer frame stroke
    ctx.save();
    roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10);
    ctx.strokeStyle = "rgba(105, 148, 188, 0.52)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Clip to frame for titlebar
    roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, 9);
    ctx.clip();

    const tbH = 34;
    const tbGrad = ctx.createLinearGradient(0, y, 0, y + tbH);
    tbGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    tbGrad.addColorStop(0.49, "rgba(232, 245, 255, 0.72)");
    tbGrad.addColorStop(0.50, "rgba(196, 224, 244, 0.76)");
    tbGrad.addColorStop(1, "rgba(220, 238, 252, 0.90)");
    ctx.fillStyle = tbGrad;
    ctx.fillRect(x, y, w, tbH);

    ctx.strokeStyle = "rgba(122, 166, 206, 0.5)";
    ctx.beginPath();
    ctx.moveTo(x, y + tbH + 0.5);
    ctx.lineTo(x + w, y + tbH + 0.5);
    ctx.stroke();

    // Title text
    ctx.font = `700 12.5px ${theme.bodyFont}`;
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "middle";
    ctx.fillText(titleText, x + 14, y + tbH / 2 + 0.5);

    // Min + Close Win7 pills
    const closeW = 24;
    const minW = 20;
    const pillH = 15;
    const pillY = y + (tbH - pillH) / 2;
    const closeX = x + w - closeW - 10;
    const minX = closeX - minW - 4;

    roundRectPath(ctx, minX, pillY, minW, pillH, 3);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(100, 130, 160, 0.45)";
    ctx.stroke();

    const redGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
    redGrad.addColorStop(0, "#f87171");
    redGrad.addColorStop(1, "#dc2626");
    roundRectPath(ctx, closeX, pillY, closeW, pillH, 3);
    ctx.fillStyle = redGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(127, 29, 29, 0.55)";
    ctx.stroke();
    ctx.restore();

    // Inner white body box
    const pad = 6;
    const innerX = x + pad;
    const innerY = y + 34 + pad;
    const innerW = w - pad * 2;
    const innerH = h - 34 - pad * 2;
    ctx.save();
    roundRectPath(ctx, innerX, innerY, innerW, innerH, 5);
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.fill();
    ctx.strokeStyle = "rgba(145, 175, 202, 0.52)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    return { x: innerX + 22, y: innerY + 20, w: innerW - 44, h: innerH - 40 };
  }

  function drawDosFrameChrome(ctx, x, y, w, h, titleText, theme) {
    ctx.save();
    ctx.fillStyle = theme.surface;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = theme.ruleStrong;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);

    const tbH = 30;
    ctx.fillStyle = "rgba(51, 255, 153, 0.1)";
    ctx.fillRect(x + 1, y + 1, w - 2, tbH);
    ctx.beginPath();
    ctx.moveTo(x, y + tbH + 0.5);
    ctx.lineTo(x + w, y + tbH + 0.5);
    ctx.stroke();

    ctx.font = `600 11.5px ${theme.monoFont}`;
    ctx.fillStyle = theme.accent;
    ctx.textBaseline = "middle";
    ctx.fillText(`> ${titleText.toUpperCase()}`, x + 14, y + tbH / 2 + 0.5);
    ctx.restore();

    return { x: x + 22, y: y + tbH + 20, w: w - 44, h: h - tbH - 40 };
  }

  function buildDefaultKicker(article, layout) {
    const cats = Array.isArray(article.categories) && article.categories.length
      ? article.categories.slice(0, 2).join(" · ").toUpperCase()
      : "";
    if (layout === "poetry" || article.post_type === "poetry") {
      return cats ? `NEW POEM · ${cats}` : "NEW POEM · POETRY";
    }
    if (layout === "study" || article.post_type === "sosa-study") {
      const parts = ["A SOSA STUDY"];
      if (article.study_artist) parts.push(String(article.study_artist).toUpperCase());
      if (article.study_year) parts.push(String(article.study_year));
      return parts.join(" · ");
    }
    return cats ? `NEW ESSAY · ${cats}` : "NEW ESSAY · SOSASPEAKS";
  }

  function buildAuthorLine(article) {
    const authors = Array.isArray(article.authors) && article.authors.length
      ? article.authors.map((a) => (typeof a === "string" ? a : a?.name)).filter(Boolean)
      : ["Sosa"];
    return `By ${authors.join(" & ")}`;
  }

  // ---- MAIN RENDER ENTRYPOINT ----
  async function renderArticleCard(canvas, article = {}, options = {}) {
    if (!canvas) return null;
    await ensureExportFonts();

    const format = FORMATS[options.format] || FORMATS.story;
    const layout = options.layout || (
      article.post_type === "poetry"
        ? "poetry"
        : article.post_type === "sosa-study"
          ? "study"
          : "essay"
    );
    const theme = resolveTheme(options.theme || "editorial", {
      useHeroTint: options.useHeroTint !== false,
      heroTintColor: article.hero_tint_enabled ? article.hero_tint_color : (options.heroTintColor || "")
    });

    const W = format.w;
    const H = format.h;
    const scale = format.scale || 2;

    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.dataset.logicalWidth = String(W);
    canvas.dataset.logicalHeight = String(H);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Preload hero image when layout uses it
    const needsHero = (layout === "essay" || layout === "study" || layout === "poetry") && Boolean(article.hero_image);
    const heroImg = needsHero ? await loadImage(article.hero_image) : null;

    // 1. Backdrop
    drawBackdrop(ctx, W, H, theme);

    // 2. Safe-zone & outer content box
    const isStory = format.id === "story";
    const isSquare = format.id === "square";
    const padX = isStory ? 38 : 34;
    const padTop = isStory ? 112 : 34;
    const padBottom = isStory ? 148 : 34;

    let box = {
      x: padX,
      y: padTop,
      w: W - padX * 2,
      h: H - padTop - padBottom
    };

    const windowLabel = layout === "poetry"
      ? "Windows Journal — New Poem"
      : layout === "study"
        ? "Windows Journal — A Sosa Study"
        : "Windows Journal — New Essay";

    if (theme.chrome === "aero") {
      const framePadX = isStory ? 26 : 24;
      const frameTop = isStory ? 112 : 24;
      const frameBottom = isStory ? 150 : 24;
      box = drawAeroWindowChrome(
        ctx,
        framePadX,
        frameTop,
        W - framePadX * 2,
        H - frameTop - frameBottom,
        windowLabel,
        theme
      );
    } else if (theme.chrome === "dos") {
      const framePadX = isStory ? 26 : 24;
      const frameTop = isStory ? 112 : 24;
      const frameBottom = isStory ? 150 : 24;
      box = drawDosFrameChrome(
        ctx,
        framePadX,
        frameTop,
        W - framePadX * 2,
        H - frameTop - frameBottom,
        windowLabel,
        theme
      );
    }

    const titleText = normalizeInlineText(article.title || "") || "Untitled Essay";
    const titleSubText = normalizeInlineText(article.title_subtitle || "");
    const kickerText = (options.customKicker && options.customKicker.trim())
      ? options.customKicker.trim().toUpperCase()
      : buildDefaultKicker(article, layout);
    const ctaText = (options.customCta && options.customCta.trim())
      ? options.customCta.trim().toUpperCase()
      : (layout === "poetry" ? "READ THE POEM →" : "READ AT SOSASPEAKS.ORG →");
    const authorStr = buildAuthorLine(article);
    const dateStr = formatDisplayDate(article.published_at);
    const readTimeStr = String(article.read_time || "").trim().toUpperCase();
    const showMeta = options.showMeta !== false;
    const excerptText = String(options.excerpt ?? "").trim();
    const focal = options.photoFocal || "center";
    const ratingNum = parseFloat(article.review_rating);
    const hasRating = options.showRating !== false && !Number.isNaN(ratingNum) && ratingNum > 0;

    // Shared footer helper
    function drawFooter(rightLabel) {
      const fy = box.y + box.h - 14;
      ctx.save();
      ctx.strokeStyle = theme.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x, fy - 16);
      ctx.lineTo(box.x + box.w, fy - 16);
      ctx.stroke();

      ctx.font = `600 11px ${theme.monoFont}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = theme.chrome === "aero" ? theme.accent : theme.inkFaint;
      ctx.textAlign = "left";
      ctx.fillText("SOSASPEAKS.ORG", box.x, fy);

      ctx.fillStyle = theme.inkFaint;
      ctx.textAlign = "right";
      ctx.fillText(rightLabel, box.x + box.w, fy);
      ctx.restore();
    }

    // =========================================================================
    // LAYOUT 1: ESSAY (Broadsheet / Aero Editorial)
    // =========================================================================
    if (layout === "essay") {
      let curY = box.y;

      // Top kicker bar
      ctx.save();
      ctx.font = `600 11.5px ${theme.monoFont}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = theme.accent;
      ctx.textAlign = "left";
      ctx.fillText(kickerText.slice(0, 38), box.x, curY + 12);

      if (showMeta && readTimeStr) {
        ctx.fillStyle = theme.inkFaint;
        ctx.textAlign = "right";
        ctx.fillText(readTimeStr, box.x + box.w, curY + 12);
      }

      ctx.strokeStyle = theme.chrome === "editorial" ? theme.ruleStrong : theme.rule;
      ctx.lineWidth = theme.chrome === "editorial" ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(box.x, curY + 23);
      ctx.lineTo(box.x + box.w, curY + 23);
      ctx.stroke();
      ctx.restore();
      curY += 36;

      // Headline (auto-scale based on length & aspect)
      const baseTitleSize = theme.chrome === "dos"
        ? (isSquare ? 26 : 30)
        : (titleText.length > 48 ? (isSquare ? 36 : 42) : (isSquare ? 42 : 52));
      const titleLH = Math.round(baseTitleSize * 1.05);
      ctx.save();
      ctx.font = `400 ${baseTitleSize}px ${theme.displayFont}`;
      ctx.fillStyle = theme.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const titleLines = wrapLines(ctx, titleText, box.w, isSquare ? 2 : 3);
      for (const line of titleLines) {
        ctx.fillText(line, box.x, curY);
        curY += titleLH;
      }
      ctx.restore();

      // Optional Italicized Title Subtitle (Line 2)
      if (titleSubText) {
        curY += 6;
        const subTitleSize = theme.chrome === "dos" ? 14.5 : (isSquare ? 18 : 21);
        const subTitleLH = Math.round(subTitleSize * 1.28);
        ctx.save();
        ctx.font = `italic 500 ${subTitleSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        for (const sl of wrapLines(ctx, titleSubText, box.w, 2)) {
          ctx.fillText(sl, box.x, curY);
          curY += subTitleLH;
        }
        ctx.restore();
      }

      // Byline
      if (showMeta) {
        curY += 10;
        ctx.save();
        ctx.font = `700 13.5px ${theme.bodyFont}`;
        ctx.fillStyle = theme.ink;
        ctx.textBaseline = "alphabetic";
        ctx.fillText(authorStr, box.x, curY + 12);
        const aw = ctx.measureText(authorStr).width;
        if (dateStr) {
          ctx.font = `400 13px ${theme.bodyFont}`;
          ctx.fillStyle = theme.inkMuted;
          ctx.fillText(`  ·  ${dateStr}`, box.x + aw, curY + 12);
        }
        ctx.restore();
        curY += 22;
      } else {
        curY += 10;
      }

      // Hero photo (if present)
      const footerReserve = 42;
      const availAfterByline = (box.y + box.h - footerReserve) - curY;
      if (heroImg) {
        const wantPhotoH = excerptText
          ? Math.min(isStory ? 265 : (isSquare ? 155 : 210), Math.max(120, Math.round(availAfterByline * 0.56)))
          : Math.min(isStory ? 390 : 250, Math.max(140, availAfterByline - 20));
        curY += 12;
        drawCoverPhoto(ctx, heroImg, box.x, curY, box.w, wantPhotoH, focal, theme.photoBorder);
        curY += wantPhotoH + 18;
      } else {
        curY += 14;
      }

      // Optional Pull-Quote / Excerpt
      if (excerptText) {
        const remaining = (box.y + box.h - footerReserve) - curY;
        const quoteSize = isSquare ? 16 : 18.5;
        const quoteLH = Math.round(quoteSize * 1.48);
        const maxQLines = Math.max(2, Math.min(6, Math.floor(remaining / quoteLH)));
        ctx.save();
        ctx.font = `italic 400 ${quoteSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.inkMuted;
        ctx.textBaseline = "top";
        const formattedQuote = /^[“"]/.test(excerptText) ? excerptText : `“${excerptText}”`;
        const qLines = wrapLines(ctx, formattedQuote, box.w - 18, maxQLines);
        if (qLines.length) {
          const barH = qLines.length * quoteLH - 6;
          ctx.fillStyle = theme.accent;
          ctx.fillRect(box.x, curY + 3, 2.5, Math.max(18, barH));

          ctx.fillStyle = theme.inkMuted;
          for (const ql of qLines) {
            ctx.fillText(ql, box.x + 16, curY);
            curY += quoteLH;
          }
        }
        ctx.restore();
      }

      drawFooter(ctaText);
    }

    // =========================================================================
    // LAYOUT 2: POETRY (Literary Chapbook)
    // =========================================================================
    else if (layout === "poetry") {
      const poetryHeroStyle = options.poetryHeroStyle || "split";
      const poemSource = excerptText || "Add a stanza excerpt in the inspector to preview your poem lines here.";

      function drawHeroKicker(y, color) {
        ctx.save();
        ctx.font = `600 11px ${theme.monoFont}`;
        ctx.fillStyle = color;
        ctx.textBaseline = "middle";
        const label = kickerText.slice(0, 34);
        ctx.fillText(label, box.x, y + 6);
        const kw = ctx.measureText(label).width;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x + kw + 12, y + 6);
        ctx.lineTo(box.x + box.w, y + 6);
        ctx.stroke();
        ctx.restore();
      }

      function drawPoemLines(lines, startY, lineHeight, color) {
        let y = startY;
        ctx.save();
        ctx.fillStyle = color;
        ctx.textBaseline = "top";
        for (const line of lines) {
          if (line === "") y += Math.round(lineHeight * 0.55);
          else {
            ctx.fillText(line, box.x, y);
            y += lineHeight;
          }
        }
        ctx.restore();
        return y;
      }

      function drawImmersionFooter() {
        const fy = box.y + box.h - 14;
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x, fy - 16);
        ctx.lineTo(box.x + box.w, fy - 16);
        ctx.stroke();
        ctx.font = `600 11px ${theme.monoFont}`;
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "rgba(255, 255, 255, 0.76)";
        ctx.textAlign = "left";
        ctx.fillText("SOSASPEAKS.ORG", box.x, fy);
        ctx.textAlign = "right";
        ctx.fillText("POETRY", box.x + box.w, fy);
        ctx.restore();
      }

      if (heroImg && poetryHeroStyle === "split") {
        const titleSize = theme.chrome === "dos" ? 30 : (isSquare ? 44 : 52);
        const titleLH = Math.round(titleSize * 1.04);
        ctx.save();
        ctx.font = `italic 400 ${titleSize}px ${theme.displayFont}`;
        const titleLines = wrapLines(ctx, titleText, box.w, 2);
        ctx.restore();
        const titleH = titleLines.length * titleLH;

        const subSize = theme.chrome === "dos" ? 14 : (isSquare ? 17 : 20);
        const subLH = Math.round(subSize * 1.28);
        let subtitleLines = [];
        if (titleSubText) {
          ctx.save();
          ctx.font = `italic 400 ${subSize}px ${theme.serifFont}`;
          subtitleLines = wrapLines(ctx, titleSubText, box.w, 2);
          ctx.restore();
        }
        const subtitleH = subtitleLines.length ? 5 + subtitleLines.length * subLH : 0;

        const stanzaSize = theme.chrome === "dos" ? 15 : (isSquare ? 18 : 22);
        const stanzaLH = Math.round(stanzaSize * 1.45);
        ctx.save();
        ctx.font = `400 ${stanzaSize}px ${theme.serifFont}`;
        const sourceLines = wrapPoemLines(ctx, poemSource, box.w, 9);
        ctx.restore();

        const metaH = showMeta ? 27 : 12;
        const fixedNoPoem = titleH + subtitleH + metaH + 24 + 2 + 16 + 23;
        const footerLimit = box.y + box.h - 32;
        const desiredSplit = Math.round(H * (isStory ? 0.458 : (format.id === "post" ? 0.4 : 0.34)));
        const minSplit = box.y + 100;
        const contentDrivenSplit = footerLimit - (35 + fixedNoPoem + sourceLines.length * stanzaLH);
        const maxSplit = footerLimit - (35 + fixedNoPoem + stanzaLH);
        const splitY = Math.max(minSplit, Math.min(desiredSplit, contentDrivenSplit, maxSplit));
        const poemSpace = footerLimit - (splitY + 35 + fixedNoPoem);
        const maxPoemLines = Math.max(0, Math.floor(poemSpace / stanzaLH));
        const pLines = sourceLines.slice(0, maxPoemLines);

        drawCoverPhoto(ctx, heroImg, 0, 0, W, splitY + 36, focal);

        ctx.save();
        ctx.shadowColor = "rgba(10, 12, 13, 0.18)";
        ctx.shadowBlur = 36;
        ctx.shadowOffsetY = -14;
        ctx.fillStyle = theme.surface;
        ctx.fillRect(0, splitY, W, H - splitY);
        ctx.restore();
        const paper = ctx.createLinearGradient(0, splitY, W, H);
        paper.addColorStop(0, theme.surface);
        paper.addColorStop(1, theme.bgBottom);
        ctx.fillStyle = paper;
        ctx.fillRect(0, splitY, W, H - splitY);

        drawHeroKicker(box.y + 6, theme.isDark ? "#ffffff" : "rgba(255, 255, 255, 0.94)");

        let curY = splitY + 35;
        ctx.save();
        ctx.font = `italic 400 ${titleSize}px ${theme.displayFont}`;
        ctx.fillStyle = theme.ink;
        ctx.textBaseline = "top";
        for (const line of titleLines) {
          ctx.fillText(line, box.x, curY);
          curY += titleLH;
        }
        ctx.restore();

        if (subtitleLines.length) {
          curY += 5;
          ctx.save();
          ctx.font = `italic 400 ${subSize}px ${theme.serifFont}`;
          ctx.fillStyle = theme.accent;
          ctx.textBaseline = "top";
          for (const line of subtitleLines) {
            ctx.fillText(line, box.x, curY);
            curY += subLH;
          }
          ctx.restore();
        }

        if (showMeta) {
          curY += 8;
          ctx.save();
          ctx.font = `500 13px ${theme.bodyFont}`;
          ctx.fillStyle = theme.inkFaint;
          ctx.textBaseline = "top";
          const by = dateStr ? `${authorStr}  ·  ${dateStr}` : authorStr;
          ctx.fillText(by, box.x, curY);
          ctx.restore();
          curY += 19;
        } else {
          curY += 12;
        }

        curY += 24;
        ctx.fillStyle = theme.accent;
        ctx.fillRect(box.x, curY, 42, 2);
        curY += 18;

        ctx.save();
        ctx.font = `400 ${stanzaSize}px ${theme.serifFont}`;
        curY = drawPoemLines(pLines, curY, stanzaLH, theme.ink);
        ctx.restore();

        curY += 10;
        if (curY < box.y + box.h - 30) {
          ctx.save();
          ctx.font = `500 10.5px ${theme.monoFont}`;
          ctx.fillStyle = theme.inkFaint;
          ctx.textBaseline = "top";
          ctx.fillText("CONTINUE READING AT SOSASPEAKS.ORG", box.x, curY);
          ctx.restore();
        }
        drawFooter("POETRY");
      }
      else if (heroImg && poetryHeroStyle === "immersion") {
        drawCoverPhoto(ctx, heroImg, 0, 0, W, H, focal);
        const scrim = ctx.createLinearGradient(0, 0, 0, H);
        scrim.addColorStop(0, "rgba(7, 9, 10, 0.32)");
        scrim.addColorStop(0.32, "rgba(7, 9, 10, 0.04)");
        scrim.addColorStop(0.54, "rgba(7, 9, 10, 0.64)");
        scrim.addColorStop(1, "rgba(7, 9, 10, 0.97)");
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, W, H);
        const sideScrim = ctx.createLinearGradient(0, 0, W, 0);
        sideScrim.addColorStop(0, "rgba(7, 9, 10, 0.24)");
        sideScrim.addColorStop(0.75, "rgba(7, 9, 10, 0)");
        ctx.fillStyle = sideScrim;
        ctx.fillRect(0, 0, W, H);

        drawHeroKicker(box.y + 6, "rgba(255, 255, 255, 0.90)");

        const titleSize = theme.chrome === "dos" ? 30 : (isStory ? 62 : (isSquare ? 44 : 52));
        const titleLH = Math.round(titleSize * 0.98);
        ctx.save();
        ctx.font = `italic 400 ${titleSize}px ${theme.displayFont}`;
        const titleLines = wrapLines(ctx, titleText, box.w, 2);
        ctx.restore();
        const titleH = titleLines.length * titleLH;

        const subSize = theme.chrome === "dos" ? 14 : (isSquare ? 17 : 20);
        const subLH = Math.round(subSize * 1.28);
        let subtitleLines = [];
        if (titleSubText) {
          ctx.save();
          ctx.font = `italic 400 ${subSize}px ${theme.serifFont}`;
          subtitleLines = wrapLines(ctx, titleSubText, box.w, 2);
          ctx.restore();
        }
        const subtitleH = subtitleLines.length ? 5 + subtitleLines.length * subLH : 0;

        const stanzaSize = theme.chrome === "dos" ? 15 : (isStory ? 23 : (isSquare ? 18 : 21));
        const stanzaLH = Math.round(stanzaSize * 1.48);
        ctx.save();
        ctx.font = `400 ${stanzaSize}px ${theme.serifFont}`;
        const sourceLines = wrapPoemLines(ctx, poemSource, box.w, 9);
        ctx.restore();

        const titleY = box.y + 49;
        const metaH = showMeta ? 37 : 17;
        const afterTitleY = titleY + titleH + subtitleH + metaH;
        let ornamentGap = isStory ? 58 : 24;
        const fixedAfterTitle = 20 + 17 + 34 + 56;
        let poemSpace = box.y + box.h - (afterTitleY + ornamentGap + fixedAfterTitle);
        if (poemSpace < sourceLines.length * stanzaLH) {
          ornamentGap = 24;
          poemSpace = box.y + box.h - (afterTitleY + ornamentGap + fixedAfterTitle);
        }
        const maxPoemLines = Math.max(0, Math.floor(poemSpace / stanzaLH));
        const pLines = sourceLines.slice(0, maxPoemLines);

        let curY = titleY;
        ctx.save();
        ctx.fillStyle = "#f7f4ec";
        ctx.shadowColor = "rgba(0, 0, 0, 0.36)";
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 2;
        ctx.font = `italic 400 ${titleSize}px ${theme.displayFont}`;
        ctx.textBaseline = "top";
        for (const line of titleLines) {
          ctx.fillText(line, box.x, curY);
          curY += titleLH;
        }
        ctx.restore();

        if (subtitleLines.length) {
          curY += 5;
          ctx.save();
          ctx.font = `italic 400 ${subSize}px ${theme.serifFont}`;
          ctx.fillStyle = "#a7e7ca";
          ctx.textBaseline = "top";
          for (const line of subtitleLines) {
            ctx.fillText(line, box.x, curY);
            curY += subLH;
          }
          ctx.restore();
        }

        if (showMeta) {
          curY += 17;
          ctx.save();
          ctx.font = `500 13px ${theme.bodyFont}`;
          ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
          ctx.textBaseline = "top";
          const by = dateStr ? `${authorStr}  ·  ${dateStr}` : authorStr;
          ctx.fillText(by, box.x, curY);
          ctx.restore();
          curY += 20;
        } else {
          curY += 17;
        }

        curY += ornamentGap;
        ctx.save();
        ctx.font = `400 17px ${theme.serifFont}`;
        ctx.fillStyle = "#a7e7ca";
        ctx.textBaseline = "top";
        ctx.fillText("*   *   *", box.x, curY);
        ctx.restore();
        curY += 37;

        ctx.save();
        ctx.font = `400 ${stanzaSize}px ${theme.serifFont}`;
        curY = drawPoemLines(pLines, curY, stanzaLH, "#f7f4ec");
        ctx.restore();

        curY += 22;
        if (curY < box.y + box.h - 42) {
          ctx.save();
          ctx.font = `500 10.5px ${theme.monoFont}`;
          ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
          ctx.textBaseline = "top";
          ctx.fillText("CONTINUE READING AT SOSASPEAKS.ORG", box.x, curY);
          ctx.restore();
        }
        drawImmersionFooter();
      }
      else {
      let curY = box.y + (isStory ? 12 : 4);

      // Eyebrow with trailing hairline
      ctx.save();
      ctx.font = `600 11px ${theme.monoFont}`;
      ctx.fillStyle = theme.inkFaint;
      ctx.textBaseline = "middle";
      ctx.fillText(kickerText.slice(0, 34), box.x, curY + 6);
      const kw = ctx.measureText(kickerText.slice(0, 34)).width;
      ctx.strokeStyle = theme.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x + kw + 12, curY + 6);
      ctx.lineTo(box.x + box.w, curY + 6);
      ctx.stroke();
      ctx.restore();
      curY += 32;

      // Poem title (italic display serif)
      const pTitleSize = theme.chrome === "dos" ? 30 : (isSquare ? 44 : 56);
      const pTitleLH = Math.round(pTitleSize * 1.04);
      ctx.save();
      ctx.font = `italic 400 ${pTitleSize}px ${theme.displayFont}`;
      ctx.fillStyle = theme.ink;
      ctx.textBaseline = "top";
      const tLines = wrapLines(ctx, titleText, box.w, 2);
      for (const tl of tLines) {
        ctx.fillText(tl, box.x, curY);
        curY += pTitleLH;
      }
      ctx.restore();

      if (titleSubText) {
        curY += 5;
        const pSubSize = theme.chrome === "dos" ? 14 : (isSquare ? 17 : 20);
        const pSubLH = Math.round(pSubSize * 1.28);
        ctx.save();
        ctx.font = `italic 400 ${pSubSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.accent;
        ctx.textBaseline = "top";
        for (const sl of wrapLines(ctx, titleSubText, box.w, 2)) {
          ctx.fillText(sl, box.x, curY);
          curY += pSubLH;
        }
        ctx.restore();
      }

      // Poet byline
      if (showMeta) {
        curY += 8;
        ctx.save();
        ctx.font = `500 13.5px ${theme.bodyFont}`;
        ctx.fillStyle = theme.inkFaint;
        ctx.textBaseline = "top";
        const by = dateStr ? `${authorStr}  ·  ${dateStr}` : authorStr;
        ctx.fillText(by, box.x, curY);
        ctx.restore();
        curY += 26;
      }

      const plateStanzaSize = theme.chrome === "dos" ? 15 : (isSquare ? 18 : 22);
      const plateStanzaLH = Math.round(plateStanzaSize * 1.62);
      ctx.save();
      ctx.font = `400 ${plateStanzaSize}px ${theme.serifFont}`;
      const plateSourceLines = wrapPoemLines(ctx, poemSource, box.w, 9);
      ctx.restore();

      // Inset hero plate; yields space to the stanza on longer pieces.
      if (heroImg) {
        curY += 12;
        const remaining = (box.y + box.h - 66) - curY;
        const ornamentAndCue = (isStory ? 56 : 36) + 28;
        const desiredPhotoH = isStory ? 218 : (isSquare ? 120 : 160);
        const maxPhotoH = remaining - ornamentAndCue - plateSourceLines.length * plateStanzaLH;
        let photoH = Math.min(desiredPhotoH, Math.max(0, maxPhotoH));
        const minPhotoH = isStory ? 110 : 80;
        if (photoH < minPhotoH) {
          photoH = Math.min(minPhotoH, Math.max(0, remaining - ornamentAndCue - plateStanzaLH * 2));
        }
        if (photoH >= 32) {
          drawCoverPhoto(ctx, heroImg, box.x, curY, box.w, photoH, focal, theme.photoBorder);
          curY += photoH;
        }
      }

      // Ornament * * *
      curY += isStory ? 18 : 10;
      ctx.save();
      ctx.font = `400 17px ${theme.serifFont}`;
      ctx.fillStyle = theme.accent;
      ctx.textBaseline = "top";
      ctx.fillText("*   *   *", box.x, curY);
      ctx.restore();
      curY += isStory ? 38 : 26;

      // Poem Stanza Excerpt (preserving line breaks!)
      const footerReserve = 66;
      const availH = (box.y + box.h - footerReserve) - curY;
      const stanzaSize = plateStanzaSize;
      const stanzaLH = plateStanzaLH;
      const maxPoemLines = Math.max(0, Math.floor(availH / stanzaLH));

      ctx.save();
      ctx.font = `400 ${stanzaSize}px ${theme.serifFont}`;
      ctx.fillStyle = theme.ink;
      ctx.textBaseline = "top";
      const pLines = plateSourceLines.slice(0, maxPoemLines);
      for (const pl of pLines) {
        if (pl === "") {
          curY += Math.round(stanzaLH * 0.55);
        } else {
          ctx.fillText(pl, box.x, curY);
          curY += stanzaLH;
        }
      }
      ctx.restore();

      // Subtle continue cue
      curY += 16;
      if (curY < box.y + box.h - 42) {
        ctx.save();
        ctx.font = `500 10.5px ${theme.monoFont}`;
        ctx.fillStyle = theme.inkFaint;
        ctx.textBaseline = "top";
        ctx.fillText("CONTINUE READING AT SOSASPEAKS.ORG", box.x, curY);
        ctx.restore();
      }

      drawFooter("POETRY");
      }
    }

    // =========================================================================
    // LAYOUT 3: A SOSA STUDY (SE-1 Glossy Aero Pill + Square Cover + Stars + 2-Line Title)
    // =========================================================================
    else if (layout === "study") {
      let curY = box.y;

      // Subtle top meta row (ALBUM REVIEW / custom kicker left, read time right)
      const studyMetaLeft = (options.customKicker && options.customKicker.trim())
        ? options.customKicker.trim().toUpperCase()
        : "ALBUM REVIEW";
      ctx.save();
      ctx.font = `600 10.5px ${theme.monoFont}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = theme.inkFaint;
      ctx.textAlign = "left";
      ctx.fillText(studyMetaLeft.slice(0, 32), box.x, curY + 11);

      if (showMeta && readTimeStr) {
        ctx.fillStyle = theme.inkFaint;
        ctx.textAlign = "right";
        ctx.fillText(readTimeStr, box.x + box.w, curY + 11);
      }
      ctx.restore();
      curY += isSquare ? 18 : 24;

      // SE-1 Centered Glossy Aero "A SOSA STUDY" Pill Badge
      const pillH = drawAeroStudyPill(
        ctx,
        box.x + box.w / 2,
        curY,
        "A SOSA STUDY",
        theme,
        isSquare
      );
      curY += pillH + (isSquare ? 12 : 18);

      // Centered sharp 90° square cover
      const coverSize = isStory ? 268 : (isSquare ? 162 : 206);
      const coverX = box.x + Math.round((box.w - coverSize) / 2);
      ctx.save();
      ctx.shadowColor = theme.isDark ? "rgba(0, 0, 0, 0.65)" : "rgba(15, 23, 42, 0.22)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = theme.photoMat;
      ctx.fillRect(coverX, curY, coverSize, coverSize);
      ctx.restore();

      drawCoverPhoto(ctx, heroImg, coverX, curY, coverSize, coverSize, focal, theme.photoBorder);
      curY += coverSize + (isSquare ? 16 : 22);

      // Optional Vector 5-Star Rating Row
      if (hasRating) {
        const starEmpty = theme.isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(15, 23, 42, 0.14)";
        const starsW = drawStarsRow(ctx, box.x, curY, ratingNum, theme.starColor, starEmpty, 16);
        ctx.save();
        ctx.font = `600 12.5px ${theme.monoFont}`;
        ctx.fillStyle = theme.inkFaint;
        ctx.textBaseline = "top";
        ctx.fillText(`${ratingNum.toFixed(1)} / 5.0`, box.x + starsW + 12, curY + 2);
        ctx.restore();
        curY += 28;
      }

      // Study Headline — clean 2-line Artist (line 1) + Project Title (Year) (line 2)
      let studyArtist = normalizeInlineText(article.study_artist || "");
      let studyAlbum = normalizeInlineText(article.study_album || "");
      let studyYear = normalizeInlineText(article.study_year || "");

      if (!studyArtist || !studyAlbum) {
        const cleaned = titleText.replace(/^\s*a\s+sosa\s+study\s*:\s*/i, "").trim();
        const ym = cleaned.match(/\((\d{4})\)\s*$/);
        if (!studyYear && ym) studyYear = ym[1];
        const noYr = cleaned.replace(/\s*\(\d{4}\)\s*$/, "").trim();
        const parts = noYr.match(/^(.+?)\s+[—–-]\s+(.+)$/);
        if (parts) {
          if (!studyArtist) studyArtist = parts[1].trim();
          if (!studyAlbum) studyAlbum = parts[2].trim();
        } else if (!studyAlbum) {
          studyAlbum = noYr;
        }
      }

      if (studyArtist) {
        const artistSize = theme.chrome === "dos" ? 15 : (isSquare ? 16 : 19);
        ctx.save();
        ctx.font = `700 ${artistSize}px ${theme.bodyFont}`;
        ctx.fillStyle = theme.inkMuted;
        ctx.textBaseline = "top";
        const aLines = wrapLines(ctx, studyArtist, box.w, 1);
        for (const al of aLines) {
          ctx.fillText(al, box.x, curY);
          curY += Math.round(artistSize * 1.32);
        }
        ctx.restore();
      }

      const albumDisplay = studyAlbum || titleText;
      const yearText = studyYear ? `(${studyYear})` : "";
      const sTitleSize = theme.chrome === "dos"
        ? 24
        : (albumDisplay.length > 28 ? (isSquare ? 28 : 34) : (isSquare ? 34 : 42));
      const sTitleLH = Math.round(sTitleSize * 1.08);
      const yearSize = Math.max(11, Math.round(sTitleSize * 0.34));
      const yearFontFamily = theme.chrome === "dos" ? theme.bodyFont : theme.monoFont;

      ctx.save();
      ctx.font = `${theme.chrome === "dos" ? "700" : "italic 400"} ${sTitleSize}px ${theme.displayFont}`;
      ctx.fillStyle = theme.ink;
      ctx.textBaseline = "top";
      const sLines = wrapLines(ctx, albumDisplay, box.w, 2);
      let lastLineW = 0;
      for (let li = 0; li < sLines.length; li++) {
        const sl = sLines[li];
        ctx.fillText(sl, box.x, curY);
        if (li === sLines.length - 1) {
          lastLineW = ctx.measureText(sl).width;
        }
        curY += sTitleLH;
      }

      if (yearText) {
        const yearGap = 9;
        ctx.font = `600 ${yearSize}px ${yearFontFamily}`;
        ctx.fillStyle = theme.inkFaint;
        const yearW = ctx.measureText(yearText).width;
        if (sLines.length > 0 && lastLineW + yearGap + yearW <= box.w) {
          const inlineY = curY - sTitleLH + Math.round(sTitleSize * 0.48);
          ctx.fillText(yearText, box.x + lastLineW + yearGap, inlineY);
        } else {
          ctx.fillText(yearText, box.x, curY + 2);
          curY += Math.round(yearSize * 1.45);
        }
      }
      ctx.restore();

      if (titleSubText) {
        curY += 5;
        const stSubSize = theme.chrome === "dos" ? 14 : (isSquare ? 16 : 19);
        const stSubLH = Math.round(stSubSize * 1.28);
        ctx.save();
        ctx.font = `italic 500 ${stSubSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.accent;
        ctx.textBaseline = "top";
        for (const ssl of wrapLines(ctx, titleSubText, box.w, 2)) {
          ctx.fillText(ssl, box.x, curY);
          curY += stSubLH;
        }
        ctx.restore();
      }

      // Excerpt / Thesis
      if (excerptText) {
        curY += 10;
        const footerReserve = 42;
        const rem = (box.y + box.h - footerReserve) - curY;
        const subSize = isSquare ? 15 : 17;
        const subLH = Math.round(subSize * 1.46);
        const maxL = Math.max(1, Math.min(4, Math.floor(rem / subLH)));
        ctx.save();
        ctx.font = `italic 400 ${subSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.inkMuted;
        ctx.textBaseline = "top";
        const q = /^[“"]/.test(excerptText) ? excerptText : `“${excerptText}”`;
        for (const ql of wrapLines(ctx, q, box.w, maxL)) {
          ctx.fillText(ql, box.x, curY);
          curY += subLH;
        }
        ctx.restore();
      }

      const rightFoot = showMeta && dateStr ? `${authorStr.toUpperCase()} · ${dateStr.toUpperCase()}` : ctaText;
      drawFooter(rightFoot);
    }

    // =========================================================================
    // LAYOUT 4: MINIMAL (Typographic Poster — Zero Photo)
    // =========================================================================
    else {
      let curY = box.y + (isStory ? 24 : 8);

      // Kicker pill / monospace eyebrow
      ctx.save();
      ctx.font = `600 11.5px ${theme.monoFont}`;
      ctx.fillStyle = theme.accent;
      ctx.textBaseline = "top";
      ctx.fillText(kickerText.slice(0, 38), box.x, curY);
      ctx.restore();
      curY += 28;

      // Accent short bar
      ctx.save();
      ctx.fillStyle = theme.accent;
      ctx.fillRect(box.x, curY, 44, 3);
      ctx.restore();
      curY += 26;

      // Oversized Headline
      const mTitleSize = theme.chrome === "dos" ? 34 : (isSquare ? 50 : 66);
      const mTitleLH = Math.round(mTitleSize * 1.03);
      ctx.save();
      ctx.font = `400 ${mTitleSize}px ${theme.displayFont}`;
      ctx.fillStyle = theme.ink;
      ctx.textBaseline = "top";
      const mLines = wrapLines(ctx, titleText, box.w, 4);
      for (const ml of mLines) {
        ctx.fillText(ml, box.x, curY);
        curY += mTitleLH;
      }
      ctx.restore();

      if (titleSubText) {
        curY += 8;
        const mSubSize = theme.chrome === "dos" ? 16 : (isSquare ? 21 : 25);
        const mSubLH = Math.round(mSubSize * 1.28);
        ctx.save();
        ctx.font = `italic 500 ${mSubSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.accent;
        ctx.textBaseline = "top";
        for (const msl of wrapLines(ctx, titleSubText, box.w, 2)) {
          ctx.fillText(msl, box.x, curY);
          curY += mSubLH;
        }
        ctx.restore();
      }

      // Excerpt
      if (excerptText) {
        curY += 24;
        const exSize = isSquare ? 17 : 21;
        const exLH = Math.round(exSize * 1.5);
        const rem = (box.y + box.h - 86) - curY;
        const maxL = Math.max(2, Math.min(6, Math.floor(rem / exLH)));
        ctx.save();
        ctx.font = `italic 400 ${exSize}px ${theme.serifFont}`;
        ctx.fillStyle = theme.inkMuted;
        ctx.textBaseline = "top";
        for (const el of wrapLines(ctx, excerptText, box.w, maxL)) {
          ctx.fillText(el, box.x, curY);
          curY += exLH;
        }
        ctx.restore();
      }

      if (showMeta) {
        const metaY = box.y + box.h - 46;
        ctx.save();
        ctx.font = `600 13px ${theme.bodyFont}`;
        ctx.fillStyle = theme.ink;
        ctx.textBaseline = "alphabetic";
        const parts = [authorStr];
        if (dateStr) parts.push(dateStr);
        if (readTimeStr) parts.push(readTimeStr.toLowerCase());
        ctx.fillText(parts.join("  ·  "), box.x, metaY);
        ctx.restore();
      }

      drawFooter(ctaText);
    }

    return {
      width: canvas.width,
      height: canvas.height,
      logicalWidth: W,
      logicalHeight: H
    };
  }

  window.SosaArticleExport = {
    FORMATS,
    THEMES,
    extractExcerpts,
    renderArticleCard
  };
})();
