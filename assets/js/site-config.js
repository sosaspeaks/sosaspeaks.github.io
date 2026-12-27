/**
 * SosaSpeaks — Shared Site & Author Avatar Configuration
 * Update an author's avatar path here once to propagate across index.html,
 * article.html, studio.html, about.html, legacy static articles, and all
 * Supabase-backed articles automatically.
 */
(function (global) {
  "use strict";

  const AUTHOR_AVATARS = Object.freeze({
    Sosa: "assets/images/authors/sosaicon2.jpg",
    rawls: "assets/images/authors/rawlsicon1.jpg",
    "Antoné": "assets/images/authors/antoneicon1.jpg"
  });

  const DEFAULT_AUTHOR_AVATAR = AUTHOR_AVATARS.Sosa;

  function findCanonicalAvatar(name) {
    const clean = String(name || "").trim().toLowerCase();
    if (!clean) return "";
    for (const [key, val] of Object.entries(AUTHOR_AVATARS)) {
      if (key.toLowerCase() === clean) return val;
    }
    return "";
  }

  function resolveAuthorAvatar(authorName, storedUrl, basePrefix = "") {
    const canonical = findCanonicalAvatar(authorName);
    const raw = String(storedUrl || "").trim();
    const isLocalAuthorAsset =
      !raw || /^(?:\/|\.\.\/)*assets\/images\/authors\//i.test(raw);
    const chosen =
      canonical && isLocalAuthorAsset
        ? canonical
        : raw || canonical || DEFAULT_AUTHOR_AVATAR;

    if (!basePrefix || /^https?:\/\//i.test(chosen) || chosen.startsWith("/")) {
      return chosen;
    }
    return basePrefix + chosen.replace(/^(?:\.\.\/)+/, "");
  }

  function applyAuthorAvatars(root = document) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll("img[data-author-avatar]").forEach((img) => {
      const name =
        img.getAttribute("data-author-avatar") ||
        img.getAttribute("alt") ||
        "Sosa";
      const prefix = img.getAttribute("data-asset-prefix") || "";
      const resolved = resolveAuthorAvatar(name, "", prefix);
      if (resolved && img.getAttribute("src") !== resolved) {
        img.setAttribute("src", resolved);
      }
    });
  }

  const config = Object.freeze({
    AUTHOR_AVATARS,
    DEFAULT_AUTHOR_AVATAR,
    SOSA_ICON: AUTHOR_AVATARS.Sosa,
    resolveAuthorAvatar,
    applyAuthorAvatars
  });

  global.SOSA_SITE_CONFIG = config;

  if (typeof module === "object" && module.exports) {
    module.exports = config;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => applyAuthorAvatars(document));
    } else {
      applyAuthorAvatars(document);
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
