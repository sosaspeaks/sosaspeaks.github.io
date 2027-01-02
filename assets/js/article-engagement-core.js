/* ==========================================================================
   SosaSpeaks — Article Pixel Reactions, AO3 Kudos Signatures & Comments Core
   Shared between article.html (article-reader.js), studio.html (studio.js),
   and Node unit tests. Zero-build vanilla ES6+ UMD pattern.
   ========================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaArticleEngagement = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ARTICLE_REACTIONS = Object.freeze([
    { key: "loved", label: "Loved it", code: "<3" },
    { key: "good_read", label: "Good read", code: ":)" },
    { key: "real", label: "Real", code: "B)" },
    { key: "moved", label: "Moved", code: ":'(" },
    { key: "put_me_on", label: "Put me on", code: "CD" },
    { key: "food_for_thought", label: "Food for thought", code: "MUG" }
  ]);

  const VALID_REACTION_KEYS = new Set(ARTICLE_REACTIONS.map((r) => r.key));
  const REACTION_BY_KEY = new Map(ARTICLE_REACTIONS.map((r) => [r.key, r]));

  function buildPixelSvg(rows, palette, size = 16) {
    const sz = Number(size) || 16;
    let rects = "";
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== "." && palette[ch]) {
          rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[ch]}"/>`;
        }
      }
    }
    return `<svg class="ae-px-emote" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }

  const PIXEL_SPECS = {
    loved: {
      rows: [
        "................",
        "..oooo....oooo..",
        ".oRRRRo..oRRRRo.",
        "oRWWWRRRoRRRRRRo",
        "oRWWWRRRRRRRRRRo",
        "oRRRRRRRRRRRRRRo",
        "oRRRRRRRRRRRRRRo",
        ".oRRRRRRRRRRRRo.",
        "..oRRRRRRRRRRo..",
        "...oRRRRRRRRo...",
        "....oRRRRRRo....",
        ".....oRRRRo.....",
        "......oRRo......",
        ".......oo.......",
        "................",
        "................"
      ],
      pal: { o: "#6b001e", R: "#f43f5e", W: "#fecdd3" }
    },
    good_read: {
      rows: [
        ".....oooooo.....",
        "...ooYYYYYYoo...",
        "..oYYWWYYYYYYo..",
        ".oYYWWYYYYYYYYo.",
        ".oYYYYYYYYYYYYo.",
        "oYYYYbbYYbbYYYYo",
        "oYYYYbbYYbbYYYYo",
        "oYYYYYYYYYYYYYYo",
        "oYYppYYYYYYppYYo",
        "oYYYYbYYYYbYYYYo",
        ".oYYYYbbbbYYYYo.",
        ".oYYYYYYYYYYYYo.",
        "..oYYYYYYYYYYo..",
        "...ooYYYYYYoo...",
        ".....oooooo.....",
        "................"
      ],
      pal: { o: "#5c3400", Y: "#ffd426", W: "#fff8b8", b: "#2a1600", p: "#fb7185" }
    },
    real: {
      rows: [
        ".....oooooo.....",
        "...ooYYYYYYoo...",
        "..oYYWWYYYYYYo..",
        ".oYYWWYYYYYYYYo.",
        ".oYYYYYYYYYYYYo.",
        "oKKKKKKKKKKKKKKo",
        "oKkkGGKKKkkGGKKo",
        "oKkkkkKKKkkkkKKo",
        "oYYKKYYYYYKKYYYo",
        "oYYYYYYYYYYYYYYo",
        ".oYYYbYYYYbYYYo.",
        ".oYYYYbbbbYYYYo.",
        "..oYYYYYYYYYYo..",
        "...ooYYYYYYoo...",
        ".....oooooo.....",
        "................"
      ],
      pal: { o: "#4a2c00", Y: "#ffd426", W: "#fff8b8", K: "#111827", k: "#1f2937", G: "#93c5fd", b: "#3b1d00" }
    },
    moved: {
      rows: [
        ".....oooooo.....",
        "...ooYYYYYYoo...",
        "..oYYWWYYYYYYo..",
        ".oYYWWYYYYYYYYo.",
        ".oYYYYYYYYYYYYo.",
        "oYYYYbbYYbbYYYYo",
        "oYYYcWWYYWWcYYYo",
        "oYYccYYYYYYccYYo",
        "oYYppYYYYYYppYYo",
        "oYYYYYbbbbYYYYYo",
        ".oYYYYYYYYYYYYo.",
        ".oYYYYYYYYYYYYo.",
        "..oYYYYYYYYYYo..",
        "...ooYYYYYYoo...",
        ".....oooooo.....",
        "................"
      ],
      pal: { o: "#5c3400", Y: "#ffd426", W: "#ffffff", b: "#2a1600", c: "#38bdf8", p: "#fb7185" }
    },
    put_me_on: {
      rows: [
        ".....oooooo.....",
        "...ooSSWWCCoo...",
        "..oSSWWCCGGSSo..",
        ".oSWWCCGGGGSSSo.",
        ".oWCCGGSSPPSSSo.",
        "oCCGGSooooPPSSSo",
        "oCGGSoWWWWoPSSSo",
        "oGGSSoW..WoSSCCo",
        "oGGSSoWWWWoSCCGo",
        "oSSPPSooooCCGGGo",
        ".oSSPPSSCCGGSSo.",
        ".oSSPPCCGGSSWWo.",
        "..oSSCCGGSSWWo..",
        "...ooSSSSSSoo...",
        ".....oooooo.....",
        "................"
      ],
      pal: { o: "#334155", S: "#cbd5e1", W: "#ffffff", C: "#67e8f9", G: "#6ee7b7", P: "#f9a8d4" }
    },
    food_for_thought: {
      rows: [
        ".....s...s......",
        "....s...s.......",
        ".....s...s......",
        "................",
        "..oooooooooo....",
        ".oWWWWWWWWWWoo..",
        ".oWBBBBBBBBWoWo.",
        ".oWWWWWWWWWWoWo.",
        ".oWCCCCCCCCWoWo.",
        ".oWCCWWWWCCWoo..",
        ".oWCCCCCCCCWo...",
        ".oWCCCCCCCCWo...",
        "..oCCCCCCCCo....",
        "...oooooooo.....",
        "..oooooooooo....",
        "................"
      ],
      pal: { s: "#94a3b8", o: "#475569", W: "#ffffff", B: "#78350f", C: "#e2e8f0" }
    }
  };

  function renderPixelEmoteSvg(key, size = 16) {
    const spec = PIXEL_SPECS[key] || PIXEL_SPECS.loved;
    return buildPixelSvg(spec.rows, spec.pal, size);
  }

  function isValidReactionKey(key) {
    return VALID_REACTION_KEYS.has(String(key || "").trim().toLowerCase());
  }

  function getReactionMeta(key) {
    return REACTION_BY_KEY.get(String(key || "").trim().toLowerCase()) || null;
  }

  function sanitizeSignerName(raw) {
    const cleaned = String(raw || "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/[<>]/g, "")
      .trim();
    if (!cleaned) return "";
    if (/(?:https?:\/\/|www\.|javascript:)/i.test(cleaned)) return "";
    return cleaned.slice(0, 24);
  }

  function sanitizeAuthorName(raw) {
    return String(raw || "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/[<>]/g, "")
      .trim()
      .slice(0, 48);
  }

  function sanitizeAuthorUrl(raw) {
    let val = String(raw || "").trim();
    if (!val) return null;
    if (/^@([a-z0-9._-]{1,30})$/i.test(val)) return null; // plain handle isn't a URL; keep null for href safety
    if (!/^https?:\/\//i.test(val)) {
      if (/^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(val)) {
        val = `https://${val}`;
      } else {
        return null;
      }
    }
    try {
      const u = new URL(val);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      return u.href.slice(0, 240);
    } catch (_) {
      return null;
    }
  }

  function formatDisplayUrl(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const host = u.hostname.replace(/^www\./i, "");
      const pathPart = u.pathname && u.pathname !== "/" ? u.pathname.replace(/\/+$/, "") : "";
      const combined = `${host}${pathPart}`;
      return combined.length > 34 ? `${combined.slice(0, 32)}…` : combined;
    } catch (_) {
      return "";
    }
  }

  function summarizeReactions(rows) {
    const countsByKey = {};
    ARTICLE_REACTIONS.forEach((r) => { countsByKey[r.key] = 0; });
    const signers = [];
    let guestCount = 0;
    let total = 0;

    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || !isValidReactionKey(row.reaction_key)) return;
      countsByKey[row.reaction_key] = (countsByKey[row.reaction_key] || 0) + 1;
      total += 1;
      const name = sanitizeSignerName(row.signer_name);
      if (name) {
        signers.push({
          id: row.id ?? null,
          name,
          reaction_key: row.reaction_key,
          article_slug: row.article_slug || "",
          created_at: row.created_at || row.updated_at || null
        });
      } else {
        guestCount += 1;
      }
    });

    return { total, countsByKey, signers, guestCount };
  }

  function groupCommentsWithReplies(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const topMap = new Map();
    const topLevel = [];
    const orphans = [];
    let totalApproved = 0;
    let totalPending = 0;

    list.forEach((r) => {
      if (!r) return;
      if (r.status === "approved") totalApproved += 1;
      else if (r.status === "pending") totalPending += 1;
    });

    // First pass: collect top-level comments
    list.forEach((r) => {
      if (!r || r.parent_id != null) return;
      const node = { ...r, replies: [] };
      topMap.set(String(r.id), node);
      topLevel.push(node);
    });

    // Second pass: attach 1-level replies to their parent
    list.forEach((r) => {
      if (!r || r.parent_id == null) return;
      const parent = topMap.get(String(r.parent_id));
      if (parent) {
        parent.replies.push({ ...r });
      } else {
        orphans.push({ ...r, replies: [] });
      }
    });

    return {
      topLevel: topLevel.concat(orphans),
      totalApproved,
      totalPending
    };
  }

  function formatEngagementDate(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  return Object.freeze({
    ARTICLE_REACTIONS,
    isValidReactionKey,
    getReactionMeta,
    renderPixelEmoteSvg,
    sanitizeSignerName,
    sanitizeAuthorName,
    sanitizeAuthorUrl,
    formatDisplayUrl,
    summarizeReactions,
    groupCommentsWithReplies,
    formatEngagementDate
  });
});
