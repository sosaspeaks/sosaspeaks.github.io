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

// Category Filter (delegated vanilla ES6+ with race-safe debounce timer)
(() => {
  const duration = 200;
  let filterTimer = null;

  document.addEventListener("click", (e) => {
    const item = e.target.closest(".post-filter .filter-item");
    if (!item) return;

    const value = item.getAttribute("data-filter") || "all";
    document.querySelectorAll(".post-filter .filter-item").forEach((el) => {
      el.classList.toggle("active-filter", el === item);
    });

    const postGrid = document.querySelector(".post");
    if (!postGrid) return;

    if (filterTimer) {
      clearTimeout(filterTimer);
      filterTimer = null;
    }

    postGrid.classList.add("is-filtering");
    filterTimer = setTimeout(() => {
      filterTimer = null;
      document.querySelectorAll(".post-box").forEach((box) => {
        const shouldShow = value === "all" || box.classList.contains(value);
        box.classList.toggle("is-hidden", !shouldShow);
      });
      requestAnimationFrame(() => {
        postGrid.classList.remove("is-filtering");
      });
    }, duration);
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

// Loader (waits for window load + optional homepage Supabase feed readiness, bounded by a safety cap)
(() => {
  const loader = document.querySelector(".loader");
  if (!loader) return;

  const waitWindowLoad =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));

  const feedReady =
    window.__sosaHomeFeedReady && typeof window.__sosaHomeFeedReady.then === "function"
      ? window.__sosaHomeFeedReady.catch(() => {})
      : Promise.resolve();

  const LOADER_MAX_WAIT_MS = 2500;

  Promise.race([
    Promise.all([waitWindowLoad, feedReady]),
    new Promise((resolve) => setTimeout(resolve, LOADER_MAX_WAIT_MS))
  ]).then(() => {
    if (!loader.parentNode || loader.classList.contains("loader--hidden")) return;
    loader.classList.add("loader--hidden");
    const removeLoader = () => {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
    };
    loader.addEventListener("transitionend", removeLoader, { once: true });
    setTimeout(removeLoader, 1200);
  });
})();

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
