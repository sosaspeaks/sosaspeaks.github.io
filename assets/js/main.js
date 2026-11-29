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

// Loader
window.addEventListener("load", () => {
  const loader = document.querySelector(".loader");
  if (!loader) return;

  loader.classList.add("loader--hidden");

  loader.addEventListener("transitionend", () => {
    if (loader.parentNode) {
      loader.parentNode.removeChild(loader);
    }
  });
});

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
const adminTriggerBtn = document.getElementById("adminTriggerBtn");
const adminLockIcon = document.getElementById("adminLockIcon");
const studioQuickLink = document.getElementById("studioQuickLink");

if (adminTriggerBtn) {
  const rootPrefix = window.location.pathname.includes("/articles/") ? "../" : "";
  const syncNavAdminState = (unlocked) => {
    if (adminLockIcon) {
      adminLockIcon.src = unlocked
        ? `${rootPrefix}assets/icons/aero/lock_open.png`
        : `${rootPrefix}assets/icons/aero/lock_closed.png`;
      adminLockIcon.alt = unlocked ? "Unlocked" : "Locked";
    }
    adminTriggerBtn.title = unlocked ? "Admin Mode (Active)" : "Admin Mode";
    if (studioQuickLink) {
      studioQuickLink.style.display = unlocked ? "inline-flex" : "none";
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
    syncNavAdminState(true);
  }

  if (window.supabaseClient && window.supabaseClient.auth) {
    window.supabaseClient.auth
      .getSession()
      .then(({ data }) => syncNavAdminState(!!(data && data.session)))
      .catch(() => syncNavAdminState(false));
    window.supabaseClient.auth.onAuthStateChange((_ev, session) => {
      syncNavAdminState(!!session);
    });
  }

  adminTriggerBtn.addEventListener("click", () => {
    window.location.href = `${rootPrefix}sosaspins.html`;
  });
}

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
    e.preventDefault();
    const rootPrefix = window.location.pathname.includes("/articles/") ? "../" : "";
    window.location.href = `${rootPrefix}sosaspins.html`;
  }
});
