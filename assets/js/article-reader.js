// ============================================================
// SOSASPEAKS — DYNAMIC ARTICLE READER (article.html?slug=...)
// ============================================================
(async function initArticleReader() {
  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";

  const sb =
    window.supabaseClient ||
    (typeof window.createSosaSupabaseClient === "function"
      ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase && window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));

  if (sb && !window.supabaseClient) {
    window.supabaseClient = sb;
  }

  const statusStage = document.getElementById("articleStatusStage");
  const statusTitleText = document.getElementById("statusTitleText");
  const statusTitleIcon = document.getElementById("statusTitleIcon");
  const statusHeroIcon = document.getElementById("statusHeroIcon");
  const statusHeading = document.getElementById("statusHeading");
  const statusCopy = document.getElementById("statusCopy");
  const statusProgressTrack = document.getElementById("statusProgressTrack");
  const statusFooter = document.getElementById("statusFooter");
  const statusStudioBtn = document.getElementById("statusStudioBtn");
  const unlistedPasscodeForm = document.getElementById("unlistedPasscodeForm");
  const unlistedPasscodeInput = document.getElementById("unlistedPasscodeInput");
  const unlistedEyeBtn = document.getElementById("unlistedEyeBtn");
  const unlistedEyeIcon = document.getElementById("unlistedEyeIcon");
  const unlistedPasscodeError = document.getElementById("unlistedPasscodeError");
  const unlistedPasscodeErrorText = document.getElementById("unlistedPasscodeErrorText");
  const unlistedUnlockBtn = document.getElementById("unlistedUnlockBtn");

  const articleRoot = document.getElementById("articleRoot");
  const headerSection = document.getElementById("articleHeaderSection");
  const bodySection = document.getElementById("articleBodySection");
  const themeCssLink = document.getElementById("articleThemeCss");

  const adminBar = document.getElementById("articleAdminBar");
  const draftBanner = document.getElementById("aeroDraftBanner");
  const draftBannerText = document.getElementById("draftBannerText");
  const editInStudioLink = document.getElementById("editInStudioLink");

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Allow safe inline formatting tags (<i>, <em>, <b>, <strong>) inside titles
  function sanitizeInlineTitle(str) {
    const escaped = escapeHtml(str);
    return escaped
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
    const tmp = document.createElement("div");
    tmp.innerHTML = String(str || "");
    return (tmp.textContent || tmp.innerText || "").trim();
  }

  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const LEGACY_STORAGE_PREFIX =
    "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";

  function normalizeLegacyStorageUrl(url) {
    if (!url) return "";
    const raw = String(url).trim();
    if (raw.startsWith(LEGACY_STORAGE_PREFIX)) {
      const rest = raw.slice(LEGACY_STORAGE_PREFIX.length);
      if (
        rest.startsWith("covers/") ||
        rest.startsWith("artists/") ||
        rest.startsWith("article-images/")
      ) {
        return `${R2_PUBLIC_BASE}/${rest}`;
      }
    }
    return raw;
  }

  function normalizeAssetPath(url) {
    if (!url) return "";
    const trimmed = normalizeLegacyStorageUrl(url);
    if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
    return trimmed
      .replace(/^(\.\.\/)+assets\//i, "assets/")
      .replace(/^\/assets\//i, "assets/");
  }

  function normalizeBodyHtmlAssets(html) {
    if (!html) return "";
    return String(html)
      .replace(
        /https:\/\/gxgfuomkjrhixcjfvhvj\.supabase\.co\/storage\/v1\/object\/public\/(covers|artists|article-images)\//gi,
        `${R2_PUBLIC_BASE}/$1/`
      )
      .replace(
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
    const resolvedSecHex = parseHexColor(secondaryHex) ? secondaryHex : deriveSecondaryTintHex(tokens.hex);
    const tokens2 = computeHeroTintTokens(resolvedSecHex) || tokens;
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

  function extractHeroAccentColor(imgUrl) {
    return new Promise(async (resolve) => {
      const normalized = normalizeAssetPath(imgUrl);
      if (!normalized) return resolve(null);

      let objectUrl = "";
      const loadImg = () =>
        new Promise(async (resImg) => {
          if (/^https?:\/\//i.test(normalized) && typeof fetch === "function") {
            try {
              const r = await fetch(normalized, { mode: "cors", credentials: "omit", cache: "no-store" });
              if (r.ok) {
                const blob = await r.blob();
                if (blob && blob.size > 0) {
                  objectUrl = URL.createObjectURL(blob);
                  const bImg = new Image();
                  bImg.onload = () => resImg(bImg);
                  bImg.onerror = () => resImg(null);
                  bImg.src = objectUrl;
                  return;
                }
              }
            } catch (_) {}
          }
          const fallbackImg = new Image();
          fallbackImg.crossOrigin = "Anonymous";
          fallbackImg.onload = () => resImg(fallbackImg);
          fallbackImg.onerror = () => resImg(null);
          fallbackImg.src = /^https?:\/\//i.test(normalized)
            ? `${normalized}${normalized.includes("?") ? "&" : "?"}_cors=1`
            : normalized;
        });

      const img = await loadImg();
      if (!img) {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        return resolve(null);
      }
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        const buckets = new Map();
        let sumR = 0, sumG = 0, sumB = 0, count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 180) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (max < 18 || (max > 246 && min > 236)) continue;

          sumR += r; sumG += g; sumB += b; count++;
          const [h, s, l] = rgbToHsl(r, g, b);
          if (s < 0.14) continue;
          const lumWeight = 1 - Math.abs(l - 0.52) * 1.35;
          const weight = Math.max(0.05, s * s * Math.max(0.25, lumWeight));
          const bin = Math.min(23, Math.floor(h * 24));
          const entry = buckets.get(bin) || { weight: 0, r: 0, g: 0, b: 0 };
          entry.weight += weight;
          entry.r += r * weight;
          entry.g += g * weight;
          entry.b += b * weight;
          buckets.set(bin, entry);
        }

        if (buckets.size > 0) {
          let best = null;
          for (const entry of buckets.values()) {
            if (!best || entry.weight > best.weight) best = entry;
          }
          return resolve(
            rgbToHex(
              Math.round(best.r / best.weight),
              Math.round(best.g / best.weight),
              Math.round(best.b / best.weight)
            )
          );
        }

        if (count > 0) {
          return resolve(rgbToHex(Math.round(sumR / count), Math.round(sumG / count), Math.round(sumB / count)));
        }
        resolve(null);
      } catch (err) {
        resolve(null);
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    });
  }

  function formatDisplayDate(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  }

  function renderStarIcons(rating) {
    const num = parseFloat(rating);
    if (isNaN(num)) return "";
    let stars = "";
    for (let i = 1; i <= 5; i++) {
      if (num >= i) stars += "<i class='bx bxs-star'></i>";
      else if (num >= i - 0.5) stars += "<i class='bx bxs-star-half'></i>";
      else stars += "<i class='bx bx-star'></i>";
    }
    return `<span class="review-rating">${stars}</span>`;
  }

  function setCanonicalUrl(href) {
    if (window.SosaSEO) {
      window.SosaSEO.setCanonicalLink(document, href);
      return;
    }
    let link = document.querySelector('link[rel="canonical"]');
    if (!href) {
      if (link) link.remove();
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function setRobotsMeta(content) {
    if (window.SosaSEO) {
      window.SosaSEO.upsertMetaTag(document, "name", "robots", content);
      return;
    }
    let meta = document.querySelector('meta[name="robots"]');
    if (!content) {
      if (meta) meta.remove();
      return;
    }
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = content;
  }

  function clearArticleStructuredData() {
    if (window.SosaSEO) {
      window.SosaSEO.setJsonLdScript(document, "sosaArticleJsonLd", null);
      return;
    }
    const el = document.getElementById("sosaArticleJsonLd");
    if (el) el.remove();
  }

  function showErrorWindow({ title, heading, message, isAdmin = false, slug = "" }) {
    document.title = `${heading} — SosaSpeaks`;
    setCanonicalUrl(null);
    setRobotsMeta("noindex, nofollow");
    clearArticleStructuredData();
    if (statusTitleText) statusTitleText.textContent = title || "SosaSpeaks Archive — Error";
    if (statusTitleIcon) statusTitleIcon.src = "assets/icons/aero/close.png";
    if (statusHeroIcon) statusHeroIcon.src = "assets/icons/aero/close.png";
    if (statusHeading) statusHeading.textContent = heading || "Article Not Found";
    if (statusCopy) statusCopy.textContent = message || "This article could not be loaded.";
    if (statusProgressTrack) statusProgressTrack.style.display = "none";
    if (statusFooter) statusFooter.style.display = "flex";
    if (statusStudioBtn && isAdmin) {
      statusStudioBtn.style.display = "inline-flex";
      statusStudioBtn.href = slug ? `/studio?slug=${encodeURIComponent(slug)}` : "/studio";
    }
    if (statusStage) statusStage.style.display = "flex";
    if (articleRoot) articleRoot.style.display = "none";
  }

  function buildAuthorsMarkup(authorsRaw) {
    const siteCfg = window.SOSA_SITE_CONFIG;
    const defaultAvatar = siteCfg?.DEFAULT_AUTHOR_AVATAR || "assets/images/authors/sosaicon2.jpg";
    let authors = Array.isArray(authorsRaw) ? authorsRaw : [];
    if (authors.length === 0) {
      authors = [{ name: "Sosa", avatar_url: defaultAvatar }];
    }

    const avatarsHtml = authors
      .map((a) => {
        const rawName = a.name || "Sosa";
        const resolved =
          siteCfg && typeof siteCfg.resolveAuthorAvatar === "function"
            ? siteCfg.resolveAuthorAvatar(rawName, a.avatar_url)
            : a.avatar_url || defaultAvatar;
        const avatar = normalizeAssetPath(resolved || defaultAvatar);
        const name = escapeHtml(rawName);
        return `
          <div class="profile-img-frame">
            <div class="aero-glare"></div>
            <img src="${escapeHtml(avatar)}" alt="${name}" class="profile-img" data-author-avatar="${name}">
          </div>
        `;
      })
      .join("");

    const namesText = authors.map((a) => escapeHtml(a.name || "Sosa")).join(" &amp; ");

    return `
      <div class="post-author-tile">
        <div class="author-avatar-column">
          ${avatarsHtml}
        </div>
        <div class="author-info">
          <span class="author-label">Written by</span>
          <span class="profile-name">${namesText}</span>
        </div>
      </div>
    `;
  }

  function swapStylesheet(href) {
    return new Promise((resolve) => {
      if (!themeCssLink || themeCssLink.getAttribute("href") === href) {
        resolve();
        return;
      }
      const nextLink = document.createElement("link");
      nextLink.id = "articleThemeCss";
      nextLink.rel = "stylesheet";
      nextLink.href = href;
      nextLink.onload = () => {
        themeCssLink.remove();
        resolve();
      };
      nextLink.onerror = () => resolve();
      themeCssLink.parentNode.insertBefore(nextLink, themeCssLink.nextSibling);
    });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  function renderStandardHeader(article) {
    const categories = Array.isArray(article.categories) ? article.categories : [];
    const categoriesHtml = categories
      .map((c) => `<span class="category">${escapeHtml(c)}</span>`)
      .join("");

    const dateStr = formatDisplayDate(article.published_at || article.created_at);
    const readTimeHtml = article.read_time
      ? `<span class="read-time"><i class='bx bx-time-five'></i> ${escapeHtml(article.read_time)}</span>`
      : "";
    const ratingHtml =
      article.review_rating !== null && article.review_rating !== undefined
        ? renderStarIcons(article.review_rating)
        : "";

    const heroUrl = normalizeAssetPath(article.hero_image_url);
    const isCorsOrigin =
      window.location &&
      (window.location.origin === "https://sosaspeaks.org" ||
        window.location.origin === "https://sosaspeaks.github.io");
    const heroCrossOrigin =
      isCorsOrigin && /^https:\/\/assets\.sosaspeaks\.org\//i.test(heroUrl)
        ? ' crossorigin="anonymous"'
        : "";
    const heroCaption = (article.hero_image_caption || "").trim();
    const heroOrigCls = article.hero_original_dimensions ? " is-original-hero" : "";
    const heroHtml = heroUrl
      ? `
        <div class="post-image-wrapper aero-media-window is-hero-window${heroOrigCls}${heroCaption ? " has-caption" : ""}" data-aero-enhanced="1">
          <div class="aero-media-viewport">
            <img src="${escapeHtml(heroUrl)}" alt="${escapeHtml(stripHtml(article.title))}" class="header-img"${heroCrossOrigin}>
          </div>
          ${
            heroCaption
              ? `<div class="aero-bottom-titlebar">
                   <span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-image'></i></span>
                   <span class="aero-caption-text">${sanitizeInlineRichText(heroCaption)}</span>
                 </div>`
              : ""
          }
        </div>
      `
      : "";

    const titleSubHtml = article.title_subtitle
      ? sanitizeInlineTitle(article.title_subtitle)
      : "";

    headerSection.innerHTML = `
      <div class="header-content post-container">
        <a href="/" class="back-home">Back To Home</a>
        <h1 class="header-title${titleSubHtml ? " has-title-subtitle" : ""}">
          <span class="header-title-main">${sanitizeInlineTitle(article.title)}</span>
          ${titleSubHtml ? `<span class="header-title-sub">${titleSubHtml}</span>` : ""}
        </h1>
        ${dateStr ? `<h2 class="post-date">${escapeHtml(dateStr)}</h2>` : ""}
        ${
          article.subtitle
            ? `<h2 class="post-description2">${sanitizeInlineRichText(article.subtitle)}</h2>`
            : ""
        }
        <div class="article-metadata-row">
          ${buildAuthorsMarkup(article.authors)}
          <div class="metadata-divider"></div>
          <div class="metadata-details-column">
            <div class="category-group">${categoriesHtml}</div>
            ${readTimeHtml || ratingHtml}
          </div>
        </div>
        ${heroHtml}
      </div>
    `;
  }

  function renderStudyFallbackStars(rating) {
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

  function renderSosaStudyHeader(article) {
    const artist = escapeHtml(article.study_artist || "");
    const album = escapeHtml(article.study_album || stripHtml(article.title));
    const year = article.study_year ? `(${escapeHtml(article.study_year)})` : "";
    const coverUrl = normalizeAssetPath(article.hero_image_url || "assets/images/spins/placeholder.png");
    const isCorsOrigin =
      window.location &&
      (window.location.origin === "https://sosaspeaks.org" ||
        window.location.origin === "https://sosaspeaks.github.io");
    const coverCrossOrigin =
      isCorsOrigin && /^https:\/\/assets\.sosaspeaks\.org\//i.test(coverUrl)
        ? ' crossorigin="anonymous"'
        : "";
    const dateStr = formatDisplayDate(article.published_at || article.created_at);
    const categories = Array.isArray(article.categories) && article.categories.length > 0
      ? article.categories
      : ["SosaSpins"];
    const fallbackRatingHtml =
      article.review_rating !== null && article.review_rating !== undefined && article.review_rating !== ""
        ? renderStudyFallbackStars(article.review_rating)
        : "";

    const categoriesHtml = categories
      .map((c) => `<span class="category spin-format-tag">${escapeHtml(c)}</span>`)
      .join("");

    headerSection.innerHTML = `
      <div class="header-content post-container">
        <a href="/" class="back-home">Back To Home</a>
        <div class="study-series-badge">A Sosa Study</div>
        <div class="study-subheading-wrap">
          <h2 class="post-subheading study-subheading-artist" id="studySubheadingArtist">${artist}</h2>
          <h2 class="post-subheading study-subheading-album" id="studySubheadingAlbum">${album}</h2>
          <span class="study-subheading-year" id="studyAlbumYear">${year}</span>
        </div>

        <div class="study-cover-frame">
          <div class="study-cover-stage">
            <div class="study-cover-sleeve">
              <img src="${escapeHtml(coverUrl)}" alt="${artist} — ${album}" class="study-album-cover" id="studyCoverImg"${coverCrossOrigin}>
              <div class="study-cover-gloss"></div>
            </div>
            <div class="study-cover-reflection" id="studyCoverReflection" style="background-image: url('${escapeHtml(coverUrl)}');"></div>
          </div>
        </div>

        <div class="study-album-meta-block">
          <div id="studyRatingSlot" class="study-large-rating">${fallbackRatingHtml}</div>
          <div id="studyPrimaryGenres" class="study-genre-row primary-genres-row"></div>
          <div id="studySecondaryGenres" class="study-genre-row secondary-genres-row"></div>
          <div id="studyDescriptors" class="study-desc-row"></div>
          <div id="studyContextSlot" class="study-context-row"></div>
          <div id="studyFavTracksSlot" class="study-fav-tracks-row"></div>
          <div id="studyTrackRatingsSlot" class="study-track-ratings-wrap"></div>
        </div>

        <div class="article-metadata-row">
          <div class="article-metadata-top">
            ${buildAuthorsMarkup(article.authors)}
            <div class="metadata-divider"></div>
            <div class="metadata-details-column">
              <div class="category-group">${categoriesHtml}</div>
              ${
                article.read_time
                  ? `<span class="read-time"><i class='bx bx-time-five'></i> ${escapeHtml(article.read_time)}</span>`
                  : ""
              }
            </div>
          </div>
          ${
            dateStr
              ? `<div class="metadata-date-row">
                   <span class="review-date" id="studyReviewDate"><i class='bx bx-calendar-event'></i> Reviewed on ${escapeHtml(dateStr)}</span>
                 </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function mountCompanionSoundtrackBar(container, rawSong) {
    if (!container || !rawSong || typeof rawSong !== "object") return;
    const title = String(rawSong.title || "").trim();
    const artist = String(rawSong.artist || "").trim();
    const album = String(rawSong.album || "").trim();
    const year = rawSong.year ? String(rawSong.year).trim() : "";
    const coverUrl = rawSong.cover_url
      ? normalizeAssetPath(rawSong.cover_url)
      : "assets/images/spins/placeholder.png";
    const audioUrl = String(rawSong.audio_url || "").trim();
    const spinId = rawSong.spin_id ? parseInt(rawSong.spin_id, 10) : null;

    if (!title && !artist) return;

    const albumLabel = album ? (year ? `${album} (${year})` : album) : year;
    const metaText = [artist, albumLabel].filter(Boolean).join(" — ");
    const spinHref = Number.isFinite(spinId)
      ? (window.SosaCleanUrls && typeof window.SosaCleanUrls.resolvePageUrl === "function"
          ? window.SosaCleanUrls.resolvePageUrl(`/sosaspins?highlight=${encodeURIComponent(spinId)}`)
          : `/sosaspins?highlight=${encodeURIComponent(spinId)}`)
      : "";

    const aside = document.createElement("aside");
    aside.className = "poem-soundtrack-bar";
    aside.setAttribute("aria-label", "Companion Soundtrack");

    const coverEl = spinHref
      ? `<a href="${escapeHtml(spinHref)}" class="poem-soundtrack-cover-link" title="View in SosaSpins"><img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(album || title)}" class="poem-soundtrack-cover" loading="lazy" decoding="async"></a>`
      : `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(album || title)}" class="poem-soundtrack-cover" loading="lazy" decoding="async">`;

    const metaEl = spinHref
      ? `<a href="${escapeHtml(spinHref)}" class="poem-soundtrack-meta is-link" title="Open logged spin in SosaSpins">${escapeHtml(metaText)}</a>`
      : `<div class="poem-soundtrack-meta">${escapeHtml(metaText)}</div>`;

    aside.innerHTML = `
      ${coverEl}
      <div class="poem-soundtrack-info">
        <div class="poem-soundtrack-eyebrow">ACCOMPANIMENT &middot; PLAY WHILE READING</div>
        <div class="poem-soundtrack-title">${escapeHtml(title || "Companion Track")}</div>
        ${metaEl}
      </div>
      ${
        audioUrl
          ? `<button type="button" class="poem-soundtrack-btn" aria-label="Listen to ${escapeHtml(title || "companion track")}">
               <i class="bx bx-play" aria-hidden="true"></i>
               <span>Listen</span>
             </button>`
          : (spinHref
              ? `<a href="${escapeHtml(spinHref)}" class="poem-soundtrack-btn is-secondary"><span>View Spin</span></a>`
              : "")
      }
    `;

    const listenBtn = aside.querySelector(".poem-soundtrack-btn[type='button']");
    if (listenBtn && audioUrl) {
      listenBtn.addEventListener("click", async () => {
        try {
          if (typeof window.SosaMiniPlayer === "undefined" && window.SosaShared && typeof window.SosaShared.loadScriptOnce === "function") {
            await Promise.all([
              window.SosaShared.loadStylesheetOnce("assets/css/miniplayer.css?v=20261129d"),
              window.SosaShared.loadScriptOnce("assets/js/miniplayer.js?v=20261208a")
            ]);
            window.SosaShared.loadScriptOnce("assets/js/miniplayer-drag.js?v=20261123a").catch(() => {});
          }
          if (window.SosaMiniPlayer && typeof window.SosaMiniPlayer.play === "function") {
            window.SosaMiniPlayer.play(audioUrl, title || "Companion Track", artist, album, coverUrl);
          } else if (typeof window.playAudioTrack === "function") {
            window.playAudioTrack(audioUrl, title || "Companion Track", artist, album, coverUrl);
          }
          aside.classList.add("is-playing");
          listenBtn.innerHTML = `<i class="bx bx-volume-full" aria-hidden="true"></i><span>Playing</span>`;
        } catch (err) {
          console.warn("Could not play companion soundtrack:", err);
        }
      });
    }

    container.insertBefore(aside, container.firstChild);
  }

  async function mountWrapupEmbeds(container) {
    const WrapupCore = window.SosaChallengeWrapups;
    if (!container || !WrapupCore || !sb) return;

    const rawHtml = container.innerHTML || "";
    const tokens = WrapupCore.parseWrapupShortcodes(rawHtml);
    if (!tokens.length) return;

    const monthPairs = new Map();
    tokens.forEach((t) => {
      if (!monthPairs.has(t.monthKey)) {
        monthPairs.set(t.monthKey, { month: t.month, year: t.year });
      }
    });

    let nextHtml = rawHtml;
    const tokenRe = /(?:<p[^>]*>\s*)?(\[\[wrapup-(summary|award):([a-z]+-\d{4})(?::([a-z0-9_]+))?\]\])(?:\s*<\/p>)?/gi;
    let slotIdx = 0;
    const slotDefs = [];
    nextHtml = nextHtml.replace(tokenRe, (fullMatch, rawTok, kindRaw, myRaw, catRaw) => {
      const kind = String(kindRaw || "").toLowerCase();
      const parsedMY = WrapupCore.parseMonthYearToken(myRaw);
      const catKey = catRaw ? String(catRaw).toLowerCase() : null;
      if (!parsedMY) return fullMatch;
      if (kind === "award" && (!catKey || !WrapupCore.WRAPUP_CATEGORY_MAP[catKey])) return fullMatch;
      const id = `sosaWrapupEmbed_${slotIdx++}`;
      slotDefs.push({ id, kind, month: parsedMY.month, year: parsedMY.year, monthKey: parsedMY.key, categoryKey: catKey });
      return `<div id="${id}" class="article-wrapup-embed-slot" data-wrapup-embed="${kind}"></div>`;
    });

    if (!slotDefs.length) return;
    container.innerHTML = nextHtml;

    const monthNames = Array.from(new Set(Array.from(monthPairs.values()).map((p) => p.month)));
    const yearNums = Array.from(new Set(Array.from(monthPairs.values()).map((p) => p.year)));

    let wrapupRows = [];
    let backlogRows = [];
    let spinRows = [];
    let crateRows = [];

    try {
      const [wRes, bRes, sRes, cRes] = await Promise.all([
        sb.from("challenge_wrapups")
          .select("month,year,status,article_slug,awards")
          .in("month", monthNames)
          .in("year", yearNums),
        sb.from("challenge_backlog")
          .select("id,artist,title,release_year,type,runtime,cover_url,month,year,genres,secondary_genres,descriptors,rym_rating,relisten_reason,prev_rating")
          .in("month", monthNames)
          .in("year", yearNums),
        sb.from("spins")
          .select("id,artist,title,year,type,runtime,cover_url,log_date,rating,rym_rating,genres,secondary_genres,descriptors,fav_tracks,track_ratings,relisten,relisten_reason"),
        sb.from("crate_singles")
          .select("id,artist,title,b_side_title,b_side_audio_url,release_year,runtime,cover_url,audio_url,label_color,status,spin_id,triaged_at,genres,descriptors,rym_rating")
      ]);
      wrapupRows = (wRes && Array.isArray(wRes.data)) ? wRes.data : [];
      backlogRows = (bRes && Array.isArray(bRes.data)) ? bRes.data : [];
      spinRows = (sRes && Array.isArray(sRes.data)) ? sRes.data : [];
      crateRows = (cRes && Array.isArray(cRes.data)) ? cRes.data : [];
    } catch (err) {
      console.warn("Failed to hydrate wrap-up embeds:", err);
      return;
    }

    const wrapupMap = new Map();
    wrapupRows.forEach((row) => {
      if (!row || !row.month || !row.year) return;
      wrapupMap.set(WrapupCore.normalizeMonthKey(row.month, row.year), row);
    });

    const normCover = (url) => {
      if (!url) return "assets/images/spins/placeholder.png";
      if (window.SosaShared && typeof window.SosaShared.normalizeLegacyStorageUrl === "function") {
        return window.SosaShared.normalizeLegacyStorageUrl(url);
      }
      return url;
    };
    spinRows.forEach((s) => { if (s && s.cover_url) s.cover_url = normCover(s.cover_url); });
    backlogRows.forEach((b) => { if (b && b.cover_url) b.cover_url = normCover(b.cover_url); });
    crateRows.forEach((c) => { if (c && c.cover_url) c.cover_url = normCover(c.cover_url); });

    const poolCache = new Map();
    const getPool = (m, y, mk) => {
      if (!poolCache.has(mk)) {
        poolCache.set(mk, WrapupCore.buildMonthCandidatePool({
          month: m,
          year: y,
          backlogEntries: backlogRows,
          loggedSpins: spinRows,
          crateSingles: crateRows
        }));
      }
      return poolCache.get(mk);
    };

    const renderCover = (url, alt, cls) => {
      const full = normCover(url);
      const src = (window.SosaShared && typeof window.SosaShared.getCoverThumbUrl === "function" && cls !== "is-lg")
        ? window.SosaShared.getCoverThumbUrl(full)
        : full;
      const cors = (window.SosaShared && typeof window.SosaShared.r2CrossOriginAttr === "function")
        ? window.SosaShared.r2CrossOriginAttr(src)
        : "";
      return `<img class="aw-cover ${cls}" src="${escapeHtml(src)}" data-full-src="${escapeHtml(full)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" ${cors} onerror="if(window.sosaCoverFallback){window.sosaCoverFallback(this);}else{this.onerror=null;this.src='assets/images/spins/placeholder.png';}">`;
    };

    slotDefs.forEach((slot) => {
      const host = container.querySelector(`#${slot.id}`);
      if (!host) return;
      const rec = wrapupMap.get(slot.monthKey);
      const monthLabel = WrapupCore.formatMonthLabel(slot.month, slot.year);

      if (!rec || !rec.awards) {
        host.innerHTML = `<div class="aw-missing">Wrap-Up data for ${escapeHtml(monthLabel)} is not published yet.</div>`;
        return;
      }

      const pool = getPool(slot.month, slot.year, slot.monthKey);

      if (slot.kind === "summary") {
        const monthBacklog = backlogRows.filter(
          (b) => String(b.month || "").toLowerCase() === slot.month && Number(b.year) === slot.year
        );
        const chalDone = pool.filter((c) => c.source === "challenge").length;
        const crateDone = pool.filter((c) => c.source === "crate_single" || c.crateSingleId != null).length;
        const tele = WrapupCore.computeMonthTelemetry({
          candidates: pool,
          challengeTotal: Math.max(36, monthBacklog.length || chalDone),
          challengeCompleted: chalDone,
          crateSpunCount: crateDone,
          crateQuota: 10
        });

        const jumpPills = WrapupCore.WRAPUP_CATEGORIES
          .filter((cat) => rec.awards[cat.key])
          .map((cat) => {
            const targetId = `wrapup-embed-${slot.monthKey}-${cat.key}`;
            return `<a href="#${escapeHtml(targetId)}" class="aw-jump-pill ${cat.key === "album_of_the_month" ? "is-gold" : ""}"><i class="bx ${cat.icon}"></i> ${escapeHtml(cat.shortLabel)}</a>`;
          })
          .join("");

        host.innerHTML = `
          <div class="article-wrapup-summary">
            <div class="aw-sum-top">
              <span class="aw-sum-title"><i class="bx bxs-trophy"></i> ${escapeHtml(monthLabel)} Challenge Snapshot</span>
              <a href="/challenge#${encodeURIComponent(slot.month)}" class="aw-sum-link">View Challenge Grid <i class="bx bx-right-arrow-alt"></i></a>
            </div>
            <div class="aw-sum-stats">
              <div class="aw-sum-cell"><div class="aw-sum-k">Challenge</div><div class="aw-sum-v">${escapeHtml(`${tele.challengeCompleted} / ${tele.challengeTotal}`)}</div></div>
              <div class="aw-sum-cell"><div class="aw-sum-k">Total Spins</div><div class="aw-sum-v">${escapeHtml(`${tele.totalSpins} Logged`)}</div></div>
              <div class="aw-sum-cell"><div class="aw-sum-k">Avg Rating</div><div class="aw-sum-v">${escapeHtml(tele.avgRatingText)}</div></div>
              <div class="aw-sum-cell"><div class="aw-sum-k">Top Shift</div><div class="aw-sum-v">${escapeHtml(tele.topShiftText)}</div></div>
            </div>
            ${jumpPills ? `<div class="aw-jump-row">${jumpPills}</div>` : ""}
          </div>
        `;
        return;
      }

      const cat = WrapupCore.WRAPUP_CATEGORY_MAP[slot.categoryKey];
      const resolved = WrapupCore.resolveAwardEntry(rec.awards[slot.categoryKey], pool, {
        allSpins: spinRows,
        allCrateSingles: crateRows
      });
      if (!cat || !resolved) {
        host.innerHTML = "";
        return;
      }

      const anchorId = `wrapup-embed-${slot.monthKey}-${cat.key}`;
      const pill = WrapupCore.getAwardHeaderPill(cat.key, resolved, { monthLabel });
      const starsGlyph = WrapupCore.formatStarsGlyphs(resolved.rating);
      const ratingNum = WrapupCore.formatRatingNumber(resolved.rating);
      const isSingleCard = cat.group === "singles";
      const playUrl = resolved.trackUrl && /^https?:\/\//i.test(resolved.trackUrl)
        ? resolved.trackUrl
        : (resolved.audioUrl && /^https?:\/\//i.test(resolved.audioUrl) ? resolved.audioUrl : "");

      const displayTitle = (cat.key === "replay_magnet" && resolved.trackTitle)
        ? `“${resolved.trackTitle}”`
        : ((cat.key === "best_crate_pull" && (resolved.trackTitle || resolved.bSideTitle))
            ? `${resolved.title} (B-Side: ${resolved.trackTitle || resolved.bSideTitle})`
            : resolved.title);

      const subParts = (cat.key === "replay_magnet" && resolved.trackTitle)
        ? [resolved.artist, `from ${resolved.title}`, resolved.releaseYear].filter(Boolean)
        : [resolved.artist, resolved.releaseYear, resolved.type, resolved.runtime, resolved.relistenReason].filter(Boolean);

      const chips = [];
      (resolved.genres || []).slice(0, 2).forEach((g) => chips.push(`<span class="aw-chip is-genre">${escapeHtml(g)}</span>`));
      (resolved.descriptors || []).slice(0, 3).forEach((d) => chips.push(`<span class="aw-chip is-desc">${escapeHtml(d)}</span>`));

      const favItems = (resolved.favTracks || [])
        .map((entry) => {
          const ft = typeof entry === "string" ? WrapupCore.parseTrackTitleInput(entry) : entry;
          if (!ft || !ft.title) return "";
          const url = ft.url && /^https?:\/\//i.test(ft.url) ? ft.url : "";
          if (url) {
            return `<button type="button" class="aw-fav-link" data-aw-play-url="${escapeHtml(url)}" data-aw-play-title="${escapeHtml(ft.title)}" data-aw-play-artist="${escapeHtml(resolved.artist)}" data-aw-play-album="${escapeHtml(resolved.title)}" data-aw-play-cover="${escapeHtml(normCover(resolved.coverUrl))}" title="Play ${escapeHtml(ft.title)}"><i class="bx bx-play" aria-hidden="true"></i>${escapeHtml(ft.title)}</button>`;
          }
          return `<span class="aw-fav-plain">${escapeHtml(ft.title)}</span>`;
        })
        .filter(Boolean);
      const favRowHtml = favItems.length
        ? `<div class="aw-fav-row"><span class="aw-fav-label">Fav:</span>${favItems.join('<span class="aw-fav-sep" aria-hidden="true">&middot;</span>')}</div>`
        : "";

      const hmList = Array.isArray(resolved.honorableMentions) ? resolved.honorableMentions : [];
      const hmHtml = hmList.length
        ? `
          <div class="aw-hm-shelf">
            <div class="aw-hm-kicker"><i class="bx bx-award"></i> Honorable Mentions</div>
            <div class="aw-hm-grid">
              ${hmList.map((hm) => {
                const hmScore = (cat.key === "apology_award" && hm.prevRating !== null && hm.rating !== null)
                  ? `${WrapupCore.formatRatingNumber(hm.prevRating)}→${WrapupCore.formatRatingNumber(hm.rating)}★`
                  : (hm.rating !== null ? `★ ${WrapupCore.formatRatingNumber(hm.rating)}` : "");
                const hmHref = hm.spinId != null
                  ? `/sosaspins#spin-row-${encodeURIComponent(hm.spinId)}`
                  : `/challenge#${encodeURIComponent(slot.month)}`;
                const hmSub = [hm.artist, hm.releaseYear].filter(Boolean).join(" · ");
                return `
                  <a href="${hmHref}" class="aw-hm-item">
                    ${renderCover(hm.coverUrl, `${hm.artist} — ${hm.title}`, "is-hm")}
                    <div class="aw-hm-info">
                      <div class="aw-hm-title-row">
                        <span class="aw-hm-title">${escapeHtml(hm.title)}</span>
                        ${hmScore ? `<span class="aw-hm-score">${escapeHtml(hmScore)}</span>` : ""}
                      </div>
                      ${hmSub ? `<div class="aw-hm-sub">${escapeHtml(hmSub)}</div>` : ""}
                      ${hm.note ? `<div class="aw-hm-note">&ldquo;${escapeHtml(hm.note)}&rdquo;</div>` : ""}
                    </div>
                  </a>
                `;
              }).join("")}
            </div>
          </div>
        `
        : "";

      const vinylColor = resolved.labelColor && /^#[0-9a-f]{3,8}$/i.test(resolved.labelColor)
        ? resolved.labelColor
        : (cat.key === "best_crate_pull" ? "#14b8a6" : "#f59e0b");

      const coverHtml = isSingleCard
        ? `<div class="aw-sleeve-vinyl"><div class="aw-vinyl-peek" style="--vinyl-label:${escapeHtml(vinylColor)};" aria-hidden="true"></div>${renderCover(resolved.coverUrl, `${resolved.artist} — ${resolved.title}`, "is-single")}</div>`
        : renderCover(resolved.coverUrl, `${resolved.artist} — ${resolved.title}`, "is-lg");

      const actionBtnHtml = playUrl
        ? `<button type="button" class="aw-action-btn is-play" data-aw-play-url="${escapeHtml(playUrl)}" data-aw-play-title="${escapeHtml(resolved.trackTitle || resolved.title)}" data-aw-play-artist="${escapeHtml(resolved.artist)}" data-aw-play-album="${escapeHtml(resolved.title)}" data-aw-play-cover="${escapeHtml(normCover(resolved.coverUrl))}"><i class="bx bx-play"></i> Play in WMP</button>`
        : (resolved.spinId != null
            ? `<a href="/sosaspins#spin-row-${encodeURIComponent(resolved.spinId)}" class="aw-action-btn"><i class="bx bx-link-external"></i> View Spin</a>`
            : `<a href="/challenge#${encodeURIComponent(slot.month)}" class="aw-action-btn"><i class="bx bx-disc"></i> Challenge</a>`);

      host.innerHTML = `
        <aside id="${escapeHtml(anchorId)}" class="article-wrapup-award tone-${cat.tone} ${cat.key === "album_of_the_month" ? "is-gold" : ""}">
          <div class="aw-head tone-${cat.tone}">
            <div class="aw-head-left">
              <span class="aw-kicker"><i class="bx ${cat.icon}"></i> ${escapeHtml(cat.label)}</span>
              <span class="aw-meaning">${escapeHtml(cat.meaning)}</span>
            </div>
            ${pill.text ? `<span class="aw-pill ${pill.variant ? `is-${pill.variant}` : ""}">${escapeHtml(pill.text)}</span>` : ""}
          </div>
          <div class="aw-body ${isSingleCard ? "is-single" : ""}">
            ${coverHtml}
            <div class="aw-info">
              <div class="aw-title">${escapeHtml(displayTitle)}</div>
              <div class="aw-artist">${escapeHtml(subParts.join(" · "))}</div>
              ${chips.length ? `<div class="aw-chips">${chips.join("")}</div>` : ""}
              ${favRowHtml}
              ${resolved.note ? `<div class="aw-caption">&ldquo;${escapeHtml(resolved.note)}&rdquo;</div>` : ""}
            </div>
            <div class="aw-right">
              ${ratingNum ? `<div class="aw-stars">${escapeHtml(starsGlyph)} ${escapeHtml(ratingNum)}</div>` : ""}
              ${resolved.logDate ? `<div class="aw-sub">Spun ${escapeHtml(resolved.logDate)}</div>` : ""}
              ${actionBtnHtml}
            </div>
          </div>
          ${hmHtml}
        </aside>
      `;
    });

    container.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-aw-play-url]");
      if (!btn) return;
      const url = btn.getAttribute("data-aw-play-url") || "";
      const title = btn.getAttribute("data-aw-play-title") || "";
      const artist = btn.getAttribute("data-aw-play-artist") || "";
      const album = btn.getAttribute("data-aw-play-album") || "";
      const cover = btn.getAttribute("data-aw-play-cover") || "assets/images/spins/placeholder.png";
      if (!url) return;
      if (window.SosaMiniPlayer && typeof window.SosaMiniPlayer.playTrack === "function") {
        window.SosaMiniPlayer.playTrack(url, title, artist, album, cover);
      } else if (window.SosaMiniPlayer && typeof window.SosaMiniPlayer.play === "function") {
        window.SosaMiniPlayer.play(url, title, artist, album, cover);
      }
    });
  }

  function renderYearEndA2Header(article, year, coverUrls) {
    if (!headerSection || !article) return;
    const yr = Number(year) || new Date().getFullYear();
    const covers = Array.isArray(coverUrls) && coverUrls.length
      ? coverUrls
      : ["assets/images/spins/placeholder.png"];
    const buildLane = (offset) => {
      const seq = Array.from({ length: 12 }, (_, i) => {
        const u = normalizeAssetPath(covers[(i + offset) % covers.length]);
        return `<img src="${escapeHtml(u)}" alt="" loading="eager" decoding="async">`;
      }).join("");
      return `${seq}${seq}`;
    };

    const categories = Array.isArray(article.categories) && article.categories.length
      ? article.categories
      : ["SosaSpins", "Year-End"];
    const categoriesHtml = categories.map((c) => `<span class="category">${escapeHtml(c)}</span>`).join("");
    const dateStr = formatDisplayDate(article.published_at || article.created_at);
    const readTimeHtml = article.read_time
      ? `<span class="read-time"><i class='bx bx-time-five'></i> ${escapeHtml(article.read_time)}</span>`
      : "";
    const titleSubHtml = article.title_subtitle ? sanitizeInlineTitle(article.title_subtitle) : "";

    headerSection.classList.add("is-yearend-a2-header");
    headerSection.innerHTML = `
      <div class="ye-a2-canopy">
        <div class="ye-a2-lanes" aria-hidden="true">
          <div class="ye-a2-lane is-left">${buildLane(0)}</div>
          <div class="ye-a2-lane is-right">${buildLane(4)}</div>
          <div class="ye-a2-lane is-left-slow">${buildLane(8)}</div>
        </div>
        <div class="ye-a2-veil" aria-hidden="true"></div>
        <div class="ye-a2-year-bg" aria-hidden="true">${escapeHtml(yr)}</div>
        <div class="ye-a2-plaque-wrap post-container">
          <a href="/" class="back-home ye-a2-back">Back To Home</a>
          <div class="ye-a2-plaque">
            <div class="ye-a2-kicker"><i class="bx bxs-star" aria-hidden="true"></i> SosaSpins Annual Edition · Jan – Dec ${escapeHtml(yr)}</div>
            <h1 class="ye-a2-title${titleSubHtml ? " has-title-subtitle" : ""}">
              <span class="header-title-main">${sanitizeInlineTitle(article.title)}</span>
              ${titleSubHtml ? `<span class="header-title-sub">${titleSubHtml}</span>` : ""}
            </h1>
            ${article.subtitle ? `<p class="ye-a2-sub">${sanitizeInlineRichText(article.subtitle)}</p>` : ""}
            <div class="article-metadata-row ye-a2-meta">
              ${buildAuthorsMarkup(article.authors)}
              <div class="metadata-divider"></div>
              <div class="metadata-details-column">
                <div class="category-group">${categoriesHtml}</div>
                <div class="ye-a2-meta-line">
                  ${dateStr ? `<span>${escapeHtml(dateStr)}</span>` : ""}
                  ${dateStr && readTimeHtml ? `<span aria-hidden="true">&middot;</span>` : ""}
                  ${readTimeHtml}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function bindYearEndMarginTocScrollspy(tocEl) {
    if (!tocEl || typeof IntersectionObserver !== "function") return;
    const links = Array.from(tocEl.querySelectorAll("[data-ye-toc-target]"));
    if (!links.length) return;

    const setActive = (id) => {
      links.forEach((a) => {
        a.classList.toggle("is-active", a.getAttribute("data-ye-toc-target") === id);
      });
    };

    const targets = links
      .map((a) => document.getElementById(a.getAttribute("data-ye-toc-target")))
      .filter(Boolean);
    if (!targets.length) return;
    setActive(targets[0].id);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((en) => en.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: 0.01 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  async function mountYearEndEmbeds(container, { article = null } = {}) {
    const YearEnd = window.SosaYearEndWrapups;
    if (!container || !YearEnd || !sb) return;

    const rawHtml = container.innerHTML || "";
    const parsed = YearEnd.parseYearEndShortcodes(rawHtml);
    if (!parsed.summaries.length && !parsed.awards.length) return;

    let slotIdx = 0;
    const slotDefs = [];
    const tokenRe = /(?:<p[^>]*>\s*)?(\[\[yearend-(summary|award):(\d{4})(?::([a-z0-9_-]+))?\]\])(?:\s*<\/p>)?/gi;
    const nextHtml = rawHtml.replace(tokenRe, (fullMatch, _rawTok, kindRaw, yearRaw, keyRaw) => {
      const kind = String(kindRaw || "").toLowerCase();
      const year = parseInt(yearRaw, 10);
      const key = keyRaw ? String(keyRaw).trim() : null;
      if (!Number.isFinite(year)) return fullMatch;
      if (kind === "award" && !key) return fullMatch;
      const id = `sosaYearEndEmbed_${slotIdx++}`;
      slotDefs.push({ id, kind, year, key });
      return `<div id="${id}" class="article-ye-embed-slot" data-ye-embed="${kind}"></div>`;
    });

    if (!slotDefs.length) return;
    container.innerHTML = nextHtml;

    const years = Array.from(new Set(slotDefs.map((s) => s.year)));
    const safeQuery = async (promise) => {
      try {
        const res = await promise;
        return res && !res.error && Array.isArray(res.data) ? res.data : [];
      } catch (_) {
        return [];
      }
    };

    const [wrapupRows, spinRows, profileRows, topRows] = await Promise.all([
      safeQuery(
        sb.from("yearly_wrapups")
          .select("year, title, subtitle, status, article_slug, categories, stats_override")
          .in("year", years)
      ),
      safeQuery(
        sb.from("spins")
          .select("id, artist, title, year, type, runtime, rating, rym_rating, relisten, rating_shift, log_date, genres, secondary_genres, review_url, cover_url, fav_tracks, track_ratings")
          .order("id", { ascending: false })
          .limit(1200)
      ),
      safeQuery(sb.from("artist_profiles").select("canonical_artist, aliases, portrait_url")),
      safeQuery(sb.from("top_artists").select("artist, custom_image"))
    ]);

    const wrapupByYear = new Map();
    wrapupRows.forEach((row) => {
      if (!row || !row.year) return;
      wrapupByYear.set(Number(row.year), YearEnd.normalizeWrapupRecord(row, row.year));
    });

    const spinMap = new Map();
    spinRows.forEach((s) => {
      if (!s) return;
      if (s.cover_url) s.cover_url = normalizeAssetPath(s.cover_url);
      if (s.id != null) spinMap.set(String(s.id), s);
      const k = `${normalizeSpinMatchKey(s.artist)}::${normalizeSpinMatchKey(s.title)}`;
      if (k && !spinMap.has(k)) spinMap.set(k, s);
    });

    const statsCache = new Map();
    const artistMapCache = new Map();
    const getStats = (yr) => {
      if (!statsCache.has(yr)) {
        statsCache.set(yr, YearEnd.computeYearlyStats(spinRows, yr));
      }
      return statsCache.get(yr);
    };
    const getArtistMap = (yr) => {
      if (!artistMapCache.has(yr)) {
        const list = YearEnd.computeArtistSummaries(spinRows, yr, profileRows, topRows);
        const map = new Map();
        list.forEach((a) => { if (a && a.key) map.set(a.key, a); });
        artistMapCache.set(yr, map);
      }
      return artistMapCache.get(yr);
    };

    let primaryWrapup = null;
    slotDefs.forEach((slot) => {
      const host = container.querySelector(`#${slot.id}`);
      if (!host) return;
      const rec = wrapupByYear.get(slot.year);
      if (!rec) {
        host.innerHTML = `<div class="aw-missing">Year-End Wrap-Up data for ${escapeHtml(slot.year)} is not published yet.</div>`;
        return;
      }
      if (!primaryWrapup) primaryWrapup = rec;

      if (slot.kind === "summary") {
        host.innerHTML = YearEnd.renderSummaryBannerHtml(rec, getStats(slot.year), { esc: escapeHtml });
        return;
      }

      const cat = (rec.categories || []).find((c) => c.key === slot.key);
      if (!cat || cat.enabled === false) {
        host.innerHTML = "";
        return;
      }

      host.innerHTML = YearEnd.renderY1AwardCardHtml(cat, {
        year: slot.year,
        spinMap,
        artistMap: getArtistMap(slot.year),
        esc: escapeHtml,
        normAsset: normalizeAssetPath
      });
    });

    // Upgrade article header to A2 Soft-Fade infinite-scrolling cover wall when no custom hero image is set
    if (article && article.post_type !== "sosa-study" && !article.hero_image_url) {
      const heroYear = primaryWrapup ? primaryWrapup.year : years[0];
      const yearSpins = YearEnd.filterSpinsForYear(spinRows, heroYear);
      const coverSource = yearSpins.filter((s) => s && s.cover_url);
      const pool = coverSource.length >= 6 ? coverSource : spinRows.filter((s) => s && s.cover_url);
      const uniqueCovers = [];
      const seenCovers = new Set();
      for (const s of pool) {
        const u = normalizeAssetPath(s.cover_url);
        if (!u || seenCovers.has(u)) continue;
        seenCovers.add(u);
        uniqueCovers.push(u);
        if (uniqueCovers.length >= 16) break;
      }
      renderYearEndA2Header(article, heroYear, uniqueCovers);
    }

    // Mount TOC-2 sticky right-margin rail on desktop
    const prevToc = document.getElementById("yeMarginToc");
    if (prevToc) prevToc.remove();
    if (primaryWrapup && typeof YearEnd.renderMarginTocHtml === "function") {
      const tocHtml = YearEnd.renderMarginTocHtml(primaryWrapup, { esc: escapeHtml });
      if (tocHtml) {
        document.body.insertAdjacentHTML("beforeend", tocHtml);
        bindYearEndMarginTocScrollspy(document.getElementById("yeMarginToc"));
      }
    }

    if (container.dataset.yearEndBound === "1") return;
    container.dataset.yearEndBound = "1";

    container.addEventListener("click", (e) => {
      const playBtn = e.target.closest("[data-ye-play-url]");
      if (playBtn) {
        const url = (playBtn.getAttribute("data-ye-play-url") || "").trim();
        if (!url) return;
        e.preventDefault();
        e.stopPropagation();
        playUrlInMiniPlayer(
          url,
          playBtn.getAttribute("data-ye-play-track") || "Track",
          playBtn.getAttribute("data-ye-play-artist") || "",
          playBtn.getAttribute("data-ye-play-album") || "",
          playBtn.getAttribute("data-ye-play-cover") || "assets/images/spins/placeholder.png"
        );
        return;
      }

      const inlineVidTrigger = e.target.closest("[data-ye-mv-inline]");
      if (inlineVidTrigger) {
        const embedUrl = (inlineVidTrigger.getAttribute("data-ye-mv-inline") || "").trim();
        if (/^https:\/\/www\.youtube-nocookie\.com\/embed\/[a-zA-Z0-9_-]{11}/i.test(embedUrl)) {
          const stage = inlineVidTrigger.closest(".ye-mv-stage, .ye-mv-runner-stage") || inlineVidTrigger;
          if (stage && !stage.classList.contains("is-playing-inline")) {
            e.preventDefault();
            const vidTitle = inlineVidTrigger.getAttribute("data-ye-mv-title") || "Music Video";
            stage.classList.add("is-playing-inline");
            stage.innerHTML = `<iframe class="ye-mv-iframe" src="${escapeHtml(embedUrl)}" title="${escapeHtml(vidTitle)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
            return;
          }
        }
      }

      const spinTrigger = e.target.closest("[data-ye-spin-id], [data-ye-spin-artist]");
      if (spinTrigger) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const spinId = (spinTrigger.getAttribute("data-ye-spin-id") || "").trim();
        const artistQ = (spinTrigger.getAttribute("data-ye-spin-artist") || "").trim();
        const albumQ = (spinTrigger.getAttribute("data-ye-spin-album") || "").trim();
        const noteQ = (spinTrigger.getAttribute("data-ye-spin-note") || "").trim();
        if (!spinId && !albumQ) return;
        e.preventDefault();
        openReferencedSpinModal({ spinId, artistQ, albumQ, noteQ });
      }
    });
  }

  function normalizeSpinMatchKey(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function stripBracketArtistTags(raw) {
    return String(raw || "")
      .trim()
      .replace(/^["“]|["”]$/g, "")
      .replace(/\[([^\[\]]{1,80})\]/g, (f, i) => (/^\d+(?::\d{2})?$/.test(i.trim()) ? f : i.trim()));
  }

  function isPlayableSongHref(rawHref) {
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

  async function playUrlInMiniPlayer(url, track, artist, album, coverUrl) {
    if (!url) return;
    if (
      typeof window.playAudioTrack !== "function" &&
      typeof window.SosaMiniPlayer === "undefined" &&
      window.SosaShared &&
      typeof window.SosaShared.loadScriptOnce === "function"
    ) {
      try {
        await Promise.all([
          window.SosaShared.loadStylesheetOnce("assets/css/miniplayer.css?v=20261129d"),
          window.SosaShared.loadScriptOnce("assets/js/miniplayer.js?v=20261208a")
        ]);
      } catch (err) {
        console.warn("Could not lazy-load miniplayer:", err);
      }
    }
    if (window.SosaMiniPlayer && typeof window.SosaMiniPlayer.play === "function") {
      window.SosaMiniPlayer.play(url, track, artist, album, coverUrl);
    } else if (typeof window.playAudioTrack === "function") {
      window.playAudioTrack(url, track, artist, album, coverUrl);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  function buildSpinModalStarsHtml(val) {
    const rounded = Math.round(Number(val) * 2) / 2;
    let out = "";
    for (let i = 1; i <= 5; i++) {
      if (rounded >= i) out += `<i class="bx bxs-star" aria-hidden="true"></i>`;
      else if (rounded >= i - 0.5) out += `<i class="bx bxs-star-half" aria-hidden="true"></i>`;
      else out += `<i class="bx bx-star" aria-hidden="true"></i>`;
    }
    return `<span class="study-spin-modal-stars" aria-hidden="true">${out}</span>`;
  }

  const referencedSpinCache = new Map();
  let activeSpinModalBackdrop = null;
  let activeSpinModalEscHandler = null;

  function closeReferencedSpinModal() {
    if (activeSpinModalEscHandler) {
      document.removeEventListener("keydown", activeSpinModalEscHandler);
      activeSpinModalEscHandler = null;
    }
    if (activeSpinModalBackdrop) {
      activeSpinModalBackdrop.remove();
      activeSpinModalBackdrop = null;
    }
    document.body.style.overflow = "";
  }

  async function fetchReferencedSpin({ spinId, artistQ, albumQ }) {
    const cacheKey = spinId
      ? `id:${spinId}`
      : `${normalizeSpinMatchKey(artistQ)}::${normalizeSpinMatchKey(albumQ)}`;
    if (referencedSpinCache.has(cacheKey)) {
      return referencedSpinCache.get(cacheKey);
    }
    if (!sb) return null;

    const SPIN_MODAL_COLS =
      "id, artist, title, year, type, runtime, rating, rating_shift, relisten, log_date, genres, secondary_genres, memo, fav_tracks, track_ratings, review_url, cover_url";

    let resolved = null;
    try {
      if (spinId && /^\d+$/.test(String(spinId).trim())) {
        const { data } = await sb
          .from("spins")
          .select(SPIN_MODAL_COLS)
          .eq("id", parseInt(spinId, 10))
          .maybeSingle();
        if (data) resolved = data;
      }

      if (!resolved && albumQ) {
        const cleanTitle = String(albumQ).replace(/[%_\\,()]/g, "").trim();
        if (cleanTitle) {
          const { data } = await sb
            .from("spins")
            .select(SPIN_MODAL_COLS)
            .ilike("title", `%${cleanTitle}%`)
            .order("id", { ascending: false })
            .limit(30);
          if (Array.isArray(data) && data.length) {
            const nArtist = normalizeSpinMatchKey(artistQ);
            const nAlbum = normalizeSpinMatchKey(albumQ);
            resolved =
              data.find((s) => normalizeSpinMatchKey(s.artist) === nArtist && normalizeSpinMatchKey(s.title) === nAlbum) ||
              data.find((s) => normalizeSpinMatchKey(s.title) === nAlbum && (!nArtist || normalizeSpinMatchKey(s.artist).includes(nArtist) || nArtist.includes(normalizeSpinMatchKey(s.artist)))) ||
              data.find((s) => normalizeSpinMatchKey(s.title).includes(nAlbum) && (!nArtist || normalizeSpinMatchKey(s.artist).includes(nArtist))) ||
              data[0];
          }
        }
      }
    } catch (err) {
      console.warn("Could not fetch referenced spin dossier:", err);
    }

    referencedSpinCache.set(cacheKey, resolved);
    return resolved;
  }

  function extractSpinModalFavTracks(spin) {
    const out = [];
    const seen = new Set();
    const push = (title, url) => {
      const cleanTitle = stripBracketArtistTags(title);
      if (!cleanTitle || cleanTitle.startsWith("http")) return;
      const key = cleanTitle.toLowerCase();
      if (seen.has(key)) {
        const prev = out.find((t) => t.title.toLowerCase() === key);
        if (prev && !prev.url && url) prev.url = url;
        return;
      }
      seen.add(key);
      out.push({ title: cleanTitle, url: url && /^https?:\/\//i.test(url) ? url : "" });
    };

    const rawFavs = Array.isArray(spin.fav_tracks)
      ? spin.fav_tracks
      : (typeof spin.fav_tracks === "string" && spin.fav_tracks.trim() ? spin.fav_tracks.split(/\s*;\s*/) : []);
    rawFavs.forEach((raw) => {
      const parts = String(raw || "").split("|");
      push(parts[0] || "", (parts[1] || "").trim());
    });

    if (Array.isArray(spin.track_ratings)) {
      spin.track_ratings.forEach((tr) => {
        if (!tr || !tr.title || !tr.url) return;
        const clean = stripBracketArtistTags(tr.title);
        const match = out.find((t) => t.title.toLowerCase() === clean.toLowerCase());
        if (match && !match.url) match.url = String(tr.url).trim();
      });
    }
    return out;
  }

  async function openReferencedSpinModal({ spinId = "", artistQ = "", albumQ = "", noteQ = "" } = {}) {
    closeReferencedSpinModal();

    const backdrop = document.createElement("div");
    backdrop.id = "studySpinModalBackdrop";
    backdrop.className = "study-spin-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", `SosaSpins Dossier — ${albumQ || artistQ || "Referenced Spin"}`);

    backdrop.innerHTML = `
      <div class="study-spin-modal">
        <div class="study-spin-modal-bar">
          <span class="study-spin-modal-bar-title">
            <i class="bx bx-disc" aria-hidden="true"></i>
            <span>SosaSpins Dossier — ${escapeHtml(albumQ || artistQ || "Spin")}</span>
          </span>
          <button type="button" class="study-spin-modal-close" aria-label="Close">×</button>
        </div>
        <div class="study-spin-modal-body" id="studySpinModalBody">
          <div class="study-spin-modal-loading">
            <span class="study-spin-modal-spinner" aria-hidden="true"></span>
            <span>Loading spin from SosaSpins Archive...</span>
          </div>
        </div>
        <div class="study-spin-modal-foot" id="studySpinModalFoot">
          <button type="button" class="study-spin-btn-sec js-spin-modal-close">Close</button>
          <a href="/sosaspins?search=${encodeURIComponent(`${artistQ} ${albumQ}`.trim())}" class="study-spin-btn-prim">Open in SosaSpins ↗</a>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    activeSpinModalBackdrop = backdrop;

    const closeBtn = backdrop.querySelector(".study-spin-modal-close");
    if (closeBtn) closeBtn.addEventListener("click", closeReferencedSpinModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest(".js-spin-modal-close")) {
        closeReferencedSpinModal();
      }
    });
    activeSpinModalEscHandler = (e) => {
      if (e.key === "Escape") closeReferencedSpinModal();
    };
    document.addEventListener("keydown", activeSpinModalEscHandler);

    const spin = await fetchReferencedSpin({ spinId, artistQ, albumQ });
    if (activeSpinModalBackdrop !== backdrop) return;

    const bodyEl = backdrop.querySelector("#studySpinModalBody");
    const footEl = backdrop.querySelector("#studySpinModalFoot");
    if (!bodyEl) return;

    if (!spin) {
      bodyEl.innerHTML = `
        <div class="study-spin-modal-empty">
          <strong>${escapeHtml(albumQ || "Referenced Spin")}</strong>
          ${artistQ ? `<div class="study-spin-modal-sub">${escapeHtml(artistQ)}</div>` : ""}
          ${noteQ ? `<div class="study-spin-modal-ctx"><span class="study-spin-modal-ctx-kicker">Referenced in this piece</span>&ldquo;${escapeHtml(noteQ)}&rdquo;</div>` : ""}
          <p style="margin-top:8px;">Could not find a matching entry in the SosaSpins archive yet.</p>
        </div>
      `;
      return;
    }

    const cover = spin.cover_url ? normalizeAssetPath(spin.cover_url) : "assets/images/spins/placeholder.png";
    const metaParts = [spin.artist, spin.year, spin.type, spin.runtime].filter(Boolean);
    const loggedLabel = spin.log_date ? ` · Logged ${spin.log_date}` : "";
    const ratingVal = spin.rating !== null && spin.rating !== undefined && !isNaN(Number(spin.rating))
      ? Number(spin.rating)
      : null;
    const shiftStr = String(spin.rating_shift || "").trim();
    const primaryGenres = Array.isArray(spin.genres)
      ? spin.genres
      : (typeof spin.genres === "string" ? spin.genres.split(/[,;]+/).map((g) => g.trim()).filter(Boolean) : []);
    const secondaryGenres = Array.isArray(spin.secondary_genres)
      ? spin.secondary_genres
      : (typeof spin.secondary_genres === "string" ? spin.secondary_genres.split(/[,;]+/).map((g) => g.trim()).filter(Boolean) : []);

    const rawMemo = String(spin.memo || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const memoExcerpt = rawMemo.length > 320 ? `${rawMemo.slice(0, 317).trim()}…` : rawMemo;
    const favTracks = extractSpinModalFavTracks(spin);

    const relistenText = spin.relisten
      ? (shiftStr ? `↺ ${shiftStr}` : "↺ Relisten")
      : (shiftStr ? `↺ ${shiftStr}` : "");

    bodyEl.innerHTML = `
      <div class="study-spin-modal-top">
        <img src="${escapeHtml(cover)}" alt="${escapeHtml(spin.artist)} — ${escapeHtml(spin.title)}" class="study-spin-modal-cover">
        <div class="study-spin-modal-info">
          <div class="study-spin-modal-eyebrow">SosaSpins Archive${escapeHtml(loggedLabel)}</div>
          <div class="study-spin-modal-title">${escapeHtml(spin.title)}</div>
          <div class="study-spin-modal-sub">${escapeHtml(metaParts.join(" · "))}</div>
          ${ratingVal !== null || relistenText ? `
            <div class="study-spin-modal-rating-row">
              ${ratingVal !== null ? `${buildSpinModalStarsHtml(ratingVal)}<span class="study-spin-modal-score">${ratingVal.toFixed(1)} / 5</span>` : ""}
              ${relistenText ? `<span class="study-spin-modal-relisten">${escapeHtml(relistenText)}</span>` : ""}
            </div>
          ` : ""}
          ${primaryGenres.length || secondaryGenres.length ? `
            <div class="study-spin-modal-genres">
              ${primaryGenres.slice(0, 3).map((g) => `<span class="study-spin-modal-g-pri">${escapeHtml(g)}</span>`).join("")}
              ${secondaryGenres.slice(0, 2).map((g) => `<span class="study-spin-modal-g-sec">${escapeHtml(g)}</span>`).join("")}
            </div>
          ` : ""}
        </div>
      </div>

      ${noteQ ? `
        <div class="study-spin-modal-ctx">
          <span class="study-spin-modal-ctx-kicker">Referenced in this piece</span>
          &ldquo;${escapeHtml(noteQ)}&rdquo;
        </div>
      ` : ""}

      ${memoExcerpt ? `
        <div class="study-spin-modal-memo">&ldquo;${escapeHtml(memoExcerpt)}&rdquo;</div>
      ` : ""}

      ${favTracks.length ? `
        <div class="study-spin-modal-favs">
          <span class="study-spin-modal-favs-lbl">Fav Tracks:</span>
          ${favTracks.map((ft) =>
            ft.url
              ? `<button type="button" class="study-spin-modal-fav-pill"
                  data-play-url="${escapeHtml(ft.url)}"
                  data-play-track="${escapeHtml(ft.title)}"
                  data-play-artist="${escapeHtml(spin.artist)}"
                  data-play-album="${escapeHtml(spin.title)}"
                  data-play-cover="${escapeHtml(cover)}"
                  title="Play ${escapeHtml(ft.title)} in Aero Miniplayer">
                  <i class="bx bx-play" aria-hidden="true"></i> ${escapeHtml(ft.title)}
                </button>`
              : `<span class="study-spin-modal-fav-plain">${escapeHtml(ft.title)}</span>`
          ).join("")}
        </div>
      ` : ""}
    `;

    bodyEl.querySelectorAll(".study-spin-modal-fav-pill[data-play-url]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playUrlInMiniPlayer(
          btn.dataset.playUrl,
          btn.dataset.playTrack || "Track",
          btn.dataset.playArtist || spin.artist || "",
          btn.dataset.playAlbum || spin.title || "",
          btn.dataset.playCover || cover
        );
      });
    });

    if (footEl) {
      const reviewHref = spin.review_url && /^(\/|https?:\/\/)/i.test(String(spin.review_url).trim())
        ? String(spin.review_url).trim()
        : "";
      const spinHref = `/sosaspins#spin-row-${encodeURIComponent(spin.id)}`;
      footEl.innerHTML = `
        <button type="button" class="study-spin-btn-sec js-spin-modal-close">Close</button>
        <div class="study-spin-modal-foot-actions">
          ${reviewHref ? `<a href="${escapeHtml(reviewHref)}" class="study-spin-btn-sec">Read Study ↗</a>` : ""}
          <a href="${escapeHtml(spinHref)}" class="study-spin-btn-prim">Open in SosaSpins ↗</a>
        </div>
      `;
    }
  }

  function mountSpinEmbeds(container) {
    if (!container) return;

    // 1. Convert inline [[spin:Artist | Album]] or [[spin:Artist | Album | Note]] shortcodes into L1 triggers
    const re = /\[\[spin:([^\]|]+)\|([^\]|]+)(?:\|([^\]]+))?\]\]/gi;
    if (re.test(container.innerHTML || "")) {
      container.innerHTML = container.innerHTML.replace(re, (_, artistQ, albumQ, noteQ) => {
        const a = String(artistQ || "").trim();
        const b = String(albumQ || "").trim();
        const n = String(noteQ || "").trim();
        const attrs = [
          `href="/sosaspins?search=${encodeURIComponent(`${a} ${b}`.trim())}"`,
          `class="study-inline-spin"`,
          `data-spin-artist="${escapeHtml(a)}"`,
          `data-spin-album="${escapeHtml(b)}"`,
          n ? `data-spin-note="${escapeHtml(n)}"` : ""
        ].filter(Boolean);
        return `<a ${attrs.join(" ")}><span class="study-inline-disc" aria-hidden="true"></span>${escapeHtml(b)}</a>`;
      });
    }

    // 2. Ensure all L1 inline spin links have the disc orb & tooltip
    container.querySelectorAll("a.study-inline-spin").forEach((a) => {
      if (!a.querySelector(".study-inline-disc")) {
        const disc = document.createElement("span");
        disc.className = "study-inline-disc";
        disc.setAttribute("aria-hidden", "true");
        a.insertBefore(disc, a.firstChild);
      }
      if (!a.getAttribute("title")) {
        const alb = a.dataset.spinAlbum || (a.textContent || "").trim();
        a.setAttribute("title", `Open SosaSpins Dossier for "${alb}" (Ctrl+Click to open in SosaSpins)`);
      }
    });

    if (container.dataset.inlineSpinBound === "1") return;
    container.dataset.inlineSpinBound = "1";

    container.addEventListener("click", (e) => {
      const trigger = e.target.closest("a.study-inline-spin");
      if (!trigger) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      openReferencedSpinModal({
        spinId: trigger.dataset.spinId || "",
        artistQ: trigger.dataset.spinArtist || "",
        albumQ: trigger.dataset.spinAlbum || (trigger.textContent || "").trim(),
        noteQ: trigger.dataset.spinNote || ""
      });
    });
  }

  function enhancePlayableSongLinks(container, { isStudy = false, article = null } = {}) {
    if (!container) return;
    const defaultArtist = String(article?.study_artist || "").trim();
    const defaultAlbum = String(article?.study_album || "").trim();
    const defaultCover = article?.hero_image_url ? normalizeAssetPath(article.hero_image_url) : "";

    const links = Array.from(container.querySelectorAll("a[href]"));
    links.forEach((a) => {
      if (a.closest(".study-spin-embed, .article-wrapup-award, .ye-award-card, .ye-award-section, .ye-summary-banner, .ye-summary-s1, .poem-soundtrack-bar, .toc-box, .study-artist-modal")) {
        return;
      }
      if (a.getAttribute("data-external") === "true") return;

      const href = (a.getAttribute("href") || "").trim();
      const explicitUrl = (a.getAttribute("data-play-url") || "").trim();
      const isExplicit = a.classList.contains("study-inline-song") || (a.classList.contains("song-embed-link") && !!explicitUrl);
      const autoPlayable = isStudy && isPlayableSongHref(href);

      if (!isExplicit && !autoPlayable) return;

      const playUrl = explicitUrl || href;
      if (!/^https?:\/\//i.test(playUrl)) return;

      const labelText = (a.textContent || "").trim().replace(/^["“]|["”]$/g, "");
      a.classList.add("study-inline-song", "song-embed-link");
      if (!a.dataset.playUrl) a.dataset.playUrl = playUrl;
      if (!a.dataset.playTrack) a.dataset.playTrack = labelText || "Track";
      if (!a.dataset.playArtist && defaultArtist) a.dataset.playArtist = defaultArtist;
      if (!a.dataset.playAlbum && defaultAlbum) a.dataset.playAlbum = defaultAlbum;
      if (!a.dataset.playCover && defaultCover) a.dataset.playCover = defaultCover;

      if (!a.querySelector(".study-inline-orb")) {
        const orb = document.createElement("span");
        orb.className = "study-inline-orb";
        orb.setAttribute("aria-hidden", "true");
        a.insertBefore(orb, a.firstChild);
      }

      if (!a.getAttribute("title")) {
        a.setAttribute("title", `Play "${a.dataset.playTrack}" in Aero Miniplayer (Ctrl+Click to open link)`);
      }
    });

    if (container.dataset.inlineSongBound === "1") return;
    container.dataset.inlineSongBound = "1";

    container.addEventListener("click", (e) => {
      const trigger = e.target.closest("a.study-inline-song[data-play-url], button.study-spin-play-btn[data-play-url]");
      if (!trigger) return;

      // Preserve standard modifier-key / middle-click behavior on <a> links
      if (trigger.tagName === "A" && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) {
        return;
      }

      const url = (trigger.dataset.playUrl || trigger.getAttribute("href") || "").trim();
      if (!url) return;
      e.preventDefault();

      const liveCoverFallback = document.getElementById("albumCover")?.getAttribute("src") || "";
      const track = trigger.dataset.playTrack || (trigger.textContent || "").trim() || "Track";
      const artist = trigger.dataset.playArtist || defaultArtist || "";
      const album = trigger.dataset.playAlbum || defaultAlbum || "";
      const cover = trigger.dataset.playCover || defaultCover || liveCoverFallback || "";

      container.querySelectorAll(".study-inline-song.is-playing").forEach((el) => el.classList.remove("is-playing"));
      if (trigger.classList.contains("study-inline-song")) {
        trigger.classList.add("is-playing");
      }

      playUrlInMiniPlayer(url, track, artist, album, cover);
    });
  }

  // --- MAIN EXECUTION ---
  if (!sb) {
    showErrorWindow({
      title: "Connection Error — SosaSpeaks",
      heading: "Database Unavailable",
      message: "Could not initialize Supabase client. Please verify your network connection and refresh."
    });
    return;
  }

  let isAdmin = false;
  try {
    const { data: { session } } = await sb.auth.getSession();
    isAdmin =
      typeof window.sosaIsFullAdminSession === "function"
        ? window.sosaIsFullAdminSession(session)
        : !!session;
  } catch (e) {
    isAdmin = false;
  }

  const params = new URLSearchParams(window.location.search);
  const slug = (params.get("slug") || "").trim();

  if (!slug) {
    showErrorWindow({
      title: "Error 404 — Missing Essay Identifier",
      heading: "No Article Selected",
      message: "No essay slug was specified in the URL (expected ?slug=...). Return to the archive or open the Studio to browse drafts.",
      isAdmin
    });
    return;
  }

  async function renderLoadedArticle(article, { unlockedViaPasscode = false } = {}) {
    const plainTitle = stripHtml(article.title);
    if (article.post_type === "sosa-study" && article.study_artist) {
      document.title = `A Sosa Study: ${article.study_artist} - ${article.study_album || plainTitle}${article.study_year ? ` (${article.study_year})` : ""}`;
    } else {
      document.title = `${plainTitle} — SosaSpeaks`;
    }

    const seo = window.SosaSEO;
    const rawDesc = article.subtitle || article.excerpt || "";
    const descCandidate = seo
      ? seo.truncateDescription(rawDesc, 160)
      : stripHtml(rawDesc).trim().slice(0, 160);
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && descCandidate) {
      metaDesc.setAttribute("content", descCandidate);
    }

    const isPrivateOrDraft = !!article.unlisted || article.published === false || !!unlockedViaPasscode;
    if (isPrivateOrDraft) {
      setCanonicalUrl(null);
      setRobotsMeta("noindex, nofollow");
      clearArticleStructuredData();
    } else if (article.slug) {
      const canonicalHref = seo
        ? seo.canonicalUrl(`/article?slug=${encodeURIComponent(article.slug)}`)
        : `https://sosaspeaks.org/article?slug=${encodeURIComponent(article.slug)}`;
      setCanonicalUrl(canonicalHref);
      setRobotsMeta(null);
      if (seo) {
        const heroImg = article.hero_image_url ? normalizeAssetPath(article.hero_image_url) : "";
        seo.applySocialMeta(document, {
          type: "article",
          title: document.title,
          description: descCandidate || "Long-form essays and music studies published on SosaSpeaks.",
          url: canonicalHref,
          image: heroImg
        });
        const postLd = seo.blogPostingJsonLd(
          Object.assign({}, article, { hero_image_url: heroImg }),
          canonicalHref
        );
        const crumbLd = seo.breadcrumbListJsonLd([
          { name: "Home", url: "/" },
          { name: plainTitle || "Essay", url: canonicalHref }
        ]);
        seo.setJsonLdScript(document, "sosaArticleJsonLd", {
          "@context": "https://schema.org",
          "@graph": [
            Object.assign({}, postLd, { "@context": undefined }),
            Object.assign({}, crumbLd, { "@context": undefined })
          ]
        });
      }
    }

    // Show admin or unlisted preview banner
    if ((isAdmin || unlockedViaPasscode) && adminBar && draftBanner) {
      adminBar.style.display = "block";
      if (article.unlisted) {
        draftBanner.classList.add("is-draft");
        if (draftBannerText) {
          draftBannerText.textContent = isAdmin
            ? "UNLISTED PASSWORD-LOCKED DRAFT — Admin Preview"
            : "UNLISTED PREVIEW — Unlocked with private passcode";
        }
      } else if (!article.published) {
        draftBanner.classList.add("is-draft");
        if (draftBannerText) {
          draftBannerText.textContent = "UNPUBLISHED DRAFT PREVIEW — Only visible to your authenticated admin session";
        }
      } else {
        draftBanner.classList.remove("is-draft");
        if (draftBannerText) {
          draftBannerText.textContent = "Admin Session Active — Viewing Published Essay";
        }
      }

      if (editInStudioLink) {
        if (isAdmin) {
          editInStudioLink.style.display = "inline-flex";
          editInStudioLink.href = `/studio?slug=${encodeURIComponent(article.slug)}`;
        } else {
          editInStudioLink.style.display = "none";
        }
      }
    }

    const isStudy = article.post_type === "sosa-study";
    const isPoetry = article.post_type === "poetry";
    const hasCompanionAudio = !!(article.companion_song && article.companion_song.audio_url);
    const hasWrapupEmbeds = /\[\[wrapup-(?:summary|award):/i.test(article.body_html || "");
    const hasYearEndEmbeds = /\[\[yearend-(?:summary|award):/i.test(article.body_html || "");
    const hasSpinEmbeds = /\[\[spin:|study-inline-spin/i.test(article.body_html || "");
    const needsMiniPlayer =
      isStudy ||
      hasCompanionAudio ||
      hasWrapupEmbeds ||
      hasYearEndEmbeds ||
      hasSpinEmbeds ||
      /video-embed|song-embed-link|study-inline-song|playAudioTrack|<video\b|<audio\b|youtube\.com\/watch|youtu\.be\/|music\.youtube\.com\/watch|soundcloud\.com\/[^"'\s]+\/[^"'\s]+|bandcamp\.com\/track\//i.test(article.body_html || "");

    if (needsMiniPlayer && window.SosaShared && typeof window.SosaShared.loadScriptOnce === "function") {
      try {
        await Promise.all([
          window.SosaShared.loadStylesheetOnce("assets/css/miniplayer.css?v=20261129d"),
          window.SosaShared.loadScriptOnce("assets/js/miniplayer.js?v=20261208a")
        ]);
        window.SosaShared.loadScriptOnce("assets/js/miniplayer-drag.js?v=20261123a").catch(() => {});
      } catch (mpErr) {
        console.warn("Could not lazy-load miniplayer bundle:", mpErr);
      }
    }

    if (isStudy) {
      await swapStylesheet("assets/css/review.css?v=20261231k");
      renderSosaStudyHeader(article);
    } else {
      renderStandardHeader(article);
    }

    bodySection.classList.toggle("is-poetry-mode", isPoetry);
    mountPoemPrefaceAndBody(bodySection, article.body_html || "", isPoetry, { doc: document });
    mountCompanionSoundtrackBar(bodySection, article.companion_song);
    if (hasWrapupEmbeds) {
      await mountWrapupEmbeds(bodySection);
    }
    if (hasYearEndEmbeds) {
      await mountYearEndEmbeds(bodySection, { article });
    }
    mountSpinEmbeds(bodySection);
    enhancePlayableSongLinks(bodySection, { isStudy, article });
    enhancePoetryStanzas(bodySection);
    setupPoetryAnnotations(bodySection);
    enhanceAeroArticleMedia(bodySection, { isStudy });

    const resolvedTintStyle = normalizeHeroTintStyle(article.hero_tint_style);
    const resolvedTintSecondary = article.hero_tint_color_secondary ? String(article.hero_tint_color_secondary) : "";
    document.body.dataset.heroTintEnabled = article.hero_tint_enabled ? "1" : "0";
    document.body.dataset.heroTintColor = article.hero_tint_color ? String(article.hero_tint_color) : "";
    document.body.dataset.heroTintSecondary = resolvedTintSecondary;
    document.body.dataset.heroTintStyle = resolvedTintStyle;
    window.__applyHeroColorTint = applyHeroColorTint;
    window.__extractHeroAccentColor = extractHeroAccentColor;

    if (article.hero_tint_enabled) {
      if (article.hero_tint_color) {
        applyHeroColorTint(document, true, article.hero_tint_color, {
          secondaryHex: resolvedTintSecondary || null,
          style: resolvedTintStyle
        });
      } else if (article.hero_image_url) {
        const sampledHex = await extractHeroAccentColor(article.hero_image_url);
        applyHeroColorTint(document, !!sampledHex, sampledHex, {
          secondaryHex: resolvedTintSecondary || null,
          style: resolvedTintStyle
        });
      }
    } else {
      applyHeroColorTint(document, false, null);
    }

    if (statusStage) statusStage.style.display = "none";
    if (articleRoot) articleRoot.style.display = "block";

    // Mount RC-1A Pixel Reactions, AO3 Kudos Signatures & AC-1 Moderated Comments
    mountArticleEngagement(article).catch((engErr) => {
      console.warn("Article engagement could not load:", engErr);
    });

    if (article.post_type === "sosa-study") {
      try {
        await loadScript("assets/js/sosa-study.js?v=20261231a");
      } catch (scriptErr) {
        console.warn("Could not load sosa-study.js:", scriptErr);
      }
    }

    if (window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 80);
      }
    }
  }

  // =========================================================================
  // ARTICLE ENGAGEMENT — RC-1A Pixel Reactions, AO3 Signatures & AC-1 Comments
  // =========================================================================
  function getOrCreateReaderVisitorKey() {
    const STORAGE_KEY = "sosa_reader_visitor_key_v1";
    try {
      let existing = localStorage.getItem(STORAGE_KEY);
      if (existing && existing.length >= 12) return existing;
      const bytes = new Uint8Array(16);
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        window.crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      existing = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(STORAGE_KEY, existing);
      return existing;
    } catch (_) {
      return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  function readReaderLocalJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeReaderLocalJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  async function mountArticleEngagement(article) {
    const host = document.getElementById("articleEngagementSection");
    const Eng = window.SosaArticleEngagement;
    if (!host || !Eng || !sb || !article || !article.slug) return;
    if (article.published === false) {
      host.style.display = "none";
      return;
    }

    const slug = String(article.slug).trim();
    const isStudy = article.post_type === "sosa-study";
    const kickerLabel = isStudy ? "React to this study" : "React to this essay";
    const visitorKey = getOrCreateReaderVisitorKey();
    const RX_MAP_KEY = "sosa_reader_rx_v1";
    const NAME_KEY = "sosa_reader_name_v1";

    let isAdmin = false;
    try {
      const { data: sessData } = await sb.auth.getSession();
      const session = sessData?.session || null;
      isAdmin = typeof window.sosaIsFullAdminSession === "function"
        ? window.sosaIsFullAdminSession(session)
        : Boolean(session?.user);
    } catch (_) {}

    const state = {
      reactions: [],
      comments: [],
      myReactionKey: (readReaderLocalJson(RX_MAP_KEY, {})[slug]?.key) || "",
      mySignedName: (readReaderLocalJson(RX_MAP_KEY, {})[slug]?.signedName) || "",
      signerDismissed: Boolean(readReaderLocalJson(RX_MAP_KEY, {})[slug]?.dismissed),
      showSignerEdit: false,
      activeReplyId: null,
      commentStatusMsg: "",
      commentStatusErr: false,
      reactionErrMsg: "",
      busyReaction: false,
      busyComment: false,
      tablesReady: true
    };

    const persistLocalRx = () => {
      const map = readReaderLocalJson(RX_MAP_KEY, {});
      if (state.myReactionKey) {
        map[slug] = {
          key: state.myReactionKey,
          signedName: state.mySignedName || "",
          dismissed: Boolean(state.signerDismissed)
        };
      } else {
        delete map[slug];
      }
      writeReaderLocalJson(RX_MAP_KEY, map);
    };

    const fetchEngagementData = async () => {
      const [rxRes, cmRes] = await Promise.all([
        sb
          .from("article_reactions")
          .select("id, article_slug, reaction_key, signer_name, created_at, updated_at")
          .eq("article_slug", slug)
          .order("updated_at", { ascending: false })
          .limit(400),
        sb
          .from("article_comments")
          .select("id, article_slug, parent_id, author_name, author_url, comment_text, is_author, status, created_at")
          .eq("article_slug", slug)
          .order("created_at", { ascending: true })
          .limit(200)
      ]);

      const missingTable = (err) =>
        Boolean(err && /article_reactions|article_comments|does not exist|schema cache/i.test(String(err.message || "")));

      if (missingTable(rxRes.error) && missingTable(cmRes.error)) {
        state.tablesReady = false;
        return;
      }

      if (!rxRes.error && Array.isArray(rxRes.data)) {
        state.reactions = rxRes.data;
      }
      if (!cmRes.error && Array.isArray(cmRes.data)) {
        state.comments = cmRes.data;
      }
    };

    const formatCommentBodyHtml = (raw) =>
      escapeHtml(String(raw || "").trim()).replace(/\r?\n/g, "<br>");

    const renderEngagement = () => {
      if (!state.tablesReady) {
        host.style.display = "none";
        return;
      }
      host.style.display = "block";

      const summary = Eng.summarizeReactions(state.reactions);
      const grouped = Eng.groupCommentsWithReplies(state.comments);
      const savedReaderName = (() => {
        try { return localStorage.getItem(NAME_KEY) || ""; } catch (_) { return ""; }
      })();

      const pillsHtml = Eng.ARTICLE_REACTIONS.map((rx) => {
        const count = summary.countsByKey[rx.key] || 0;
        const isActive = state.myReactionKey === rx.key;
        return `
          <button
            type="button"
            class="ae-rx-tag${isActive ? " is-active" : ""}"
            data-ae-rx="${escapeHtml(rx.key)}"
            aria-pressed="${isActive ? "true" : "false"}"
            ${state.busyReaction ? "disabled" : ""}
          >
            ${Eng.renderPixelEmoteSvg(rx.key, 17)}
            <span class="ae-rx-lbl">${escapeHtml(rx.label)}</span>
            ${count > 0 ? `<span class="ae-rx-cnt">${count}</span>` : ""}
          </button>
        `;
      }).join("");

      const showSignerStrip = Boolean(state.myReactionKey) && ((!state.mySignedName && !state.signerDismissed) || state.showSignerEdit);
      const signerStripHtml = showSignerStrip
        ? `
          <form class="ae-sign-strip" id="aeSignReactionForm">
            <span class="ae-sign-prompt">${state.mySignedName ? "Update signature:" : "Reacted as guest — sign your name?"}</span>
            <input
              type="text"
              class="ae-sign-input"
              id="aeSignNameInput"
              maxlength="24"
              value="${escapeHtml(state.mySignedName || savedReaderName)}"
              placeholder="Your name (optional)"
              autocomplete="nickname"
            >
            <button type="submit" class="ae-sign-go">Sign</button>
            <button type="button" class="ae-sign-skip" id="aeSignSkipBtn">${state.mySignedName ? "Cancel" : "Skip"}</button>
          </form>
        `
        : (state.myReactionKey && state.mySignedName
            ? `<div class="ae-signed-note">Signed as <strong>${escapeHtml(state.mySignedName)}</strong> · <button type="button" class="ae-inline-link-btn" id="aeEditSignBtn">Edit</button></div>`
            : "");

      let ledgerHtml = "";
      if (summary.total > 0) {
        const visibleSigners = summary.signers.slice(0, 18);
        const extraSigners = Math.max(0, summary.signers.length - visibleSigners.length);
        const effectiveGuests = summary.guestCount + extraSigners;

        const signerParts = visibleSigners.map((s, idx) => {
          const comma = idx < visibleSigners.length - 1 ? "," : "";
          const adminDel = isAdmin && s.id != null
            ? `<button type="button" class="ae-sig-admin-x" data-ae-clear-sig="${escapeHtml(s.id)}" title="Remove signature (admin)">×</button>`
            : "";
          return `<span class="ae-sig-inline">${Eng.renderPixelEmoteSvg(s.reaction_key, 14)}<span>${escapeHtml(s.name)}${comma}</span>${adminDel}</span>`;
        });

        let tailText = "";
        if (visibleSigners.length > 0 && effectiveGuests > 0) {
          tailText = `<span>and <strong>${effectiveGuests} ${effectiveGuests === 1 ? "guest" : "guests"}</strong></span>`;
        } else if (visibleSigners.length === 0 && effectiveGuests > 0) {
          tailText = `<span><strong>${effectiveGuests} ${effectiveGuests === 1 ? "guest" : "guests"}</strong></span>`;
        }

        ledgerHtml = `
          <div class="ae-ao3-ledger">
            <span class="ae-ao3-prefix">Reactions from</span>
            ${signerParts.join("")}
            ${tailText}
          </div>
        `;
      }

      const commentCountLabel = grouped.totalApproved > 0 ? `Comments (${grouped.totalApproved})` : "Comments";
      const pendingHeaderNote = isAdmin && grouped.totalPending > 0
        ? `<span class="ae-cm-pending-pill">${grouped.totalPending} pending</span>`
        : `<span class="ae-cm-meta-lbl">Moderated</span>`;

      const renderReplyHtml = (rep) => {
        const repDate = Eng.formatEngagementDate(rep.created_at);
        const repUrl = rep.author_url ? Eng.sanitizeAuthorUrl(rep.author_url) : null;
        const repUrlHtml = repUrl
          ? `<a href="${escapeHtml(repUrl)}" class="ae-cm-url" target="_blank" rel="noopener nofollow ugc">↗ ${escapeHtml(Eng.formatDisplayUrl(repUrl))}</a>`
          : "";
        return `
          <div class="ae-cm-reply${rep.status === "pending" ? " is-pending" : ""}" data-cm-id="${escapeHtml(rep.id)}">
            <div class="ae-cm-top">
              <div class="ae-cm-who">
                ${rep.is_author ? `<img src="assets/images/authors/sosaicon2.jpg" alt="Sosa" class="ae-cm-author-av" loading="lazy">` : ""}
                <strong>${escapeHtml(rep.author_name)}</strong>
                ${rep.is_author ? `<span class="ae-author-badge">AUTHOR</span>` : ""}
                ${repUrlHtml}
              </div>
              <div class="ae-cm-top-right">
                <span class="ae-cm-date">${escapeHtml(repDate)}</span>
                ${isAdmin ? `<button type="button" class="ae-cm-mini-act is-del" data-ae-del-cm="${escapeHtml(rep.id)}" title="Delete reply">Delete</button>` : ""}
              </div>
            </div>
            <div class="ae-cm-body">${formatCommentBodyHtml(rep.comment_text)}</div>
          </div>
        `;
      };

      const commentsListHtml = grouped.topLevel.length
        ? grouped.topLevel.map((cm) => {
            const cmDate = Eng.formatEngagementDate(cm.created_at);
            const safeUrl = cm.author_url ? Eng.sanitizeAuthorUrl(cm.author_url) : null;
            const urlHtml = safeUrl
              ? `<a href="${escapeHtml(safeUrl)}" class="ae-cm-url" target="_blank" rel="noopener nofollow ugc">↗ ${escapeHtml(Eng.formatDisplayUrl(safeUrl))}</a>`
              : "";
            const isPending = cm.status === "pending";
            const repliesHtml = (cm.replies || []).map(renderReplyHtml).join("");
            const isReplying = isAdmin && String(state.activeReplyId) === String(cm.id);

            const adminControls = isAdmin
              ? (isPending
                  ? `
                    <div class="ae-cm-pending-bar">
                      <span class="ae-cm-pending-tag">PENDING APPROVAL</span>
                      <div class="ae-cm-admin-btns">
                        <button type="button" class="ae-cm-act is-ok" data-ae-approve-cm="${escapeHtml(cm.id)}">✓ Approve</button>
                        <button type="button" class="ae-cm-act is-reply" data-ae-toggle-reply="${escapeHtml(cm.id)}">Reply</button>
                        <button type="button" class="ae-cm-act is-del" data-ae-del-cm="${escapeHtml(cm.id)}">✕ Delete</button>
                      </div>
                    </div>
                  `
                  : `
                    <div class="ae-cm-inline-admin">
                      <button type="button" class="ae-cm-mini-act" data-ae-toggle-reply="${escapeHtml(cm.id)}">${isReplying ? "Cancel reply" : "Reply as Sosa"}</button>
                      <button type="button" class="ae-cm-mini-act is-del" data-ae-del-cm="${escapeHtml(cm.id)}">Delete</button>
                    </div>
                  `)
              : "";

            const replyFormHtml = isReplying
              ? `
                <form class="ae-admin-reply-form" data-ae-reply-form="${escapeHtml(cm.id)}">
                  <textarea class="ae-cm-textarea is-reply" rows="2" placeholder="Write author reply as Sosa…" required></textarea>
                  <div class="ae-admin-reply-foot">
                    <button type="submit" class="ae-cm-submit is-sm">${isPending ? "Approve & Reply" : "Post Reply"}</button>
                  </div>
                </form>
              `
              : "";

            return `
              <article class="ae-cm-item${isPending ? " is-pending" : ""}" data-cm-id="${escapeHtml(cm.id)}">
                <div class="ae-cm-top">
                  <div class="ae-cm-who">
                    ${cm.is_author ? `<img src="assets/images/authors/sosaicon2.jpg" alt="Sosa" class="ae-cm-author-av" loading="lazy">` : ""}
                    <strong>${escapeHtml(cm.author_name)}</strong>
                    ${cm.is_author ? `<span class="ae-author-badge">AUTHOR</span>` : ""}
                    ${urlHtml}
                  </div>
                  <span class="ae-cm-date">${escapeHtml(cmDate)}</span>
                </div>
                <div class="ae-cm-body">${formatCommentBodyHtml(cm.comment_text)}</div>
                ${adminControls}
                ${replyFormHtml}
                ${repliesHtml}
              </article>
            `;
          }).join("")
        : `<div class="ae-cm-empty">No comments yet — be the first to leave a note.</div>`;

      host.innerHTML = `
        <div class="ae-rx-block">
          <div class="ae-rx-kicker">
            <span>${escapeHtml(kickerLabel)}</span>
            <span class="ae-rx-total">${summary.total} ${summary.total === 1 ? "reaction" : "reactions"}</span>
          </div>
          <div class="ae-rx-row" role="group" aria-label="${escapeHtml(kickerLabel)}">
            ${pillsHtml}
          </div>
          ${state.reactionErrMsg ? `<div class="ae-inline-err">${escapeHtml(state.reactionErrMsg)}</div>` : ""}
          ${signerStripHtml}
          ${ledgerHtml}
        </div>

        <div class="ae-cm-block">
          <div class="ae-cm-head">
            <h4>${escapeHtml(commentCountLabel)}</h4>
            ${pendingHeaderNote}
          </div>

          <form class="ae-cm-form" id="aeCommentForm">
            <div class="ae-cm-inputs">
              <input
                type="text"
                id="aeCommentName"
                class="ae-cm-input"
                maxlength="48"
                value="${escapeHtml(isAdmin ? "Sosa" : savedReaderName)}"
                placeholder="Name"
                autocomplete="nickname"
                required
              >
              <input
                type="text"
                id="aeCommentUrl"
                class="ae-cm-input"
                maxlength="240"
                placeholder="Website (optional, e.g. yoursite.org)"
                autocomplete="url"
              >
            </div>
            <textarea
              id="aeCommentText"
              class="ae-cm-textarea"
              rows="3"
              maxlength="2000"
              placeholder="Write a comment…"
              required
            ></textarea>
            <div class="ae-cm-form-foot">
              <span class="ae-cm-hint">${isAdmin ? "Posting as verified Author (publishes immediately)" : "Shown after quick approval"}</span>
              <button type="submit" class="ae-cm-submit" ${state.busyComment ? "disabled" : ""}>${state.busyComment ? "Posting…" : "Post Comment"}</button>
            </div>
            ${state.commentStatusMsg ? `<div class="ae-cm-status${state.commentStatusErr ? " is-err" : ""}">${escapeHtml(state.commentStatusMsg)}</div>` : ""}
          </form>

          <div class="ae-cm-list">${commentsListHtml}</div>
        </div>
      `;

      // Wire RC-1A reaction button clicks
      host.querySelectorAll("[data-ae-rx]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (state.busyReaction) return;
          const clickedKey = btn.getAttribute("data-ae-rx");
          if (!Eng.isValidReactionKey(clickedKey)) return;
          state.busyReaction = true;
          state.reactionErrMsg = "";
          const togglingOff = state.myReactionKey === clickedKey;
          try {
            if (togglingOff) {
              const { error } = await sb.rpc("remove_article_reaction", {
                p_slug: slug,
                p_visitor_key: visitorKey
              });
              if (error) throw error;
              state.myReactionKey = "";
              state.mySignedName = "";
              state.showSignerEdit = false;
              state.signerDismissed = false;
              persistLocalRx();
            } else {
              const { error } = await sb.rpc("upsert_article_reaction", {
                p_slug: slug,
                p_visitor_key: visitorKey,
                p_reaction_key: clickedKey,
                p_signer_name: state.mySignedName || null
              });
              if (error) throw error;
              state.myReactionKey = clickedKey;
              state.signerDismissed = false;
              persistLocalRx();
            }
            await fetchEngagementData();
          } catch (err) {
            state.reactionErrMsg = err?.message || "Could not save reaction right now.";
          } finally {
            state.busyReaction = false;
            renderEngagement();
          }
        });
      });

      // Wire optional AO3 name signer form
      const signForm = host.querySelector("#aeSignReactionForm");
      if (signForm) {
        signForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const rawName = host.querySelector("#aeSignNameInput")?.value || "";
          const cleanName = Eng.sanitizeSignerName(rawName);
          if (!cleanName) {
            state.reactionErrMsg = "Enter a short name (no links or HTML).";
            renderEngagement();
            return;
          }
          state.busyReaction = true;
          state.reactionErrMsg = "";
          try {
            const { error } = await sb.rpc("upsert_article_reaction", {
              p_slug: slug,
              p_visitor_key: visitorKey,
              p_reaction_key: state.myReactionKey,
              p_signer_name: cleanName
            });
            if (error) throw error;
            state.mySignedName = cleanName;
            state.showSignerEdit = false;
            state.signerDismissed = false;
            try { localStorage.setItem(NAME_KEY, cleanName); } catch (_) {}
            persistLocalRx();
            await fetchEngagementData();
          } catch (err) {
            state.reactionErrMsg = err?.message || "Could not sign name.";
          } finally {
            state.busyReaction = false;
            renderEngagement();
          }
        });
      }

      const skipBtn = host.querySelector("#aeSignSkipBtn");
      if (skipBtn) {
        skipBtn.addEventListener("click", () => {
          state.signerDismissed = true;
          state.showSignerEdit = false;
          persistLocalRx();
          renderEngagement();
        });
      }

      const editSignBtn = host.querySelector("#aeEditSignBtn");
      if (editSignBtn) {
        editSignBtn.addEventListener("click", () => {
          state.showSignerEdit = true;
          renderEngagement();
          const inp = host.querySelector("#aeSignNameInput");
          if (inp) { inp.focus(); inp.select(); }
        });
      }

      // Wire Admin clear signature
      host.querySelectorAll("[data-ae-clear-sig]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const rxId = Number(btn.getAttribute("data-ae-clear-sig"));
          if (!isAdmin || !rxId) return;
          const { error } = await sb
            .from("article_reactions")
            .update({ signer_name: null })
            .eq("id", rxId);
          if (!error) {
            await fetchEngagementData();
            renderEngagement();
          }
        });
      });

      // Wire AC-1 Comment Submission
      const cmForm = host.querySelector("#aeCommentForm");
      if (cmForm) {
        cmForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (state.busyComment) return;
          const nameVal = Eng.sanitizeAuthorName(host.querySelector("#aeCommentName")?.value || "");
          const rawUrlVal = host.querySelector("#aeCommentUrl")?.value || "";
          const urlVal = Eng.sanitizeAuthorUrl(rawUrlVal);
          const textVal = String(host.querySelector("#aeCommentText")?.value || "").trim();

          if (!nameVal || !textVal) {
            state.commentStatusMsg = "Please enter both your name and a comment.";
            state.commentStatusErr = true;
            renderEngagement();
            return;
          }
          if (rawUrlVal.trim() && !urlVal) {
            state.commentStatusMsg = "Website must be a valid http(s) URL (or leave blank).";
            state.commentStatusErr = true;
            renderEngagement();
            return;
          }

          state.busyComment = true;
          state.commentStatusMsg = "";
          state.commentStatusErr = false;
          renderEngagement();

          try {
            const payload = {
              article_slug: slug,
              author_name: nameVal,
              author_url: urlVal,
              comment_text: textVal.slice(0, 2000),
              is_author: isAdmin,
              status: isAdmin ? "approved" : "pending"
            };
            const { error } = await sb.from("article_comments").insert(payload);
            if (error) throw error;
            if (!isAdmin) {
              try { localStorage.setItem(NAME_KEY, nameVal); } catch (_) {}
            }
            state.commentStatusMsg = isAdmin
              ? "Comment posted!"
              : "Thanks! Your comment was submitted and will appear after quick approval.";
            state.commentStatusErr = false;
            await fetchEngagementData();
          } catch (err) {
            state.commentStatusMsg = err?.message || "Could not submit comment right now.";
            state.commentStatusErr = true;
          } finally {
            state.busyComment = false;
            renderEngagement();
          }
        });
      }

      // Wire Admin Approve / Delete / Reply controls
      host.querySelectorAll("[data-ae-approve-cm]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-ae-approve-cm"));
          if (!isAdmin || !id) return;
          const { error } = await sb.from("article_comments").update({ status: "approved" }).eq("id", id);
          if (!error) {
            await fetchEngagementData();
            renderEngagement();
          }
        });
      });

      host.querySelectorAll("[data-ae-del-cm]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.getAttribute("data-ae-del-cm"));
          if (!isAdmin || !id) return;
          const { error } = await sb.from("article_comments").delete().eq("id", id);
          if (!error) {
            await fetchEngagementData();
            renderEngagement();
          }
        });
      });

      host.querySelectorAll("[data-ae-toggle-reply]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-ae-toggle-reply");
          state.activeReplyId = String(state.activeReplyId) === String(id) ? null : id;
          renderEngagement();
        });
      });

      host.querySelectorAll("[data-ae-reply-form]").forEach((form) => {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (!isAdmin) return;
          const parentId = Number(form.getAttribute("data-ae-reply-form"));
          const replyText = String(form.querySelector("textarea")?.value || "").trim();
          if (!parentId || !replyText) return;
          // Ensure parent is approved if replying to a pending comment
          await sb.from("article_comments").update({ status: "approved" }).eq("id", parentId);
          const { error } = await sb.from("article_comments").insert({
            article_slug: slug,
            parent_id: parentId,
            author_name: "Sosa",
            author_url: null,
            comment_text: replyText.slice(0, 2000),
            is_author: true,
            status: "approved"
          });
          if (!error) {
            state.activeReplyId = null;
            await fetchEngagementData();
            renderEngagement();
          }
        });
      });
    };

    await fetchEngagementData();
    renderEngagement();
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

  function enhanceAeroArticleMedia(container, { isStudy = false } = {}) {
    if (!container) return;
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
        const viewport = document.createElement("div");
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
        const bar = document.createElement("div");
        bar.className = "aero-bottom-titlebar";
        bar.innerHTML = `
          <span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-image'></i></span>
          <span class="aero-caption-text">${sanitizeInlineRichText(captionHtml)}</span>
        `;
        wrapper.appendChild(bar);
      }
    });

    if (!isStudy) return;

    container.querySelectorAll("figure.video-embed").forEach((fig) => {
      if (fig.dataset.aeroVideo === "1") return;
      const video = fig.querySelector("video");
      if (!video) return;
      fig.dataset.aeroVideo = "1";

      fig.removeAttribute("style");
      fig.classList.add("aero-media-window", "aero-video-window");
      video.removeAttribute("style");
      video.removeAttribute("controls");
      video.controls = false;
      video.disablePictureInPicture = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("disablepictureinpicture", "");
      video.setAttribute("disableremoteplayback", "");
      video.setAttribute("controlslist", "nodownload noplaybackrate noremoteplayback");
      video.classList.add("aero-video-element");

      const captionEl = fig.querySelector("figcaption");
      const captionText = captionEl ? captionEl.textContent.trim() : "";

      const stage = document.createElement("div");
      stage.className = "aero-video-stage is-paused";

      const hud = document.createElement("div");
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
              <button type="button" class="wmp-vol-btn js-vid-mute" title="Mute / Unmute" aria-label="Mute or Unmute">
                <i class='bx bx-volume-full js-vid-vol-icon'></i>
              </button>
              <input type="range" class="wmp-aero-slider aero-vid-vol-slider js-vid-vol-slider" min="0" max="1" step="0.05" value="1" title="Volume" aria-label="Volume">
            </div>
          </div>
          <div class="aero-video-hud-center">
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-rw" title="Rewind 10s" aria-label="Rewind 10 seconds">
              <i class='bx bx-rewind'></i>
            </button>
            <button type="button" class="aero-vid-orb-btn js-vid-play-btn" title="Play / Pause" aria-label="Play or Pause">
              <img src="assets/icons/aero/play.png" alt="Play" class="js-vid-play-icon">
              <img src="assets/icons/aero/pause.png" alt="Pause" class="js-vid-pause-icon" style="display: none;">
            </button>
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-ff" title="Forward 10s" aria-label="Forward 10 seconds">
              <i class='bx bx-fast-forward'></i>
            </button>
          </div>
          <div class="aero-video-hud-right">
            <button type="button" class="wmp-ctrl-btn aero-vid-ctrl-sm js-vid-loop" title="Loop Video" aria-label="Loop Video">
              <i class='bx bx-repeat'></i>
            </button>
            <button type="button" class="wmp-sub-btn js-vid-fs" title="Fullscreen" aria-label="Fullscreen">
              <i class='bx bx-fullscreen js-vid-fs-icon'></i>
            </button>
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
      const fsIcon = hud.querySelector(".js-vid-fs-icon");

      const fmt = (sec) => {
        if (isNaN(sec) || sec < 0) return "0:00";
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? "0" : ""}${s}`;
      };

      let hudHideTimer = null;
      let isSeeking = false;

      const bumpHud = () => {
        stage.classList.add("is-hud-active");
        clearTimeout(hudHideTimer);
        if (!video.paused) {
          hudHideTimer = setTimeout(() => stage.classList.remove("is-hud-active"), 2200);
        }
      };

      const syncPlayState = () => {
        const playing = !video.paused && !video.ended;
        stage.classList.toggle("is-playing", playing);
        stage.classList.toggle("is-paused", !playing);
        if (playIcon) playIcon.style.display = playing ? "none" : "block";
        if (pauseIcon) pauseIcon.style.display = playing ? "block" : "none";
        if (playing) bumpHud();
        else {
          clearTimeout(hudHideTimer);
          stage.classList.add("is-hud-active");
        }
      };

      const togglePlay = () => {
        if (video.paused) {
          container.querySelectorAll(".aero-video-stage video").forEach((other) => {
            if (other !== video && !other.paused) other.pause();
          });
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      };

      const toggleFullscreen = () => {
        if (document.fullscreenElement === stage) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      };

      hud.addEventListener("click", (e) => e.stopPropagation());
      video.addEventListener("click", togglePlay);
      video.addEventListener("dblclick", toggleFullscreen);
      playBtn.addEventListener("click", togglePlay);
      rwBtn.addEventListener("click", () => {
        video.currentTime = Math.max(0, (video.currentTime || 0) - 10);
        bumpHud();
      });
      ffBtn.addEventListener("click", () => {
        video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 10);
        bumpHud();
      });
      loopBtn.addEventListener("click", () => {
        video.loop = !video.loop;
        loopBtn.classList.toggle("is-active", video.loop);
      });

      const syncVolIcon = () => {
        if (!volIcon) return;
        if (video.muted || video.volume === 0) volIcon.className = "bx bx-volume-mute js-vid-vol-icon";
        else if (video.volume < 0.5) volIcon.className = "bx bx-volume-low js-vid-vol-icon";
        else volIcon.className = "bx bx-volume-full js-vid-vol-icon";
      };

      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        if (volSlider) volSlider.value = video.muted ? 0 : video.volume;
        syncVolIcon();
      });
      volSlider.addEventListener("input", () => {
        video.volume = parseFloat(volSlider.value);
        video.muted = video.volume === 0;
        syncVolIcon();
      });
      fsBtn.addEventListener("click", toggleFullscreen);
      document.addEventListener("fullscreenchange", () => {
        if (fsIcon) {
          fsIcon.className = document.fullscreenElement === stage
            ? "bx bx-exit-fullscreen js-vid-fs-icon"
            : "bx bx-fullscreen js-vid-fs-icon";
        }
      });

      const seekAtClientX = (clientX) => {
        const rect = track.getBoundingClientRect();
        if (!rect.width || !video.duration) return;
        const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        video.currentTime = pct * video.duration;
        fill.style.width = `${pct * 100}%`;
        curEl.textContent = fmt(video.currentTime);
      };

      track.addEventListener("mousedown", (e) => {
        isSeeking = true;
        seekAtClientX(e.clientX);
        const onMove = (ev) => { if (isSeeking) seekAtClientX(ev.clientX); };
        const onUp = () => {
          isSeeking = false;
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
      track.addEventListener("touchstart", (e) => {
        if (!e.touches.length) return;
        isSeeking = true;
        seekAtClientX(e.touches[0].clientX);
      }, { passive: true });
      track.addEventListener("touchmove", (e) => {
        if (isSeeking && e.touches.length) seekAtClientX(e.touches[0].clientX);
      }, { passive: true });
      track.addEventListener("touchend", () => { isSeeking = false; });
      track.addEventListener("keydown", (e) => {
        if (!video.duration) return;
        if (e.key === "ArrowLeft") video.currentTime = Math.max(0, video.currentTime - 5);
        else if (e.key === "ArrowRight") video.currentTime = Math.min(video.duration, video.currentTime + 5);
      });

      stage.addEventListener("mousemove", bumpHud, { passive: true });
      stage.addEventListener("touchstart", bumpHud, { passive: true });

      video.addEventListener("loadedmetadata", () => { if (durEl) durEl.textContent = fmt(video.duration); });
      video.addEventListener("durationchange", () => { if (durEl) durEl.textContent = fmt(video.duration); });
      video.addEventListener("timeupdate", () => {
        if (!isSeeking && video.duration) {
          fill.style.width = `${(video.currentTime / video.duration) * 100}%`;
          if (curEl) curEl.textContent = fmt(video.currentTime);
        }
      });
      video.addEventListener("play", syncPlayState);
      video.addEventListener("pause", syncPlayState);
      video.addEventListener("ended", syncPlayState);

      const sourceEl = video.querySelector("source");
      const rawSrc = video.currentSrc || video.getAttribute("src") || (sourceEl && sourceEl.getAttribute("src")) || "";
      const canDock = !!(rawSrc && (isStudy || typeof window.playAudioTrack === "function"));

      if (captionEl || canDock) {
        fig.classList.add("has-caption");
        const capBar = document.createElement("div");
        capBar.className = "aero-bottom-titlebar aero-video-captionbar";

        const capLeft = document.createElement("div");
        capLeft.className = "aero-video-cap-left";
        if (captionEl) {
          captionEl.removeAttribute("style");
          capLeft.innerHTML = `<span class="aero-caption-icon" aria-hidden="true"><i class='bx bx-film'></i></span>`;
          capLeft.appendChild(captionEl);
        }
        capBar.appendChild(capLeft);

        if (canDock) {
          const dockBtn = document.createElement("button");
          dockBtn.type = "button";
          dockBtn.className = "aero-video-dock-btn";
          dockBtn.title = "Pop out into floating Aero Miniplayer";
          dockBtn.innerHTML = `<i class='bx bx-window-open'></i> Miniplayer`;
          dockBtn.addEventListener("click", () => {
            if (typeof window.playAudioTrack !== "function") return;
            const resumeAt = video.currentTime || 0;
            if (!video.paused) video.pause();
            window.playAudioTrack(rawSrc, captionText || "Embedded Video", "Sosa Study", "");
            const activeMedia = document.getElementById("wmpActiveMedia");
            if (activeMedia && resumeAt > 0) {
              activeMedia.addEventListener("loadedmetadata", () => {
                try { activeMedia.currentTime = resumeAt; } catch (_) {}
              }, { once: true });
            }
          });
          capBar.appendChild(dockBtn);
        }

        fig.appendChild(capBar);
      }
    });
  }

  function showUnlistedPasscodeGate(targetSlug) {
    document.title = "Protected Essay — SosaSpeaks";
    setCanonicalUrl(null);
    setRobotsMeta("noindex, nofollow");
    clearArticleStructuredData();
    if (statusTitleText) statusTitleText.textContent = "Windows Security — Protected Unlisted Draft";
    if (statusTitleIcon) statusTitleIcon.src = "assets/icons/aero/lock_closed.png";
    if (statusHeroIcon) statusHeroIcon.src = "assets/icons/aero/lock_closed.png";
    if (statusHeading) statusHeading.textContent = "Passcode Required";
    if (statusCopy) {
      statusCopy.textContent =
        "This unlisted essay is protected. Enter the passcode shared by the author to unlock and read it.";
    }
    if (statusProgressTrack) statusProgressTrack.style.display = "none";
    if (statusFooter) statusFooter.style.display = "none";
    if (unlistedPasscodeForm) unlistedPasscodeForm.style.display = "flex";
    if (statusStage) statusStage.style.display = "flex";
    if (articleRoot) articleRoot.style.display = "none";

    setTimeout(() => unlistedPasscodeInput && unlistedPasscodeInput.focus(), 50);

    if (unlistedEyeBtn && unlistedPasscodeInput) {
      unlistedEyeBtn.addEventListener("click", () => {
        const hidden = unlistedPasscodeInput.type === "password";
        unlistedPasscodeInput.type = hidden ? "text" : "password";
        if (unlistedEyeIcon) {
          unlistedEyeIcon.className = hidden ? "bx bx-show" : "bx bx-hide";
        }
        unlistedPasscodeInput.focus();
      });
    }

    if (unlistedPasscodeInput && unlistedPasscodeError) {
      unlistedPasscodeInput.addEventListener("input", () => {
        unlistedPasscodeError.style.display = "none";
      });
    }

    if (unlistedPasscodeForm) {
      unlistedPasscodeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const entered = (unlistedPasscodeInput?.value || "").trim();
        if (!entered) return;

        if (unlistedPasscodeError) unlistedPasscodeError.style.display = "none";
        if (unlistedUnlockBtn) unlistedUnlockBtn.disabled = true;

        try {
          const { data: rows, error: rpcErr } = await sb.rpc("unlock_unlisted_article", {
            p_slug: targetSlug,
            p_passcode: entered
          });

          if (rpcErr) throw rpcErr;

          const unlocked = Array.isArray(rows) ? rows[0] : rows;
          if (!unlocked) {
            if (unlistedPasscodeError && unlistedPasscodeErrorText) {
              unlistedPasscodeErrorText.textContent = "Incorrect passcode. Please try again.";
              unlistedPasscodeError.style.display = "flex";
            }
            if (unlistedPasscodeInput) {
              unlistedPasscodeInput.select();
              unlistedPasscodeInput.focus();
            }
            return;
          }

          await renderLoadedArticle(unlocked, { unlockedViaPasscode: true });
        } catch (err) {
          if (unlistedPasscodeError && unlistedPasscodeErrorText) {
            unlistedPasscodeErrorText.textContent = err.message || "Could not verify passcode.";
            unlistedPasscodeError.style.display = "flex";
          }
        } finally {
          if (unlistedUnlockBtn) unlistedUnlockBtn.disabled = false;
        }
      });
    }
  }

  try {
    const { data: article, error } = await sb
      .from("articles")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (article) {
      await renderLoadedArticle(article);
      return;
    }

    // Not directly readable -> check if it's an unlisted password-locked draft
    try {
      const { data: gateRows, error: gateErr } = await sb.rpc("get_article_gate_status", {
        p_slug: slug
      });
      if (!gateErr) {
        const gate = Array.isArray(gateRows) ? gateRows[0] : gateRows;
        if (gate && gate.is_unlisted && gate.has_passcode) {
          showUnlistedPasscodeGate(slug);
          return;
        }
      }
    } catch (gateCheckErr) {
      // Ignore if RPC not yet deployed and fall through to 404
    }

    showErrorWindow({
      title: "Error 404 — Essay Not Found",
      heading: "Article Not Found",
      message: `The requested essay ("${slug}") could not be found, or it is currently an unpublished draft restricted to the author.`,
      isAdmin,
      slug
    });
  } catch (err) {
    console.error("Failed to fetch article:", err);
    showErrorWindow({
      title: "Database Error — SosaSpeaks",
      heading: "Failed to Load Essay",
      message: err.message || "An unexpected error occurred while reading from Supabase.",
      isAdmin,
      slug
    });
  }
})();
