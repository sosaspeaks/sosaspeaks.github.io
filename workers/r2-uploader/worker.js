const CACHE_CONTROL = "public, max-age=31536000, immutable";
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_REMOTE_REDIRECTS = 4;
const REMOTE_FETCH_TIMEOUT_MS = 12000;
const AUTH_FETCH_TIMEOUT_MS = 8000;
const MAX_BATCH_TRACKS = 50;
const MAX_SC_PER_TRACK_LOOKUPS = 20;
const MAX_SUBREQUESTS_PER_INVOCATION = 40;
const YOUTUBE_FETCH_TIMEOUT_MS = 5000;
const JWT_CACHE_TTL_SECONDS = 60;
const SC_CLIENT_ID_CACHE_TTL_SECONDS = 6 * 60 * 60;
const TRACK_LOOKUP_CACHE_TTL_SECONDS = 60 * 60;
const ALLOWED_FOLDERS = new Set(["covers", "covers/thumbs", "artists", "article-images"]);
const MAX_THUMB_BYTES = 2 * 1024 * 1024;

function getDefaultCache() {
  try {
    return typeof caches !== "undefined" && caches && caches.default ? caches.default : null;
  } catch {
    return null;
  }
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function createSubrequestBudget(limit = MAX_SUBREQUESTS_PER_INVOCATION) {
  return { used: 0, limit };
}

function consumeSubrequest(budget) {
  if (!budget) return true;
  if (budget.used >= budget.limit) return false;
  budget.used++;
  return true;
}

// Raster image allowlist only (SVG intentionally excluded to prevent stored XSS)
const EXT_FROM_MIME = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
};

function isHostDomain(hostname, domain) {
  const host = String(hostname || "").toLowerCase();
  const d = String(domain || "").toLowerCase();
  return host === d || host.endsWith("." + d);
}

function detectRasterMimeFromBytes(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // AVIF: ISO BMFF box with "ftyp" at offset 4 and avif/avis brand in box header
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const headerLen = Math.min(bytes.length, 64);
    let ascii = "";
    for (let i = 8; i < headerLen; i++) {
      ascii += String.fromCharCode(bytes[i]);
    }
    if (ascii.includes("avif") || ascii.includes("avis")) {
      return "image/avif";
    }
  }

  return null;
}

function isPrivateOrBlockedHostname(rawHost) {
  let host = String(rawHost || "").trim().toLowerCase();
  if (!host) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    host = host.slice(1, -1);
  }
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return true;
  }

  // Block integer/hex/octal obfuscated IPv4 literals (e.g. 2130706433, 0x7f000001)
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) return true;

  // IPv4 literal check
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map((n) => parseInt(n, 10));
    if ([a, b, c, d].some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  // IPv6 literal check
  if (host.includes(":")) {
    if (
      host === "::" ||
      host === "::1" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("ff") ||
      host.startsWith("::ffff:") ||
      host.startsWith("0:0:0:0:0:ffff:")
    ) {
      return true;
    }
  }

  return false;
}

function isSafePublicImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== "80" && parsed.port !== "443") return null;
    if (isPrivateOrBlockedHostname(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function readStreamWithLimit(body, maxBytes) {
  if (!body || typeof body.getReader !== "function") {
    return new Uint8Array(0).buffer;
  }
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("Payload exceeds maximum allowed size").catch(() => {});
        const err = new Error("Remote image exceeds 15 MB limit.");
        err.httpStatus = 413;
        throw err;
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {}
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

async function fetchSafeRemoteImage(sourceUrl) {
  let currentUrl = isSafePublicImageUrl(sourceUrl);
  if (!currentUrl) {
    const err = new Error("Invalid or disallowed sourceUrl.");
    err.httpStatus = 400;
    throw err;
  }

  let res = null;
  for (let hop = 0; hop <= MAX_REMOTE_REDIRECTS; hop++) {
    res = await fetch(currentUrl.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SosaSpinsR2/1.0)" },
      redirect: "manual",
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("Location");
      if (res.body) {
        await res.body.cancel().catch(() => {});
      }
      if (!location || hop === MAX_REMOTE_REDIRECTS) {
        const err = new Error("Too many or invalid redirects while fetching remote image.");
        err.httpStatus = 502;
        throw err;
      }
      let nextUrl;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        const err = new Error("Invalid redirect URL.");
        err.httpStatus = 502;
        throw err;
      }
      const validated = isSafePublicImageUrl(nextUrl);
      if (!validated) {
        const err = new Error("Redirect target is not a permitted public URL.");
        err.httpStatus = 400;
        throw err;
      }
      currentUrl = validated;
      continue;
    }
    break;
  }

  if (!res || !res.ok) {
    const err = new Error(`Remote fetch failed: HTTP ${res ? res.status : "unknown"}`);
    err.httpStatus = 502;
    throw err;
  }

  const declaredLen = parseInt(res.headers.get("Content-Length") || "", 10);
  if (Number.isFinite(declaredLen) && declaredLen > MAX_UPLOAD_BYTES) {
    if (res.body) {
      await res.body.cancel().catch(() => {});
    }
    const err = new Error("Remote image exceeds 15 MB limit.");
    err.httpStatus = 413;
    throw err;
  }

  const remoteCt = (res.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (remoteCt === "image/svg+xml") {
    if (res.body) await res.body.cancel().catch(() => {});
    const err = new Error("SVG uploads are not permitted.");
    err.httpStatus = 415;
    throw err;
  }
  if (remoteCt && !remoteCt.startsWith("image/") && remoteCt !== "application/octet-stream" && remoteCt !== "binary/octet-stream") {
    if (res.body) await res.body.cancel().catch(() => {});
    const err = new Error(`Unsupported remote content-type: ${remoteCt}`);
    err.httpStatus = 415;
    throw err;
  }

  const bytes = await readStreamWithLimit(res.body, MAX_UPLOAD_BYTES);
  return { bytes, finalUrl: currentUrl.toString() };
}

function generateShortHexSuffix() {
  const arr = new Uint8Array(4);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function parseAllowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isLocalDevOrigin(origin) {
  return /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(String(origin || "").trim());
}

function buildCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = parseAllowedOrigins(env);
  const originPermitted = Boolean(origin && (allowed.includes(origin) || isLocalDevOrigin(origin)));
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (originPermitted) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return { headers, isAllowedOrigin: !origin || originPermitted };
}

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
    },
  });
}

function sanitizeFilename(rawName, verifiedMime) {
  const cleaned = String(rawName || "upload")
    .split("/")
    .pop()
    .split("?")[0]
    .replace(/[^a-zA-Z0-9_.-]/g, "_")
    .replace(/\.+/g, ".");
  const parts = cleaned.split(".");
  if (parts.length > 1) parts.pop();
  const ext = EXT_FROM_MIME[verifiedMime] || "jpg";
  const stem = parts.join("_").replace(/^_+|_+$/g, "").slice(0, 120) || "asset";
  return `${stem}.${ext}`;
}

async function verifyAdminJwt(request, env) {
  const adminEmails = String(env.ADMIN_EMAIL || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (adminEmails.length === 0) {
    return { ok: false, status: 500, error: "Worker ADMIN_EMAIL secret is not configured." };
  }

  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Missing Bearer token." };
  }

  // Briefly cache verified admin JWTs (<= 60s) keyed by token SHA-256 to avoid N Supabase Auth round-trips during batch syncs
  const cache = getDefaultCache();
  let cacheKeyReq = null;
  if (cache) {
    try {
      const tokenHash = await sha256Hex(authHeader);
      cacheKeyReq = new Request(`https://cache.sosaspeaks.internal/auth-jwt/${tokenHash}`, { method: "GET" });
      const cachedRes = await cache.match(cacheKeyReq);
      if (cachedRes) {
        const cachedPayload = await cachedRes.json().catch(() => null);
        const cachedEmail = String(cachedPayload?.email || "").trim().toLowerCase();
        if (cachedEmail && adminEmails.includes(cachedEmail)) {
          return { ok: true, user: { email: cachedEmail }, cached: true };
        }
      }
    } catch {
      // ignore Cache API errors and verify directly
    }
  }

  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: authHeader,
    },
    signal: AbortSignal.timeout(AUTH_FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    return { ok: false, status: 401, error: "Invalid or expired Supabase session." };
  }

  const user = await res.json();
  const email = String(user?.email || "").trim().toLowerCase();
  if (!email || !adminEmails.includes(email)) {
    return { ok: false, status: 403, error: "Forbidden: admin email mismatch." };
  }
  if (cache && cacheKeyReq) {
    try {
      await cache.put(
        cacheKeyReq,
        new Response(JSON.stringify({ email }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${JWT_CACHE_TTL_SECONDS}`,
          },
        })
      );
    } catch {
      // non-fatal cache write failure
    }
  }
  return { ok: true, user };
}

const ALLOWED_SEED_HOSTS = [
  "bandcamp.com",
  "youtube.com",
  "youtu.be",
  "soundcloud.com",
];

const RESOLVE_FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

function isAllowedSeedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_SEED_HOSTS.some((domain) => host === domain || host.endsWith("." + domain));
  } catch {
    return false;
  }
}

function decodeHtmlEntities(input) {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : _;
    });
}

function normalizeTextForMatch(input) {
  return decodeHtmlEntities(String(input || ""))
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\((?:feat\.?|ft\.?|with)\s+[^)]*\)/gi, " ")
    .replace(/\[(?:feat\.?|ft\.?|with)\s+[^\]]*\]/gi, " ")
    .replace(/\((?:\d{4}\s+)?(?:remaster(?:ed)?|deluxe|explicit|clean|bonus track|album version|single version|radio edit|audio|official[^)]*|lyric[^)]*)\)/gi, " ")
    .replace(/\[(?:\d{4}\s+)?(?:remaster(?:ed)?|deluxe|explicit|clean|bonus track|official[^\]]*|lyric[^\]]*|audio)\]/gi, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleSimilarityScore(targetTitle, candidateTitle, artistName = "") {
  const normA = normalizeTextForMatch(targetTitle);
  let normB = normalizeTextForMatch(candidateTitle);
  const normArtist = normalizeTextForMatch(artistName);
  if (!normA || !normB) return 0;

  // Strip leading "Artist - " prefix commonly used on YouTube titles
  if (normArtist && normB.startsWith(normArtist + " ")) {
    const stripped = normB.slice(normArtist.length).trim();
    if (stripped.length >= 2) normB = stripped;
  }

  if (normA === normB) return 1.0;
  if (normB.includes(normA) || normA.includes(normB)) {
    const minLen = Math.min(normA.length, normB.length);
    const maxLen = Math.max(normA.length, normB.length);
    if (minLen / maxLen >= 0.55) return 0.88;
  }

  const tokensA = new Set(normA.split(" ").filter(Boolean));
  const tokensB = new Set(normB.split(" ").filter(Boolean));
  if (!tokensA.size || !tokensB.size) return 0;

  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++;
  }
  const jaccard = overlap / (tokensA.size + tokensB.size - overlap);
  const recall = overlap / tokensA.size;
  return Number((jaccard * 0.55 + recall * 0.45).toFixed(4));
}

function parseDurationToSeconds(val) {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) return Math.round(val);
  const str = String(val || "").trim();
  if (!str) return null;
  if (/^\d+$/.test(str)) {
    const n = parseInt(str, 10);
    return n > 0 ? n : null;
  }
  const parts = str.split(":").map((p) => parseInt(p.trim(), 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function formatSecondsText(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "";
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function parseIso8601Duration(iso) {
  const m = String(iso || "").match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return null;
  const h = parseInt(m[1] || "0", 10);
  const min = parseInt(m[2] || "0", 10);
  const s = parseInt(m[3] || "0", 10);
  const total = h * 3600 + min * 60 + s;
  return total > 0 ? total : null;
}

function scoreTrackCandidate({
  targetTitle,
  targetDurationSec,
  candidateTitle,
  candidateDurationSec,
  channelTitle = "",
  artist = "",
  sourceBonus = 0,
}) {
  let score = titleSimilarityScore(targetTitle, candidateTitle, artist);
  if (score <= 0) return 0;

  if (Number.isFinite(targetDurationSec) && targetDurationSec > 0 && Number.isFinite(candidateDurationSec) && candidateDurationSec > 0) {
    const diff = Math.abs(targetDurationSec - candidateDurationSec);
    if (diff <= 3) score += 0.25;
    else if (diff <= 8) score += 0.16;
    else if (diff <= 15) score += 0.06;
    else if (diff > 90) score -= 0.45;
    else if (diff > 45) score -= 0.25;
  }

  const lowerCand = decodeHtmlEntities(candidateTitle || "").toLowerCase();
  const lowerTarget = decodeHtmlEntities(targetTitle || "").toLowerCase();
  const lowerChannel = decodeHtmlEntities(channelTitle || "").toLowerCase();
  const lowerArtist = decodeHtmlEntities(artist || "").toLowerCase();

  if (lowerChannel.endsWith("- topic") || lowerChannel.includes("official")) {
    score += 0.12;
  }
  if (lowerArtist && (lowerChannel.includes(lowerArtist) || lowerCand.includes(lowerArtist))) {
    score += 0.08;
  }
  if (lowerCand.includes("official audio") || lowerCand.includes("provided to youtube")) {
    score += 0.08;
  }

  const noisyTerms = ["cover", "karaoke", "instrumental", "reaction", "review", "nightcore", "slowed", "sped up", "8d audio", "tutorial", "piano cover", "guitar cover"];
  for (const term of noisyTerms) {
    if (lowerCand.includes(term) && !lowerTarget.includes(term)) {
      score -= 0.35;
    }
  }
  if (/\blive\b/.test(lowerCand) && !/\blive\b/.test(lowerTarget)) {
    score -= 0.15;
  }

  score += sourceBonus;
  return Number(Math.max(0, Math.min(1.5, score)).toFixed(4));
}

function buildBandcampEmbedUrl(albumId, trackId) {
  if (!trackId) return "";
  if (albumId) {
    return `https://bandcamp.com/EmbeddedPlayer/album=${albumId}/size=large/bgcol=ffffff/linkcol=0687f5/tracklist=false/artwork=small/track=${trackId}/transparent=true/`;
  }
  return `https://bandcamp.com/EmbeddedPlayer/size=large/bgcol=ffffff/linkcol=0687f5/tracklist=false/artwork=small/track=${trackId}/transparent=true/`;
}

async function resolveBandcampPage(bandcampUrl) {
  if (!isAllowedSeedUrl(bandcampUrl)) return null;
  const parsed = new URL(bandcampUrl);
  if (!isHostDomain(parsed.hostname, "bandcamp.com")) return null;

  const res = await fetch(parsed.toString(), {
    headers: RESOLVE_FETCH_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const html = await res.text();
  const match = html.match(/data-tralbum=(["'])([\s\S]*?)\1/i);
  if (!match) {
    if (html.includes("_fs-ch-")) {
      return { source: "bandcamp", botBlocked: true, items: [] };
    }
    return null;
  }

  let tralbum = null;
  try {
    tralbum = JSON.parse(decodeHtmlEntities(match[2]));
  } catch {
    return null;
  }
  if (!tralbum || !Array.isArray(tralbum.trackinfo)) return null;

  const albumId = tralbum.item_type === "album" ? tralbum.id : (tralbum.current?.album_id || tralbum.album_id || null);
  const albumTitle = decodeHtmlEntities(tralbum.current?.title || "");
  const artist = decodeHtmlEntities(tralbum.artist || "");
  const items = tralbum.trackinfo
    .map((t) => {
      const trackId = t.track_id || t.id;
      const url = buildBandcampEmbedUrl(albumId, trackId);
      if (!url || !t.title) return null;
      const durationSec = Number.isFinite(Number(t.duration)) && Number(t.duration) > 0 ? Math.round(Number(t.duration)) : null;
      return {
        source: "bandcamp",
        title: decodeHtmlEntities(t.title),
        channel: artist,
        albumTitle,
        durationSec,
        durationText: formatSecondsText(durationSec),
        url,
      };
    })
    .filter(Boolean);

  return {
    source: "bandcamp",
    artist,
    albumTitle,
    pageUrl: parsed.toString(),
    items,
  };
}

function isPlayableFullSoundCloudTrack(t) {
  if (!t || !t.permalink_url || !t.title) return false;
  if (t.streamable === false) return false;
  const policy = String(t.policy || "").toUpperCase();
  if (policy === "SNIP" || policy === "BLOCK") return false;
  const mon = String(t.monetization_model || "").toUpperCase();
  if (mon.startsWith("SUB_")) return false;
  if (
    Array.isArray(t.media?.transcodings) &&
    t.media.transcodings.length > 0 &&
    t.media.transcodings.every((tr) => tr?.snipped)
  ) {
    return false;
  }
  const dur = Number(t.duration);
  const fullDur = Number(t.full_duration);
  if (Number.isFinite(dur) && Number.isFinite(fullDur) && fullDur > 45000 && dur <= 35000) {
    return false;
  }
  return true;
}

async function hydrateSoundCloudTrackStubs(rawTracks, budget = null) {
  if (!Array.isArray(rawTracks) || !rawTracks.length) return [];
  const stubIds = [];
  for (const t of rawTracks) {
    if (t && t.id && (!t.title || !t.permalink_url)) {
      stubIds.push(String(t.id));
    }
  }
  if (!stubIds.length) return rawTracks;

  const hydratedById = new Map();
  // SoundCloud /tracks?ids= accepts up to 50 IDs in a single subrequest
  for (let i = 0; i < stubIds.length; i += 50) {
    const batch = stubIds.slice(i, i + 50);
    const endpoint = new URL("https://api-v2.soundcloud.com/tracks");
    endpoint.searchParams.set("ids", batch.join(","));
    const res = await fetchSoundCloudApiJson(endpoint, true, budget);
    if (res.ok && Array.isArray(res.data)) {
      for (const full of res.data) {
        if (full && full.id) hydratedById.set(String(full.id), full);
      }
    }
  }

  return rawTracks.map((t) => {
    if (t && t.id && (!t.title || !t.permalink_url)) {
      return hydratedById.get(String(t.id)) || t;
    }
    return t;
  });
}

async function resolveSoundCloudSeed(seedUrl, budget = null) {
  if (!isAllowedSeedUrl(seedUrl)) return null;
  const parsed = new URL(seedUrl);
  if (!isHostDomain(parsed.hostname, "soundcloud.com")) return null;
  try {
    if (!consumeSubrequest(budget)) return null;
    const res = await fetch(parsed.toString(), {
      headers: RESOLVE_FETCH_HEADERS,
      redirect: "follow",
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const hydrMatch = html.match(/window\.__sc_hydration\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/i);
    if (!hydrMatch) return null;
    const hydration = JSON.parse(hydrMatch[1]);
    if (!Array.isArray(hydration)) return null;

    const playlistEntry = hydration.find((e) => e?.hydratable === "playlist" && Array.isArray(e?.data?.tracks));
    if (playlistEntry) {
      const albumTitle = playlistEntry.data.title || "";
      const artist = playlistEntry.data.user?.username || "";
      const hydratedTracks = await hydrateSoundCloudTrackStubs(playlistEntry.data.tracks, budget);
      let skippedGoPlusCount = 0;
      const items = hydratedTracks
        .filter((t) => {
          if (!t || !t.permalink_url || !t.title) return false;
          if (!isPlayableFullSoundCloudTrack(t)) {
            skippedGoPlusCount++;
            return false;
          }
          return true;
        })
        .map((t) => {
          const sec = Number.isFinite(Number(t.duration)) && Number(t.duration) > 0 ? Math.round(Number(t.duration) / 1000) : null;
          return {
            source: "soundcloud",
            title: String(t.title),
            channel: t.user?.username || artist,
            albumTitle,
            durationSec: sec,
            durationText: formatSecondsText(sec),
            url: String(t.permalink_url),
          };
        });
      return { source: "soundcloud", artist, albumTitle, pageUrl: parsed.toString(), items, skippedGoPlusCount };
    }

    const soundEntry = hydration.find((e) => e?.hydratable === "sound" && e?.data?.permalink_url);
    if (soundEntry?.data?.title) {
      const t = soundEntry.data;
      if (!isPlayableFullSoundCloudTrack(t)) {
        return { source: "soundcloud", artist: t.user?.username || "", albumTitle: "", pageUrl: parsed.toString(), items: [], skippedGoPlusCount: 1 };
      }
      const sec = Number.isFinite(Number(t.duration)) && Number(t.duration) > 0 ? Math.round(Number(t.duration) / 1000) : null;
      return {
        source: "soundcloud",
        artist: t.user?.username || "",
        albumTitle: "",
        pageUrl: parsed.toString(),
        items: [{
          source: "soundcloud",
          title: String(t.title),
          channel: t.user?.username || "",
          durationSec: sec,
          durationText: formatSecondsText(sec),
          url: String(t.permalink_url),
        }],
        skippedGoPlusCount: 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

let cachedScClientId = "";
let cachedScClientIdAt = 0;
let scClientIdInFlight = null;
const SC_CLIENT_ID_TTL_MS = 6 * 60 * 60 * 1000;
const SC_CLIENT_ID_CACHE_URL = "https://cache.sosaspeaks.internal/sc-client-id/v1";

async function getSoundCloudClientId(forceRefresh = false, budget = null) {
  if (!forceRefresh && cachedScClientId && Date.now() - cachedScClientIdAt < SC_CLIENT_ID_TTL_MS) {
    return cachedScClientId;
  }

  const cache = getDefaultCache();
  if (!forceRefresh && cache && consumeSubrequest(budget)) {
    try {
      const cachedRes = await cache.match(SC_CLIENT_ID_CACHE_URL);
      if (cachedRes) {
        const data = await cachedRes.json().catch(() => null);
        if (data?.client_id) {
          cachedScClientId = data.client_id;
          cachedScClientIdAt = Date.now();
          return cachedScClientId;
        }
      }
    } catch {
      // ignore Cache API read error
    }
  }

  // Single-flight promise lock prevents concurrent cold-start scraping storms
  if (!forceRefresh && scClientIdInFlight) {
    return scClientIdInFlight;
  }

  const loader = (async () => {
    try {
      if (!consumeSubrequest(budget)) return "";
      const homeRes = await fetch("https://soundcloud.com/", {
        headers: RESOLVE_FETCH_HEADERS,
        signal: AbortSignal.timeout(4500),
      });
      if (!homeRes.ok) return "";
      const html = await homeRes.text();
      const scripts = [...html.matchAll(/src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
      for (const sUrl of scripts.slice(-6).reverse()) {
        if (!consumeSubrequest(budget)) break;
        const sr = await fetch(sUrl, { headers: RESOLVE_FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
        if (!sr.ok) continue;
        const st = await sr.text();
        const cm = st.match(/client_id\s*:\s*["']([a-zA-Z0-9]{20,40})["']/);
        if (cm) {
          cachedScClientId = cm[1];
          cachedScClientIdAt = Date.now();
          if (cache && consumeSubrequest(budget)) {
            await cache
              .put(
                SC_CLIENT_ID_CACHE_URL,
                new Response(JSON.stringify({ client_id: cachedScClientId }), {
                  headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": `public, max-age=${SC_CLIENT_ID_CACHE_TTL_SECONDS}`,
                  },
                })
              )
              .catch(() => {});
          }
          return cachedScClientId;
        }
      }
    } catch {
      // ignore SoundCloud client_id extraction failure
    }
    return "";
  })();

  scClientIdInFlight = loader;
  try {
    return await loader;
  } finally {
    if (scClientIdInFlight === loader) scClientIdInFlight = null;
  }
}

const scSearchMemoryCache = new Map();
const SC_MEM_CACHE_MAX = 200;

async function fetchSoundCloudApiJson(urlObj, retryOnAuth = true, budget = null) {
  // 1) Zero-subrequest isolate-level in-memory cache (keyed without client_id)
  const normalized = new URL(urlObj.toString());
  normalized.searchParams.delete("client_id");
  const normalizedStr = normalized.toString();
  const memHit = scSearchMemoryCache.get(normalizedStr);
  if (memHit && Date.now() - memHit.at < TRACK_LOOKUP_CACHE_TTL_SECONDS * 1000) {
    return { ok: true, status: 200, data: memHit.data, error: null, cached: true };
  }

  // 2) Cloudflare caches.default lookup (counts as 1 real subrequest — must track against budget!)
  const cache = getDefaultCache();
  let cacheKeyReq = null;
  if (cache && (!budget || budget.limit - budget.used >= 3)) {
    try {
      const keyHash = await sha256Hex(normalizedStr);
      cacheKeyReq = new Request(`https://cache.sosaspeaks.internal/sc-search/${keyHash}`, { method: "GET" });
      if (consumeSubrequest(budget)) {
        const hit = await cache.match(cacheKeyReq);
        if (hit) {
          const data = await hit.json().catch(() => null);
          if (data) {
            if (scSearchMemoryCache.size >= SC_MEM_CACHE_MAX) scSearchMemoryCache.clear();
            scSearchMemoryCache.set(normalizedStr, { data, at: Date.now() });
            return { ok: true, status: 200, data, error: null, cached: true };
          }
        }
      }
    } catch {
      // non-fatal cache lookup error
    }
  }

  let clientId = await getSoundCloudClientId(false, budget);
  if (!clientId) return { ok: false, status: 0, data: null, error: "Could not initialize SoundCloud search client." };
  if (!consumeSubrequest(budget)) {
    return { ok: false, status: 429, data: null, error: "Worker subrequest budget reached." };
  }
  urlObj.searchParams.set("client_id", clientId);
  let res;
  try {
    res = await fetch(urlObj.toString(), { headers: RESOLVE_FETCH_HEADERS, signal: AbortSignal.timeout(5000) });
  } catch (err) {
    return { ok: false, status: 0, data: null, error: err?.message || "SoundCloud fetch failed." };
  }
  if ((res.status === 401 || res.status === 403) && retryOnAuth) {
    clientId = await getSoundCloudClientId(true, budget);
    if (clientId && consumeSubrequest(budget)) {
      urlObj.searchParams.set("client_id", clientId);
      try {
        res = await fetch(urlObj.toString(), { headers: RESOLVE_FETCH_HEADERS, signal: AbortSignal.timeout(5000) });
      } catch (err) {
        return { ok: false, status: 0, data: null, error: err?.message || "SoundCloud retry fetch failed." };
      }
    }
  }
  if (!res.ok) {
    return { ok: false, status: res.status, data: null, error: `SoundCloud search failed (${res.status}).` };
  }
  const data = await res.json().catch(() => null);
  if (data) {
    if (scSearchMemoryCache.size >= SC_MEM_CACHE_MAX) scSearchMemoryCache.clear();
    scSearchMemoryCache.set(normalizedStr, { data, at: Date.now() });
  }
  // Only persist to caches.default when budget has headroom (cache.put counts as 1 subrequest)
  if (cache && cacheKeyReq && data && (!budget || budget.limit - budget.used >= 2) && consumeSubrequest(budget)) {
    await cache
      .put(
        cacheKeyReq,
        new Response(JSON.stringify(data), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${TRACK_LOOKUP_CACHE_TTL_SECONDS}`,
          },
        })
      )
      .catch(() => {});
  }
  return { ok: true, status: res.status, data, error: null };
}

async function searchSoundCloudAlbumPlaylist(artist, album, budget = null) {
  if (!artist && !album) return { collection: null, error: null, skippedGoPlusCount: 0 };
  const q = [artist, album].filter(Boolean).join(" ").trim();
  const endpoint = new URL("https://api-v2.soundcloud.com/search/playlists");
  endpoint.searchParams.set("q", q);
  endpoint.searchParams.set("limit", "6");

  const res = await fetchSoundCloudApiJson(endpoint, true, budget);
  if (!res.ok || !res.data) return { collection: null, error: res.error, skippedGoPlusCount: 0 };

  const candidates = [];
  for (const pl of res.data.collection || []) {
    if (!pl?.id || !pl?.title) continue;
    const pTitle = String(pl.title || "");
    const pUser = String(pl.user?.username || "");
    let score = album ? titleSimilarityScore(album, pTitle, artist) : 0.6;
    if (artist) {
      const normUser = normalizeTextForMatch(pUser);
      const normArtist = normalizeTextForMatch(artist);
      const normTitle = normalizeTextForMatch(pTitle);
      if (normUser.includes(normArtist) || normTitle.includes(normArtist)) score += 0.24;
    }
    if (score >= 0.58) {
      candidates.push({ pl, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  if (!candidates.length) return { collection: null, error: null, skippedGoPlusCount: 0 };

  let chosen = candidates[0].pl;
  let tracks = Array.isArray(chosen.tracks) ? chosen.tracks : [];
  if (!tracks.length || tracks.some((t) => !t?.title || !t?.permalink_url)) {
    const fullEndpoint = new URL(`https://api-v2.soundcloud.com/playlists/${chosen.id}`);
    const fullRes = await fetchSoundCloudApiJson(fullEndpoint, true, budget);
    if (fullRes.ok && Array.isArray(fullRes.data?.tracks)) {
      tracks = fullRes.data.tracks;
    }
  }
  tracks = await hydrateSoundCloudTrackStubs(tracks, budget);

  let skippedGoPlusCount = 0;
  const items = tracks
    .filter((t) => {
      if (!t || !t.permalink_url || !t.title) return false;
      if (!isPlayableFullSoundCloudTrack(t)) {
        skippedGoPlusCount++;
        return false;
      }
      return true;
    })
    .map((t) => {
      const sec = Number.isFinite(Number(t.duration)) && Number(t.duration) > 0 ? Math.round(Number(t.duration) / 1000) : null;
      return {
        source: "soundcloud",
        title: String(t.title),
        channel: t.user?.username || chosen.user?.username || "",
        albumTitle: String(chosen.title || ""),
        durationSec: sec,
        durationText: formatSecondsText(sec),
        url: String(t.permalink_url),
      };
    });

  return {
    collection: items.length ? { source: "soundcloud_playlist", artist: chosen.user?.username || "", albumTitle: chosen.title || "", items } : null,
    error: null,
    skippedGoPlusCount,
  };
}

async function searchSoundCloudTrackCandidates(artist, album, trackTitle, targetDurationSec, limit = 5, budget = null) {
  if (!trackTitle) return { candidates: [], error: null, skippedGoPlusCount: 0 };
  const q = [artist, trackTitle].filter(Boolean).join(" - ").trim();
  const endpoint = new URL("https://api-v2.soundcloud.com/search/tracks");
  endpoint.searchParams.set("q", q);
  endpoint.searchParams.set("limit", "10");

  const res = await fetchSoundCloudApiJson(endpoint, true, budget);
  if (!res.ok || !res.data) return { candidates: [], error: res.error, skippedGoPlusCount: 0 };

  let skippedGoPlusCount = 0;
  const candidates = [];
  for (const t of res.data.collection || []) {
    if (!t || !t.permalink_url || !t.title) continue;
    if (!isPlayableFullSoundCloudTrack(t)) {
      skippedGoPlusCount++;
      continue;
    }
    const durSec = Number.isFinite(Number(t.duration)) && Number(t.duration) > 0 ? Math.round(Number(t.duration) / 1000) : null;
    const channel = String(t.user?.username || "");
    const score = scoreTrackCandidate({
      targetTitle: trackTitle,
      targetDurationSec,
      candidateTitle: String(t.title),
      candidateDurationSec: durSec,
      channelTitle: channel,
      artist,
      sourceBonus: 0.04,
    });
    candidates.push({
      source: "soundcloud",
      title: String(t.title),
      channel,
      durationSec: durSec,
      durationText: formatSecondsText(durSec),
      thumbnail: t.artwork_url || "",
      url: String(t.permalink_url),
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return { candidates: candidates.slice(0, limit), error: null, skippedGoPlusCount };
}

function extractYouTubeSeedIds(seedUrl) {
  if (!seedUrl) return {};
  try {
    const parsed = new URL(seedUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (!host.includes("youtube.com") && host !== "youtu.be") return {};
    const listId = parsed.searchParams.get("list") || "";
    let videoId = parsed.searchParams.get("v") || "";
    if (!videoId && host === "youtu.be") {
      videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0] || "";
    }
    return { listId, videoId };
  } catch {
    return {};
  }
}

async function fetchYouTubeVideoDetails(videoIds, apiKey) {
  const detailsMap = new Map();
  if (!apiKey || !videoIds.length) return detailsMap;
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const endpoint = new URL("https://www.googleapis.com/youtube/v3/videos");
    endpoint.searchParams.set("part", "contentDetails,snippet,status");
    endpoint.searchParams.set("id", chunk.join(","));
    endpoint.searchParams.set("key", apiKey);
    const res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS) });
    if (!res.ok) continue;
    const data = await res.json();
    for (const item of data.items || []) {
      const embeddable = item?.status?.embeddable !== false;
      if (!embeddable) continue;
      detailsMap.set(item.id, {
        id: item.id,
        title: item?.snippet?.title || "",
        channel: item?.snippet?.channelTitle || "",
        durationSec: parseIso8601Duration(item?.contentDetails?.duration),
        thumbnail: item?.snippet?.thumbnails?.medium?.url || item?.snippet?.thumbnails?.default?.url || "",
      });
    }
  }
  return detailsMap;
}

async function resolveYouTubePlaylist(playlistId, apiKey) {
  if (!playlistId || !apiKey) return null;
  const collected = [];
  let pageToken = "";
  let pages = 0;

  while (pages < 2) {
    const endpoint = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    endpoint.searchParams.set("part", "snippet,contentDetails");
    endpoint.searchParams.set("maxResults", "50");
    endpoint.searchParams.set("playlistId", playlistId);
    endpoint.searchParams.set("key", apiKey);
    if (pageToken) endpoint.searchParams.set("pageToken", pageToken);

    const res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS) });
    if (!res.ok) break;
    const data = await res.json();
    for (const item of data.items || []) {
      const vid = item?.contentDetails?.videoId || item?.snippet?.resourceId?.videoId;
      if (!vid) continue;
      collected.push({
        videoId: vid,
        title: item?.snippet?.title || "",
        channel: item?.snippet?.videoOwnerChannelTitle || item?.snippet?.channelTitle || "",
      });
    }
    pageToken = data.nextPageToken || "";
    pages++;
    if (!pageToken) break;
  }

  if (!collected.length) return null;
  const detailsMap = await fetchYouTubeVideoDetails(collected.map((c) => c.videoId), apiKey);
  const items = collected
    .map((c) => {
      const d = detailsMap.get(c.videoId);
      if (!d) return null;
      return {
        source: "youtube",
        title: d.title || c.title,
        channel: d.channel || c.channel,
        durationSec: d.durationSec,
        durationText: formatSecondsText(d.durationSec),
        thumbnail: d.thumbnail,
        url: `https://www.youtube.com/watch?v=${c.videoId}`,
      };
    })
    .filter(Boolean);

  return { source: "youtube_playlist", playlistId, items };
}

function extractYouTubeErrorMessage(errText, status) {
  try {
    const parsed = JSON.parse(errText);
    if (parsed?.error?.message) {
      return `YouTube API (${status}): ${parsed.error.message}`;
    }
  } catch {
    // ignore JSON parse failure
  }
  return `YouTube API (${status}): ${String(errText || "").slice(0, 180)}`;
}

async function searchYouTubeAlbumPlaylist(artist, album, apiKey) {
  if (!apiKey || (!artist && !album)) return { collection: null, error: null };
  const q = [artist, album].filter(Boolean).join(" ").trim();
  const endpoint = new URL("https://www.googleapis.com/youtube/v3/search");
  endpoint.searchParams.set("part", "snippet");
  endpoint.searchParams.set("type", "playlist");
  endpoint.searchParams.set("maxResults", "5");
  endpoint.searchParams.set("q", q);
  endpoint.searchParams.set("key", apiKey);

  const res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS) });
  if (!res.ok) {
    const errBody = await res.text();
    return { collection: null, error: extractYouTubeErrorMessage(errBody, res.status) };
  }
  const data = await res.json();
  const playlists = [];

  for (const item of data.items || []) {
    const pid = item?.id?.playlistId;
    if (!pid) continue;
    const pTitle = item?.snippet?.title || "";
    const pChannel = item?.snippet?.channelTitle || "";
    let score = album ? titleSimilarityScore(album, pTitle, artist) : 0.6;
    if (artist) {
      const normChan = normalizeTextForMatch(pChannel);
      const normArtist = normalizeTextForMatch(artist);
      const normTitle = normalizeTextForMatch(pTitle);
      if (normChan.includes(normArtist) || normTitle.includes(normArtist)) score += 0.22;
      if (pChannel.toLowerCase().endsWith("- topic")) score += 0.15;
    }
    if (score >= 0.58) {
      playlists.push({ playlistId: pid, score });
    }
  }

  playlists.sort((a, b) => b.score - a.score);
  if (!playlists.length) return { collection: null, error: null };
  const collection = await resolveYouTubePlaylist(playlists[0].playlistId, apiKey);
  return { collection, error: null };
}

async function searchYouTubeTrackCandidates(artist, album, trackTitle, targetDurationSec, apiKey, limit = 5) {
  if (!apiKey || !trackTitle) return { candidates: [], error: null };
  const qParts = [artist, trackTitle].filter(Boolean);
  const q = qParts.join(" - ").trim();

  const endpoint = new URL("https://www.googleapis.com/youtube/v3/search");
  endpoint.searchParams.set("part", "snippet");
  endpoint.searchParams.set("type", "video");
  endpoint.searchParams.set("videoCategoryId", "10");
  endpoint.searchParams.set("videoEmbeddable", "true");
  endpoint.searchParams.set("maxResults", String(Math.min(Math.max(limit, 3), 8)));
  endpoint.searchParams.set("q", q);
  endpoint.searchParams.set("key", apiKey);

  let res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS) });
  // Retry without videoCategoryId=10 if restricted/empty
  if (!res.ok) {
    const errBody = await res.text();
    return { candidates: [], error: extractYouTubeErrorMessage(errBody, res.status) };
  }

  const data = await res.json();
  let items = data.items || [];
  if (!items.length) {
    endpoint.searchParams.delete("videoCategoryId");
    res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS) });
    if (res.ok) {
      const fallbackData = await res.json();
      items = fallbackData.items || [];
    }
  }

  const videoIds = items.map((i) => i?.id?.videoId).filter(Boolean);
  if (!videoIds.length) return { candidates: [], error: null };

  const detailsMap = await fetchYouTubeVideoDetails(videoIds, apiKey);
  const candidates = [];
  for (const vid of videoIds) {
    const d = detailsMap.get(vid);
    if (!d) continue;
    const score = scoreTrackCandidate({
      targetTitle: trackTitle,
      targetDurationSec,
      candidateTitle: d.title,
      candidateDurationSec: d.durationSec,
      channelTitle: d.channel,
      artist,
      sourceBonus: 0,
    });
    candidates.push({
      source: "youtube",
      title: d.title,
      channel: d.channel,
      durationSec: d.durationSec,
      durationText: formatSecondsText(d.durationSec),
      thumbnail: d.thumbnail,
      url: `https://www.youtube.com/watch?v=${vid}`,
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return { candidates: candidates.slice(0, limit), error: null };
}

function matchCollectionToTrack(collection, track, artist) {
  if (!collection || !Array.isArray(collection.items) || !track?.title) return [];
  const targetDurationSec = parseDurationToSeconds(track.duration_sec ?? track.duration);
  const scored = collection.items
    .map((item) => {
      const score = scoreTrackCandidate({
        targetTitle: track.title,
        targetDurationSec,
        candidateTitle: item.title,
        candidateDurationSec: item.durationSec,
        channelTitle: item.channel || collection.artist || "",
        artist,
        sourceBonus: item.source === "bandcamp" ? 0.08 : 0.04,
      });
      return { ...item, score };
    })
    .filter((item) => item.score >= 0.48)
    .sort((a, b) => b.score - a.score);
  return scored;
}

async function handleResolveTracks(request, env, corsHeaders) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400, corsHeaders);
  }

  const mode = body?.mode === "single" ? "single" : "batch";
  const artist = String(body?.artist || "").trim();
  const album = String(body?.album || "").trim();
  const seedUrl = String(body?.seedUrl || "").trim();
  const allowYoutube = body?.allowYoutube === true;
  const youtubeKey = String(env.YOUTUBE_API_KEY || "").trim();
  const hasYoutubeKey = Boolean(youtubeKey);
  const limit = Math.min(Math.max(parseInt(body?.limit, 10) || 5, 1), 8);

  const warnings = [];
  let seedCollection = null;
  let usedSeedSource = null;

  const budget = createSubrequestBudget(MAX_SUBREQUESTS_PER_INVOCATION);
  // Reserve 2 slots for upstream verifyAdmin JWT / Supabase auth subrequests
  budget.used = 2;

  if (seedUrl) {
    if (!isAllowedSeedUrl(seedUrl)) {
      warnings.push("Seed URL domain is not supported (use Bandcamp, YouTube, or SoundCloud).");
    } else {
      const seedHost = new URL(seedUrl).hostname.toLowerCase();
      if (isHostDomain(seedHost, "bandcamp.com")) {
        seedCollection = await resolveBandcampPage(seedUrl);
        if (seedCollection?.items?.length) usedSeedSource = "bandcamp_seed";
      } else if (isHostDomain(seedHost, "soundcloud.com")) {
        seedCollection = await resolveSoundCloudSeed(seedUrl, budget);
        if (seedCollection?.items?.length) usedSeedSource = "soundcloud_seed";
      } else {
        const { listId, videoId } = extractYouTubeSeedIds(seedUrl);
        if (listId && youtubeKey) {
          seedCollection = await resolveYouTubePlaylist(listId, youtubeKey);
          if (seedCollection?.items?.length) usedSeedSource = "youtube_playlist_seed";
        } else if (videoId && youtubeKey) {
          const detailsMap = await fetchYouTubeVideoDetails([videoId], youtubeKey);
          const d = detailsMap.get(videoId);
          if (d) {
            seedCollection = {
              source: "youtube_seed",
              items: [{
                source: "youtube",
                title: d.title,
                channel: d.channel,
                durationSec: d.durationSec,
                durationText: formatSecondsText(d.durationSec),
                thumbnail: d.thumbnail,
                url: `https://www.youtube.com/watch?v=${videoId}`,
              }],
            };
            usedSeedSource = "youtube_seed";
          }
        }
      }
    }
  }

  if (mode === "single") {
    const track = body?.track || {};
    const trackTitle = String(track.title || "").trim();
    const targetDurationSec = parseDurationToSeconds(track.duration_sec ?? track.duration);
    if (!trackTitle) {
      return jsonResponse({ error: "Track title is required." }, 400, corsHeaders);
    }

    if (seedCollection?.botBlocked) {
      warnings.push("Bandcamp blocked Worker fetch with a bot challenge; falling back to YouTube / client fallback.");
    }
    if (seedCollection?.skippedGoPlusCount > 0) {
      warnings.push(`Skipped ${seedCollection.skippedGoPlusCount} SoundCloud Go+ / preview-only track(s).`);
    }

    const candidates = [];
    if (seedCollection?.items?.length) {
      candidates.push(...matchCollectionToTrack(seedCollection, { title: trackTitle, duration_sec: targetDurationSec }, artist));
    }

    const scResult = await searchSoundCloudTrackCandidates(artist, album, trackTitle, targetDurationSec, limit, budget);
    if (scResult.error) warnings.push(scResult.error);
    if (scResult.skippedGoPlusCount > 0) {
      warnings.push(`Filtered out ${scResult.skippedGoPlusCount} SoundCloud Go+ / preview-only track(s).`);
    }
    candidates.push(...scResult.candidates);

    if (allowYoutube) {
      if (youtubeKey) {
        const ytResult = await searchYouTubeTrackCandidates(artist, album, trackTitle, targetDurationSec, youtubeKey, limit);
        if (ytResult.error) warnings.push(ytResult.error);
        candidates.push(...ytResult.candidates);
      } else {
        warnings.push("YOUTUBE_API_KEY is not configured on the Worker; skipped YouTube search.");
      }
    }

    const seenUrls = new Set();
    const deduped = candidates
      .sort((a, b) => b.score - a.score)
      .filter((c) => {
        if (!c.url || seenUrls.has(c.url)) return false;
        seenUrls.add(c.url);
        return true;
      })
      .slice(0, limit);

    return jsonResponse({
      ok: true,
      mode: "single",
      hasYoutubeKey,
      usedSeedSource,
      candidates: deduped,
      warnings,
    }, 200, corsHeaders);
  }

  // Batch mode
  const tracks = Array.isArray(body?.tracks) ? body.tracks : [];
  if (!tracks.length) {
    return jsonResponse({ error: "At least one track is required." }, 400, corsHeaders);
  }
  if (tracks.length > MAX_BATCH_TRACKS) {
    return jsonResponse({ error: `Batch limit exceeded (max ${MAX_BATCH_TRACKS} tracks per request).` }, 400, corsHeaders);
  }

  const matches = new Array(tracks.length).fill(null);

  // Tier 1A: Try seed collection first (Bandcamp / SoundCloud / YouTube Playlist seed)
  if (seedCollection?.botBlocked) {
    warnings.push("Bandcamp blocked Worker fetch with a bot challenge; falling back to YouTube / client fallback.");
  }
  if (seedCollection?.skippedGoPlusCount > 0) {
    warnings.push(`Skipped ${seedCollection.skippedGoPlusCount} SoundCloud Go+ / preview-only track(s); falling back to other sources.`);
  }
  if (seedCollection?.items?.length) {
    tracks.forEach((t, i) => {
      const hits = matchCollectionToTrack(seedCollection, t, artist);
      if (hits.length) matches[i] = hits[0];
    });
  }

  const hasUnmatchedAfterSeed = () => matches.some((m) => !m);

  // Tier 1B: SoundCloud Album Playlist search (0 YouTube quota, Go+ filtered)
  let soundcloudPlaylistUsed = false;
  let totalSkippedGoPlus = seedCollection?.skippedGoPlusCount || 0;
  if (hasUnmatchedAfterSeed() && artist && album && (!seedCollection || seedCollection.source !== "soundcloud")) {
    const scPlRes = await searchSoundCloudAlbumPlaylist(artist, album, budget);
    if (scPlRes?.error) warnings.push(scPlRes.error);
    totalSkippedGoPlus += scPlRes?.skippedGoPlusCount || 0;
    if (scPlRes?.collection?.items?.length) {
      soundcloudPlaylistUsed = true;
      tracks.forEach((t, i) => {
        if (matches[i]) return;
        const hits = matchCollectionToTrack(scPlRes.collection, t, artist);
        if (hits.length && hits[0].score >= 0.52) matches[i] = hits[0];
      });
    }
  }

  // Tier 1C: Parallel per-track SoundCloud search fallback (0 YouTube quota, Go+ filtered, concurrency 5)
  if (hasUnmatchedAfterSeed()) {
    const missingForSc = [];
    for (let i = 0; i < tracks.length; i++) {
      if (!matches[i]) missingForSc.push(i);
    }
    if (missingForSc.length > MAX_SC_PER_TRACK_LOOKUPS) {
      warnings.push(`SoundCloud per-track fallback capped at ${MAX_SC_PER_TRACK_LOOKUPS} tracks per batch to stay within Worker subrequest limits.`);
    }
    const cappedSc = missingForSc.slice(0, MAX_SC_PER_TRACK_LOOKUPS);
    const chunkSize = 5;
    for (let offset = 0; offset < cappedSc.length; offset += chunkSize) {
      if (budget.used >= budget.limit) {
        if (!warnings.some((w) => w.includes("subrequest budget"))) {
          warnings.push(`Stopped further SoundCloud lookups at ${budget.limit}-subrequest safety budget.`);
        }
        break;
      }
      const chunk = cappedSc.slice(offset, offset + chunkSize);
      const chunkResults = await Promise.all(
        chunk.map(async (idx) => {
          const t = tracks[idx];
          const targetDurationSec = parseDurationToSeconds(t?.duration_sec ?? t?.duration);
          const scRes = await searchSoundCloudTrackCandidates(artist, album, t?.title || "", targetDurationSec, 5, budget);
          return { idx, scRes };
        })
      );
      for (const { idx, scRes } of chunkResults) {
        if (scRes.error && !warnings.includes(scRes.error)) warnings.push(scRes.error);
        totalSkippedGoPlus += scRes.skippedGoPlusCount || 0;
        const best = scRes.candidates[0];
        if (best && best.score >= 0.5) {
          matches[idx] = best;
        }
      }
    }
  }

  // Tier 2 (Optional Opt-In Only): YouTube Album Playlist & Track search (skipped by default to save quota)
  let youtubePlaylistUsed = false;
  let ytFatalError = null;
  if (allowYoutube && hasUnmatchedAfterSeed() && youtubeKey && artist && album && consumeSubrequest(budget)) {
    const ytPlRes = await searchYouTubeAlbumPlaylist(artist, album, youtubeKey);
    if (ytPlRes?.error) {
      ytFatalError = ytPlRes.error;
      warnings.push(ytFatalError);
    } else if (ytPlRes?.collection?.items?.length) {
      youtubePlaylistUsed = true;
      tracks.forEach((t, i) => {
        if (matches[i]) return;
        const hits = matchCollectionToTrack(ytPlRes.collection, t, artist);
        if (hits.length && hits[0].score >= 0.52) matches[i] = hits[0];
      });
    }
  }

  if (allowYoutube && hasUnmatchedAfterSeed() && youtubeKey && !ytFatalError) {
    const missingIndices = [];
    for (let i = 0; i < tracks.length; i++) {
      if (!matches[i]) missingIndices.push(i);
    }
    if (missingIndices.length > 12) {
      warnings.push("YouTube single-track fallback capped at 12 missing tracks per batch to conserve daily quota.");
    }
    const capped = missingIndices.slice(0, 12);
    const chunkSize = 5;
    let ytApiError = null;
    for (let offset = 0; offset < capped.length; offset += chunkSize) {
      if (ytApiError || budget.used >= budget.limit) break;
      const chunk = capped.slice(offset, offset + chunkSize);
      const chunkResults = await Promise.all(
        chunk.map(async (idx) => {
          if (!consumeSubrequest(budget)) {
            return { idx, ytResult: { candidates: [], error: null } };
          }
          const t = tracks[idx];
          const targetDurationSec = parseDurationToSeconds(t?.duration_sec ?? t?.duration);
          const ytResult = await searchYouTubeTrackCandidates(
            artist,
            album,
            t?.title || "",
            targetDurationSec,
            youtubeKey,
            4
          );
          return { idx, ytResult };
        })
      );
      for (const { idx, ytResult } of chunkResults) {
        if (ytResult.error && !ytApiError) {
          ytApiError = ytResult.error;
          warnings.push(ytResult.error);
          break;
        }
        const best = ytResult.candidates[0];
        if (best && best.score >= 0.48) {
          matches[idx] = best;
        }
      }
    }
  } else if (allowYoutube && hasUnmatchedAfterSeed() && !youtubeKey) {
    warnings.push("YOUTUBE_API_KEY secret is not configured on the Worker; skipped YouTube search.");
  }

  if (totalSkippedGoPlus > 0 && !warnings.some((w) => w.includes("SoundCloud Go+"))) {
    warnings.push(`Filtered out ${totalSkippedGoPlus} SoundCloud Go+ / preview-only track(s).`);
  }

  return jsonResponse({
    ok: true,
    mode: "batch",
    hasYoutubeKey,
    usedSeedSource,
    soundcloudPlaylistUsed,
    youtubePlaylistUsed,
    matches: tracks.map((t, i) => ({
      index: Number.isFinite(Number(t?.index)) ? Number(t.index) : i,
      title: String(t?.title || ""),
      match: matches[i],
    })),
    warnings,
  }, 200, corsHeaders);
}

const MAX_DELETE_KEYS = 100;

async function handleDeleteAssets(request, env, corsHeaders) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400, corsHeaders);
  }
  const rawKeys = Array.isArray(payload?.keys) ? payload.keys : [];
  if (rawKeys.length === 0) {
    return jsonResponse({ error: "Provide a non-empty keys array." }, 400, corsHeaders);
  }
  if (rawKeys.length > MAX_DELETE_KEYS) {
    return jsonResponse({ error: `Cannot delete more than ${MAX_DELETE_KEYS} cover keys per request.` }, 400, corsHeaders);
  }

  const publicBase = String(env.R2_PUBLIC_BASE || "https://assets.sosaspeaks.org").replace(/\/+$/, "");
  const toDelete = new Set();
  const skipped = [];

  for (const entry of rawKeys) {
    let key = String(entry || "").trim();
    if (key.startsWith(publicBase + "/")) {
      key = key.slice(publicBase.length + 1);
    }
    key = key.split("?")[0].split("#")[0].replace(/^\/+/, "");
    // Strictly allow only top-level covers/<filename> keys (no path traversal or other folders)
    if (!/^covers\/[a-zA-Z0-9_.-]+$/.test(key) || key.includes("..")) {
      skipped.push(String(entry || ""));
      continue;
    }
    toDelete.add(key);
    const baseName = key.slice("covers/".length);
    const dotIdx = baseName.lastIndexOf(".");
    const ext = dotIdx > 0 ? baseName.slice(dotIdx + 1).toLowerCase() : "";
    const stem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
    if (stem && ext !== "gif") {
      toDelete.add(`covers/thumbs/${stem}.webp`);
    }
  }

  const deleteList = Array.from(toDelete);
  if (deleteList.length > 0) {
    await env.ASSETS_BUCKET.delete(deleteList);
  }

  return jsonResponse({ ok: true, deleted: deleteList, skipped }, 200, corsHeaders);
}

export default {
  async fetch(request, env) {
    const { headers: corsHeaders, isAllowedOrigin } = buildCorsHeaders(request, env);

    try {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: isAllowedOrigin ? 204 : 403,
          headers: corsHeaders,
        });
      }

      if (!isAllowedOrigin) {
        return jsonResponse({ error: "Origin not allowed." }, 403, corsHeaders);
      }

      const url = new URL(request.url);
      const isUploadRoute = url.pathname === "/" || url.pathname === "/upload";
      const isResolveTracksRoute = url.pathname === "/resolve-tracks";
      const isDeleteRoute = url.pathname === "/delete";

      if (request.method !== "POST" || (!isUploadRoute && !isResolveTracksRoute && !isDeleteRoute)) {
        return jsonResponse({ error: "Not found." }, 404, corsHeaders);
      }

      const auth = await verifyAdminJwt(request, env);
      if (!auth.ok) {
        return jsonResponse({ error: auth.error }, auth.status, corsHeaders);
      }

      if (isResolveTracksRoute) {
        return await handleResolveTracks(request, env, corsHeaders);
      }

      if (isDeleteRoute) {
        return await handleDeleteAssets(request, env, corsHeaders);
      }

      const reqCt = (request.headers.get("Content-Type") || "").toLowerCase();
      let folder = "covers";
      let requestedName = "upload";
      let exactFilename = false;
      let bodyBytes;
      let thumbBytes = null;

      if (reqCt.includes("multipart/form-data")) {
        const form = await request.formData();
        const file = form.get("file");
        const thumbFile = form.get("thumb");
        folder = String(form.get("folder") || "covers").trim().toLowerCase();
        requestedName = String(form.get("filename") || (file && file.name) || "upload");
        exactFilename = String(form.get("exactFilename") || "").trim().toLowerCase() === "true";

        if (!file || typeof file.arrayBuffer !== "function") {
          return jsonResponse({ error: "Missing multipart file field." }, 400, corsHeaders);
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          return jsonResponse({ error: "File exceeds 15 MB limit." }, 413, corsHeaders);
        }
        if (String(file.type || "").toLowerCase().includes("svg")) {
          return jsonResponse({ error: "SVG uploads are not permitted." }, 415, corsHeaders);
        }

        bodyBytes = await file.arrayBuffer();
        if (bodyBytes.byteLength > MAX_UPLOAD_BYTES) {
          return jsonResponse({ error: "File exceeds 15 MB limit." }, 413, corsHeaders);
        }

        if (thumbFile && typeof thumbFile.arrayBuffer === "function" && thumbFile.size > 0) {
          if (thumbFile.size <= MAX_THUMB_BYTES && !String(thumbFile.type || "").toLowerCase().includes("svg")) {
            const candidateBytes = await thumbFile.arrayBuffer();
            if (candidateBytes.byteLength > 0 && candidateBytes.byteLength <= MAX_THUMB_BYTES) {
              thumbBytes = candidateBytes;
            }
          }
        }
      } else if (reqCt.includes("application/json")) {
        let payload;
        try {
          payload = await request.json();
        } catch {
          return jsonResponse({ error: "Invalid JSON payload." }, 400, corsHeaders);
        }
        const sourceUrl = String(payload?.sourceUrl || "").trim();
        folder = String(payload?.folder || "covers").trim().toLowerCase();

        const remote = await fetchSafeRemoteImage(sourceUrl);
        bodyBytes = remote.bytes;
        requestedName = String(payload?.filename || remote.finalUrl || "upload");
      } else {
        return jsonResponse({ error: "Unsupported Content-Type." }, 415, corsHeaders);
      }

      if (!ALLOWED_FOLDERS.has(folder)) {
        return jsonResponse({ error: "Invalid folder (must be covers, covers/thumbs, artists, or article-images)." }, 400, corsHeaders);
      }

      // Verify actual raster magic bytes (rejects SVG, HTML, polyglots, and spoofed MIME types)
      const verifiedMime = detectRasterMimeFromBytes(bodyBytes);
      if (!verifiedMime) {
        return jsonResponse(
          { error: "Unsupported or invalid image binary (allowed: JPEG, PNG, GIF, WebP, AVIF)." },
          415,
          corsHeaders
        );
      }

      let filename = sanitizeFilename(requestedName, verifiedMime);
      const dotIdx = filename.lastIndexOf(".");
      const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
      const ext = dotIdx > 0 ? filename.slice(dotIdx) : "";
      let finalStem = stem;
      if (folder === "covers/thumbs" && exactFilename) {
        if (verifiedMime !== "image/webp") {
          return jsonResponse({ error: "Direct covers/thumbs uploads must be WebP." }, 415, corsHeaders);
        }
        // Direct thumb uploads match the exact stem of an existing cover in covers/
        filename = `${finalStem}.webp`;
      } else {
        // Always include a random hex suffix so immutable R2 writes never collide and skip an extra R2 head() Class B op
        finalStem = `${stem}_${generateShortHexSuffix()}`;
        filename = `${finalStem}${ext}`;
      }
      const objectKey = `${folder}/${filename}`;

      const putTasks = [
        env.ASSETS_BUCKET.put(objectKey, bodyBytes, {
          httpMetadata: {
            contentType: verifiedMime,
            cacheControl: CACHE_CONTROL,
          },
        }),
      ];

      let thumbKey = null;
      if (folder === "covers" && verifiedMime !== "image/gif" && thumbBytes) {
        const verifiedThumbMime = detectRasterMimeFromBytes(thumbBytes);
        if (verifiedThumbMime === "image/webp" || verifiedThumbMime === "image/jpeg" || verifiedThumbMime === "image/png") {
          const thumbExt = verifiedThumbMime === "image/webp" ? "webp" : EXT_FROM_MIME[verifiedThumbMime] || "webp";
          if (thumbExt === "webp") {
            thumbKey = `covers/thumbs/${finalStem}.webp`;
            putTasks.push(
              env.ASSETS_BUCKET.put(thumbKey, thumbBytes, {
                httpMetadata: {
                  contentType: verifiedThumbMime,
                  cacheControl: CACHE_CONTROL,
                },
              })
            );
          }
        }
      }

      await Promise.all(putTasks);

      const publicBase = String(env.R2_PUBLIC_BASE || "https://assets.sosaspeaks.org").replace(/\/+$/, "");
      const responsePayload = { ok: true, key: objectKey, url: `${publicBase}/${objectKey}` };
      if (thumbKey) {
        responsePayload.thumbKey = thumbKey;
        responsePayload.thumbUrl = `${publicBase}/${thumbKey}`;
      }
      return jsonResponse(responsePayload, 200, corsHeaders);
    } catch (err) {
      const status = Number.isInteger(err?.httpStatus) ? err.httpStatus : 500;
      return jsonResponse({ error: err?.message || "Worker request failed." }, status, corsHeaders);
    }
  },
};
