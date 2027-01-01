// Safe localStorage helpers (survive private-mode / storage-blocked browsers)
function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function safeStorageSet(key, val) {
  try {
    if (val === null || val === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, String(val));
  } catch (_) {}
}

// Category Filter — M1 Spatial FLIP Reflow + M2 Aero Glass Sheen on Newly Entering Cards
(() => {
  const FLIP_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  const ENTER_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const EXIT_MS = 140;
  const FLIP_MS = 260;
  const ENTER_MS = 240;
  const ENTER_BASE_DELAY = 35;
  const ENTER_STAGGER = 35;
  const MAX_STAGGER_IDX = 5;

  const prefersReducedMotion = () =>
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clearExitGhosts(postGrid) {
    postGrid.querySelectorAll(".post-box-exit-ghost").forEach((ghost) => {
      if (ghost._exitAnim) {
        try { ghost._exitAnim.cancel(); } catch (_) {}
      }
      ghost.remove();
    });
  }

  function clearCardAnimation(box) {
    if (box._filterAnim) {
      try { box._filterAnim.cancel(); } catch (_) {}
      box._filterAnim = null;
    }
    if (box._sheenTimer) {
      clearTimeout(box._sheenTimer);
      box._sheenTimer = null;
    }
    box.classList.remove("is-flip-animating", "is-entering-sheen");
    box.style.removeProperty("--enter-sheen-delay");
  }

  document.addEventListener("click", (e) => {
    const item = e.target.closest(".post-filter .filter-item");
    if (!item) return;

    const wasAlreadyActive = item.classList.contains("active-filter");
    const value = item.getAttribute("data-filter") || "all";
    document.querySelectorAll(".post-filter .filter-item").forEach((el) => {
      el.classList.toggle("active-filter", el === item);
    });

    const postGrid = document.querySelector(".post");
    if (!postGrid) return;

    const boxes = Array.from(postGrid.querySelectorAll(".post-box:not(.post-box-exit-ghost)"));
    if (!boxes.length) return;

    // Skip redundant replay if clicking the already-active tab when settled
    if (wasAlreadyActive && !postGrid.querySelector(".post-box-exit-ghost")) return;

    // Reduced-motion or no WAAPI fallback: instant swap
    if (prefersReducedMotion() || typeof Element.prototype.animate !== "function") {
      clearExitGhosts(postGrid);
      boxes.forEach((box) => {
        clearCardAnimation(box);
        const shouldShow = value === "all" || box.classList.contains(value);
        box.classList.toggle("is-hidden", !shouldShow);
      });
      if (typeof window.layoutPostGridMasonry === "function") {
        window.layoutPostGridMasonry();
      }
      return;
    }

    // 1. FIRST — capture live visual geometry BEFORE mutating DOM or cancelling in-flight glides
    clearExitGhosts(postGrid);
    const gridRectBefore = postGrid.getBoundingClientRect();
    const firstRects = new Map();
    const wasVisibleSet = new Set();

    boxes.forEach((box) => {
      const visible = !box.classList.contains("is-hidden");
      if (visible) {
        wasVisibleSet.add(box);
        firstRects.set(box, box.getBoundingClientRect());
      }
    });

    // Cancel any previous in-flight card animations now that live rects are recorded
    boxes.forEach(clearCardAnimation);

    // 2. LAST — spawn lightweight exit ghosts for outgoing cards, then apply final visibility at t=0
    const surviving = [];
    const entering = [];

    boxes.forEach((box) => {
      const wasVisible = wasVisibleSet.has(box);
      const shouldShow = value === "all" || box.classList.contains(value);

      if (wasVisible && !shouldShow) {
        const rect = firstRects.get(box);
        if (rect && rect.width > 0 && rect.height > 0) {
          const ghost = box.cloneNode(true);
          ghost.removeAttribute("id");
          ghost.classList.remove("is-hidden", "is-flip-animating", "is-entering-sheen");
          ghost.classList.add("post-box-exit-ghost");
          ghost.setAttribute("aria-hidden", "true");
          ghost.setAttribute("inert", "");
          ghost.style.left = `${rect.left - gridRectBefore.left}px`;
          ghost.style.top = `${rect.top - gridRectBefore.top}px`;
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          ghost.style.gridRowEnd = "";
          postGrid.appendChild(ghost);

          const exitAnim = ghost.animate(
            [
              { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
              { opacity: 0, transform: "translate3d(0, 4px, 0) scale(0.955)" }
            ],
            { duration: EXIT_MS, easing: FLIP_EASE, fill: "forwards" }
          );
          ghost._exitAnim = exitAnim;
          const cleanupGhost = () => { ghost.remove(); };
          exitAnim.onfinish = cleanupGhost;
          exitAnim.oncancel = cleanupGhost;
        }
        box.classList.add("is-hidden");
      } else if (wasVisible && shouldShow) {
        box.classList.remove("is-hidden");
        surviving.push(box);
      } else if (!wasVisible && shouldShow) {
        box.classList.remove("is-hidden");
        entering.push(box);
      } else {
        box.classList.add("is-hidden");
      }
    });

    // Recompute D-3 masonry spans BEFORE measuring FLIP destination coordinates
    if (typeof window.layoutPostGridMasonry === "function") {
      window.layoutPostGridMasonry();
    }

    // 3. INVERT & PLAY — surviving cards glide smoothly into their new slots without blinking
    surviving.forEach((box) => {
      const first = firstRects.get(box);
      if (!first) return;
      const last = box.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      box.classList.add("is-flip-animating");
      const anim = box.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: "translate3d(0, 0, 0)" }
        ],
        { duration: FLIP_MS, easing: FLIP_EASE }
      );
      box._filterAnim = anim;
      const done = () => {
        if (box._filterAnim === anim) box._filterAnim = null;
        box.classList.remove("is-flip-animating");
      };
      anim.onfinish = done;
      anim.oncancel = done;
    });

    // 4. ENTER + AERO GLASS SHEEN — newly entering cards rise softly with specular sheen sweep
    entering.forEach((box, idx) => {
      const delay = ENTER_BASE_DELAY + Math.min(idx, MAX_STAGGER_IDX) * ENTER_STAGGER;
      box.classList.add("is-flip-animating", "is-entering-sheen");
      box.style.setProperty("--enter-sheen-delay", `${delay + 40}ms`);

      const anim = box.animate(
        [
          { opacity: 0, transform: "translate3d(0, 12px, 0) scale(0.97)" },
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
        ],
        { duration: ENTER_MS, delay, easing: ENTER_EASE, fill: "backwards" }
      );
      box._filterAnim = anim;

      const done = () => {
        if (box._filterAnim === anim) box._filterAnim = null;
        box.classList.remove("is-flip-animating");
      };
      anim.onfinish = done;
      anim.oncancel = done;

      // Clear sheen class cleanly after specular sweep completes
      box._sheenTimer = setTimeout(() => {
        box._sheenTimer = null;
        box.classList.remove("is-entering-sheen");
        box.style.removeProperty("--enter-sheen-delay");
      }, delay + 40 + 440);
    });
  });
})();

// Header Background Change & Scroll-to-Top Visibility (combined passive scroll listener)
const header = document.querySelector("header");
const toTop = document.querySelector(".to-top");

if (header || toTop) {
  const syncScrollChrome = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle("shadow", y > 0);
    if (toTop) toTop.classList.toggle("active", y > 50);
  };
  window.addEventListener("scroll", syncScrollChrome, { passive: true });
  syncScrollChrome();
}

if (toTop) {
  toTop.addEventListener("click", () => {
    document.documentElement.scrollTop = 0;
  });
}

// Dark Mode
let darkMode = safeStorageGet("darkMode");
const themeToggleBtn = document.querySelector(".theme-toggle");

const enableDarkMode = () => {
  document.body.classList.add("dark-mode");
  if (themeToggleBtn) {
    themeToggleBtn.classList.add("bx-sun");
    themeToggleBtn.setAttribute("aria-pressed", "true");
  }
  safeStorageSet("darkMode", "enabled");
};

const disableDarkMode = () => {
  document.body.classList.remove("dark-mode");
  if (themeToggleBtn) {
    themeToggleBtn.classList.remove("bx-sun");
    themeToggleBtn.setAttribute("aria-pressed", "false");
  }
  safeStorageSet("darkMode", null);
};

if (themeToggleBtn) {
  if (darkMode === "enabled") {
    enableDarkMode();
  } else {
    themeToggleBtn.setAttribute("aria-pressed", "false");
  }

  themeToggleBtn.addEventListener("click", () => {
    darkMode = safeStorageGet("darkMode");
    if (darkMode !== "enabled") {
      enableDarkMode();
    } else {
      disableDarkMode();
    }
  });
}

// Admin Lock Button Handler
const resolveMainPageUrl = (path) => {
  if (typeof window.sosaPageUrl === "function") return window.sosaPageUrl(path);
  const host = String(window.location.hostname || "").toLowerCase();
  const isLocal =
    window.location.protocol === "file:" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]";
  if (!isLocal) return path;
  const match = /^\/([a-z0-9-]+)(\?[^#]*)?(#.*)?$/i.exec(String(path || ""));
  if (!match) return path;
  return `/${match[1]}.html${match[2] || ""}${match[3] || ""}`;
};

const adminTriggerBtn = document.getElementById("adminTriggerBtn");
const adminLockIcon = document.getElementById("adminLockIcon");
const studioQuickLink = document.getElementById("studioQuickLink");

if (adminTriggerBtn) {
  const rootPrefix = window.location.pathname.includes("/articles/") ? "../" : "";
  const syncNavAdminState = (unlocked, invoiceOnly = false) => {
    if (adminLockIcon) {
      adminLockIcon.src = unlocked
        ? `${rootPrefix}assets/icons/aero/lock_open.png`
        : `${rootPrefix}assets/icons/aero/lock_closed.png`;
      adminLockIcon.alt = unlocked ? "Unlocked" : "Locked";
    }
    const adminLabel = unlocked
      ? invoiceOnly
        ? "Invoice Studio (Signed In)"
        : "Admin Mode (Active)"
      : "Admin Mode";
    adminTriggerBtn.setAttribute("data-nav-tooltip", adminLabel);
    adminTriggerBtn.setAttribute("aria-label", adminLabel);
    adminTriggerBtn.removeAttribute("title");
    if (studioQuickLink) {
      const studioLabel = invoiceOnly ? "Invoice Studio" : "Writing Studio";
      studioQuickLink.style.display = unlocked ? "inline-flex" : "none";
      studioQuickLink.href = resolveMainPageUrl(invoiceOnly ? "/studio#invoices" : "/studio");
      studioQuickLink.setAttribute("data-nav-tooltip", studioLabel);
      studioQuickLink.setAttribute("aria-label", studioLabel);
      studioQuickLink.removeAttribute("title");
    }
  };

  let hasAuth = false;
  if (typeof window.sosaHasStoredAuthToken === "function") {
    hasAuth = window.sosaHasStoredAuthToken();
  } else {
    try {
      hasAuth = Object.keys(localStorage).some((key) => {
        if (!key.includes("sb-") || !key.includes("-auth-token")) return false;
        try {
          const parsed = JSON.parse(localStorage.getItem(key) || "null");
          if (!parsed || !(parsed.access_token || parsed.refresh_token)) return false;
          if (parsed.expires_at && Number(parsed.expires_at) * 1000 < Date.now() - 60000 && !parsed.refresh_token) {
            return false;
          }
          return true;
        } catch (_) {
          return false;
        }
      });
    } catch (_) {
      hasAuth = false;
    }
  }

  if (hasAuth) {
    syncNavAdminState(true, false);
  }

  const syncFromSession = (session) => {
    const isInvOnly =
      typeof window.sosaIsInvoiceOnlySession === "function" &&
      window.sosaIsInvoiceOnlySession(session);
    syncNavAdminState(!!session, isInvOnly);
  };

  if (window.supabaseClient && window.supabaseClient.auth) {
    window.supabaseClient.auth
      .getSession()
      .then(({ data }) => syncFromSession(data && data.session))
      .catch(() => syncNavAdminState(false, false));
    window.supabaseClient.auth.onAuthStateChange((_ev, session) => {
      syncFromSession(session);
    });
  }

  adminTriggerBtn.addEventListener("click", () => {
    window.location.href = resolveMainPageUrl("/sosaspins");
  });
}

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
    e.preventDefault();
    window.location.href = resolveMainPageUrl("/sosaspins");
  }
});

// One-click email copy handler (e.g., About page inquiry chip)
(() => {
  const copyTimers = new WeakMap();

  const fallbackCopy = (text) => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    ta.style.pointerEvents = "none";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy-email]");
    if (!btn) return;
    const email = (btn.getAttribute("data-copy-email") || "").trim();
    if (!email) return;

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch (_) {
        copied = fallbackCopy(email);
      }
    } else {
      copied = fallbackCopy(email);
    }

    if (!copied) return;

    const existing = copyTimers.get(btn);
    if (existing) clearTimeout(existing);

    const icon = btn.querySelector("i");
    btn.classList.add("is-copied");
    btn.setAttribute("aria-label", `Copied ${email}`);
    btn.title = "Copied!";
    if (icon) {
      icon.classList.remove("bx-copy");
      icon.classList.add("bx-check");
    }

    const timer = setTimeout(() => {
      btn.classList.remove("is-copied");
      btn.setAttribute("aria-label", `Copy ${email}`);
      btn.title = "Copy email address";
      if (icon) {
        icon.classList.remove("bx-check");
        icon.classList.add("bx-copy");
      }
      copyTimers.delete(btn);
    }, 1800);
    copyTimers.set(btn, timer);
  });
})();
