/**
 * SosaSpeaks — Dynamic Homepage Feed (Phase 5)
 * Queries published, non-unlisted articles from Supabase and hydrates #postGrid,
 * linking cards to article.html?slug=... while keeping static fallback HTML safe offline.
 */
(function initHomeFeed() {
  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const HOME_FEED_CACHE_KEY = "sosa_home_feed_cache_v2";

  const postGrid = document.getElementById("postGrid");
  if (!postGrid) return;

  function readCachedFeed() {
    try {
      const raw = localStorage.getItem(HOME_FEED_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.articles) || parsed.articles.length === 0) return null;
      return {
        articles: parsed.articles,
        studyMeta: Array.isArray(parsed.studyMeta) ? parsed.studyMeta : [],
        yearEndCovers: Array.isArray(parsed.yearEndCovers) ? parsed.yearEndCovers : []
      };
    } catch (_) {
      return null;
    }
  }

  function writeCachedFeed(articles, studyMetaMap, yearEndCoverMap) {
    try {
      const payload = {
        articles,
        studyMeta: Array.from(studyMetaMap.entries()),
        yearEndCovers: yearEndCoverMap ? Array.from(yearEndCoverMap.entries()) : []
      };
      localStorage.setItem(HOME_FEED_CACHE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function waitForInitialCardImages(limit = 3, maxMs = 400) {
    const imgs = Array.from(postGrid.querySelectorAll(".post-box img.post-img")).slice(0, limit);
    if (!imgs.length) return Promise.resolve();
    const waitOne = (img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      if (typeof img.decode === "function") {
        return img.decode().catch(() => {});
      }
      return new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      });
    };
    return Promise.race([
      Promise.all(imgs.map(waitOne)),
      new Promise((resolve) => setTimeout(resolve, maxMs))
    ]);
  }

  const sb =
    window.supabaseClient ||
    (typeof window.createSosaSupabaseClient === "function"
      ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase && window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));

  if (!sb) {
    console.warn("Supabase client unavailable on homepage; keeping static fallback cards.");
    return;
  }

  if (!window.supabaseClient) {
    window.supabaseClient = sb;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripHtml(html) {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    return (doc.body && doc.body.textContent ? doc.body.textContent : "").trim();
  }

  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const LEGACY_STORAGE_PREFIX =
    "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";

  function normalizeLegacyStorageUrl(url) {
    if (!url || typeof url !== "string") return "";
    const raw = url.trim();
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

  function sanitizeUrl(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = normalizeLegacyStorageUrl(url);
    if (/^(https?:\/\/|assets\/|\.\/|\/)/i.test(trimmed)) {
      return escapeHtml(trimmed);
    }
    return "";
  }

  function sanitizeCssUrl(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = normalizeLegacyStorageUrl(url);
    if (!/^(https?:\/\/|assets\/|\.\/|\/)/i.test(trimmed)) return "";
    return trimmed.replace(/['"()\\\r\n]/g, (ch) => encodeURIComponent(ch));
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

      if (tag === "i" || tag === "em" || tag === "b" || tag === "strong") {
        return `<${tag}>${inner}</${tag}>`;
      }
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        if (/^(https?:\/\/|\/|articles\/|article(?:\.html)?\?)/i.test(href.trim())) {
          return `<a href="${escapeHtml(href.trim())}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
        }
      }
      return inner;
    }

    return root ? Array.from(root.childNodes).map(cleanNode).join("") : "";
  }

  function formatDisplayDate(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function formatCompactReadTime(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const m = s.match(/(\d+)/);
    if (m) return `${m[1]}m read`;
    return s;
  }

  function parseGenreList(val) {
    if (Array.isArray(val)) return val.map((g) => String(g || "").trim()).filter(Boolean);
    if (typeof val === "string") return val.split(/[,;]+/).map((g) => g.trim()).filter(Boolean);
    return [];
  }

  function renderStarsWithParen(rating) {
    const num = Number(rating);
    if (!Number.isFinite(num) || num <= 0 || num > 5) return "";
    const rounded = Math.round(num * 2) / 2;
    let stars = "";
    for (let i = 1; i <= 5; i++) {
      if (rounded >= i) {
        stars += "<i class='bx bxs-star'></i>";
      } else if (rounded >= i - 0.5) {
        stars += "<i class='bx bxs-star-half'></i>";
      } else {
        stars += "<i class='bx bx-star'></i>";
      }
    }
    const ratingText = Number.isInteger(rounded) ? `${rounded}.0` : rounded.toFixed(1);
    return `
      <div class="post-rating-row" title="Album Review · ${ratingText} / 5.0">
        <span class="review-rating aero-review-stars" data-review-tooltip="Album Review · ${ratingText} / 5.0">${stars}</span>
        <span class="post-rating-paren">(${ratingText})</span>
      </div>
    `;
  }

  function buildAuthorsMarkup(authors) {
    const siteCfg = window.SOSA_SITE_CONFIG;
    const defaultAvatar = siteCfg?.DEFAULT_AUTHOR_AVATAR || "assets/images/authors/sosaicon2.jpg";
    const list =
      Array.isArray(authors) && authors.length > 0
        ? authors
        : [{ name: "Sosa", avatar_url: defaultAvatar }];

    return list
      .map((author) => {
        const name = author?.name || "Sosa";
        const resolved =
          siteCfg && typeof siteCfg.resolveAuthorAvatar === "function"
            ? siteCfg.resolveAuthorAvatar(name, author?.avatar_url)
            : author?.avatar_url || defaultAvatar;
        const avatar = sanitizeUrl(resolved) || defaultAvatar;
        return `
          <div class="profile">
            <div class="profile-img-frame">
              <img src="${avatar}" alt="${escapeHtml(name)}" class="profile-img" data-author-avatar="${escapeHtml(name)}">
              <div class="aero-glare"></div>
            </div>
            <span class="profile-name">${escapeHtml(name)}</span>
          </div>
        `;
      })
      .join("");
  }

  function normalizeCategoryToken(cat) {
    return String(cat || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function normalizeStudyKey(artist, album) {
    return `${String(artist || "").trim().toLowerCase()}::${String(album || "").trim().toLowerCase()}`;
  }

  function parseStudyTitleMeta(article) {
    let artist = String(article.study_artist || "").trim();
    let album = String(article.study_album || "").trim();
    let year = article.study_year ? String(article.study_year).trim() : "";

    if (!artist || !album) {
      const plain = stripHtml(article.title || "").replace(/^\s*a\s+sosa\s+study\s*:\s*/i, "").trim();
      const yMatch = plain.match(/\((\d{4})\)\s*$/);
      if (!year && yMatch) year = yMatch[1];
      const noYear = plain.replace(/\s*\(\d{4}\)\s*$/, "").trim();
      const splitMatch = noYear.match(/^(.+?)\s+[—–-]\s+(.+)$/);
      if (splitMatch) {
        if (!artist) artist = splitMatch[1].trim();
        if (!album) album = splitMatch[2].trim();
      } else if (!album) {
        album = noYear;
      }
    }
    return { artist, album, year };
  }

  async function resolveStudySpinMetaMap(articles) {
    const metaMap = new Map();
    const studyArticles = (articles || []).filter(
      (a) => a && a.post_type === "sosa-study"
    );
    if (!studyArticles.length) return metaMap;

    const wantedTitles = [...new Set(
      studyArticles
        .map((a) => parseStudyTitleMeta(a).album)
        .filter(Boolean)
    )];
    if (!wantedTitles.length) return metaMap;

    try {
      const [spinsRes, backlogRes] = await Promise.all([
        sb.from("spins").select("artist, title, cover_url, genres, secondary_genres, year").in("title", wantedTitles),
        sb.from("challenge_backlog").select("artist, title, cover_url, genres, secondary_genres, release_year").in("title", wantedTitles)
      ]);
      const addRows = (rows) => {
        (Array.isArray(rows) ? rows : []).forEach((r) => {
          if (!r) return;
          const k = normalizeStudyKey(r.artist, r.title);
          if (k === "::") return;
          const existing = metaMap.get(k) || { cover: "", genres: [], secondaryGenres: [], year: "" };
          const nextCover = existing.cover || (r.cover_url ? normalizeLegacyStorageUrl(r.cover_url) : "");
          const nextGenres = existing.genres.length ? existing.genres : parseGenreList(r.genres);
          const priSet = new Set(nextGenres.map((g) => g.toLowerCase()));
          const nextSec = existing.secondaryGenres.length
            ? existing.secondaryGenres
            : parseGenreList(r.secondary_genres).filter((g) => !priSet.has(g.toLowerCase()));
          const nextYear = existing.year || (r.year || r.release_year ? String(r.year || r.release_year) : "");
          metaMap.set(k, {
            cover: nextCover,
            genres: nextGenres,
            secondaryGenres: nextSec,
            year: nextYear
          });
        });
      };
      addRows(spinsRes?.data);
      addRows(backlogRes?.data);
    } catch (err) {
      console.warn("Could not resolve study spin metadata:", err);
    }
    return metaMap;
  }

  function detectYearEndArticleYear(article) {
    if (!article) return null;
    const slug = String(article.slug || "");
    const title = stripHtml(article.title || "");
    const cats = Array.isArray(article.categories) ? article.categories.map(normalizeCategoryToken) : [];
    const isYE =
      /yearend|year-end/i.test(slug) ||
      /year[- ]end/i.test(title) ||
      cats.some((c) => c === "year-end" || c === "yearend" || c === "year-end-wrap-up");
    if (!isYE) return null;
    const yrMatch = /(20\d{2})/.exec(slug) || /(20\d{2})/.exec(title) || /(20\d{2})/.exec(String(article.published_at || article.created_at || ""));
    return yrMatch ? parseInt(yrMatch[1], 10) : new Date().getFullYear();
  }

  async function resolveYearEndCoversMap(articles) {
    const map = new Map();
    const wantedYears = Array.from(new Set(
      (articles || [])
        .filter((a) => a && !a.hero_image_url)
        .map(detectYearEndArticleYear)
        .filter(Boolean)
    ));
    if (!wantedYears.length) return map;

    try {
      const { data } = await sb
        .from("spins")
        .select("cover_url, year, log_date")
        .not("cover_url", "is", null)
        .order("id", { ascending: false })
        .limit(240);
      const rows = Array.isArray(data) ? data : [];
      wantedYears.forEach((yr) => {
        const yy = String(yr).slice(-2);
        const yearRows = rows.filter((r) => {
          const ld = String(r.log_date || "");
          return ld.includes(String(yr)) || new RegExp(`[/-]${yy}$`).test(ld) || Number(r.year) === yr;
        });
        const source = yearRows.length >= 6 ? yearRows : rows;
        const unique = [];
        const seen = new Set();
        for (const r of source) {
          const u = normalizeLegacyStorageUrl(r.cover_url || "");
          if (!u || seen.has(u)) continue;
          seen.add(u);
          unique.push(u);
          if (unique.length >= 15) break;
        }
        if (unique.length) map.set(String(yr), unique);
      });
    } catch (err) {
      console.warn("Could not resolve Year-End post-box covers:", err);
    }
    return map;
  }

  function renderPostCard(article, studyMetaMap = new Map(), idx = 0, yearEndCoverMap = new Map()) {
    const imgLoading = idx < 3 ? "eager" : "lazy";
    const isStudy = article.post_type === "sosa-study";
    const yearEndYr = !isStudy && !article.hero_image_url ? detectYearEndArticleYear(article) : null;
    const categories = Array.isArray(article.categories) && article.categories.length > 0
      ? article.categories
      : ["Essay"];

    const filterClasses = categories
      .map(normalizeCategoryToken)
      .filter(Boolean)
      .join(" ");

    const studyMeta = isStudy ? parseStudyTitleMeta(article) : null;
    const matchedSpin = studyMeta
      ? studyMetaMap.get(normalizeStudyKey(studyMeta.artist, studyMeta.album))
      : null;

    const rawHero =
      (article.hero_image_url && /^(https?:\/\/|assets\/|\.\/|\/)/i.test(String(article.hero_image_url).trim())
        ? String(article.hero_image_url).trim()
        : "") ||
      (matchedSpin?.cover && /^(https?:\/\/|assets\/|\.\/|\/)/i.test(String(matchedSpin.cover).trim())
        ? String(matchedSpin.cover).trim()
        : "") ||
      "assets/images/homepics/Sosa-Icon-V3.png";
    const heroSrc = sanitizeUrl(rawHero) || "assets/images/homepics/Sosa-Icon-V3.png";

    const floatingCatsHtml = categories
      .slice(0, 3)
      .map((c) => `<span class="post-float-cat">${escapeHtml(c)}</span>`)
      .join("");

    const articleUrl = `/article?slug=${encodeURIComponent(article.slug)}`;
    const plainTitle = stripHtml(article.title || "Untitled Essay");

    const yeCovers = yearEndYr ? (yearEndCoverMap.get(String(yearEndYr)) || []) : [];
    const yeWallImgs = yearEndYr
      ? Array.from({ length: 15 }, (_, i) => {
          const u = yeCovers.length ? yeCovers[i % yeCovers.length] : "assets/images/spins/placeholder.png";
          return `<img src="${sanitizeUrl(u) || "assets/images/spins/placeholder.png"}" alt="" loading="${imgLoading}" decoding="async">`;
        }).join("")
      : "";

    // SS-1 Sosa Study right-panel genres (up to 3 primary + remaining secondary up to 4 total chips)
    let studyPanelGenresHtml = "";
    if (isStudy) {
      const pri = (matchedSpin?.genres || []).slice(0, 3);
      const secSlots = Math.max(0, 4 - pri.length);
      const sec = (matchedSpin?.secondaryGenres || []).slice(0, Math.max(1, secSlots)).slice(0, 4 - pri.length);
      const chips = [
        ...pri.map((g) => `<span class="study-panel-genre is-pri">${escapeHtml(g)}</span>`),
        ...sec.map((g) => `<span class="study-panel-genre is-sec">${escapeHtml(g)}</span>`)
      ];
      studyPanelGenresHtml = chips.length
        ? chips.join("")
        : `<span class="study-panel-genre is-sec">Album Review</span>`;
    }
    const studyPanelYear = studyMeta?.year || matchedSpin?.year || "";

    const mediaBlockHtml = isStudy
      ? `
        <a href="${articleUrl}" class="img-wrapper is-study-cover-wrapper" aria-label="${escapeHtml(studyMeta.album || plainTitle || "Album review")}">
          <div class="study-split-stage">
            <div class="study-split-left">
              <img src="${heroSrc}" alt="${escapeHtml([studyMeta.artist, studyMeta.album].filter(Boolean).join(" — "))}" class="post-img" loading="${imgLoading}" decoding="async">
            </div>
            <div class="study-split-right">
              <img src="${heroSrc}" alt="" class="study-split-bg" loading="${imgLoading}" decoding="async" aria-hidden="true">
              <div class="study-split-content">
                <div class="study-split-top">
                  <span class="study-split-kicker">A Sosa Study</span>
                  ${studyPanelYear ? `<span class="study-split-yr">${escapeHtml(studyPanelYear)}</span>` : ""}
                </div>
                <div class="study-split-genres">${studyPanelGenresHtml}</div>
              </div>
            </div>
          </div>
          <div class="post-media-cats">${floatingCatsHtml}</div>
        </a>
      `
      : yearEndYr
        ? `
          <a href="${articleUrl}" class="img-wrapper is-yearend-cover-wrapper" aria-label="${escapeHtml(plainTitle || `${yearEndYr} Year-End Wrap-Up`)}">
            <div class="ye-postbox-stage">
              <div class="ye-postbox-wall" aria-hidden="true">${yeWallImgs}</div>
              <div class="ye-postbox-veil" aria-hidden="true"></div>
              <div class="ye-postbox-year-bg" aria-hidden="true">${escapeHtml(yearEndYr)}</div>
              <div class="ye-postbox-plaque">
                <div class="ye-postbox-plaque-k">★ Annual Edition</div>
                <div class="ye-postbox-plaque-t">${escapeHtml(yearEndYr)} <em>Wrap-Up</em></div>
              </div>
            </div>
            <div class="post-media-cats">${floatingCatsHtml}</div>
          </a>
        `
        : `
          <a href="${articleUrl}" class="img-wrapper" aria-label="${escapeHtml(plainTitle)}">
            <img src="${heroSrc}" alt="" class="post-img" loading="${imgLoading}" decoding="async">
            <div class="post-media-cats">${floatingCatsHtml}</div>
          </a>
        `;

    let titleHtml = "";
    if (isStudy && (studyMeta.artist || studyMeta.album)) {
      const artistLine = studyMeta.artist
        ? `<span class="study-card-artist">${escapeHtml(studyMeta.artist)}</span>`
        : "";
      const yearInline = studyPanelYear
        ? ` <span class="study-card-year">(${escapeHtml(studyPanelYear)})</span>`
        : "";
      const albumLine = studyMeta.album
        ? `<span class="study-card-album"><i>${escapeHtml(studyMeta.album)}</i>${yearInline}</span>`
        : "";
      titleHtml = `
        <a href="${articleUrl}" class="post-title is-study-title">
          ${artistLine}
          ${albumLine}
        </a>
      `;
    } else {
      const titleSubHtml = article.title_subtitle
        ? sanitizeInlineRichText(article.title_subtitle)
        : "";
      if (titleSubHtml) {
        titleHtml = `
          <a href="${articleUrl}" class="post-title has-title-subtitle">
            <span class="post-title-main">${sanitizeInlineRichText(article.title || "Untitled Essay")}</span>
            <span class="post-title-sub">${titleSubHtml}</span>
          </a>
        `;
      } else {
        const titleClass = plainTitle.length >= 50 ? "post-title is-long" : "post-title";
        titleHtml = `
          <a href="${articleUrl}" class="${titleClass}">
            ${sanitizeInlineRichText(article.title || "Untitled Essay")}
          </a>
        `;
      }
    }

    const ratingRowHtml = renderStarsWithParen(article.review_rating);
    const dateStr = formatDisplayDate(article.published_at || article.created_at);
    const readStr = formatCompactReadTime(article.read_time);
    const footerMetaHtml =
      dateStr && readStr
        ? `${escapeHtml(dateStr)}<span class="meta-dot">&middot;</span>${escapeHtml(readStr)}`
        : escapeHtml(dateStr || readStr);

    const subtitleHtml = article.subtitle
      ? `<p class="post-description">${sanitizeInlineRichText(article.subtitle)}</p>`
      : "";

    return `
      <div class="post-box is-k1-card ${escapeHtml(filterClasses)} ${isStudy ? "is-study-post" : ""}">
        ${mediaBlockHtml}
        <div class="post-card-body">
          ${titleHtml}
          ${ratingRowHtml}
          ${subtitleHtml}
          <div class="post-card-footer">
            <div class="post-card-authors">${buildAuthorsMarkup(article.authors)}</div>
            ${footerMetaHtml ? `<span class="post-card-meta">${footerMetaHtml}</span>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function renderDynamicFilterTabs(articles) {
    const filterBar = document.querySelector(".post-filter");
    if (!filterBar) return;

    const currentActive =
      filterBar.querySelector(".filter-item.active-filter")?.getAttribute("data-filter") || "all";

    // Collect unique normalized categories from live published essays
    const categoryMap = new Map();
    articles.forEach((article) => {
      const cats = Array.isArray(article.categories) ? article.categories : [];
      cats.forEach((rawCat) => {
        const label = String(rawCat || "").trim();
        const token = normalizeCategoryToken(label);
        if (!label || !token || token === "all") return;
        if (!categoryMap.has(token)) {
          categoryMap.set(token, label);
        }
      });
    });

    // Keep core tabs in classic order first, then any new custom categories alphabetically
    const coreOrder = ["ethics", "media", "politics", "history"];
    const orderedTokens = Array.from(categoryMap.keys()).sort((a, b) => {
      const idxA = coreOrder.indexOf(a);
      const idxB = coreOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return categoryMap.get(a).localeCompare(categoryMap.get(b));
    });

    const activeToken =
      currentActive === "all" || categoryMap.has(currentActive) ? currentActive : "all";

    const tabsHtml = [
      `<button type="button" class="filter-item ${activeToken === "all" ? "active-filter" : ""}" data-filter="all">All</button>`,
      ...orderedTokens.map((token) => {
        const label = categoryMap.get(token);
        const cls = token === activeToken ? "filter-item active-filter" : "filter-item";
        return `<button type="button" class="${cls}" data-filter="${escapeHtml(token)}">${escapeHtml(label)}</button>`;
      })
    ].join("\n        ");

    filterBar.innerHTML = `<div class="aero-filter-capsule" role="group" aria-label="Category filters">\n        ${tabsHtml}\n      </div>`;
  }

  let masonryRafId = 0;

  function layoutPostGridMasonry() {
    if (!postGrid) return;
    const isDesktopMasonry = window.innerWidth > 768;
    const boxes = Array.from(postGrid.querySelectorAll(".post-box:not(.post-box-exit-ghost)"));

    if (!isDesktopMasonry || !boxes.length) {
      postGrid.classList.remove("is-masonry-grid");
      boxes.forEach((b) => {
        if (b.style.gridRowEnd) b.style.gridRowEnd = "";
      });
      return;
    }

    const colStyle = window.getComputedStyle(postGrid).gridTemplateColumns || "";
    const colCount = colStyle.trim().split(/\s+/).filter(Boolean).length;
    if (colCount <= 1) {
      postGrid.classList.remove("is-masonry-grid");
      boxes.forEach((b) => {
        if (b.style.gridRowEnd) b.style.gridRowEnd = "";
      });
      return;
    }

    postGrid.classList.add("is-masonry-grid");
    const rowGapPx = 24; // matches 1.5rem column-gap
    boxes.forEach((box) => {
      if (box.classList.contains("is-hidden")) {
        if (box.style.gridRowEnd) box.style.gridRowEnd = "";
        return;
      }
      const h = box.offsetHeight;
      if (h > 0) {
        const nextSpan = `span ${Math.ceil(h + rowGapPx)}`;
        if (box.style.gridRowEnd !== nextSpan) {
          box.style.gridRowEnd = nextSpan;
        }
      }
    });
  }

  function schedulePostGridMasonry() {
    if (masonryRafId) cancelAnimationFrame(masonryRafId);
    masonryRafId = requestAnimationFrame(() => {
      masonryRafId = 0;
      layoutPostGridMasonry();
    });
  }

  window.layoutPostGridMasonry = layoutPostGridMasonry;

  if (typeof ResizeObserver === "function") {
    let lastGridWidth = 0;
    const gridRo = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width || postGrid.clientWidth;
      if (Math.abs(w - lastGridWidth) >= 1) {
        lastGridWidth = w;
        schedulePostGridMasonry();
      }
    });
    gridRo.observe(postGrid);
  }
  window.addEventListener("resize", schedulePostGridMasonry, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => schedulePostGridMasonry());
  }

  function applyCurrentCategoryFilter() {
    const activeTab = document.querySelector(".filter-item.active-filter");
    const activeValue = activeTab ? activeTab.getAttribute("data-filter") || "all" : "all";
    postGrid.querySelectorAll(".post-box").forEach((box) => {
      const shouldShow = activeValue === "all" || box.classList.contains(activeValue);
      box.classList.toggle("is-hidden", !shouldShow);
    });
    layoutPostGridMasonry();
    schedulePostGridMasonry();
  }

  function renderFeedPayload(articles, studyMetaMap, yearEndCoverMap = new Map()) {
    renderDynamicFilterTabs(articles);
    if (articles.length === 0) {
      postGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; opacity: 0.75;">
          No published essays found yet.
        </div>
      `;
      return;
    }
    postGrid.innerHTML = articles.map((article, idx) => renderPostCard(article, studyMetaMap, idx, yearEndCoverMap)).join("");
    applyCurrentCategoryFilter();
  }

  let renderedSignature = "";
  const cached = readCachedFeed();
  if (cached) {
    const cachedStudyMetaMap = new Map(cached.studyMeta || []);
    const cachedYearEndMap = new Map(cached.yearEndCovers || []);
    renderFeedPayload(cached.articles, cachedStudyMetaMap, cachedYearEndMap);
    renderedSignature = JSON.stringify({
      articles: cached.articles,
      studyMeta: cached.studyMeta || [],
      yearEndCovers: cached.yearEndCovers || []
    });
  }

  async function refreshFromSupabase() {
    try {
      const { data, error } = await sb
        .from("articles")
        .select(
          "slug, title, title_subtitle, subtitle, hero_image_url, categories, read_time, review_rating, authors, post_type, study_artist, study_album, study_year, published_at, created_at"
        )
        .eq("published", true)
        .eq("unlisted", false)
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!Array.isArray(data)) return;

      const [studyMetaMap, yearEndCoverMap] = await Promise.all([
        resolveStudySpinMetaMap(data),
        resolveYearEndCoversMap(data)
      ]);
      const nextSignature = JSON.stringify({
        articles: data,
        studyMeta: Array.from(studyMetaMap.entries()),
        yearEndCovers: Array.from(yearEndCoverMap.entries())
      });

      if (nextSignature !== renderedSignature) {
        renderFeedPayload(data, studyMetaMap, yearEndCoverMap);
        renderedSignature = nextSignature;
      }
      writeCachedFeed(data, studyMetaMap, yearEndCoverMap);
    } catch (err) {
      console.warn("Failed to hydrate articles from Supabase; retaining fallback cards.", err);
    }
  }

  if (cached) {
    // Repeat visit: cached Supabase articles are already in DOM; release loader as soon as top covers decode
    window.__sosaHomeFeedReady = waitForInitialCardImages(3, 300);
    refreshFromSupabase();
  } else {
    // Cold visit: wait for live Supabase articles + top covers before releasing the page loader
    window.__sosaHomeFeedReady = refreshFromSupabase().then(() => waitForInitialCardImages(3, 400));
  }
})();
