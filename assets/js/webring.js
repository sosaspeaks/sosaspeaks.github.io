/* ============================================================================
   SosaSpeaks — Profile Aero Keyring Webring + Compact Admin Manager
   Mounted on about.html inside Sosa's WLM Profile Window (Trigger A).
   Fetches public.webring_keys (cached in localStorage) + auto-derives favicons
   and dominant brand hues. Admin CRUD activates when signed in via sosa-auth.
   ============================================================================ */
(() => {
  "use strict";

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const CACHE_KEY = "sosa_webring_keys_v1";
  const CACHE_TTL_MS = 1000 * 60 * 15; // 15 min local cache

  const FALLBACK_KEYS = [
    {
      id: -1,
      title: "RateYourMusic",
      url: "https://rateyourmusic.com",
      note: "The backbone of my genre taxonomy, scene rabbit holes, and late-night discography digging.",
      categories: ["Music & Archives", "Tools & Utilities"],
      favicon_url: "",
      accent_color: "#2563eb",
      sort_order: 1
    },
    {
      id: -2,
      title: "Frutiger Aero Archive",
      url: "https://frutigeraeroarchive.org",
      note: "Preserved 2004–2013 wallpapers, Win7 glass icons, and glossy UI relics from the hopeful internet.",
      categories: ["Old Web & Design"],
      favicon_url: "",
      accent_color: "#10b981",
      sort_order: 2
    },
    {
      id: -3,
      title: "The Paris Review",
      url: "https://www.theparisreview.org/interviews",
      note: "Unmatched long-form craft interviews with poets and novelists on notebooks, revision, and rhythm.",
      categories: ["Essays & Zines"],
      favicon_url: "",
      accent_color: "#e11d48",
      sort_order: 3
    },
    {
      id: -4,
      title: "Radiooooo",
      url: "https://radiooooo.com",
      note: "Pick any country and decade since 1900 and listen to local crate-digging gems from that era.",
      categories: ["Radio & Audio", "Music & Archives"],
      favicon_url: "",
      accent_color: "#d97706",
      sort_order: 4
    },
    {
      id: -5,
      title: "NTS Infinite Mixtapes",
      url: "https://www.nts.live/infinite-mixtapes",
      note: "24/7 themed streams for writing and reading late at night.",
      categories: ["Radio & Audio", "Music & Archives"],
      favicon_url: "",
      accent_color: "#1e293b",
      sort_order: 5
    }
  ];

  const PALETTE_FALLBACKS = [
    "#2563eb", "#10b981", "#e11d48", "#d97706",
    "#0284c7", "#7c3aed", "#0d9488", "#1e293b"
  ];

  const STANDARD_CATEGORIES = [
    "Music & Archives",
    "Essays & Zines",
    "Old Web & Design",
    "Radio & Audio",
    "Tools & Utilities",
    "Art & Film",
    "Friends & Blogs"
  ];

  const SHORT_CAT_LABELS = {
    "Music & Archives": "Music",
    "Essays & Zines": "Zines",
    "Old Web & Design": "Old Web",
    "Radio & Audio": "Radio",
    "Tools & Utilities": "Tools",
    "Art & Film": "Art & Film",
    "Friends & Blogs": "Friends"
  };

  function shortCategoryLabel(cat) {
    const clean = String(cat || "").trim();
    if (!clean) return "Webring";
    return SHORT_CAT_LABELS[clean] || clean.split("&")[0].trim();
  }

  let keys = [];
  let activeIndex = 0;
  let isAdmin = false;
  let adminMode = false;
  let editingId = null; // null = new key
  let modalScrim = null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    const withProto = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    try {
      const parsed = new URL(withProto);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return parsed.href;
    } catch (_) {
      return "";
    }
  }

  function extractHost(url) {
    try {
      return new URL(sanitizeUrl(url)).hostname.replace(/^www\./i, "");
    } catch (_) {
      return "";
    }
  }

  function buildFaviconUrl(url, customFavicon) {
    const custom = sanitizeUrl(customFavicon);
    if (custom) return custom;
    const host = extractHost(url);
    if (!host) return "";
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  }

  function hashColorForHost(str) {
    const s = String(str || "sosa");
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return PALETTE_FALLBACKS[Math.abs(h) % PALETTE_FALLBACKS.length];
  }

  function normalizeHex(raw, fallbackSeed) {
    const s = String(raw || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    return hashColorForHost(fallbackSeed);
  }

  function getMonogram(title) {
    const words = String(title || "K").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return String(title || "K").slice(0, 2).toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
    return [h * 360, s, l];
  }

  function hslToHex(h, s, l) {
    const hn = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (hn < 60) [r, g, b] = [c, x, 0];
    else if (hn < 120) [r, g, b] = [x, c, 0];
    else if (hn < 180) [r, g, b] = [0, c, x];
    else if (hn < 240) [r, g, b] = [0, x, c];
    else if (hn < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return "#" + [r + m, g + m, b + m]
      .map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, "0"))
      .join("");
  }

  function extractAccentFromImage(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 2200);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 32;
          canvas.height = 32;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, 32, 32);
          const data = ctx.getImageData(0, 0, 32, 32).data;

          // 24 hue buckets (15 deg each) so contrasting colors don't average into muddy gray
          const buckets = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
          let darkMonoCount = 0;
          let opaqueCount = 0;

          for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a < 140) continue;
            opaqueCount++;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const [h, s, l] = rgbToHsl(r, g, b);
            if (l > 0.92) continue; // ignore white background
            if (s < 0.16) {
              if (l < 0.35) darkMonoCount++;
              continue;
            }
            if (l < 0.08) {
              darkMonoCount++;
              continue;
            }
            const bucketIdx = Math.min(23, Math.floor(h / 15));
            const weight = Math.pow(s, 1.8) * (1.15 - Math.abs(l - 0.48));
            const bk = buckets[bucketIdx];
            bk.w += weight;
            bk.r += r * weight;
            bk.g += g * weight;
            bk.b += b * weight;
          }

          let best = null;
          for (const bk of buckets) {
            if (bk.w > 0 && (!best || bk.w > best.w)) best = bk;
          }

          if (best && best.w >= 1.2) {
            const avgR = best.r / best.w;
            const avgG = best.g / best.w;
            const avgB = best.b / best.w;
            const [h, s, l] = rgbToHsl(avgR, avgG, avgB);
            // Keep rich saturation and legible mid-range lightness for white Aero fob text
            const clampedS = Math.max(0.42, Math.min(0.88, s));
            const clampedL = Math.max(0.32, Math.min(0.52, l));
            return resolve(hslToHex(h, clampedS, clampedL));
          }

          // Genuinely monochrome dark logo (e.g. NTS, Apple, NYT) -> sleek obsidian slate
          if (opaqueCount > 0 && darkMonoCount / opaqueCount > 0.12) {
            return resolve("#1e293b");
          }
          resolve(null);
        } catch (_) {
          resolve(null);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });
  }

  async function sampleFaviconAccent(siteUrl) {
    const host = extractHost(siteUrl);
    if (!host) return null;
    // Try CORS-enabled favicon proxies first (Google s2/favicons omits ACAO header)
    const candidates = [
      `https://icon.horse/icon/${encodeURIComponent(host)}`,
      `https://favicone.com/${encodeURIComponent(host)}?s=64`
    ];
    for (const src of candidates) {
      const hex = await extractAccentFromImage(src);
      if (hex) return hex;
    }
    return null;
  }

  function getSbClient() {
    if (window.supabaseClient) return window.supabaseClient;
    if (typeof window.createSosaSupabaseClient === "function") {
      window.supabaseClient = window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      return window.supabaseClient;
    }
    if (window.supabase && typeof window.supabase.createClient === "function") {
      window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      return window.supabaseClient;
    }
    return null;
  }

  async function syncAdminState() {
    const sb = getSbClient();
    if (!sb || !sb.auth) {
      isAdmin = false;
      return;
    }
    try {
      const { data: { session } } = await sb.auth.getSession();
      isAdmin =
        typeof window.sosaIsFullAdminSession === "function"
          ? window.sosaIsFullAdminSession(session)
          : !!session;
    } catch (_) {
      isAdmin = false;
    }
    updateAdminHeaderButton();
  }

  function normalizeRow(row, idx) {
    const url = sanitizeUrl(row.url);
    const cats = Array.isArray(row.categories)
      ? row.categories.map((c) => String(c || "").trim()).filter(Boolean)
      : String(row.categories || "").split(",").map((c) => c.trim()).filter(Boolean);
    return {
      id: row.id ?? -(idx + 1),
      title: String(row.title || extractHost(url) || "Untitled Site").trim(),
      url,
      note: String(row.note || "").trim(),
      categories: cats,
      favicon_url: String(row.favicon_url || "").trim(),
      accent_color: normalizeHex(row.accent_color, extractHost(url) || row.title),
      sort_order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : idx + 1
    };
  }

  async function loadWebringKeys(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
        if (cached && Array.isArray(cached.rows) && cached.rows.length && Date.now() - cached.ts < CACHE_TTL_MS) {
          keys = cached.rows.map(normalizeRow);
          return keys;
        }
      } catch (_) {}
    }

    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/webring_keys?select=id,title,url,note,categories,favicon_url,accent_color,sort_order&order=sort_order.asc,id.asc`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
          }
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          keys = rows.map(normalizeRow);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), rows: keys }));
          } catch (_) {}
          return keys;
        }
      }
    } catch (_) {}

    if (!keys.length) {
      keys = FALLBACK_KEYS.map(normalizeRow);
    }
    return keys;
  }

  function clearWebringCache() {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (_) {}
  }

  function renderFaviconInnerHtml(key) {
    const fav = buildFaviconUrl(key.url, key.favicon_url);
    const mono = escapeHtml(getMonogram(key.title));
    if (!fav) {
      return `<span class="wr-fav-mono">${mono}</span>`;
    }
    return `<img class="wr-fav-img" src="${escapeHtml(fav)}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'wr-fav-mono',textContent:'${mono}'}))">`;
  }

  function computeOffsetMap() {
    const n = keys.length;
    const map = new Map();
    if (n === 0) return map;
    const maxVisible = Math.min(n, 7);
    const half = Math.floor(maxVisible / 2);
    for (let offset = -half; offset <= half; offset++) {
      if (map.size >= maxVisible) break;
      const idx = ((activeIndex + offset) % n + n) % n;
      if (!map.has(idx)) {
        map.set(idx, offset);
      }
    }
    return map;
  }

  function updateKeyringPositionsInPlace(body) {
    if (!body || !keys.length) return;
    if (activeIndex >= keys.length) activeIndex = 0;
    const current = keys[activeIndex];
    const offsetMap = computeOffsetMap();
    const RING_RADIUS = 37; // matches 82px .wr-split-ring circumference

    body.querySelectorAll(".wr-fob-btn[data-wr-idx]").forEach((btn) => {
      const idx = parseInt(btn.dataset.wrIdx, 10);
      const isActive = idx === activeIndex;
      btn.classList.toggle("is-active", isActive);
      if (offsetMap.has(idx)) {
        const offset = offsetMap.get(idx);
        const deg = offset * 28;
        const rad = (deg * Math.PI) / 180;
        // Slide the key's jump-ring physically around the circular steel split ring
        const arcX = Math.sin(rad) * RING_RADIUS;
        const arcY = (Math.cos(rad) - 1) * RING_RADIUS;
        const z = 10 - Math.abs(offset);
        const scale = isActive ? 1.03 : Math.max(0.86, 1 - Math.abs(offset) * 0.045);
        btn.classList.remove("is-hidden-key");
        btn.style.zIndex = String(z);
        btn.style.transform = `translateX(calc(-50% + ${arcX.toFixed(1)}px)) translateY(${arcY.toFixed(1)}px) rotate(${(-deg).toFixed(1)}deg) scale(${scale})`;
        btn.setAttribute("tabindex", "0");
      } else {
        // Tuck off-arc keys cleanly behind the top of the split ring
        btn.classList.add("is-hidden-key");
        btn.style.zIndex = "0";
        btn.style.transform = `translateX(-50%) translateY(${(-RING_RADIUS * 1.4).toFixed(1)}px) rotate(0deg) scale(0.72)`;
        btn.setAttribute("tabindex", "-1");
      }
    });

    const dock = body.querySelector("#wrDock");
    if (dock && current) {
      dock.style.setProperty("--key-accent", current.accent_color);
      const favWrap = dock.querySelector("#wrDockFav");
      const titleEl = dock.querySelector("#wrDockTitle");
      const hostEl = dock.querySelector("#wrDockHost");
      const catsEl = dock.querySelector("#wrDockCats");
      const noteEl = dock.querySelector("#wrDockNote");
      const visitEl = dock.querySelector("#wrVisitBtn");
      if (favWrap) favWrap.innerHTML = renderFaviconInnerHtml(current);
      if (titleEl) titleEl.textContent = current.title;
      if (hostEl) hostEl.textContent = extractHost(current.url);
      if (catsEl) {
        catsEl.innerHTML = (current.categories || [])
          .map((c) => `<span class="wr-disp-cat">${escapeHtml(c)}</span>`)
          .join("");
      }
      if (noteEl) {
        if (current.note) {
          noteEl.style.display = "block";
          noteEl.innerHTML = `&ldquo;${escapeHtml(current.note)}&rdquo;`;
        } else {
          noteEl.style.display = "none";
          noteEl.textContent = "";
        }
      }
      if (visitEl) visitEl.href = current.url;
    }
  }

  function renderModalBody() {
    if (!modalScrim) return;
    const body = modalScrim.querySelector("#wrModalBody");
    const titleText = modalScrim.querySelector("#wrModalTitleText");
    if (!body) return;

    if (adminMode && isAdmin) {
      if (titleText) titleText.textContent = "Sosa's Webring — Manage Keys (Admin)";
      renderAdminManager(body);
      return;
    }

    if (titleText) titleText.textContent = "Sosa's Webring — Bookmarks & Cool Corners";
    if (!keys.length) {
      body.innerHTML = `<div style="padding:28px;text-align:center;font-size:0.86rem;color:#64748b;">No keys on the ring yet.</div>`;
      return;
    }

    if (activeIndex >= keys.length) activeIndex = 0;

    // If the keyring stage is already mounted with the same key count, animate in place!
    if (body.querySelector(".wr-ring-stage") && body.querySelectorAll(".wr-fob-btn").length === keys.length) {
      updateKeyringPositionsInPlace(body);
      return;
    }

    const fobsHtml = keys
      .map((k, idx) => {
        const primaryCat = shortCategoryLabel(k.categories[0] || "Music & Archives");
        return `
          <button
            type="button"
            class="wr-fob-btn"
            data-wr-idx="${idx}"
            aria-label="Select ${escapeHtml(k.title)}"
            style="--key-accent:${escapeHtml(k.accent_color)};"
          >
            <span class="wr-jump-ring" aria-hidden="true"></span>
            <span class="wr-aero-fob">
              <span class="wr-grommet" aria-hidden="true"></span>
              <span class="wr-fav-tile">${renderFaviconInnerHtml(k)}</span>
              <span class="wr-fob-name">${escapeHtml(k.title)}</span>
              <span class="wr-fob-cat">${escapeHtml(primaryCat)}</span>
            </span>
          </button>
        `;
      })
      .join("");

    body.innerHTML = `
      <div class="wr-ring-stage">
        <div class="wr-split-ring" aria-hidden="true"></div>
        ${fobsHtml}
      </div>
      <div class="wr-dock" id="wrDock">
        <div class="wr-dock-top">
          <div class="wr-dock-fav" id="wrDockFav"></div>
          <div class="wr-dock-ident">
            <div class="wr-dock-title" id="wrDockTitle"></div>
            <div class="wr-dock-subline">
              <span class="wr-dock-host" id="wrDockHost"></span>
              <span class="wr-dock-cats" id="wrDockCats"></span>
            </div>
          </div>
        </div>
        <p class="wr-dock-note" id="wrDockNote"></p>
        <div class="wr-dock-actions">
          <div class="wr-nav-group">
            <button type="button" class="wr-btn-sub" id="wrPrevBtn">&larr; Prev Key</button>
            <button type="button" class="wr-btn-sub" id="wrShuffleBtn">&#10022; Shuffle</button>
            <button type="button" class="wr-btn-sub" id="wrNextBtn">Next Key &rarr;</button>
          </div>
          <a href="#" target="_blank" rel="noopener noreferrer" class="wr-btn-visit" id="wrVisitBtn">
            <span>Visit Site</span>
            <span aria-hidden="true">&#8599;</span>
          </a>
        </div>
      </div>
    `;

    updateKeyringPositionsInPlace(body);

    body.querySelectorAll("[data-wr-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeIndex = parseInt(btn.dataset.wrIdx, 10) || 0;
        updateKeyringPositionsInPlace(body);
      });
    });

    const prevBtn = body.querySelector("#wrPrevBtn");
    const nextBtn = body.querySelector("#wrNextBtn");
    const shufBtn = body.querySelector("#wrShuffleBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        activeIndex = (activeIndex - 1 + keys.length) % keys.length;
        updateKeyringPositionsInPlace(body);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        activeIndex = (activeIndex + 1) % keys.length;
        updateKeyringPositionsInPlace(body);
      });
    }
    if (shufBtn) {
      shufBtn.addEventListener("click", () => {
        if (keys.length <= 1) return;
        let next = activeIndex;
        while (next === activeIndex) {
          next = Math.floor(Math.random() * keys.length);
        }
        activeIndex = next;
        updateKeyringPositionsInPlace(body);
      });
    }
  }

  function buildCategoryOptionsHtml(selectedVal, includeNone) {
    const opts = [];
    if (includeNone) {
      opts.push(`<option value=""${!selectedVal ? " selected" : ""}>None (optional)</option>`);
    }
    const list = STANDARD_CATEGORIES.slice();
    if (selectedVal && !list.includes(selectedVal)) {
      list.push(selectedVal);
    }
    list.forEach((cat) => {
      opts.push(`<option value="${escapeHtml(cat)}"${cat === selectedVal ? " selected" : ""}>${escapeHtml(cat)}</option>`);
    });
    return opts.join("");
  }

  async function deleteWebringKey(targetKey, statusEl) {
    if (!targetKey) return;
    if (!confirm(`Remove "${targetKey.title}" from your Webring?`)) return;
    if (targetKey.id <= 0) {
      keys = keys.filter((k) => k.id !== targetKey.id);
      editingId = keys[0] ? keys[0].id : null;
      activeIndex = 0;
      renderModalBody();
      return;
    }
    const sb = getSbClient();
    if (!sb) return;
    if (statusEl) statusEl.textContent = "Deleting...";
    const { error } = await sb.from("webring_keys").delete().eq("id", targetKey.id);
    if (error) {
      if (statusEl) statusEl.textContent = error.message;
      return;
    }
    clearWebringCache();
    await loadWebringKeys(true);
    editingId = keys[0] ? keys[0].id : null;
    activeIndex = 0;
    renderModalBody();
  }

  function renderAdminManager(body) {
    const selected = keys.find((k) => k.id === editingId) || null;
    const draft = selected || {
      id: null,
      title: "",
      url: "",
      note: "",
      categories: [STANDARD_CATEGORIES[0]],
      favicon_url: "",
      accent_color: "#10b981",
      sort_order: keys.length + 1
    };
    const primaryCatVal = (draft.categories && draft.categories[0]) || STANDARD_CATEGORIES[0];
    const secondaryCatVal = (draft.categories && draft.categories[1]) || "";

    const listHtml = keys
      .map((k, idx) => {
        const sel = selected && k.id === selected.id;
        return `
          <div class="wr-list-item${sel ? " is-sel" : ""}" data-admin-pick="${k.id}">
            <span class="wr-li-dot" style="background:${escapeHtml(k.accent_color)};"></span>
            <span class="wr-li-name">${escapeHtml(k.title)}</span>
            <span class="wr-li-ord">
              <button type="button" class="wr-ord-btn" data-move-id="${k.id}" data-move-dir="-1" title="Move up" ${idx === 0 ? "disabled" : ""}>&uarr;</button>
              <button type="button" class="wr-ord-btn" data-move-id="${k.id}" data-move-dir="1" title="Move down" ${idx === keys.length - 1 ? "disabled" : ""}>&darr;</button>
              <button type="button" class="wr-ord-btn is-del" data-del-id="${k.id}" title="Delete key">&times;</button>
            </span>
          </div>
        `;
      })
      .join("");

    body.innerHTML = `
      <div class="wr-admin-wrap">
        <div class="wr-admin-list">
          <div class="wr-al-head">
            <span class="wr-al-k">Keys (${keys.length})</span>
            <button type="button" class="wr-add-btn" id="wrAddKeyBtn">+ Add Key</button>
          </div>
          ${listHtml}
        </div>
        <form class="wr-admin-form" id="wrAdminForm">
          <div class="wr-af-top">
            <div class="wr-af-fields">
              <div>
                <label class="wr-af-lbl" for="wrInUrl"><span>Site URL</span><span>Auto-icon + hue</span></label>
                <div class="wr-af-url-row">
                  <input type="url" id="wrInUrl" class="wr-af-in" placeholder="https://..." value="${escapeHtml(draft.url)}" required>
                  <button type="button" class="wr-btn-sub" id="wrFetchMetaBtn">&#10022; Fetch</button>
                </div>
              </div>
              <div class="wr-af-two">
                <div>
                  <label class="wr-af-lbl" for="wrInTitle"><span>Display Name</span></label>
                  <input type="text" id="wrInTitle" class="wr-af-in" placeholder="Site title" value="${escapeHtml(draft.title)}" required>
                </div>
                <div>
                  <label class="wr-af-lbl" for="wrInColor"><span>Tint</span></label>
                  <div class="wr-color-wrap">
                    <input type="color" id="wrInColor" class="wr-color-input" value="${escapeHtml(draft.accent_color)}">
                    <span id="wrColorHex" class="wr-color-hex">${escapeHtml(draft.accent_color.toUpperCase())}</span>
                  </div>
                </div>
              </div>
              <div class="wr-af-cats-grid">
                <div>
                  <label class="wr-af-lbl" for="wrInCat1"><span>Primary Category</span></label>
                  <select id="wrInCat1" class="wr-af-select">${buildCategoryOptionsHtml(primaryCatVal, false)}</select>
                </div>
                <div>
                  <label class="wr-af-lbl" for="wrInCat2"><span>2nd Category</span></label>
                  <select id="wrInCat2" class="wr-af-select">${buildCategoryOptionsHtml(secondaryCatVal, true)}</select>
                </div>
              </div>
            </div>

            <div class="wr-live-preview">
              <span class="wr-al-k">Live Key</span>
              <div class="wr-aero-fob" id="wrLiveFob" style="--key-accent:${escapeHtml(draft.accent_color)};">
                <span class="wr-grommet" aria-hidden="true"></span>
                <span class="wr-fav-tile" id="wrLiveFav">${renderFaviconInnerHtml(draft)}</span>
                <span class="wr-fob-name" id="wrLiveName">${escapeHtml(draft.title || "New Key")}</span>
                <span class="wr-fob-cat" id="wrLiveCat">${escapeHtml(shortCategoryLabel(primaryCatVal))}</span>
              </div>
            </div>
          </div>

          <div>
            <label class="wr-af-lbl" for="wrInNote"><span>Curator Note (1–2 lines)</span></label>
            <textarea id="wrInNote" class="wr-af-textarea" rows="2" placeholder="Why this corner of the internet is on your keyring...">${escapeHtml(draft.note)}</textarea>
          </div>

          <div class="wr-af-foot">
            <div style="display:flex;align-items:center;gap:8px;">
              ${selected ? `<button type="button" class="wr-del-btn" id="wrDelKeyBtn">Delete Key</button>` : ""}
              <span id="wrAdminStatus" class="wr-status-msg"></span>
            </div>
            <button type="submit" class="wr-save-btn" id="wrSaveKeyBtn">${selected && selected.id > 0 ? "Save Key" : "Add to Webring"}</button>
          </div>
        </form>
      </div>
    `;

    const inUrl = body.querySelector("#wrInUrl");
    const inTitle = body.querySelector("#wrInTitle");
    const inColor = body.querySelector("#wrInColor");
    const inCat1 = body.querySelector("#wrInCat1");
    const inCat2 = body.querySelector("#wrInCat2");
    const inNote = body.querySelector("#wrInNote");
    const colorHex = body.querySelector("#wrColorHex");
    const liveFob = body.querySelector("#wrLiveFob");
    const liveFav = body.querySelector("#wrLiveFav");
    const liveName = body.querySelector("#wrLiveName");
    const liveCat = body.querySelector("#wrLiveCat");
    const statusEl = body.querySelector("#wrAdminStatus");

    function updateLivePreview() {
      const hex = inColor.value || "#10b981";
      if (colorHex) colorHex.textContent = hex.toUpperCase();
      if (liveFob) liveFob.style.setProperty("--key-accent", hex);
      if (liveName) liveName.textContent = inTitle.value.trim() || extractHost(inUrl.value) || "New Key";
      if (liveCat) liveCat.textContent = shortCategoryLabel((inCat1 && inCat1.value) || STANDARD_CATEGORIES[0]);
      if (liveFav) {
        liveFav.innerHTML = renderFaviconInnerHtml({
          url: inUrl.value,
          title: inTitle.value || extractHost(inUrl.value) || "K",
          favicon_url: ""
        });
      }
    }

    [inUrl, inTitle, inColor].forEach((el) => {
      if (el) el.addEventListener("input", updateLivePreview);
    });
    [inCat1, inCat2].forEach((el) => {
      if (el) el.addEventListener("change", updateLivePreview);
    });

    const fetchBtn = body.querySelector("#wrFetchMetaBtn");
    if (fetchBtn) {
      fetchBtn.addEventListener("click", async () => {
        const clean = sanitizeUrl(inUrl.value);
        if (!clean) {
          if (statusEl) statusEl.textContent = "Enter a valid URL first.";
          return;
        }
        inUrl.value = clean;
        const host = extractHost(clean);
        if (!inTitle.value.trim() && host) {
          inTitle.value = host.split(".")[0].replace(/^./, (c) => c.toUpperCase());
        }
        if (statusEl) statusEl.textContent = "Sampling favicon...";
        const sampled = await sampleFaviconAccent(clean);
        inColor.value = sampled || hashColorForHost(host);
        updateLivePreview();
        if (statusEl) statusEl.textContent = sampled ? `Sampled ${sampled.toUpperCase()}` : "Used fallback tint";
      });
    }

    const addBtn = body.querySelector("#wrAddKeyBtn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        editingId = null;
        renderModalBody();
      });
    }

    body.querySelectorAll("[data-admin-pick]").forEach((rowEl) => {
      rowEl.addEventListener("click", (e) => {
        if (e.target.closest(".wr-ord-btn")) return;
        editingId = parseInt(rowEl.dataset.adminPick, 10);
        renderModalBody();
      });
    });

    body.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.delId, 10);
        const target = keys.find((k) => k.id === id);
        await deleteWebringKey(target, statusEl);
      });
    });

    body.querySelectorAll("[data-move-id]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.moveId, 10);
        const dir = parseInt(btn.dataset.moveDir, 10);
        const idx = keys.findIndex((k) => k.id === id);
        const swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= keys.length) return;
        const sb = getSbClient();
        if (!sb) return;
        const a = keys[idx];
        const b = keys[swapIdx];
        const orderA = a.sort_order;
        const orderB = b.sort_order === orderA ? orderA + dir : b.sort_order;
        await Promise.all([
          sb.from("webring_keys").update({ sort_order: orderB, updated_at: new Date().toISOString() }).eq("id", a.id),
          sb.from("webring_keys").update({ sort_order: orderA, updated_at: new Date().toISOString() }).eq("id", b.id)
        ]);
        clearWebringCache();
        await loadWebringKeys(true);
        renderModalBody();
      });
    });

    const delBtn = body.querySelector("#wrDelKeyBtn");
    if (delBtn && selected) {
      delBtn.addEventListener("click", async () => {
        await deleteWebringKey(selected, statusEl);
      });
    }

    const form = body.querySelector("#wrAdminForm");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const sb = getSbClient();
        if (!sb) return;
        const cleanUrl = sanitizeUrl(inUrl.value);
        if (!cleanUrl) {
          if (statusEl) statusEl.textContent = "Valid URL required.";
          return;
        }
        const cats = [inCat1?.value, inCat2?.value]
          .map((c) => String(c || "").trim())
          .filter((c, i, arr) => c && arr.indexOf(c) === i);
        const payload = {
          title: inTitle.value.trim() || extractHost(cleanUrl),
          url: cleanUrl,
          note: inNote.value.trim() || null,
          categories: cats,
          favicon_url: buildFaviconUrl(cleanUrl, ""),
          accent_color: inColor.value || hashColorForHost(extractHost(cleanUrl)),
          updated_at: new Date().toISOString()
        };

        if (statusEl) statusEl.textContent = "Saving...";
        let res;
        if (selected && selected.id > 0) {
          res = await sb.from("webring_keys").update(payload).eq("id", selected.id).select().single();
        } else {
          payload.sort_order = keys.reduce((m, k) => Math.max(m, k.sort_order || 0), 0) + 1;
          res = await sb.from("webring_keys").insert(payload).select().single();
        }
        if (res.error) {
          if (statusEl) statusEl.textContent = res.error.message;
          return;
        }
        clearWebringCache();
        await loadWebringKeys(true);
        if (res.data && res.data.id) {
          editingId = res.data.id;
          const newIdx = keys.findIndex((k) => k.id === res.data.id);
          if (newIdx >= 0) activeIndex = newIdx;
        }
        renderModalBody();
        const nextStatus = modalScrim.querySelector("#wrAdminStatus");
        if (nextStatus) nextStatus.textContent = "Saved!";
      });
    }
  }

  function updateAdminHeaderButton() {
    if (!modalScrim) return;
    const btn = modalScrim.querySelector("#wrAdminToggleBtn");
    if (!btn) return;
    btn.style.display = isAdmin ? "inline-flex" : "none";
    btn.classList.toggle("is-active", adminMode);
    btn.innerHTML = adminMode ? "&larr; Back to Webring" : "&#9998; Manage Keys";
  }

  function ensureModal() {
    if (modalScrim) return modalScrim;
    modalScrim = document.createElement("div");
    modalScrim.className = "webring-modal-scrim";
    modalScrim.setAttribute("role", "dialog");
    modalScrim.setAttribute("aria-modal", "true");
    modalScrim.setAttribute("aria-labelledby", "wrModalTitleText");
    modalScrim.innerHTML = `
      <div class="webring-modal">
        <div class="wr-titlebar">
          <span class="wr-title-left">
            <span aria-hidden="true">&#9672;</span>
            <span id="wrModalTitleText">Sosa's Webring &mdash; Bookmarks &amp; Cool Corners</span>
          </span>
          <span class="wr-title-right">
            <button type="button" id="wrAdminToggleBtn" class="wr-admin-toggle" style="display:none;">&#9998; Manage Keys</button>
            <button type="button" id="wrCloseBtn" class="wr-close-btn" aria-label="Close Webring">&times;</button>
          </span>
        </div>
        <div id="wrModalBody"></div>
      </div>
    `;
    document.body.appendChild(modalScrim);

    modalScrim.addEventListener("click", (e) => {
      if (e.target === modalScrim) closeWebringModal();
    });
    modalScrim.querySelector("#wrCloseBtn").addEventListener("click", closeWebringModal);
    modalScrim.querySelector("#wrAdminToggleBtn").addEventListener("click", () => {
      adminMode = !adminMode;
      if (adminMode && editingId === null && keys[activeIndex]) {
        editingId = keys[activeIndex].id;
      }
      updateAdminHeaderButton();
      renderModalBody();
    });

    document.addEventListener("keydown", (e) => {
      if (!modalScrim || !modalScrim.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        closeWebringModal();
      } else if (!adminMode && e.key === "ArrowLeft" && keys.length) {
        activeIndex = (activeIndex - 1 + keys.length) % keys.length;
        renderModalBody();
      } else if (!adminMode && e.key === "ArrowRight" && keys.length) {
        activeIndex = (activeIndex + 1) % keys.length;
        renderModalBody();
      }
    });

    return modalScrim;
  }

  async function openWebringModal() {
    ensureModal();
    adminMode = false;
    await Promise.all([loadWebringKeys(false), syncAdminState()]);
    updateAdminHeaderButton();
    renderModalBody();
    requestAnimationFrame(() => {
      modalScrim.classList.add("is-open");
    });
  }

  function closeWebringModal() {
    if (!modalScrim) return;
    modalScrim.classList.remove("is-open");
    adminMode = false;
  }

  function boot() {
    const trigger = document.getElementById("sosaWebringTrigger");
    if (!trigger) return;
    trigger.addEventListener("click", openWebringModal);

    // Keep admin state synced if user signs in via #adminTriggerBtn on /about
    const sb = getSbClient();
    if (sb && sb.auth && typeof sb.auth.onAuthStateChange === "function") {
      sb.auth.onAuthStateChange((_ev, session) => {
        isAdmin =
          typeof window.sosaIsFullAdminSession === "function"
            ? window.sosaIsFullAdminSession(session)
            : !!session;
        updateAdminHeaderButton();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
