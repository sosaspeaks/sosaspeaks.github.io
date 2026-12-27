/**
 * SosaShared — Zero-Build Shared Utility Namespace for SosaSpins Portals
 * Centralizes HTML escaping, date parsing, storage URL normalization,
 * raster image extension/R2 upload helpers, memo HTML/media sanitization,
 * and the Aero memo media lightbox across sosaspins.js, challenge.js, sotd.js, and stats.js.
 */
(function (global) {
  "use strict";

  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const LEGACY_STORAGE_PREFIX =
    "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeToArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map((v) => String(v || "").trim()).filter(Boolean);
    if (typeof val === "string") {
      return val.split(",").map((s) => s.trim()).filter(Boolean);
    }
    const s = String(val).trim();
    return s ? [s] : [];
  }

  function parseLogDate(dateStr) {
    if (!dateStr) return 0;
    const raw = String(dateStr).trim();
    const parts = raw.split("/");
    if (parts.length === 3) {
      const m = parseInt(parts[0], 10);
      const d = parseInt(parts[1], 10);
      let y = parseInt(parts[2], 10);
      if (Number.isFinite(m) && Number.isFinite(d) && Number.isFinite(y)) {
        if (y < 100) y += 2000;
        return new Date(y, m - 1, d).getTime();
      }
    }
    const isoParts = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoParts) {
      return new Date(
        parseInt(isoParts[1], 10),
        parseInt(isoParts[2], 10) - 1,
        parseInt(isoParts[3], 10)
      ).getTime();
    }
    const ts = Date.parse(raw);
    return Number.isFinite(ts) ? ts : 0;
  }

  function isHostedAssetUrl(url) {
    const u = String(url || "").trim();
    return u.includes("assets.sosaspeaks.org");
  }

  function isR2AssetUrl(url) {
    return /^https:\/\/assets\.sosaspeaks\.org\//i.test(String(url || "").trim());
  }

  function isR2CorsAllowedOrigin() {
    const origin =
      typeof global !== "undefined" && global.location ? String(global.location.origin || "") : "";
    return origin === "https://sosaspeaks.org" || origin === "https://sosaspeaks.github.io";
  }

  function r2CrossOriginAttr(url) {
    return isR2AssetUrl(url) && isR2CorsAllowedOrigin() ? ' crossorigin="anonymous"' : "";
  }

  function normalizeLegacyStorageUrl(url) {
    if (!url) return url;
    const raw = String(url).trim();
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

  /**
   * Maps an R2 cover URL (`https://assets.sosaspeaks.org/covers/<stem>.<ext>`)
   * to its side-by-side 360px WebP thumbnail (`.../covers/thumbs/<stem>.webp`).
   * Animated GIF covers (e.g. Dariacore series) and non-R2 URLs pass through untouched.
   */
  function getCoverThumbUrl(url) {
    const normalized = normalizeLegacyStorageUrl(url);
    if (!normalized || typeof normalized !== "string") return normalized || "";
    const trimmed = normalized.trim();
    const match = trimmed.match(/^https:\/\/assets\.sosaspeaks\.org\/covers\/([^/?#]+)$/i);
    if (!match) return trimmed;
    const filename = match[1];
    const dotIdx = filename.lastIndexOf(".");
    const ext = dotIdx > 0 ? filename.slice(dotIdx + 1).toLowerCase() : "";
    if (ext === "gif") return trimmed;
    const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
    if (!stem) return trimmed;
    return `${R2_PUBLIC_BASE}/covers/thumbs/${stem}.webp`;
  }

  /**
   * Two-stage image error fallback: if a thumbnail URL 404s (e.g. before backfill),
   * falls back once to `data-full-src` (the untouched original), then to placeholder.
   */
  function handleCoverImgError(img, placeholder = "assets/images/spins/placeholder.png") {
    if (!img) return;
    const fullSrc = img.getAttribute("data-full-src");
    if (fullSrc && img.src !== fullSrc) {
      img.removeAttribute("data-full-src");
      img.src = fullSrc;
      return;
    }
    img.onerror = null;
    img.src = placeholder;
    img.classList.add("is-loaded");
  }

  async function createCoverThumbBlob(blobOrFile, maxSize = 360, quality = 0.82) {
    try {
      if (!blobOrFile || typeof document === "undefined") return null;
      const type = String(blobOrFile.type || "").toLowerCase();
      const name = String(blobOrFile.name || "").toLowerCase();
      if (type.includes("gif") || name.endsWith(".gif") || type.includes("svg")) return null;
      // Inspect magic bytes too so mislabeled .jpg/.png animated GIFs are never flattened
      if (typeof blobOrFile.slice === "function") {
        const headBuf = await blobOrFile.slice(0, 6).arrayBuffer();
        const headBytes = new Uint8Array(headBuf);
        if (
          headBytes.length >= 6 &&
          headBytes[0] === 0x47 &&
          headBytes[1] === 0x49 &&
          headBytes[2] === 0x46 &&
          headBytes[3] === 0x38
        ) {
          return null;
        }
      }

      let width = 0;
      let height = 0;
      let drawSource = null;
      let cleanup = () => {};

      if (typeof createImageBitmap === "function") {
        const bmp = await createImageBitmap(blobOrFile);
        width = bmp.width;
        height = bmp.height;
        drawSource = bmp;
        cleanup = () => {
          try { bmp.close(); } catch (_) {}
        };
      } else {
        const objUrl = URL.createObjectURL(blobOrFile);
        cleanup = () => URL.revokeObjectURL(objUrl);
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objUrl;
        });
        width = img.naturalWidth;
        height = img.naturalHeight;
        drawSource = img;
      }

      try {
        if (!width || !height) return null;
        const scale = Math.min(1, maxSize / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(drawSource, 0, 0, targetW, targetH);

        const webpBlob = await new Promise((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/webp", quality)
        );
        if (!webpBlob || webpBlob.type !== "image/webp") return null;
        return webpBlob;
      } finally {
        cleanup();
      }
    } catch (_) {
      return null;
    }
  }

  // Raster image extensions only (SVG excluded to match Worker/Storage policy)
  function getImageExtFromMime(mime, fallbackName = "") {
    const m = String(mime || "").toLowerCase();
    if (m.includes("gif")) return "gif";
    if (m.includes("png")) return "png";
    if (m.includes("webp")) return "webp";
    if (m.includes("avif")) return "avif";
    if (m.includes("jpeg") || m.includes("jpg")) return "jpg";
    const cleanUrl = String(fallbackName || "").split("?")[0].split("#")[0];
    const nameExt = (cleanUrl.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return ["gif", "png", "webp", "avif", "jpg", "jpeg"].includes(nameExt) ? nameExt : "jpg";
  }

  function sanitizeMemoImageUrl(rawUrl) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "";
    if (/^https?:\/\/[^\s"'<>]+$/i.test(clean)) {
      return normalizeLegacyStorageUrl(clean);
    }
    if (/^(?:\.\.\/)?assets\/[^\s"'<>]+$/i.test(clean)) {
      return clean.replace(/^\.\.\//, "");
    }
    return "";
  }

  function isLikelyGifUrl(url) {
    const u = String(url || "").toLowerCase();
    return /\.gif(?:$|\?|#)/.test(u) || u.includes("giphy.com/") || u.includes("tenor.com/");
  }

  function parseMemoImageSizeSpec(rawSpec) {
    const s = String(rawSpec || "").trim().toLowerCase();
    if (!s) return null;
    if (s === "xs" || s === "xsmall") return { preset: "xs", token: "xs", widthCss: "150px", isCustom: false };
    if (s === "sm" || s === "small") return { preset: "sm", token: "sm", widthCss: "220px", isCustom: false };
    if (s === "md" || s === "medium") return { preset: "md", token: "md", widthCss: "420px", isCustom: false };
    if (s === "lg" || s === "large") return { preset: "lg", token: "lg", widthCss: "620px", isCustom: false };
    if (s === "full" || s === "100%") return { preset: "full", token: "full", widthCss: "100%", isCustom: false };
    const pxMatch = s.match(/^(\d{2,4})px$/);
    if (pxMatch) {
      const n = Math.min(900, Math.max(80, parseInt(pxMatch[1], 10)));
      return { preset: "custom", token: `${n}px`, widthCss: `${n}px`, isCustom: true };
    }
    const pctMatch = s.match(/^(\d{2,3})%$/);
    if (pctMatch) {
      const n = Math.min(100, Math.max(20, parseInt(pctMatch[1], 10)));
      return { preset: "custom", token: `${n}%`, widthCss: `${n}%`, isCustom: true };
    }
    return null;
  }

  function parseMemoImageTokenPayload(payload) {
    const parts = String(payload || "").split("|").map((p) => p.trim());
    const url = parts[0] || "";
    let sizeSpec = null;
    const capParts = [];
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      if (!sizeSpec) {
        const parsedSize = parseMemoImageSizeSpec(part);
        if (parsedSize) {
          sizeSpec = parsedSize;
          continue;
        }
      }
      capParts.push(part);
    }
    return { url, caption: capParts.join(" | "), sizeSpec };
  }

  function parseMemoMarkdownAlt(rawAlt) {
    const parts = String(rawAlt || "").split("|").map((p) => p.trim());
    let sizeSpec = null;
    const capParts = [];
    for (const part of parts) {
      if (!part) continue;
      if (!sizeSpec) {
        const parsedSize = parseMemoImageSizeSpec(part);
        if (parsedSize) {
          sizeSpec = parsedSize;
          continue;
        }
      }
      capParts.push(part);
    }
    return { caption: capParts.join(" | "), sizeSpec };
  }

  function renderMemoMediaFigure(rawUrl, rawCaption = "", rawSizeSpec = null) {
    const safeUrl = sanitizeMemoImageUrl(rawUrl);
    if (!safeUrl) return "";
    const caption = String(rawCaption || "").trim();
    const sizeSpec = typeof rawSizeSpec === "string" ? parseMemoImageSizeSpec(rawSizeSpec) : rawSizeSpec;
    const sizeClass = sizeSpec ? `is-size-${sizeSpec.preset}` : "is-size-md";
    const styleAttr = sizeSpec && sizeSpec.isCustom ? ` style="--memo-img-w:${sizeSpec.widthCss};"` : "";
    const gifBadge = isLikelyGifUrl(safeUrl)
      ? `<span class="memo-embed-gif-badge" aria-hidden="true">GIF</span>`
      : "";
    const escapedUrl = escapeHtml(safeUrl);
    const escapedCap = escapeHtml(caption);
    const capHtml = caption ? `<figcaption class="memo-embed-caption">${escapedCap}</figcaption>` : "";
    return `<figure class="memo-embed-media ${sizeClass}"${styleAttr} data-memo-media-src="${escapedUrl}" data-memo-media-cap="${escapedCap}"><div class="memo-embed-img-wrap" onclick="event.stopPropagation(); window.openMemoMediaLightbox && window.openMemoMediaLightbox(this.parentElement.dataset.memoMediaSrc, this.parentElement.dataset.memoMediaCap);" title="Click to expand">${gifBadge}<img src="${escapedUrl}" alt="${escapedCap || "Memo image"}" loading="lazy" decoding="async" onerror="this.closest('.memo-embed-media')?.classList.add('is-broken')"></div>${capHtml}</figure>`;
  }

  const MEMO_BLOCK_ALLOWED_TAGS = new Set([
    "b", "strong", "i", "em", "u", "s", "del", "br", "p", "div", "span",
    "small", "sub", "sup", "blockquote", "bilingual", "a", "ul", "ol", "li"
  ]);

  const MEMO_INLINE_ALLOWED_TAGS = new Set([
    "b", "strong", "i", "em", "u", "s", "del", "br", "p", "div", "span",
    "small", "sub", "sup", "a"
  ]);

  const MEMO_DANGEROUS_TAGS = new Set(["script", "style", "iframe", "object", "embed", "svg"]);

  function sanitizeMemoBlockHtml(htmlFragment) {
    const doc = new DOMParser().parseFromString(`<div>${String(htmlFragment || "")}</div>`, "text/html");
    const cleanNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent);
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      const tag = node.tagName.toLowerCase();
      if (MEMO_DANGEROUS_TAGS.has(tag)) return "";
      const inner = Array.from(node.childNodes).map(cleanNode).join("");
      if (!MEMO_BLOCK_ALLOWED_TAGS.has(tag)) return inner;
      if (tag === "br") return "<br>";
      const attrsOut = [];
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        const val = String(attr.value || "").trim();
        if (name.startsWith("on") || name === "style") continue;
        if (name === "href" && tag === "a") {
          if (/^(https?:\/\/|\/?(?:sosaspins|sosacore|lyrics|article|challenge|crates|genres|top100|stats|sotd|about|studio)(?:\.html)?(?:[/?#]|$)|#)/i.test(val)) {
            attrsOut.push(`href="${escapeHtml(val)}" target="_blank" rel="noopener noreferrer"`);
          }
        } else if (
          name === "data-song" ||
          name === "data-track" ||
          name === "data-from" ||
          name === "title" ||
          name === "class" ||
          name === "lang"
        ) {
          attrsOut.push(`${name}="${escapeHtml(val)}"`);
        }
      }
      return `<${tag}${attrsOut.length ? " " + attrsOut.join(" ") : ""}>${inner}</${tag}>`;
    };
    return doc.body.firstChild ? Array.from(doc.body.firstChild.childNodes).map(cleanNode).join("") : "";
  }

  function sanitizeMemoInlineTag(tagHtml) {
    const m = String(tagHtml || "").match(/^<\s*(\/?)\s*([a-z0-9-]+)([^>]*)>$/i);
    if (!m) return "";
    const isClose = !!m[1];
    const tag = m[2].toLowerCase();
    if (!MEMO_INLINE_ALLOWED_TAGS.has(tag)) return "";
    if (isClose) return tag === "br" ? "" : `</${tag}>`;
    if (tag === "br") return "<br>";
    if (tag === "a") {
      const hrefM = m[3].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const href = (hrefM ? (hrefM[1] || hrefM[2] || "") : "").trim();
      if (/^(https?:\/\/|\/?(?:sosaspins|sosacore|lyrics|article|challenge|crates|genres|top100|stats|sotd|about|studio)(?:\.html)?(?:[/?#]|$)|#)/i.test(href)) {
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">`;
      }
      return "<a>";
    }
    return `<${tag}>`;
  }

  function isLikelyInlineQuote(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return true;
    const words = text.split(/\s+/).filter(Boolean);
    if (/^[a-z]/.test(text)) return true;
    if (/…|\.{2,}/.test(text)) return true;
    if (text.endsWith("?")) return true;
    if (text.includes(",") && words.length >= 4) return true;
    if (words.length >= 7 || text.length >= 48) return true;
    return false;
  }

  let memoLightboxEl = null;
  let memoLightboxKeyBound = false;

  function closeMemoMediaLightbox() {
    if (!memoLightboxEl) return;
    memoLightboxEl.classList.remove("is-open");
    setTimeout(() => {
      if (memoLightboxEl && !memoLightboxEl.classList.contains("is-open")) {
        memoLightboxEl.style.display = "none";
      }
    }, 180);
  }

  function openMemoMediaLightbox(src, caption = "") {
    const safeUrl = sanitizeMemoImageUrl(src);
    if (!safeUrl) return;
    if (!memoLightboxEl) {
      memoLightboxEl = document.getElementById("sosaMemoLightbox");
    }
    if (!memoLightboxEl) {
      memoLightboxEl = document.createElement("div");
      memoLightboxEl.id = "sosaMemoLightbox";
      memoLightboxEl.className = "memo-media-lightbox";
      memoLightboxEl.setAttribute("role", "dialog");
      memoLightboxEl.setAttribute("aria-modal", "true");
      memoLightboxEl.setAttribute("aria-label", "Expanded memo media");
      memoLightboxEl.innerHTML = `
        <div class="memo-lightbox-window">
          <div class="memo-lightbox-titlebar">
            <span class="memo-lightbox-title"><i class="bx bx-image"></i> <span id="memoLightboxLabel">Image Preview</span></span>
            <button type="button" class="memo-lightbox-close" id="memoLightboxCloseBtn" aria-label="Close preview">&times;</button>
          </div>
          <div class="memo-lightbox-stage">
            <img id="memoLightboxImg" alt="">
            <div class="memo-lightbox-caption" id="memoLightboxCaption"></div>
          </div>
        </div>
      `;
      document.body.appendChild(memoLightboxEl);
      memoLightboxEl.addEventListener("click", (e) => {
        if (e.target === memoLightboxEl) closeMemoMediaLightbox();
      });
      memoLightboxEl.querySelector("#memoLightboxCloseBtn")?.addEventListener("click", closeMemoMediaLightbox);
    }
    if (!memoLightboxKeyBound) {
      memoLightboxKeyBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && memoLightboxEl && memoLightboxEl.classList.contains("is-open")) {
          closeMemoMediaLightbox();
        }
      });
    }
    const imgEl = memoLightboxEl.querySelector("#memoLightboxImg");
    const capEl = memoLightboxEl.querySelector("#memoLightboxCaption");
    const lblEl = memoLightboxEl.querySelector("#memoLightboxLabel");
    if (imgEl) {
      imgEl.src = safeUrl;
      imgEl.alt = caption || "Expanded memo media";
    }
    if (lblEl) lblEl.textContent = isLikelyGifUrl(safeUrl) ? "GIF Preview" : "Image Preview";
    if (capEl) {
      capEl.textContent = caption || "";
      capEl.style.display = caption ? "block" : "none";
    }
    memoLightboxEl.style.display = "flex";
    requestAnimationFrame(() => memoLightboxEl.classList.add("is-open"));
  }

  async function r2UploadBlob({ endpoint, token, blobOrFile, folder = "covers", filename = "upload.jpg", exactFilename = false }) {
    if (!blobOrFile) throw new Error("No image file provided.");
    if (!token) throw new Error("Admin authentication required to upload images to R2.");
    const form = new FormData();
    form.append("file", blobOrFile, filename);
    form.append("folder", folder);
    form.append("filename", filename);
    if (exactFilename) {
      form.append("exactFilename", "true");
    }

    if (folder === "covers") {
      const thumbBlob = await createCoverThumbBlob(blobOrFile, 360, 0.82);
      if (thumbBlob) {
        form.append("thumb", thumbBlob, "thumb.webp");
      }
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.url) {
      throw new Error(payload.error || `R2 upload failed (HTTP ${res.status})`);
    }
    return payload.url;
  }

  async function r2MirrorUrl({ endpoint, token, sourceUrl, folder = "covers", filename = "upload.jpg" }) {
    if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl) || isHostedAssetUrl(sourceUrl)) {
      return sourceUrl;
    }
    if (!token) throw new Error("Admin authentication required to upload images to R2.");

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ sourceUrl, folder, filename })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.url) {
      throw new Error(payload.error || `R2 mirror upload failed (HTTP ${res.status})`);
    }

    // Best-effort side-by-side thumb generation for mirrored static covers (skips .gif)
    if (folder === "covers" && !isLikelyGifUrl(payload.url) && isR2CorsAllowedOrigin()) {
      const uploadedKey = String(payload.key || "");
      const baseName = uploadedKey.replace(/^covers\//i, "");
      const dotIdx = baseName.lastIndexOf(".");
      const stem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
      if (stem && !stem.includes("/")) {
        fetch(payload.url, { mode: "cors" })
          .then((r) => (r.ok ? r.blob() : null))
          .then((blob) => (blob ? createCoverThumbBlob(blob, 360, 0.82) : null))
          .then((thumbBlob) => {
            if (!thumbBlob) return;
            return r2UploadBlob({
              endpoint,
              token,
              blobOrFile: thumbBlob,
              folder: "covers/thumbs",
              filename: `${stem}.webp`,
              exactFilename: true
            });
          })
          .catch(() => {});
      }
    }

    return payload.url;
  }

  function extractR2CoverKey(url) {
    const normalized = normalizeLegacyStorageUrl(url);
    if (!normalized || typeof normalized !== "string") return "";
    const match = normalized.trim().match(/^https:\/\/assets\.sosaspeaks\.org\/(covers\/[^/?#]+)$/i);
    return match ? match[1] : "";
  }

  async function r2DeleteKeys({ endpoint, token, keys }) {
    const list = Array.isArray(keys) ? keys.map((k) => String(k || "").trim()).filter(Boolean) : [];
    if (list.length === 0) return { ok: true, deleted: [], skipped: [] };
    if (!token) throw new Error("Admin authentication required to delete R2 assets.");

    let deleteEndpoint = String(endpoint || "https://upload.sosaspeaks.org/upload").trim();
    deleteEndpoint = deleteEndpoint.replace(/\/upload\/?$/i, "").replace(/\/+$/, "") + "/delete";

    const res = await fetch(deleteEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ keys: list })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.ok) {
      const err = new Error(payload.error || `R2 delete failed (HTTP ${res.status})`);
      err.httpStatus = res.status;
      throw err;
    }
    return payload;
  }

  const _loadedScripts = new Map();
  const _loadedStyles = new Map();

  function loadScriptOnce(src) {
    const key = String(src || "").trim();
    if (!key) return Promise.resolve();
    if (_loadedScripts.has(key)) return _loadedScripts.get(key);
    const p = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${key}"]`);
      if (existing) return resolve();
      const s = document.createElement("script");
      s.src = key;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => {
        _loadedScripts.delete(key);
        reject(new Error(`Failed to load script: ${key}`));
      };
      document.body.appendChild(s);
    });
    _loadedScripts.set(key, p);
    return p;
  }

  function loadStylesheetOnce(href) {
    const key = String(href || "").trim();
    if (!key) return Promise.resolve();
    if (_loadedStyles.has(key)) return _loadedStyles.get(key);
    const p = new Promise((resolve, reject) => {
      const existing = document.querySelector(`link[rel="stylesheet"][href="${key}"]`);
      if (existing) return resolve();
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = key;
      link.onload = () => resolve();
      link.onerror = () => {
        _loadedStyles.delete(key);
        reject(new Error(`Failed to load stylesheet: ${key}`));
      };
      document.head.appendChild(link);
    });
    _loadedStyles.set(key, p);
    return p;
  }

  const api = Object.freeze({
    R2_PUBLIC_BASE,
    escapeHtml,
    safeToArray,
    parseLogDate,
    isHostedAssetUrl,
    isR2AssetUrl,
    r2CrossOriginAttr,
    normalizeLegacyStorageUrl,
    getCoverThumbUrl,
    handleCoverImgError,
    createCoverThumbBlob,
    getImageExtFromMime,
    sanitizeMemoImageUrl,
    isLikelyGifUrl,
    parseMemoImageSizeSpec,
    parseMemoImageTokenPayload,
    parseMemoMarkdownAlt,
    renderMemoMediaFigure,
    sanitizeMemoBlockHtml,
    sanitizeMemoInlineTag,
    isLikelyInlineQuote,
    openMemoMediaLightbox,
    closeMemoMediaLightbox,
    r2UploadBlob,
    r2MirrorUrl,
    extractR2CoverKey,
    r2DeleteKeys,
    loadScriptOnce,
    loadStylesheetOnce
  });

  global.SosaShared = api;
  global.sosaCoverFallback = handleCoverImgError;
  global.openMemoMediaLightbox = openMemoMediaLightbox;
  global.closeMemoMediaLightbox = closeMemoMediaLightbox;
})(window);
