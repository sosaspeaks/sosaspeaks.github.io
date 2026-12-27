/**
 * SosaSpeaks — About Page Live SosaSpins Top 10 Albums Carousel
 * Pulls Sosa's top 10 ranked albums directly from Supabase (public.top_albums)
 * and wires the Aero carousel arrow controls.
 */
(() => {
  "use strict";

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const LEGACY_STORAGE_PREFIX =
    "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";

  const FALLBACK_ALBUMS = [
    { rank: 1, title: "The Dreaming", artist: "Kate Bush", cover_url: "assets/images/authors/media/the-dreaming-album-cover.jpg" },
    { rank: 2, title: "Vespertine", artist: "Björk", cover_url: "assets/images/authors/media/vespertine-album-cover.jpg" },
    { rank: 3, title: "Max & Match", artist: "LOONA ODD EYE CIRCLE", cover_url: "assets/images/authors/media/max-and-match-album-cover.jpg" },
    { rank: 4, title: "Vauxhall and I", artist: "Morrissey", cover_url: "assets/images/authors/media/vauxhall-and-album-cover.jpg" },
    { rank: 5, title: "Ghost Reveries", artist: "Opeth", cover_url: "assets/images/authors/media/ghost-reveries-album-cover.jpg" },
    { rank: 6, title: "Three Cheers for Sweet Revenge", artist: "My Chemical Romance", cover_url: "assets/images/authors/media/three-cheers-album-cover.jpg" },
  ];

  function normalizeCoverUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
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

  function formatArtistDisplay(artist) {
    const clean = String(artist || "").trim();
    const bracketed = clean.match(/\[([^\]]+)\]/);
    if (bracketed && /[^\x00-\x7F]/.test(clean) && clean.length > 26) {
      return bracketed[1].trim();
    }
    return clean;
  }

  function buildAlbumCard(row, index) {
    const rank = Number(row.rank) || index + 1;
    const title = String(row.title || "Untitled").trim();
    const fullArtist = String(row.artist || "").trim();
    const displayArtist = formatArtistDisplay(fullArtist);
    const cover = normalizeCoverUrl(row.cover_url);

    const link = document.createElement("a");
    link.href = "/top100";
    link.className = "about-top10-item";
    link.title = fullArtist ? `#${rank} — ${title} by ${fullArtist}` : `#${rank} — ${title}`;

    const coverWrap = document.createElement("div");
    coverWrap.className = "about-top10-cover-wrap";

    const img = document.createElement("img");
    img.className = "about-top10-cover";
    img.src = cover;
    img.alt = fullArtist ? `${title} by ${fullArtist}` : title;
    img.loading = index < 6 ? "eager" : "lazy";
    img.decoding = "async";

    const badge = document.createElement("span");
    badge.className = "about-top10-rank";
    if (rank === 1) badge.classList.add("is-gold");
    else if (rank === 2) badge.classList.add("is-silver");
    else if (rank === 3) badge.classList.add("is-bronze");
    badge.textContent = `#${rank}`;

    coverWrap.appendChild(img);
    coverWrap.appendChild(badge);

    const meta = document.createElement("div");
    meta.className = "about-top10-meta";

    const titleEl = document.createElement("span");
    titleEl.className = "about-top10-title";
    titleEl.textContent = title;

    const artistEl = document.createElement("span");
    artistEl.className = "about-top10-artist";
    artistEl.textContent = displayArtist || "SosaSpins";

    meta.appendChild(titleEl);
    meta.appendChild(artistEl);

    link.appendChild(coverWrap);
    link.appendChild(meta);
    return link;
  }

  function wireWorkShowcaseCarousel() {
    const shelf = document.getElementById("aboutWorkShelf");
    const prevBtn = document.getElementById("workPrevBtn");
    const nextBtn = document.getElementById("workNextBtn");
    const dotsWrap = document.getElementById("workShelfDots");
    if (!shelf) return;

    const slides = Array.from(shelf.querySelectorAll(":scope > .aero-project-card"));
    if (slides.length <= 1) return;

    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll(".about-work-dot")) : [];
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const getActiveIndex = () => {
      const w = shelf.clientWidth || 1;
      return Math.max(0, Math.min(slides.length - 1, Math.round(shelf.scrollLeft / w)));
    };

    const syncControls = () => {
      const idx = getActiveIndex();
      if (prevBtn) prevBtn.disabled = idx <= 0;
      if (nextBtn) nextBtn.disabled = idx >= slides.length - 1;
      dots.forEach((dot, i) => {
        const active = i === idx;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
    };

    const goToSlide = (targetIdx) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, targetIdx));
      const targetEl = slides[clamped];
      if (!targetEl) return;
      shelf.scrollTo({
        left: targetEl.offsetLeft - shelf.offsetLeft,
        behavior: reduced ? "auto" : "smooth",
      });
    };

    prevBtn?.addEventListener("click", () => goToSlide(getActiveIndex() - 1));
    nextBtn?.addEventListener("click", () => goToSlide(getActiveIndex() + 1));
    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => goToSlide(i));
    });

    shelf.addEventListener("scroll", syncControls, { passive: true });
    window.addEventListener("resize", syncControls, { passive: true });
    syncControls();
    wireProjectBrowserTabs(shelf);
  }

  function wireProjectBrowserTabs(root) {
    const browsers = Array.from(root.querySelectorAll(".aero-project-browser"));
    browsers.forEach((browser) => {
      const tabs = Array.from(browser.querySelectorAll(".aero-project-tab"));
      if (tabs.length <= 1) return;

      const shotLink = browser.querySelector(".aero-project-shot");
      const img = shotLink ? shotLink.querySelector("img") : null;
      const urlEl = browser.querySelector(".aero-project-url");
      const countEl = browser.querySelector(".aero-project-page-count");

      const activateTab = (tab, idx) => {
        if (!tab || tab.classList.contains("is-active")) return;
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });

        const nextSrc = tab.dataset.src;
        const nextUrl = tab.dataset.url;
        const nextHref = tab.dataset.href;
        const nextAlt = tab.dataset.alt;

        if (urlEl && nextUrl) urlEl.textContent = nextUrl;
        if (countEl) countEl.textContent = `${idx + 1} / ${tabs.length}`;
        if (shotLink && nextHref) {
          shotLink.setAttribute("href", nextHref);
          if (nextUrl) shotLink.setAttribute("aria-label", `Open ${nextUrl}`);
        }
        if (img && nextSrc) {
          if (shotLink) shotLink.classList.add("is-swapping");
          const finishSwap = () => {
            if (shotLink) shotLink.classList.remove("is-swapping");
          };
          img.addEventListener("load", finishSwap, { once: true });
          img.addEventListener("error", finishSwap, { once: true });
          img.src = nextSrc;
          if (nextAlt) img.alt = nextAlt;
          if (img.complete) finishSwap();
        }
      };

      tabs.forEach((tab, idx) => {
        tab.addEventListener("click", () => activateTab(tab, idx));
        tab.addEventListener("keydown", (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          tabs[nextIdx].focus();
          activateTab(tabs[nextIdx], nextIdx);
        });
      });
    });
  }

  function wireCarouselArrows(carousel, prevBtn, nextBtn) {
    if (!carousel || (!prevBtn && !nextBtn)) return;

    const syncButtons = () => {
      const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);
      if (prevBtn) prevBtn.disabled = carousel.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = carousel.scrollLeft >= maxScroll - 4;
    };

    const scrollStep = (dir) => {
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const step = Math.max(280, Math.round(carousel.clientWidth * 0.65));
      carousel.scrollBy({
        left: dir * step,
        behavior: reduced ? "auto" : "smooth",
      });
    };

    if (prevBtn) prevBtn.addEventListener("click", () => scrollStep(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => scrollStep(1));

    carousel.addEventListener("scroll", syncButtons, { passive: true });
    window.addEventListener("resize", syncButtons, { passive: true });
    requestAnimationFrame(syncButtons);

    return syncButtons;
  }

  async function initTop10Carousel() {
    const carousel = document.getElementById("sosaTop10Carousel");
    if (!carousel) return;

    const prevBtn = document.getElementById("top10PrevBtn");
    const nextBtn = document.getElementById("top10NextBtn");
    const statusEl = document.getElementById("sosaTop10Status");
    const syncButtons = wireCarouselArrows(carousel, prevBtn, nextBtn);

    const renderList = (rows, statusText) => {
      const frag = document.createDocumentFragment();
      rows.forEach((row, idx) => frag.appendChild(buildAlbumCard(row, idx)));
      carousel.replaceChildren(frag);
      carousel.setAttribute("aria-busy", "false");
      if (statusEl && statusText) statusEl.textContent = statusText;
      if (typeof syncButtons === "function") requestAnimationFrame(syncButtons);
    };

    try {
      const cacheApi = window.SosaDataCache;
      if (cacheApi) {
        const fullTop100 = await cacheApi.getTable("top_albums", { minTier: "lite" });
        if (Array.isArray(fullTop100) && fullTop100.length > 0) {
          renderList(fullTop100.slice(0, 10), `Live sync: sosaspins / top_albums · ${Math.min(fullTop100.length, 10)} albums`);
          return;
        }
        const cachedTop10 = await cacheApi.getTable("top_albums_top10", { minTier: "lite" });
        if (Array.isArray(cachedTop10) && cachedTop10.length > 0) {
          renderList(cachedTop10.slice(0, 10), `Live sync: sosaspins / top_albums · ${Math.min(cachedTop10.length, 10)} albums`);
          return;
        }
      }
      const endpoint =
        `${SUPABASE_URL}/rest/v1/top_albums` +
        "?select=rank,title,artist,cover_url&order=rank.asc&limit=10";
      const resp = await fetch(endpoint, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Accept: "application/json",
        },
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const rows = await resp.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        throw new Error("Empty top_albums response");
      }
      if (cacheApi) {
        cacheApi.setTable("top_albums_top10", rows.slice(0, 10), { tier: "lite" });
      }
      renderList(rows.slice(0, 10), `Live sync: sosaspins / top_albums · ${Math.min(rows.length, 10)} albums`);
    } catch (err) {
      console.warn("About Top 10 live sync fallback:", err);
      renderList(FALLBACK_ALBUMS, "SosaSpins Top 100 · cached preview");
    }
  }

  function bootAboutPage() {
    wireWorkShowcaseCarousel();
    initTop10Carousel();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAboutPage);
  } else {
    bootAboutPage();
  }
})();
