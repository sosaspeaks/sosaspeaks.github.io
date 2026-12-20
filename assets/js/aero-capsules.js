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

  window.refreshAeroCapsules = scanCapsules;

  function boot() {
    initAeroCapsules();
    initReadingProgressHairline();
    initNavCoinShadow();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
