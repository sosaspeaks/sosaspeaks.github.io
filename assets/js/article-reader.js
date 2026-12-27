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

  function applyHeroColorTint(targetDoc, enabled, hexColor) {
    const body = targetDoc?.body;
    if (!body) return;
    const tokens = enabled ? computeHeroTintTokens(hexColor) : null;
    if (!tokens) {
      body.classList.remove("has-hero-tint");
      body.style.removeProperty("--hero-tint-rgb");
      body.style.removeProperty("--hero-tint-hex");
      body.style.removeProperty("--hero-tint-deep");
      body.style.removeProperty("--hero-tint-mid");
      body.style.removeProperty("--hero-tint-bright");
      return;
    }
    body.style.setProperty("--hero-tint-rgb", tokens.ambientRgb);
    body.style.setProperty("--hero-tint-hex", tokens.hex);
    body.style.setProperty("--hero-tint-deep", tokens.deepHex);
    body.style.setProperty("--hero-tint-mid", tokens.midHex);
    body.style.setProperty("--hero-tint-bright", tokens.brightHex);
    body.classList.add("has-hero-tint");
  }

  function extractHeroAccentColor(imgUrl) {
    return new Promise((resolve) => {
      const normalized = normalizeAssetPath(imgUrl);
      if (!normalized) return resolve(null);
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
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
        }
      };
      img.onerror = () => resolve(null);
      img.src = normalized;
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

  function showErrorWindow({ title, heading, message, isAdmin = false, slug = "" }) {
    document.title = `${heading} — SosaSpeaks`;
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

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && article.subtitle) {
      metaDesc.setAttribute("content", article.subtitle);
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
    const needsMiniPlayer =
      isStudy ||
      hasCompanionAudio ||
      /video-embed|song-embed-link|playAudioTrack|<video\b|<audio\b/i.test(article.body_html || "");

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
      await swapStylesheet("assets/css/review.css?v=20261208b");
      renderSosaStudyHeader(article);
    } else {
      renderStandardHeader(article);
    }

    bodySection.classList.toggle("is-poetry-mode", isPoetry);
    mountPoemPrefaceAndBody(bodySection, article.body_html || "", isPoetry, { doc: document });
    mountCompanionSoundtrackBar(bodySection, article.companion_song);
    enhancePoetryStanzas(bodySection);
    setupPoetryAnnotations(bodySection);
    enhanceAeroArticleMedia(bodySection, { isStudy });

    document.body.dataset.heroTintEnabled = article.hero_tint_enabled ? "1" : "0";
    document.body.dataset.heroTintColor = article.hero_tint_color ? String(article.hero_tint_color) : "";
    window.__applyHeroColorTint = applyHeroColorTint;
    window.__extractHeroAccentColor = extractHeroAccentColor;

    if (article.hero_tint_enabled) {
      if (article.hero_tint_color) {
        applyHeroColorTint(document, true, article.hero_tint_color);
      } else if (article.hero_image_url) {
        const sampledHex = await extractHeroAccentColor(article.hero_image_url);
        applyHeroColorTint(document, !!sampledHex, sampledHex);
      }
    } else {
      applyHeroColorTint(document, false, null);
    }

    if (statusStage) statusStage.style.display = "none";
    if (articleRoot) articleRoot.style.display = "block";

    if (article.post_type === "sosa-study") {
      try {
        await loadScript("assets/js/sosa-study.js?v=20261208a");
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
