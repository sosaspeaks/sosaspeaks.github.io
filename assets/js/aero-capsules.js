/* ============================================================
   Aero Glass Capsule Sliding Indicator
   Smoothly glides the active emerald gel pill across buttons in:
   - .aero-filter-capsule (index, sosaspins, top100)
   - .aero-segmented-control (stats)
   - .sidebar-filter-tabs (studio)
   Uses per-capsule targeted MutationObservers + rAF batching
   (zero global document.body subtree observer, zero sync offsetWidth flush).
   ============================================================ */
(function () {
  const CAPSULE_SELECTOR = ".aero-filter-capsule, .aero-segmented-control, .sidebar-filter-tabs";
  const ACTIVE_BTN_SELECTOR = ".active-filter, .active, .is-active";
  const DYNAMIC_HOST_SELECTOR = ".post-filter, #formatFilters, #top100ViewContainer";

  const observedCapsules = new WeakSet();
  const observedHosts = new WeakSet();
  let resizeObserver = null;
  let capsuleMutationObserver = null;
  let hostMutationObserver = null;

  const pendingUpdates = new Map();
  let rafId = null;

  function getOrCreateGlider(capsule) {
    let glider = capsule.querySelector(":scope > .aero-capsule-glider");
    if (!glider) {
      glider = document.createElement("span");
      glider.className = "aero-capsule-glider";
      glider.setAttribute("aria-hidden", "true");
      capsule.insertBefore(glider, capsule.firstChild);
    }
    return glider;
  }

  function positionGlider(capsule, animate) {
    if (!capsule || !capsule.isConnected) return;
    const glider = getOrCreateGlider(capsule);
    const activeBtn = capsule.querySelector(ACTIVE_BTN_SELECTOR);

    if (!activeBtn || activeBtn.offsetWidth === 0 || activeBtn.offsetHeight === 0) {
      glider.style.opacity = "0";
      return;
    }

    const x = activeBtn.offsetLeft;
    const y = activeBtn.offsetTop;
    const w = activeBtn.offsetWidth;
    const h = activeBtn.offsetHeight;

    const wasReady = glider.classList.contains("is-ready");
    if (!animate && wasReady) {
      glider.classList.remove("is-ready");
    }

    glider.style.width = `${w}px`;
    glider.style.height = `${h}px`;
    glider.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    glider.style.opacity = "1";
    capsule.classList.add("has-aero-glider");

    if (!wasReady || !animate) {
      // Enable smooth transitions on the next animation frame without a synchronous layout flush
      requestAnimationFrame(() => {
        if (glider.isConnected) glider.classList.add("is-ready");
      });
    }
  }

  function scheduleGliderUpdate(capsule, animate) {
    if (!capsule || !capsule.isConnected) return;
    pendingUpdates.set(capsule, Boolean(pendingUpdates.get(capsule) || animate));
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      const entries = Array.from(pendingUpdates.entries());
      pendingUpdates.clear();
      for (const [cap, anim] of entries) {
        positionGlider(cap, anim);
      }
    });
  }

  function registerCapsule(capsule) {
    if (!capsule || observedCapsules.has(capsule)) return;
    observedCapsules.add(capsule);
    if (resizeObserver) {
      resizeObserver.observe(capsule);
    }
    if (capsuleMutationObserver) {
      capsuleMutationObserver.observe(capsule, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"]
      });
    }
    scheduleGliderUpdate(capsule, false);
  }

  function scanCapsules(root = document) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    if (typeof root.matches === "function" && root.matches(CAPSULE_SELECTOR)) {
      registerCapsule(root);
    }
    root.querySelectorAll(CAPSULE_SELECTOR).forEach(registerCapsule);
  }

  function initAeroCapsules() {
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cap = entry.target;
          const glider = cap.querySelector(":scope > .aero-capsule-glider");
          const alreadyVisible = !!(
            glider &&
            glider.style.opacity === "1" &&
            glider.classList.contains("is-ready")
          );
          scheduleGliderUpdate(cap, alreadyVisible);
        }
      });
    }

    if (typeof MutationObserver === "function") {
      capsuleMutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.target && m.target.nodeType === 1 && m.target.classList.contains("aero-capsule-glider")) {
            continue;
          }
          const capsule =
            m.target && m.target.nodeType === 1
              ? (m.target.matches(CAPSULE_SELECTOR) ? m.target : m.target.closest(CAPSULE_SELECTOR))
              : null;
          if (!capsule) continue;
          if (m.type === "attributes" && m.target === capsule) continue;
          scheduleGliderUpdate(capsule, m.type === "attributes");
        }
      });

      hostMutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          m.addedNodes.forEach((node) => {
            if (node.nodeType === 1) scanCapsules(node);
          });
        }
      });

      document.querySelectorAll(DYNAMIC_HOST_SELECTOR).forEach((host) => {
        if (observedHosts.has(host)) return;
        observedHosts.add(host);
        hostMutationObserver.observe(host, { childList: true });
      });
    }

    scanCapsules(document);

    // Delegated click listener ensures dynamically added capsules outside known hosts register immediately
    document.addEventListener("click", (e) => {
      const cap = e.target && e.target.closest ? e.target.closest(CAPSULE_SELECTOR) : null;
      if (cap) {
        registerCapsule(cap);
        scheduleGliderUpdate(cap, true);
      }
    }, { passive: true });

    let resizeRaf = null;
    window.addEventListener("resize", () => {
      if (resizeRaf !== null) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        document.querySelectorAll(CAPSULE_SELECTOR).forEach((cap) => scheduleGliderUpdate(cap, false));
      });
    }, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          document.querySelectorAll(CAPSULE_SELECTOR).forEach((cap) => scheduleGliderUpdate(cap, false));
        })
        .catch(() => {});
    }
  }

  function initReadingProgressHairline() {
    if (!document.body || document.querySelector(".sosa-scroll-progress")) return;
    const bar = document.createElement("div");
    bar.className = "sosa-scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "sosa-scroll-progress-fill";
    bar.appendChild(fill);
    document.body.appendChild(bar);

    let scrollRaf = null;
    function updateProgress() {
      scrollRaf = null;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll < 120 || scrollTop <= 4) {
        bar.classList.remove("is-active");
        fill.style.transform = "scaleX(0)";
        return;
      }
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
      bar.classList.add("is-active");
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    function scheduleProgress() {
      if (scrollRaf !== null) return;
      scrollRaf = requestAnimationFrame(updateProgress);
    }

    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", scheduleProgress, { passive: true });
    updateProgress();
  }

  function initNavCoinShadow() {
    document.querySelectorAll(".nav-logo-link").forEach((link) => {
      if (!link.querySelector(".logo-icon")) return;
      if (!link.querySelector(".nav-logo-aura")) {
        const aura = document.createElement("span");
        aura.className = "nav-logo-aura";
        aura.setAttribute("aria-hidden", "true");
        link.insertBefore(aura, link.firstChild);
      }
      if (!link.querySelector(".nav-logo-orbit")) {
        const orbit = document.createElement("span");
        orbit.className = "nav-logo-orbit";
        orbit.setAttribute("aria-hidden", "true");
        link.insertBefore(orbit, link.firstChild);
      }
      if (!link.querySelector(".nav-coin-shadow")) {
        const shadow = document.createElement("span");
        shadow.className = "nav-coin-shadow";
        shadow.setAttribute("aria-hidden", "true");
        link.appendChild(shadow);
      }
    });
  }

  function initClearTechVisitorCounter() {
    const statusbar = document.querySelector(".sosa-global-footer .sosa-footer-statusbar");
    if (!statusbar || statusbar.querySelector(".sosa-cleartech-counter")) return;

    const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
    const COUNTER_KEY = "sosaspeaks_total";
    const SESSION_KEY = "sosa_visitor_hits_session_v1";
    const CACHE_KEY = "sosa_visitor_hits_last_v1";

    const shell = document.createElement("span");
    shell.className = "sosa-cleartech-counter";
    shell.setAttribute("aria-label", "Total site visitors");
    shell.title = "SosaSpeaks visitor counter";
    shell.innerHTML = `
      <span class="sosa-ct-screw" aria-hidden="true"></span>
      <span class="sosa-ct-led" aria-hidden="true"></span>
      <span class="sosa-ct-digits" aria-live="polite"></span>
      <span class="sosa-ct-label">VISITORS</span>
      <span class="sosa-ct-screw" aria-hidden="true"></span>
    `;

    const metaEl = statusbar.querySelector(".sosa-footer-status-meta");
    if (metaEl) {
      statusbar.insertBefore(shell, metaEl);
    } else {
      statusbar.appendChild(shell);
    }

    const digitsWrap = shell.querySelector(".sosa-ct-digits");
    let renderedStr = "";

    function renderCount(num, animateChanged) {
      const safeNum = Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
      const nextStr = safeNum !== null ? String(safeNum).padStart(6, "0") : "------";
      const prevStr = renderedStr;
      renderedStr = nextStr;

      shell.setAttribute(
        "aria-label",
        safeNum !== null ? `${safeNum.toLocaleString()} total site visitors` : "Total site visitors"
      );

      if (!digitsWrap) return;
      const chars = nextStr.split("");
      digitsWrap.innerHTML = chars
        .map((ch, idx) => {
          const isLast = idx === chars.length - 1;
          const changed = animateChanged && prevStr.length === nextStr.length && prevStr[idx] !== ch;
          return `<span class="sosa-ct-drum${isLast ? " is-tick" : ""}${changed ? " is-rolling" : ""}"><span class="sosa-ct-digit-val">${ch}</span></span>`;
        })
        .join("");
    }

    // Immediate zero-flash paint from session or localStorage cache
    let sessionCount = null;
    try {
      const rawSess = sessionStorage.getItem(SESSION_KEY);
      if (rawSess !== null && /^\d+$/.test(rawSess)) sessionCount = parseInt(rawSess, 10);
    } catch (_) {}

    let cachedCount = null;
    try {
      const rawCache = localStorage.getItem(CACHE_KEY);
      if (rawCache !== null && /^\d+$/.test(rawCache)) cachedCount = parseInt(rawCache, 10);
    } catch (_) {}

    if (sessionCount !== null) {
      renderCount(sessionCount, false);
      return;
    }

    renderCount(cachedCount, false);

    // Avoid inflating counts on local dev / file:// previews; still read live total cleanly
    const host = window.location && window.location.hostname ? window.location.hostname : "";
    const isLocal =
      window.location.protocol === "file:" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "[::1]";

    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json"
    };

    const reqPromise = isLocal
      ? fetch(`${SUPABASE_URL}/rest/v1/site_counters?key=eq.${COUNTER_KEY}&select=hits`, { headers })
          .then((r) => (r.ok ? r.json() : null))
          .then((rows) => (Array.isArray(rows) && rows[0] ? Number(rows[0].hits) : null))
      : fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_site_counter`, {
          method: "POST",
          headers,
          body: JSON.stringify({ counter_key: COUNTER_KEY })
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((val) => (typeof val === "number" || typeof val === "string" ? Number(val) : null));

    reqPromise
      .then((count) => {
        if (!Number.isFinite(count) || count < 0) return;
        try {
          sessionStorage.setItem(SESSION_KEY, String(Math.floor(count)));
          localStorage.setItem(CACHE_KEY, String(Math.floor(count)));
        } catch (_) {}
        renderCount(count, !isLocal);
      })
      .catch(() => {});
  }

  window.refreshAeroCapsules = scanCapsules;

  function boot() {
    initAeroCapsules();
    initReadingProgressHairline();
    initNavCoinShadow();
    initClearTechVisitorCounter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
