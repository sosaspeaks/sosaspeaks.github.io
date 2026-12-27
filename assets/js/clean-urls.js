/**
 * SosaSpeaks — Clean Extensionless URLs Helper
 * - Production (GitHub Pages / sosaspeaks.org): tidies legacy .html URLs in the
 *   address bar via history.replaceState while preserving ?query and #hash.
 * - Local Dev (VS Code Live Server on 127.0.0.1 / localhost): resolves clean
 *   root-relative links (/studio, /sosaspins, /article?slug=...) to .html
 *   transparently so local previews never hit "Cannot GET /studio".
 */
(function initSosaCleanUrls(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaCleanUrls = api;
    root.sosaPageUrl = function sosaPageUrl(rawUrl) {
      return api.resolvePageUrl(rawUrl, typeof window !== "undefined" ? window.location : null);
    };
  }
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    api.bootBrowser(window, document);
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function buildCleanUrls() {
  const ROOT_PAGES = new Set([
    "index",
    "about",
    "article",
    "challenge",
    "crates",
    "genres",
    "lyrics",
    "sosacore",
    "sosaspins",
    "sotd",
    "stats",
    "studio",
    "top100"
  ]);

  function isLocalDevHost(loc) {
    if (!loc) return false;
    const protocol = String(loc.protocol || "").toLowerCase();
    if (protocol === "file:") return true;
    const host = String(loc.hostname || "").toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  }

  function splitUrlSuffix(rawUrl) {
    const str = String(rawUrl == null ? "" : rawUrl).trim();
    const match = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(str);
    return {
      path: match ? match[1] : str,
      search: match && match[2] ? match[2] : "",
      hash: match && match[3] ? match[3] : ""
    };
  }

  function isSkippableUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return true;
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.startsWith("#")) return true;
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return true; // http:, https:, mailto:, javascript:, etc.
    if (trimmed.startsWith("//")) return true;
    return false;
  }

  function extractRootSlug(pathPart) {
    const cleaned = pathPart.replace(/^\/+/, "");
    if (!cleaned) return "index";
    if (cleaned.includes("/")) return null;
    const base = cleaned.toLowerCase().replace(/\.html$/i, "");
    return ROOT_PAGES.has(base) ? base : null;
  }

  function toCleanUrl(rawUrl) {
    if (isSkippableUrl(rawUrl)) return rawUrl;
    const { path, search, hash } = splitUrlSuffix(rawUrl);
    const slug = extractRootSlug(path);
    if (!slug) return rawUrl;
    const cleanPath = slug === "index" ? "/" : `/${slug}`;
    return `${cleanPath}${search}${hash}`;
  }

  function toLocalHtmlUrl(rawUrl) {
    if (isSkippableUrl(rawUrl)) return rawUrl;
    const { path, search, hash } = splitUrlSuffix(rawUrl);
    const slug = extractRootSlug(path);
    if (!slug) return rawUrl;
    return `/${slug}.html${search}${hash}`;
  }

  function resolvePageUrl(rawUrl, loc) {
    return isLocalDevHost(loc) ? toLocalHtmlUrl(rawUrl) : toCleanUrl(rawUrl);
  }

  function getTidiedPathname(pathname) {
    if (typeof pathname !== "string") return null;
    const match = /^\/([a-z0-9-]+)\.html$/i.exec(pathname);
    if (!match) return null;
    const slug = match[1].toLowerCase();
    if (!ROOT_PAGES.has(slug)) return null;
    return slug === "index" ? "/" : `/${slug}`;
  }

  function bootBrowser(win, doc) {
    if (win.__sosaCleanUrlsBooted) return;
    win.__sosaCleanUrlsBooted = true;

    const local = isLocalDevHost(win.location);

    if (!local) {
      const tidied = getTidiedPathname(win.location.pathname);
      if (tidied && win.history && typeof win.history.replaceState === "function") {
        try {
          win.history.replaceState(null, "", `${tidied}${win.location.search}${win.location.hash}`);
        } catch (_) {}
      }
      return;
    }

    // Local VS Code Live Server shim: rewrite clean root anchor hrefs before browser navigation
    // (handles left-click, middle-click, Ctrl/Cmd+click, Shift+click, keyboard Enter, and right-click Open in New Tab)
    const rewriteAnchorForLocal = (target) => {
      const anchor = target && target.closest ? target.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download")) return null;
      const rawHref = anchor.getAttribute("href");
      if (isSkippableUrl(rawHref)) return null;
      const localHref = toLocalHtmlUrl(rawHref);
      if (localHref !== rawHref) {
        anchor.setAttribute("href", localHref);
      }
      return { anchor, localHref, changed: localHref !== rawHref };
    };

    const handlePreInteract = (ev) => {
      rewriteAnchorForLocal(ev.target);
    };

    doc.addEventListener("pointerdown", handlePreInteract, true);
    doc.addEventListener("mousedown", handlePreInteract, true);
    doc.addEventListener("focusin", handlePreInteract, true);

    // Fallback for programmatic anchor.click() calls that bypass pointer/focus events
    doc.addEventListener("click", (ev) => {
      if (ev.defaultPrevented) return;
      if (ev.button !== 0 || ev.altKey || ev.shiftKey) return;
      const res = rewriteAnchorForLocal(ev.target);
      if (!res || !res.changed) return;

      ev.preventDefault();
      const targetAttr = (res.anchor.getAttribute("target") || "").toLowerCase();
      if (targetAttr === "_blank" || ev.ctrlKey || ev.metaKey) {
        win.open(res.localHref, "_blank", "noopener");
      } else {
        win.location.href = res.localHref;
      }
    });
  }

  return {
    ROOT_PAGES,
    isLocalDevHost,
    toCleanUrl,
    toLocalHtmlUrl,
    resolvePageUrl,
    getTidiedPathname,
    bootBrowser
  };
});
