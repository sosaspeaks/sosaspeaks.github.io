/**
 * ============================================================================
 * SosaSpins — Standalone RYM Genre Hierarchy Atlas (genres.html)
 * Windows 7 Aero Glass Interactive Tree + Miller Columns + Live Genre Dossier
 * Reuses CratesCore taxonomy, SosaDataCache, and SosaShared helpers.
 * ============================================================================
 */
(function initGenresAtlas() {
  "use strict";

  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const FALLBACK_COVER = "assets/images/spins/placeholder.png";

  const Core = window.CratesCore;
  const Shared = window.SosaShared || {};
  const escapeHtml =
    typeof Shared.escapeHtml === "function"
      ? Shared.escapeHtml
      : (str) =>
          String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

  const pageUrl = (u) => (typeof window.sosaPageUrl === "function" ? window.sosaPageUrl(u) : u);

  const state = {
    viewMode: "tree", // "tree" | "columns" | "remap"
    treeLayout: "topdown", // "topdown" | "horizontal"
    dossierView: "list", // "list" | "grid"
    dossierScope: "branch", // "direct" | "branch"
    selectedCrate: "Hip Hop",
    selectedGenre: "Hip Hop",
    searchQuery: "",
    zoom: 1,
    sb: null,
    isAdmin: false,
    remoteRows: [],
    remapFilter: "unmapped", // "unmapped" | "all" | "custom"
    remapSelected: new Set(),
    remapTargetParent: "",
    entries: [],
    spinCount: 0,
    backlogCount: 0,
    genreParentMap: null,
    usageCounts: new Map(),
    itemsByGenre: new Map(),
    knownGenres: [],
    crateGenreLists: new Map(),
    activeTreeWidth: 800,
    activeTreeHeight: 500
  };

  function normalizeAlbumKey(artist, title) {
    const a = String(artist || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const t = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return `${a}::${t}`;
  }

  function getEl(id) {
    return document.getElementById(id);
  }

  function isDarkMode() {
    return Boolean(document.body && document.body.classList.contains("dark-mode"));
  }

  function getThumbUrl(url) {
    if (!url) return FALLBACK_COVER;
    const norm =
      typeof Shared.normalizeLegacyStorageUrl === "function"
        ? Shared.normalizeLegacyStorageUrl(url)
        : url;
    return typeof Shared.getCoverThumbUrl === "function" ? Shared.getCoverThumbUrl(norm) : norm;
  }

  function buildDeduplicatedEntries(spins, backlogRows) {
    const byKey = new Map();

    // Sort spins newest-first (by log_date then id) so the latest spin wins for rating/cover
    const sortedSpins = [...(spins || [])].sort((a, b) => {
      const da = String(a.log_date || "");
      const db = String(b.log_date || "");
      if (da !== db) return db.localeCompare(da);
      return Number(b.id || 0) - Number(a.id || 0);
    });

    const mergeUnique = (arrA, arrB) => {
      const seen = new Set();
      const out = [];
      for (const raw of [...(arrA || []), ...(arrB || [])]) {
        const val = String(raw || "").trim();
        if (!val) continue;
        const k = val.toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(val);
      }
      return out;
    };

    for (const s of sortedSpins) {
      const key = normalizeAlbumKey(s.artist, s.title) || `spin:${s.id}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.genres = mergeUnique(existing.genres, s.genres);
        existing.secondary_genres = mergeUnique(existing.secondary_genres, s.secondary_genres);
        if (!existing.cover_url && s.cover_url) existing.cover_url = s.cover_url;
        if (existing.rating == null && s.rating != null) existing.rating = s.rating;
        continue;
      }
      byKey.set(key, {
        id: s.id,
        source: "spin",
        artist: s.artist || "",
        title: s.title || "",
        year: s.year || null,
        cover_url: s.cover_url || "",
        rating: s.rating != null && s.rating !== "" ? Number(s.rating) : null,
        genres: Array.isArray(s.genres) ? [...s.genres] : [],
        secondary_genres: Array.isArray(s.secondary_genres) ? [...s.secondary_genres] : []
      });
    }

    for (const b of backlogRows || []) {
      const key = normalizeAlbumKey(b.artist, b.title) || `backlog:${b.id}`;
      const existing = byKey.get(key);
      if (existing) {
        // Already logged as a spin or earlier backlog item — merge any extra genre tags without duplicating
        existing.genres = mergeUnique(existing.genres, b.genres);
        existing.secondary_genres = mergeUnique(existing.secondary_genres, b.secondary_genres);
        if (!existing.cover_url && b.cover_url) existing.cover_url = b.cover_url;
        continue;
      }
      byKey.set(key, {
        id: b.id,
        source: "backlog",
        artist: b.artist || "",
        title: b.title || "",
        year: b.release_year || null,
        cover_url: b.cover_url || "",
        rating: null,
        backlogMonth: b.month || null,
        backlogYear: b.year || null,
        genres: Array.isArray(b.genres) ? [...b.genres] : [],
        secondary_genres: Array.isArray(b.secondary_genres) ? [...b.secondary_genres] : []
      });
    }

    const entries = Array.from(byKey.values());
    state.entries = entries;
    state.spinCount = entries.filter((e) => e.source === "spin").length;
    state.backlogCount = entries.filter((e) => e.source === "backlog").length;
    return entries;
  }

  function buildIndexes(spins, backlogRows, remoteRows) {
    state.remoteRows = Array.isArray(remoteRows) ? [...remoteRows] : [];
    const map = Core.buildGenreParentMap(state.remoteRows);
    state.genreParentMap = map;

    const entries = buildDeduplicatedEntries(spins, backlogRows);

    const counts = new Map();
    const countsByKey = new Map();
    const byGenre = new Map();
    const canonicalByLower = new Map();

    const registerGenre = (raw) => {
      const g = String(raw || "").trim();
      if (!g) return null;
      const key = Core.normalizeGenreKey(g);
      if (!canonicalByLower.has(key)) canonicalByLower.set(key, g);
      return canonicalByLower.get(key);
    };

    for (const item of entries) {
      const seen = new Set();
      const allG = [...(item.genres || []), ...(item.secondary_genres || [])];
      for (const raw of allG) {
        const g = registerGenre(raw);
        if (!g || seen.has(g)) continue;
        seen.add(g);
        const nextCount = (counts.get(g) || 0) + 1;
        counts.set(g, nextCount);
        countsByKey.set(Core.normalizeGenreKey(g), nextCount);
        if (!byGenre.has(g)) byGenre.set(g, []);
        byGenre.get(g).push(item);
      }
    }

    // Also include mapped subgenres AND custom root parent crates from remoteRows
    for (const r of remoteRows || []) {
      if (r && r.genre) registerGenre(r.genre);
      if (r && r.parent_crate) registerGenre(r.parent_crate);
    }

    state.usageCounts = counts;
    state.usageCountsByKey = countsByKey;
    state.itemsByGenre = byGenre;
    state.knownGenres = Array.from(canonicalByLower.values()).sort((a, b) => a.localeCompare(b));

    // Group known genres by root crate
    const crateMap = new Map();
    for (const c of Core.RYM_PARENT_CRATES) {
      crateMap.set(c.id, []);
    }
    for (const g of state.knownGenres) {
      const root = Core.getParentCrateForGenre(g, map);
      if (!crateMap.has(root)) crateMap.set(root, []);
      crateMap.get(root).push(g);
    }
    state.crateGenreLists = crateMap;
  }

  function getSubtreeCount(node) {
    let total = state.usageCounts.get(node.name) || 0;
    for (const ch of node.children || []) {
      total += getSubtreeCount(ch);
    }
    return total;
  }

  function getCrateOrder() {
    const q = state.searchQuery.trim().toLowerCase();
    const items = [];
    const seenKeys = new Set();
    const metaByKey = new Map();
    for (const c of Core.RYM_PARENT_CRATES) {
      metaByKey.set(Core.normalizeGenreKey(c.id), c);
    }

    // Include both built-in RYM_PARENT_CRATES and any custom root crates from genre_parents
    for (const [rootId, list] of state.crateGenreLists.entries()) {
      if (!rootId || rootId === "Other") continue;
      const key = Core.normalizeGenreKey(rootId);
      if (!key || seenKeys.has(key)) continue;
      if (!Array.isArray(list) || !list.length) continue;
      // Skip if this crate was reparented under another root (e.g. Noise -> Experimental)
      const resolvedRoot = Core.getParentCrateForGenre(rootId, state.genreParentMap);
      if (resolvedRoot && Core.normalizeGenreKey(resolvedRoot) !== key) continue;
      seenKeys.add(key);

      const meta = metaByKey.get(key) || {
        id: rootId,
        slug: rootId.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        accent: "#10b981",
        isCustomRoot: true
      };

      if (q) {
        const matchesSelf = meta.id.toLowerCase().includes(q);
        const matchesChild = list.some((g) => g.toLowerCase().includes(q));
        if (!matchesSelf && !matchesChild) continue;
      }
      items.push({ meta, count: list.length });
    }

    items.sort((a, b) => b.count - a.count || a.meta.id.localeCompare(b.meta.id));
    return items;
  }

  function renderCrateRail() {
    const listEl = getEl("genresCrateList");
    if (!listEl) return;

    const crates = getCrateOrder();
    const totalGenres = state.knownGenres.length;
    const html = [];

    const totalUnmapped = state.knownGenres.filter((g) => isUnmappedGenre(g)).length;
    const remapBtn = getEl("genresModeRemapBtn");
    if (remapBtn) {
      remapBtn.innerHTML =
        totalUnmapped > 0
          ? `<i class="bx bx-transfer-alt" aria-hidden="true"></i> Remap <span class="genres-remap-badge">${totalUnmapped}</span>`
          : `<i class="bx bx-transfer-alt" aria-hidden="true"></i> Remap`;
    }

    if (state.isAdmin && totalUnmapped > 0) {
      html.push(`
        <button type="button" class="genres-crate-btn is-unmapped-queue ${state.viewMode === "remap" && state.remapFilter === "unmapped" ? "is-active" : ""}" data-crate="__UNMAPPED__">
          <span class="genres-crate-left">
            <span class="genres-crate-dot" style="background:#f59e0b;"></span>
            <span>Needs Mapping</span>
          </span>
          <span class="genres-crate-cnt">${totalUnmapped}</span>
        </button>
      `);
    }

    html.push(`
      <button type="button" class="genres-crate-btn ${state.selectedCrate === "__ALL__" && !(state.viewMode === "remap" && state.remapFilter === "unmapped") ? "is-active" : ""}" data-crate="__ALL__">
        <span class="genres-crate-left">
          <span class="genres-crate-dot" style="background:#059669;"></span>
          <span>All Crates</span>
        </span>
        <span class="genres-crate-cnt">${totalGenres}</span>
      </button>
    `);

    for (const { meta, count } of crates) {
      const active = state.selectedCrate === meta.id;
      html.push(`
        <button type="button" class="genres-crate-btn ${active ? "is-active" : ""}" data-crate="${escapeHtml(meta.id)}">
          <span class="genres-crate-left">
            <span class="genres-crate-dot" style="background:${escapeHtml(meta.accent)};"></span>
            <span>${escapeHtml(meta.id)}</span>
          </span>
          <span class="genres-crate-cnt">${count}</span>
        </button>
      `);
    }

    listEl.innerHTML = html.join("");
    listEl.querySelectorAll(".genres-crate-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-crate") || "__ALL__";
        if (picked === "__UNMAPPED__") {
          state.selectedCrate = "__ALL__";
          state.remapFilter = "unmapped";
          state.viewMode = "remap";
          getEl("genresModeTreeBtn")?.classList.remove("is-active");
          getEl("genresModeColsBtn")?.classList.remove("is-active");
          getEl("genresModeRemapBtn")?.classList.add("is-active");
          renderAll();
          return;
        }
        state.selectedCrate = picked;
        if (picked !== "__ALL__") {
          state.selectedGenre = picked;
        }
        syncUrlParams();
        renderAll();
      });
    });

    const telemetry = getEl("genresTelemetryPill");
    if (telemetry) {
      telemetry.textContent = `${totalGenres} genres · ${crates.length} root crates`;
    }
  }

  function buildActiveTreeRoot() {
    const map = state.genreParentMap;
    const usageByKey = state.usageCountsByKey || new Map();
    const q = state.searchQuery.trim().toLowerCase();

    const normalizeNode = (n) => ({
      name: n.genre || n.name || "",
      usage: n.usage || 0,
      children: (n.children || []).map(normalizeNode)
    });

    const filterTree = (node) => {
      if (!q) return node;
      const kids = (node.children || []).map(filterTree).filter(Boolean);
      if (node.name.toLowerCase().includes(q) || kids.length > 0) {
        return { ...node, children: kids };
      }
      return null;
    };

    if (state.selectedCrate === "__ALL__") {
      const crateRoots = [];
      for (const { meta } of getCrateOrder()) {
        const sub = normalizeNode(Core.buildGenreSubtree(meta.id, map, usageByKey));
        const filtered = filterTree(sub);
        if (filtered) crateRoots.push(filtered);
      }
      return { name: "SosaSpins Genres", isVirtualRoot: true, children: crateRoots };
    }

    const sub = normalizeNode(Core.buildGenreSubtree(state.selectedCrate, map, usageByKey));
    return filterTree(sub) || sub;
  }

  function renderAeroTreeSvg() {
    const root = buildActiveTreeRoot();
    const dark = isDarkMode();

    const nodes = [];
    const edges = [];

    const makeLabel = (node) => {
      const count = node.isVirtualRoot ? state.entries.length : state.usageCounts.get(node.name) || 0;
      return count > 0 && !node.isVirtualRoot ? `${node.name} · ${count}` : node.name;
    };

    if (state.treeLayout === "horizontal") {
      // Classic compact Left-to-Right tidy tree
      const NODE_H = 34;
      const V_GAP = 10;
      const COL_W = 218;
      const PAD_X = 28;
      const PAD_Y = 24;
      let leafRow = 0;

      function layoutH(node, depth, parentObj) {
        const kids = node.children || [];
        const x = PAD_X + depth * COL_W;
        const label = makeLabel(node);
        const w = Math.max(110, Math.min(182, Math.round(label.length * 7.0 + 28)));
        const h = depth === 0 ? 40 : NODE_H;
        const current = {
          name: node.name,
          label,
          depth,
          x,
          y: 0,
          cx: x + w / 2,
          w,
          h,
          isVirtualRoot: Boolean(node.isVirtualRoot),
          isSelected: !node.isVirtualRoot && node.name.toLowerCase() === String(state.selectedGenre || "").toLowerCase()
        };

        if (kids.length === 0) {
          current.y = PAD_Y + leafRow * (NODE_H + V_GAP);
          leafRow += 1;
        } else {
          const childObjs = kids.map((k) => layoutH(k, depth + 1, current));
          current.y = (childObjs[0].y + childObjs[childObjs.length - 1].y) / 2;
        }

        nodes.push(current);
        if (parentObj) edges.push({ from: parentObj, to: current, style: "horizontal" });
        return current;
      }

      layoutH(root, 0, null);
    } else {
      // Compact Top-Down Org-Chart Tree:
      // Branch subtrees fan out horizontally top-down, while 4+ leaf-only children
      // stack cleanly on a vertical Aero comb/spine so wide crates stay compact & readable.
      const NODE_H = 34;
      const ROOT_H = 40;
      const ROW_GAP = 54;
      const H_GAP = 16;
      const V_STACK_GAP = 9;
      const PAD_X = 28;
      const PAD_Y = 24;
      const SPINE_INDENT = 18;

      function measureTD(node, depth) {
        const kids = node.children || [];
        const label = makeLabel(node);
        const w = Math.max(106, Math.min(180, Math.round(label.length * 7.0 + 26)));
        const h = depth === 0 ? ROOT_H : NODE_H;

        const branchKids = [];
        const leafKids = [];
        for (const k of kids) {
          if ((k.children || []).length > 0) {
            branchKids.push(measureTD(k, depth + 1));
          } else {
            leafKids.push(measureTD(k, depth + 1));
          }
        }

        // Stack leaf kids vertically in a neat comb when there are 4+ leaves (or when mixed with branches and 2+ leaves)
        const stackLeaves = leafKids.length >= 4 || (branchKids.length > 0 && leafKids.length >= 2);
        const leafColW = leafKids.length
          ? Math.max(...leafKids.map((l) => l.w)) + SPINE_INDENT
          : 0;

        let childrenBandW = 0;
        if (stackLeaves) {
          const cols = [...branchKids.map((b) => b.subtreeW)];
          if (leafKids.length > 0) cols.push(leafColW);
          childrenBandW = cols.length
            ? cols.reduce((s, cw) => s + cw, 0) + (cols.length - 1) * H_GAP
            : 0;
        } else {
          const allRow = [...branchKids, ...leafKids];
          childrenBandW = allRow.length
            ? allRow.reduce((s, c) => s + c.subtreeW, 0) + (allRow.length - 1) * H_GAP
            : 0;
        }

        const subtreeW = Math.max(w, childrenBandW);
        return {
          name: node.name,
          label,
          depth,
          w,
          h,
          subtreeW,
          childrenBandW,
          stackLeaves,
          leafColW,
          branchKids,
          leafKids,
          isVirtualRoot: Boolean(node.isVirtualRoot),
          isSelected: !node.isVirtualRoot && node.name.toLowerCase() === String(state.selectedGenre || "").toLowerCase()
        };
      }

      const measuredRoot = measureTD(root, 0);

      function placeTD(mNode, leftX, topY, parentObj) {
        const cx = leftX + mNode.subtreeW / 2;
        const x = Math.round(cx - mNode.w / 2);
        const y = topY;
        const placed = {
          name: mNode.name,
          label: mNode.label,
          depth: mNode.depth,
          x,
          y,
          cx,
          w: mNode.w,
          h: mNode.h,
          isVirtualRoot: mNode.isVirtualRoot,
          isSelected: mNode.isSelected
        };
        nodes.push(placed);
        if (parentObj) {
          edges.push({ from: parentObj, to: placed, style: "topdown" });
        }

        const childY = topY + mNode.h + ROW_GAP;
        if (mNode.stackLeaves) {
          let curX = cx - mNode.childrenBandW / 2;
          // Place vertical leaf comb column first if no branches, or after branches
          const placeLeafColumn = (colLeftX) => {
            const spineX = Math.round(colLeftX + 6);
            let curY = childY;
            for (const lf of mNode.leafKids) {
              const lfX = spineX + SPINE_INDENT - 6;
              const lfPlaced = {
                name: lf.name,
                label: lf.label,
                depth: lf.depth,
                x: lfX,
                y: curY,
                cx: lfX + lf.w / 2,
                w: lf.w,
                h: lf.h,
                isVirtualRoot: false,
                isSelected: lf.isSelected
              };
              nodes.push(lfPlaced);
              edges.push({ from: placed, to: lfPlaced, style: "spine", spineX });
              curY += lf.h + V_STACK_GAP;
            }
          };

          if (mNode.leafKids.length > 0 && mNode.branchKids.length === 0) {
            placeLeafColumn(curX);
          } else {
            if (mNode.leafKids.length > 0) {
              placeLeafColumn(curX);
              curX += mNode.leafColW + H_GAP;
            }
            for (const br of mNode.branchKids) {
              placeTD(br, curX, childY, placed);
              curX += br.subtreeW + H_GAP;
            }
          }
        } else {
          const allRow = [...mNode.branchKids, ...mNode.leafKids];
          let curX = cx - mNode.childrenBandW / 2;
          for (const ch of allRow) {
            placeTD(ch, curX, childY, placed);
            curX += ch.subtreeW + H_GAP;
          }
        }
      }

      placeTD(measuredRoot, PAD_X, PAD_Y, null);
    }

    let maxX = 560;
    let maxY = 280;
    for (const n of nodes) {
      if (n.x + n.w + 32 > maxX) maxX = n.x + n.w + 32;
      if (n.y + n.h + 28 > maxY) maxY = n.y + n.h + 28;
    }

    state.activeTreeWidth = maxX;
    state.activeTreeHeight = maxY;

    // Highlight lineage path for selected genre
    const selectedLineage = new Set(
      (Core.resolveGenreLineage(state.selectedGenre, state.genreParentMap) || []).map((g) => g.toLowerCase())
    );

    const edgeSvg = edges
      .map(({ from, to, style, spineX }) => {
        const onPath = selectedLineage.has(to.name.toLowerCase());
        const stroke = onPath
          ? dark ? "#34d399" : "#059669"
          : to.depth === 1
          ? dark ? "#38bdf8" : "#0ea5e9"
          : dark ? "#475569" : "#94a3b8";
        const sw = onPath ? 2.5 : 1.65;
        let d;
        if (style === "horizontal") {
          const x1 = from.x + from.w;
          const y1 = from.y + from.h / 2;
          const x2 = to.x;
          const y2 = to.y + to.h / 2;
          const midX = x1 + (x2 - x1) * 0.5;
          d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
        } else if (style === "spine") {
          const x1 = from.cx;
          const y1 = from.y + from.h;
          const elbowY = y1 + 18;
          const toY = to.y + to.h / 2;
          d = `M ${x1} ${y1} L ${x1} ${elbowY} L ${spineX} ${elbowY} L ${spineX} ${toY} L ${to.x} ${toY}`;
        } else {
          const x1 = from.cx;
          const y1 = from.y + from.h;
          const x2 = to.cx;
          const y2 = to.y;
          const midY = y1 + (y2 - y1) * 0.5;
          d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
        }
        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${onPath ? 0.95 : 0.72}"/>`;
      })
      .join("");

    const nodeSvg = nodes
      .map((n) => {
        const isRoot = n.depth === 0;
        const onPath = selectedLineage.has(n.name.toLowerCase());
        const useEm = n.isSelected || isRoot;
        const fill = useEm
          ? "url(#ghAeroEm)"
          : onPath
          ? "url(#ghAeroMint)"
          : "url(#ghAeroIce)";
        const stroke = useEm
          ? dark ? "#6ee7b7" : "#047857"
          : onPath
          ? "#10b981"
          : dark ? "#475569" : "#8cafd2";
        const textFill = useEm
          ? "#ffffff"
          : dark ? "#e8f0f8" : onPath ? "#065f46" : "#1e293b";
        const rx = Math.round(n.h / 2);
        const fontSize = isRoot ? 13 : 11.8;
        const fontWeight = useEm || onPath ? 800 : 600;
        const sheen = useEm
          ? `<rect x="${n.x + 6}" y="${n.y + 2}" width="${n.w - 12}" height="${Math.round(n.h * 0.36)}" rx="${Math.round(rx * 0.5)}" fill="#ffffff" fill-opacity="0.24" pointer-events="none"/>`
          : "";
        const displayLabel = n.label.length > 23 ? `${n.label.slice(0, 22)}…` : n.label;
        const clickAttr = n.isVirtualRoot ? "" : `class="genres-tree-node" data-genre="${escapeHtml(n.name)}"`;
        return `
          <g ${clickAttr} filter="${useEm ? "url(#ghEmGlow)" : "url(#ghNodeShadow)"}">
            <rect class="gh-node-rect" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${useEm ? 1.4 : 1.2}"/>
            ${sheen}
            <text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 4}" text-anchor="middle" fill="${textFill}" font-family="Plus Jakarta Sans, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}">${escapeHtml(displayLabel)}</text>
          </g>
        `;
      })
      .join("");

    const defs = dark
      ? `
        <linearGradient id="ghAeroEm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e7e5e"/>
          <stop offset="48%" stop-color="#156a4e"/>
          <stop offset="52%" stop-color="#105840"/>
          <stop offset="100%" stop-color="#0d4a36"/>
        </linearGradient>
        <linearGradient id="ghAeroMint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b3a36"/>
          <stop offset="50%" stop-color="#142d2b"/>
          <stop offset="100%" stop-color="#102526"/>
        </linearGradient>
        <linearGradient id="ghAeroIce" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e2d45"/>
          <stop offset="48%" stop-color="#162236"/>
          <stop offset="52%" stop-color="#111b2c"/>
          <stop offset="100%" stop-color="#152033"/>
        </linearGradient>
      `
      : `
        <linearGradient id="ghAeroEm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#26cc92"/>
          <stop offset="48%" stop-color="#10b981"/>
          <stop offset="52%" stop-color="#059669"/>
          <stop offset="100%" stop-color="#047857"/>
        </linearGradient>
        <linearGradient id="ghAeroMint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="48%" stop-color="#ecfdf5"/>
          <stop offset="52%" stop-color="#d1fae5"/>
          <stop offset="100%" stop-color="#ecfdf5"/>
        </linearGradient>
        <linearGradient id="ghAeroIce" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="48%" stop-color="#eef7fc"/>
          <stop offset="52%" stop-color="#d8ecf8"/>
          <stop offset="100%" stop-color="#eef8fd"/>
        </linearGradient>
      `;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}">
      <defs>
        ${defs}
        <filter id="ghNodeShadow" x="-15%" y="-20%" width="130%" height="150%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="3.5" flood-color="#0f172a" flood-opacity="${dark ? "0.42" : "0.13"}"/>
        </filter>
        <filter id="ghEmGlow" x="-20%" y="-25%" width="140%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="4.5" flood-color="#059669" flood-opacity="${dark ? "0.48" : "0.32"}"/>
        </filter>
      </defs>
      ${edgeSvg}
      ${nodeSvg}
    </svg>`;
  }

  function renderColumnsView() {
    const colsEl = getEl("genresColumnsView");
    if (!colsEl) return;

    const orderedCrates = getCrateOrder();
    const fallbackRoot = orderedCrates.length ? orderedCrates[0].meta.id : "Hip Hop";
    const resolvedFromSelected = Core.getParentCrateForGenre(state.selectedGenre, state.genreParentMap);
    const rootCrate =
      state.selectedCrate === "__ALL__"
        ? resolvedFromSelected || fallbackRoot
        : state.selectedCrate;

    const normalizeNode = (n) => ({
      name: n.genre || n.name || "",
      children: (n.children || []).map(normalizeNode)
    });
    const treeRoot = normalizeNode(
      Core.buildGenreSubtree(rootCrate, state.genreParentMap, state.usageCountsByKey || new Map())
    );

    const lineage = Core.resolveGenreLineage(state.selectedGenre, state.genreParentMap);
    const activeLineage = lineage && lineage.length ? lineage : [rootCrate];
    const columns = [];

    // When "All Crates" is active, Column 1 lists all Root Crates for true Miller-column drilling
    if (state.selectedCrate === "__ALL__") {
      columns.push({
        title: `Root Crates (${orderedCrates.length})`,
        items: orderedCrates.map(({ meta, count }) => ({
          name: meta.id,
          displayCount: count,
          children: (state.crateGenreLists.get(meta.id) || []).length > 1 ? [{}] : []
        })),
        activeName: rootCrate
      });
    }

    let current = treeRoot;
    let depth = 1;

    while (current && (current.children || []).length > 0 && depth <= 5) {
      const targetName = activeLineage[depth] || "";
      columns.push({
        title: depth === 1 ? `${rootCrate} Subgenres` : `Depth ${depth + 1}`,
        items: current.children,
        activeName: targetName
      });
      const next = current.children.find((c) => c.name.toLowerCase() === targetName.toLowerCase());
      current = next || null;
      depth++;
    }

    if (!columns.length) {
      colsEl.innerHTML = `<div style="padding:24px;color:var(--dark-muted-text,#64748b);font-size:0.86rem;">No subgenres mapped under ${escapeHtml(rootCrate)} yet.</div>`;
      return;
    }

    colsEl.innerHTML = columns
      .map(
        (col) => `
          <div class="genres-col">
            <div class="genres-col-head">${escapeHtml(col.title)}</div>
            <div class="genres-col-list">
              ${col.items
                .map((item) => {
                  const cnt = item.displayCount != null ? item.displayCount : (state.usageCounts.get(item.name) || 0);
                  const isAct =
                    item.name.toLowerCase() === String(state.selectedGenre || "").toLowerCase() ||
                    item.name.toLowerCase() === String(col.activeName || "").toLowerCase();
                  const hasKids = (item.children || []).length > 0;
                  return `
                    <button type="button" class="genres-col-item ${isAct ? "is-active" : ""}" data-genre="${escapeHtml(item.name)}">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.name)}</span>
                      <span style="font-family:'Noto Sans Mono',monospace;font-size:0.68rem;opacity:0.8;">${cnt}${hasKids ? " ›" : ""}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `
      )
      .join("");

    colsEl.querySelectorAll(".genres-col-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.getAttribute("data-genre");
        if (!g) return;
        state.selectedGenre = g;
        syncUrlParams();
        renderAll();
      });
    });
  }

  const PARENT_ALIASES = {
    edm: "Electronic Dance Music",
    dnb: "Drum and Bass",
    "d&b": "Drum and Bass",
    rnb: "R&B",
    "r&b": "R&B",
    hiphop: "Hip Hop",
    "hip-hop": "Hip Hop",
    lofi: "Lo-Fi",
    "lo-fi": "Lo-Fi",
    kpop: "K-Pop",
    jpop: "J-Pop",
    synthpop: "Synthpop",
    hyperpop: "Hyperpop"
  };

  function getAllParentCandidates() {
    const seen = new Set();
    const out = [];
    const add = (name) => {
      const clean = String(name || "").trim();
      if (!clean) return;
      const k = Core.normalizeGenreKey(clean);
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push(clean);
    };
    for (const c of Core.RYM_PARENT_CRATES) add(c.id);
    if (state.genreParentMap instanceof Map) {
      for (const entry of state.genreParentMap.values()) {
        if (entry && entry.genre) add(entry.genre);
        if (entry && entry.parent_crate) add(entry.parent_crate);
      }
    }
    for (const g of state.knownGenres) add(g);
    return out;
  }

  function resolveParentInput(rawInput) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) return "";
    const lower = trimmed.toLowerCase();
    if (PARENT_ALIASES[lower]) return PARENT_ALIASES[lower];
    const candidates = getAllParentCandidates();
    const exact = candidates.find((c) => c.toLowerCase() === lower);
    return exact || trimmed;
  }

  function filterParentCandidates(query) {
    const q = String(query || "").trim().toLowerCase();
    const all = getAllParentCandidates();
    if (!q) return all.slice(0, 40);
    const aliasTarget = PARENT_ALIASES[q] ? PARENT_ALIASES[q].toLowerCase() : "";
    const scored = [];
    for (const name of all) {
      const nl = name.toLowerCase();
      let score = 0;
      if (aliasTarget && nl === aliasTarget) score = 100;
      else if (nl === q) score = 95;
      else if (nl.startsWith(q)) score = 80;
      else if (nl.includes(q)) score = 60;
      else if (aliasTarget && nl.includes(aliasTarget)) score = 55;
      else {
        // Match acronym / initials (e.g. "edm" -> "Electronic Dance Music")
        const initials = nl.split(/[\s\-\/]+/).map((w) => w[0] || "").join("");
        if (initials.includes(q)) score = 75;
      }
      if (score > 0) scored.push({ name, score });
    }
    scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    return scored.slice(0, 35).map((s) => s.name);
  }

  function attachParentPicker(inputEl, dropdownEl, onPick) {
    if (!inputEl || !dropdownEl) return;

    const renderList = (query) => {
      const matches = filterParentCandidates(query);
      if (!matches.length) {
        dropdownEl.innerHTML = `<div class="genres-picker-empty">No matching parent genre</div>`;
        dropdownEl.style.display = "block";
        return;
      }
      dropdownEl.innerHTML = matches
        .map((name) => {
          const root = Core.getParentCrateForGenre(name, state.genreParentMap) || name;
          const isRoot = root.toLowerCase() === name.toLowerCase();
          return `
            <button type="button" class="genres-picker-opt" data-pick="${escapeHtml(name)}">
              <span class="genres-picker-name">${escapeHtml(name)}</span>
              <span class="genres-picker-root">${escapeHtml(isRoot ? "Root Crate" : root)}</span>
            </button>
          `;
        })
        .join("");
      dropdownEl.style.display = "block";
    };

    inputEl.addEventListener("focus", () => {
      inputEl.select();
      renderList("");
    });

    inputEl.addEventListener("input", () => {
      renderList(inputEl.value);
    });

    dropdownEl.addEventListener("mousedown", (e) => {
      e.preventDefault(); // prevent blur before click
      const btn = e.target.closest("[data-pick]");
      if (!btn) return;
      const picked = btn.getAttribute("data-pick");
      if (!picked) return;
      inputEl.value = picked;
      dropdownEl.style.display = "none";
      if (typeof onPick === "function") onPick(picked);
    });

    inputEl.addEventListener("blur", () => {
      setTimeout(() => {
        dropdownEl.style.display = "none";
      }, 140);
    });
  }

  function ensureParentDatalist() {
    // Kept as no-op for compatibility; custom Aero picker replaces native datalist
  }

  function rebuildHierarchyOnly() {
    const map = Core.buildGenreParentMap(state.remoteRows || []);
    state.genreParentMap = map;
    const crateMap = new Map();
    for (const c of Core.RYM_PARENT_CRATES) {
      crateMap.set(c.id, []);
    }
    for (const g of state.knownGenres) {
      const root = Core.getParentCrateForGenre(g, map);
      if (!crateMap.has(root)) crateMap.set(root, []);
      crateMap.get(root).push(g);
    }
    state.crateGenreLists = crateMap;
    ensureParentDatalist();
  }

  function isUnmappedGenre(genreName) {
    const clean = String(genreName || "").trim();
    if (!clean) return false;
    const root = Core.getParentCrateForGenre(clean, state.genreParentMap);
    return !root || root === "Other";
  }

  function isCustomOverride(genreName) {
    const key = Core.normalizeGenreKey(genreName);
    return (state.remoteRows || []).some((r) => Core.normalizeGenreKey(r.genre) === key);
  }

  function setStatusMessage(msg, rightMsg) {
    const statusLeft = getEl("genresStatusLeft");
    const statusRight = getEl("genresStatusRight");
    if (statusLeft && msg) statusLeft.textContent = msg;
    if (statusRight && rightMsg) statusRight.textContent = rightMsg;
  }

  async function saveGenreParentsBatch(genreNames, rawTargetParent) {
    if (!state.isAdmin || !state.sb) {
      state.lastAdminFeedback = { type: "error", text: "Admin session required to remap genres." };
      setStatusMessage("Admin session required to remap genres.", "Locked");
      renderDossier();
      return false;
    }
    const targetParent = resolveParentInput(rawTargetParent);
    if (!targetParent) return false;

    const validRows = [];
    const skipped = [];
    for (const rawG of genreNames) {
      const cleanG = String(rawG || "").trim();
      if (!cleanG) continue;
      if (
        cleanG.toLowerCase() === targetParent.toLowerCase() ||
        Core.wouldCreateCycle(cleanG, targetParent, state.genreParentMap)
      ) {
        skipped.push(cleanG);
        continue;
      }
      validRows.push({ genre: cleanG, parent_crate: targetParent });
    }

    if (!validRows.length) {
      const msg = skipped.length
        ? `Cannot move ${skipped.join(", ")} under "${targetParent}" (circular hierarchy).`
        : "No valid genres selected.";
      state.lastAdminFeedback = { type: "error", text: msg };
      setStatusMessage(msg, "Blocked");
      renderDossier();
      if (state.viewMode === "remap") renderRemapView();
      return false;
    }

    setStatusMessage(`Saving ${validRows.length} genre remap${validRows.length === 1 ? "" : "s"}…`, "Saving…");
    try {
      const { error } = await state.sb
        .from("genre_parents")
        .upsert(validRows, { onConflict: "genre" });
      if (error) throw error;

      // Update local remoteRows in place
      const byKey = new Map();
      for (const r of state.remoteRows || []) {
        byKey.set(Core.normalizeGenreKey(r.genre), r);
      }
      for (const r of validRows) {
        byKey.set(Core.normalizeGenreKey(r.genre), r);
        state.remapSelected.delete(r.genre);
      }
      state.remoteRows = Array.from(byKey.values());
      rebuildHierarchyOnly();

      // If single genre was moved from Dossier, follow it to its new root crate if needed
      if (validRows.length === 1 && state.viewMode !== "remap") {
        const moved = validRows[0].genre;
        const newRoot = Core.getParentCrateForGenre(moved, state.genreParentMap);
        if (newRoot && state.selectedCrate !== "__ALL__") {
          state.selectedCrate = newRoot;
        }
        state.selectedGenre = moved;
        state.lastCenteredCrate = null;
      }

      const okMsg = `Moved ${validRows.length === 1 ? validRows[0].genre : `${validRows.length} genres`} → ${targetParent}`;
      state.lastAdminFeedback = { type: "ok", text: okMsg };
      renderAll();
      setStatusMessage(
        `${okMsg}${skipped.length ? ` (${skipped.length} circular skipped)` : ""}.`,
        "Saved ✓"
      );
      return true;
    } catch (err) {
      console.error("genre_parents batch upsert failed:", err);
      state.lastAdminFeedback = { type: "error", text: `Save failed: ${err.message}` };
      setStatusMessage(`Failed to save remap: ${err.message}`, "Error");
      renderDossier();
      if (state.viewMode === "remap") renderRemapView();
      return false;
    }
  }

  async function resetGenreParent(genreName) {
    if (!state.isAdmin || !state.sb) return false;
    const cleanG = String(genreName || "").trim();
    if (!cleanG) return false;
    setStatusMessage(`Resetting "${cleanG}" to default hierarchy…`, "Resetting…");
    try {
      const { error } = await state.sb.from("genre_parents").delete().eq("genre", cleanG);
      if (error) throw error;
      const key = Core.normalizeGenreKey(cleanG);
      state.remoteRows = (state.remoteRows || []).filter((r) => Core.normalizeGenreKey(r.genre) !== key);
      rebuildHierarchyOnly();
      renderAll();
      setStatusMessage(`Reset "${cleanG}" to built-in RYM default.`, "Reset ✓");
      return true;
    } catch (err) {
      console.error("genre_parents reset failed:", err);
      setStatusMessage(`Failed to reset: ${err.message}`, "Error");
      return false;
    }
  }

  function renderRemapView() {
    const remapEl = getEl("genresRemapView");
    if (!remapEl) return;
    if (!state.isAdmin) {
      remapEl.innerHTML = `<div style="padding:24px;font-size:0.86rem;color:#64748b;">Sign in as Admin to bulk-remap genres.</div>`;
      return;
    }

    ensureParentDatalist();
    const q = state.searchQuery.trim().toLowerCase();

    const allGenres = state.knownGenres;
    const scopedGenres =
      state.selectedCrate === "__ALL__"
        ? state.knownGenres
        : state.crateGenreLists.get(state.selectedCrate) || [];

    const unmappedAll = allGenres.filter((g) => isUnmappedGenre(g));
    const customAll = allGenres.filter((g) => isCustomOverride(g));

    // If user lands on unmapped filter with 0 unmapped genres, auto-fall back to "all"
    const activeFilter =
      state.remapFilter === "unmapped" && unmappedAll.length === 0 ? "all" : state.remapFilter;

    // "Needs Mapping" and "Custom" always scan the entire library so unmapped genres are never hidden by crate selection
    const pool =
      activeFilter === "unmapped"
        ? unmappedAll
        : activeFilter === "custom"
        ? customAll
        : scopedGenres;

    const filtered = pool.filter((g) => {
      if (q) {
        const lin = (Core.resolveGenreLineage(g, state.genreParentMap) || []).join(" ").toLowerCase();
        if (!g.toLowerCase().includes(q) && !lin.includes(q)) return false;
      }
      return true;
    });

    // Sort Needs Mapping by most-used genres first so high-impact unmapped genres sit at the top
    if (activeFilter === "unmapped") {
      filtered.sort((a, b) => (state.usageCounts.get(b) || 0) - (state.usageCounts.get(a) || 0) || a.localeCompare(b));
    }

    const selectedCount = state.remapSelected.size;
    const fb = state.lastAdminFeedback;

    remapEl.innerHTML = `
      <div class="genres-remap-toolbar">
        <div class="genres-remap-filters" role="group" aria-label="Remap queue filters">
          <button type="button" class="genres-d-mini-btn ${activeFilter === "unmapped" ? "is-active" : ""}" data-rfilter="unmapped">Needs Mapping (${unmappedAll.length})</button>
          <button type="button" class="genres-d-mini-btn ${activeFilter === "all" ? "is-active" : ""}" data-rfilter="all">${state.selectedCrate === "__ALL__" ? "All Genres" : state.selectedCrate} (${scopedGenres.length})</button>
          <button type="button" class="genres-d-mini-btn ${activeFilter === "custom" ? "is-active" : ""}" data-rfilter="custom">Custom (${customAll.length})</button>
        </div>
        <div class="genres-remap-bulk">
          <button type="button" class="genres-d-mini-btn" id="genresRemapSelectAllBtn">Select Visible (${filtered.length})</button>
          <button type="button" class="genres-d-mini-btn" id="genresRemapClearBtn" ${selectedCount ? "" : "disabled"}>Clear (${selectedCount})</button>
          <div class="genres-picker-wrap">
            <input type="text" id="genresBulkParentInput" class="genres-remap-input" placeholder="Search parent (e.g. EDM, Dance, Trap)…" value="${escapeHtml(state.remapTargetParent)}" autocomplete="off">
            <div class="genres-picker-dropdown" id="genresBulkParentDropdown" style="display: none;"></div>
          </div>
          <button type="button" id="genresBulkApplyBtn" class="genres-pill-btn is-active" ${selectedCount ? "" : "disabled"}>
            Move Selected (${selectedCount}) →
          </button>
        </div>
        ${
          fb
            ? `<div class="genres-d-admin-feedback is-${fb.type}">${escapeHtml(fb.text)}</div>`
            : ""
        }
      </div>

      <div class="genres-remap-list">
        ${
          filtered.length
            ? filtered
                .map((g) => {
                  const checked = state.remapSelected.has(g);
                  const count = state.usageCounts.get(g) || 0;
                  const parent = Core.getImmediateParent(g, state.genreParentMap);
                  const unmapped = isUnmappedGenre(g);
                  const custom = isCustomOverride(g);
                  return `
                    <div class="genres-remap-row ${checked ? "is-checked" : ""}" data-rgenre="${escapeHtml(g)}">
                      <label class="genres-remap-check-wrap">
                        <input type="checkbox" class="genres-remap-cb" data-rgenre="${escapeHtml(g)}" ${checked ? "checked" : ""}>
                      </label>
                      <button type="button" class="genres-remap-name-btn" data-inspect-genre="${escapeHtml(g)}">
                        <span class="genres-remap-name">${escapeHtml(g)}</span>
                        <span class="genres-remap-cnt">${count}</span>
                      </button>
                      <div class="genres-remap-parent-cell">
                        <span class="genres-remap-arrow" aria-hidden="true">↳</span>
                        <span class="genres-remap-parent-tag ${unmapped ? "is-unmapped" : ""}">${escapeHtml(parent || "Unmapped")}</span>
                        ${custom ? `<span class="genres-remap-custom-tag">Custom</span>` : ""}
                      </div>
                      <div class="genres-remap-row-actions">
                        ${
                          custom
                            ? `<button type="button" class="genres-d-mini-btn" data-reset-genre="${escapeHtml(g)}" title="Reset to built-in default">Reset</button>`
                            : ""
                        }
                      </div>
                    </div>
                  `;
                })
                .join("")
            : `<div style="padding:24px;text-align:center;font-size:0.84rem;color:#64748b;">No genres match this filter.</div>`
        }
      </div>
    `;

    remapEl.querySelectorAll("[data-rfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.remapFilter = btn.getAttribute("data-rfilter") || "all";
        renderRemapView();
      });
    });

    getEl("genresRemapSelectAllBtn")?.addEventListener("click", () => {
      for (const g of filtered) state.remapSelected.add(g);
      renderRemapView();
    });

    getEl("genresRemapClearBtn")?.addEventListener("click", () => {
      state.remapSelected.clear();
      renderRemapView();
    });

    const bulkInput = getEl("genresBulkParentInput");
    const bulkDropdown = getEl("genresBulkParentDropdown");
    bulkInput?.addEventListener("input", () => {
      state.remapTargetParent = bulkInput.value;
    });
    attachParentPicker(bulkInput, bulkDropdown, (picked) => {
      state.remapTargetParent = picked;
    });

    const bulkApplyBtn = getEl("genresBulkApplyBtn");
    bulkApplyBtn?.addEventListener("click", async () => {
      if (!state.remapSelected.size) {
        state.lastAdminFeedback = { type: "error", text: "Check at least one genre first." };
        renderRemapView();
        return;
      }
      const target = (bulkInput ? bulkInput.value : state.remapTargetParent).trim();
      if (!target) {
        state.lastAdminFeedback = { type: "error", text: "Pick or type a target parent first (e.g. EDM, Dance, Hip Hop)." };
        renderRemapView();
        getEl("genresBulkParentInput")?.focus();
        return;
      }
      state.remapTargetParent = target;
      bulkApplyBtn.disabled = true;
      bulkApplyBtn.textContent = "Moving…";
      await saveGenreParentsBatch(Array.from(state.remapSelected), target);
    });

    remapEl.querySelectorAll(".genres-remap-cb").forEach((cb) => {
      cb.addEventListener("change", () => {
        const g = cb.getAttribute("data-rgenre");
        if (!g) return;
        if (cb.checked) state.remapSelected.add(g);
        else state.remapSelected.delete(g);
        renderRemapView();
      });
    });

    remapEl.querySelectorAll("[data-inspect-genre]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.getAttribute("data-inspect-genre");
        if (!g) return;
        state.selectedGenre = g;
        renderAddressBar();
        renderDossier();
      });
    });

    remapEl.querySelectorAll("[data-reset-genre]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const g = btn.getAttribute("data-reset-genre");
        if (g) await resetGenreParent(g);
      });
    });
  }

  function renderStage() {
    const treeViewport = getEl("genresTreeViewport");
    const treeStage = getEl("genresTreeStage");
    const colsView = getEl("genresColumnsView");
    const remapView = getEl("genresRemapView");
    const zoomHud = getEl("genresZoomHud");

    if (state.viewMode === "remap") {
      if (treeViewport) treeViewport.style.display = "none";
      if (colsView) colsView.style.display = "none";
      if (zoomHud) zoomHud.style.display = "none";
      if (remapView) remapView.style.display = "flex";
      renderRemapView();
      return;
    }

    if (remapView) remapView.style.display = "none";

    if (state.viewMode === "columns") {
      if (treeViewport) treeViewport.style.display = "none";
      if (zoomHud) zoomHud.style.display = "none";
      if (colsView) colsView.style.display = "flex";
      renderColumnsView();
      return;
    }

    if (colsView) colsView.style.display = "none";
    if (treeViewport) treeViewport.style.display = "block";
    if (zoomHud) zoomHud.style.display = "inline-flex";

    if (treeStage) {
      treeStage.innerHTML = renderAeroTreeSvg();
      treeStage.style.transform = `scale(${state.zoom})`;
      treeStage.querySelectorAll(".genres-tree-node").forEach((el) => {
        el.addEventListener("click", () => {
          const g = el.getAttribute("data-genre");
          if (!g) return;
          state.selectedGenre = g;
          syncUrlParams();
          renderAll();
        });
      });

      // Center top-down root horizontally in the viewport when switching crates
      if (treeViewport && state.lastCenteredCrate !== state.selectedCrate) {
        state.lastCenteredCrate = state.selectedCrate;
        requestAnimationFrame(() => {
          const scaledW = (state.activeTreeWidth || 0) * state.zoom;
          if (scaledW > treeViewport.clientWidth) {
            treeViewport.scrollLeft = Math.max(0, Math.round((scaledW - treeViewport.clientWidth) / 2));
          } else {
            treeViewport.scrollLeft = 0;
          }
          treeViewport.scrollTop = 0;
        });
      }
    }

    const readout = getEl("genresZoomReadout");
    if (readout) readout.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function renderAddressBar() {
    const bar = getEl("genresAddressBar");
    if (!bar) return;
    const lineage = Core.resolveGenreLineage(state.selectedGenre, state.genreParentMap) || [state.selectedGenre];
    const parts = [
      `<i class="bx bx-git-branch" style="color:#059669;" aria-hidden="true"></i>`,
      `<button type="button" class="genres-crumb-btn" data-crumb="__ALL__">Genre Atlas</button>`
    ];
    lineage.forEach((step, idx) => {
      const isLast = idx === lineage.length - 1;
      parts.push(`<span class="genres-crumb-sep">▸</span>`);
      if (isLast) {
        parts.push(`<span class="genres-crumb-current">${escapeHtml(step)}</span>`);
      } else {
        parts.push(`<button type="button" class="genres-crumb-btn" data-crumb="${escapeHtml(step)}">${escapeHtml(step)}</button>`);
      }
    });
    bar.innerHTML = parts.join("");
    bar.querySelectorAll(".genres-crumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-crumb");
        if (target === "__ALL__") {
          state.selectedCrate = "__ALL__";
        } else if (target) {
          state.selectedGenre = target;
          const root = Core.getParentCrateForGenre(target, state.genreParentMap);
          if (root) state.selectedCrate = root;
        }
        syncUrlParams();
        renderAll();
      });
    });
  }

  function getSubtreeGenres(targetGenre) {
    const out = new Set([targetGenre]);
    const targetLower = String(targetGenre || "").toLowerCase();
    for (const g of state.knownGenres) {
      const lin = Core.resolveGenreLineage(g, state.genreParentMap) || [];
      if (lin.some((step) => String(step || "").toLowerCase() === targetLower)) {
        out.add(g);
      }
    }
    return Array.from(out);
  }

  function renderDossier() {
    const dossier = getEl("genresDossier");
    if (!dossier) return;

    const genre = state.selectedGenre || state.selectedCrate || "Hip Hop";
    const lineage = Core.resolveGenreLineage(genre, state.genreParentMap) || [genre];
    const depth = lineage.length;
    const rootCrate = lineage[0] || genre;

    // Direct releases vs full branch (selected genre + all descendant subgenres), deduplicated by album
    const directItems = state.itemsByGenre.get(genre) || [];
    const branchGenres = getSubtreeGenres(genre);
    const branchSeen = new Set();
    const branchItems = [];
    for (const subG of branchGenres) {
      for (const item of state.itemsByGenre.get(subG) || []) {
        const k = normalizeAlbumKey(item.artist, item.title) || `${item.source}:${item.id}`;
        if (!branchSeen.has(k)) {
          branchSeen.add(k);
          branchItems.push(item);
        }
      }
    }

    const hasBranchExtra = branchItems.length > directItems.length;
    const activeScope = hasBranchExtra ? state.dossierScope : "direct";
    const matchingItems = activeScope === "branch" ? branchItems : directItems;

    const spinItems = matchingItems.filter((i) => i.source === "spin");
    const backlogItems = matchingItems.filter((i) => i.source === "backlog");

    // Sort: rated spins highest-first, then unrated spins, then challenge backlog albums
    const sortedItems = [...matchingItems].sort((a, b) => {
      if (a.source !== b.source) return a.source === "spin" ? -1 : 1;
      const ra = a.rating != null ? Number(a.rating) : -1;
      const rb = b.rating != null ? Number(b.rating) : -1;
      if (rb !== ra) return rb - ra;
      return String(a.artist || "").localeCompare(String(b.artist || ""));
    });
    const rated = spinItems.filter((s) => s.rating != null && !Number.isNaN(Number(s.rating)));
    const avg = rated.length ? (rated.reduce((sum, s) => sum + Number(s.rating), 0) / rated.length).toFixed(2) : "—";

    const renderReleaseItem = (item) => {
      const thumb = getThumbUrl(item.cover_url);
      const full = typeof Shared.normalizeLegacyStorageUrl === "function"
        ? Shared.normalizeLegacyStorageUrl(item.cover_url || "")
        : item.cover_url || "";
      const xo = typeof Shared.r2CrossOriginAttr === "function" ? Shared.r2CrossOriginAttr(thumb) : "";
      const isBacklog = item.source === "backlog";
      const href = isBacklog
        ? pageUrl("/challenge")
        : pageUrl(`/sosaspins#spin-row-${encodeURIComponent(item.id)}`);
      const label = `${item.artist || ""} — ${item.title || ""}${item.year ? ` (${item.year})` : ""}${isBacklog ? " · Challenge Backlog" : ""}`;
      const ratingBadge = isBacklog
        ? `<span class="genres-d-pill is-backlog">Backlog</span>`
        : item.rating != null
        ? `<span class="genres-d-pill is-rating">★ ${Number(item.rating).toFixed(1)}</span>`
        : `<span class="genres-d-pill is-spin">Spin</span>`;

      if (state.dossierView === "grid") {
        return `
          <a href="${escapeHtml(href)}" class="genres-d-cover-link ${isBacklog ? "is-backlog" : ""}" title="${escapeHtml(label)}">
            <img src="${escapeHtml(thumb)}" data-full-src="${escapeHtml(full)}" ${xo} alt="${escapeHtml(label)}" loading="lazy" decoding="async" onerror="window.sosaCoverFallback && window.sosaCoverFallback(this)">
            ${
              isBacklog
                ? `<span class="genres-d-backlog-badge">Backlog</span>`
                : item.rating != null
                ? `<span class="genres-d-rating-badge">★ ${Number(item.rating).toFixed(1)}</span>`
                : ""
            }
          </a>
        `;
      }

      return `
        <a href="${escapeHtml(href)}" class="genres-d-release-row ${isBacklog ? "is-backlog" : ""}" title="${escapeHtml(label)}">
          <img class="genres-d-release-thumb" src="${escapeHtml(thumb)}" data-full-src="${escapeHtml(full)}" ${xo} alt="" loading="lazy" decoding="async" onerror="window.sosaCoverFallback && window.sosaCoverFallback(this)">
          <div class="genres-d-release-meta">
            <div class="genres-d-release-title">${escapeHtml(item.title || "Untitled")}</div>
            <div class="genres-d-release-sub">${escapeHtml(item.artist || "Unknown")}${item.year ? ` · ${escapeHtml(item.year)}` : ""}</div>
          </div>
          ${ratingBadge}
        </a>
      `;
    };

    const releasesHtml = sortedItems.map(renderReleaseItem).join("");

    const filterHref = pageUrl(`/sosaspins?genre=${encodeURIComponent(genre)}`);
    const countLabel = backlogItems.length > 0 ? `${spinItems.length}S · ${backlogItems.length}B` : "Releases";
    const isRootCrate = Core.RYM_PARENT_CRATES.some((c) => c.id.toLowerCase() === genre.toLowerCase());
    const parentOfGenre = Core.getImmediateParent(genre, state.genreParentMap);
    const isCustom = isCustomOverride(genre);
    if (state.isAdmin) ensureParentDatalist();

    const fb = state.lastAdminFeedback;
    const adminRemapBoxHtml =
      state.isAdmin
        ? `
          <div class="genres-d-admin-box">
            <div class="genres-d-admin-head">
              <span><i class="bx bx-transfer-alt" aria-hidden="true"></i> Admin Reparent</span>
              ${isCustom ? `<span class="genres-remap-custom-tag">Custom</span>` : ""}
            </div>
            <div class="genres-d-admin-row">
              <div class="genres-picker-wrap">
                <input type="text" id="genresDossierParentInput" class="genres-remap-input" value="${escapeHtml(parentOfGenre && parentOfGenre.toLowerCase() !== genre.toLowerCase() ? parentOfGenre : "")}" placeholder="Search parent (e.g. Experimental, EDM)…" autocomplete="off">
                <div class="genres-picker-dropdown" id="genresDossierParentDropdown" style="display: none;"></div>
              </div>
              <button type="button" id="genresDossierSaveParentBtn" class="genres-d-mini-btn is-active">Move</button>
              ${isCustom ? `<button type="button" id="genresDossierResetParentBtn" class="genres-d-mini-btn" title="Revert to built-in default">Reset</button>` : ""}
            </div>
            ${
              fb
                ? `<div class="genres-d-admin-feedback is-${fb.type}">${escapeHtml(fb.text)}</div>`
                : ""
            }
          </div>
        `
        : "";

    dossier.innerHTML = `
      <div class="genres-d-crumb">${escapeHtml(lineage.join(" › "))}</div>
      <h2 class="genres-d-title">${escapeHtml(genre)}</h2>

      <div class="genres-d-stats">
        <div class="genres-d-stat"><strong>${matchingItems.length}</strong><span>${escapeHtml(countLabel)}</span></div>
        <div class="genres-d-stat"><strong>${avg === "—" ? "—" : `★ ${avg}`}</strong><span>Avg Rating</span></div>
        <div class="genres-d-stat"><strong>L${depth}</strong><span>Tree Depth</span></div>
      </div>

      ${adminRemapBoxHtml}

      ${
        hasBranchExtra
          ? `
            <div class="genres-d-scope-bar" role="group" aria-label="Release scope">
              <button type="button" class="genres-d-mini-btn ${activeScope === "branch" ? "is-active" : ""}" data-scope="branch">All in Branch (${branchItems.length})</button>
              <button type="button" class="genres-d-mini-btn ${activeScope === "direct" ? "is-active" : ""}" data-scope="direct">Direct Only (${directItems.length})</button>
            </div>
          `
          : ""
      }

      <div class="genres-d-section-head">
        <div class="genres-d-label">All Releases (${sortedItems.length})</div>
        <div class="genres-d-view-toggle" role="group" aria-label="Releases display">
          <button type="button" class="genres-d-mini-btn ${state.dossierView === "list" ? "is-active" : ""}" data-dview="list" title="List view"><i class="bx bx-list-ul" aria-hidden="true"></i></button>
          <button type="button" class="genres-d-mini-btn ${state.dossierView === "grid" ? "is-active" : ""}" data-dview="grid" title="Cover grid"><i class="bx bx-grid-alt" aria-hidden="true"></i></button>
        </div>
      </div>
      ${
        releasesHtml
          ? `<div class="${state.dossierView === "grid" ? "genres-d-covers genres-d-scroll-body" : "genres-d-release-list genres-d-scroll-body"}">${releasesHtml}</div>`
          : `<p class="genres-d-empty">No spins or backlog albums tagged under ${escapeHtml(genre)} yet.</p>`
      }

      <a href="${escapeHtml(filterHref)}" class="genres-d-cta">
        <i class="bx bx-filter-alt" aria-hidden="true"></i>
        Filter ${escapeHtml(genre)} in SosaSpins →
      </a>
    `;

    dossier.querySelectorAll(".genres-d-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const g = chip.getAttribute("data-genre");
        if (!g) return;
        state.selectedGenre = g;
        syncUrlParams();
        renderAll();
      });
    });

    dossier.querySelectorAll("[data-dview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = btn.getAttribute("data-dview");
        if (v === "list" || v === "grid") {
          state.dossierView = v;
          renderDossier();
        }
      });
    });

    dossier.querySelectorAll("[data-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sc = btn.getAttribute("data-scope");
        if (sc === "branch" || sc === "direct") {
          state.dossierScope = sc;
          renderDossier();
        }
      });
    });

    const dSaveBtn = getEl("genresDossierSaveParentBtn");
    const dInput = getEl("genresDossierParentInput");
    const dDropdown = getEl("genresDossierParentDropdown");
    if (dSaveBtn && dInput) {
      const doSave = async (overrideParent) => {
        const nextParent = (overrideParent || dInput.value || "").trim();
        if (!nextParent) return;
        await saveGenreParentsBatch([genre], nextParent);
      };
      attachParentPicker(dInput, dDropdown, (picked) => {
        doSave(picked);
      });
      dSaveBtn.addEventListener("click", () => doSave());
      dInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doSave();
        }
      });
    }

    getEl("genresDossierResetParentBtn")?.addEventListener("click", async () => {
      await resetGenreParent(genre);
    });
  }

  function renderAll() {
    renderCrateRail();
    renderAddressBar();
    renderStage();
    renderDossier();
    const statusLeft = getEl("genresStatusLeft");
    const statusRight = getEl("genresStatusRight");
    if (statusLeft) {
      statusLeft.textContent = `Viewing ${state.selectedCrate === "__ALL__" ? "All Crates" : state.selectedCrate} · Selected: ${state.selectedGenre}`;
    }
    if (statusRight) statusRight.textContent = "Ready";
  }

  function setZoom(next) {
    state.zoom = Math.max(0.4, Math.min(2.0, Math.round(next * 100) / 100));
    const treeStage = getEl("genresTreeStage");
    if (treeStage) treeStage.style.transform = `scale(${state.zoom})`;
    const readout = getEl("genresZoomReadout");
    if (readout) readout.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function fitToViewport() {
    const vp = getEl("genresTreeViewport");
    if (!vp || !state.activeTreeWidth) return;
    const availW = Math.max(240, vp.clientWidth - 40);
    const ratio = Math.min(1, availW / state.activeTreeWidth);
    setZoom(Math.max(0.45, ratio));
  }

  function downloadSvg() {
    const svg = renderAeroTreeSvg();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sosaspeaks-genre-atlas-${String(state.selectedCrate || "all").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function downloadPng() {
    const svg = renderAeroTreeSvg();
    const scale = 2;
    const w = state.activeTreeWidth || 800;
    const h = state.activeTreeHeight || 500;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = isDarkMode() ? "#0b111c" : "#f7fcfa";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `sosaspeaks-genre-atlas-${String(state.selectedCrate || "all").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    img.src = url;
  }

  function syncUrlParams() {
    try {
      const url = new URL(window.location.href);
      if (state.selectedCrate && state.selectedCrate !== "__ALL__") {
        url.searchParams.set("parent", state.selectedCrate);
      } else {
        url.searchParams.delete("parent");
      }
      if (state.selectedGenre && state.selectedGenre !== state.selectedCrate) {
        url.searchParams.set("genre", state.selectedGenre);
      } else {
        url.searchParams.delete("genre");
      }
      window.history.replaceState({}, "", url.toString());
    } catch (_) {}
  }

  function bindControls() {
    const searchInput = getEl("genresSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.searchQuery = searchInput.value || "";
        renderCrateRail();
        renderStage();
      });
    }

    const btnTree = getEl("genresModeTreeBtn");
    const btnCols = getEl("genresModeColsBtn");
    const btnRemap = getEl("genresModeRemapBtn");
    const setMode = (mode) => {
      state.viewMode = mode;
      if (btnTree) btnTree.classList.toggle("is-active", mode === "tree");
      if (btnCols) btnCols.classList.toggle("is-active", mode === "columns");
      if (btnRemap) btnRemap.classList.toggle("is-active", mode === "remap");
      renderStage();
    };
    btnTree?.addEventListener("click", () => setMode("tree"));
    btnCols?.addEventListener("click", () => setMode("columns"));
    btnRemap?.addEventListener("click", () => setMode("remap"));

    const layoutBtn = getEl("genresLayoutToggleBtn");
    layoutBtn?.addEventListener("click", () => {
      state.treeLayout = state.treeLayout === "topdown" ? "horizontal" : "topdown";
      layoutBtn.textContent = state.treeLayout === "topdown" ? "↓ Top-Down" : "→ Horizontal";
      state.lastCenteredCrate = null;
      renderStage();
    });

    getEl("genresExportSvgBtn")?.addEventListener("click", downloadSvg);
    getEl("genresExportPngBtn")?.addEventListener("click", downloadPng);
    getEl("genresZoomOutBtn")?.addEventListener("click", () => setZoom(state.zoom - 0.15));
    getEl("genresZoomInBtn")?.addEventListener("click", () => setZoom(state.zoom + 0.15));
    getEl("genresZoomFitBtn")?.addEventListener("click", fitToViewport);

    // Drag-to-pan & Ctrl+Wheel zoom on tree viewport
    const vp = getEl("genresTreeViewport");
    if (vp) {
      let panning = false;
      let startX = 0;
      let startY = 0;
      let scrollL = 0;
      let scrollT = 0;
      vp.addEventListener("mousedown", (e) => {
        if (e.target.closest(".genres-tree-node")) return;
        panning = true;
        vp.classList.add("is-panning");
        startX = e.clientX;
        startY = e.clientY;
        scrollL = vp.scrollLeft;
        scrollT = vp.scrollTop;
      });
      window.addEventListener("mousemove", (e) => {
        if (!panning) return;
        vp.scrollLeft = scrollL - (e.clientX - startX);
        vp.scrollTop = scrollT - (e.clientY - startY);
      });
      window.addEventListener("mouseup", () => {
        if (!panning) return;
        panning = false;
        vp.classList.remove("is-panning");
      });
      vp.addEventListener(
        "wheel",
        (e) => {
          if (!e.ctrlKey) return;
          e.preventDefault();
          setZoom(state.zoom + (e.deltaY < 0 ? 0.1 : -0.1));
        },
        { passive: false }
      );
    }

    // Re-render SVG gradients when light/dark theme toggles
    if (typeof MutationObserver === "function" && document.body) {
      let lastDark = isDarkMode();
      new MutationObserver(() => {
        const nowDark = isDarkMode();
        if (nowDark !== lastDark) {
          lastDark = nowDark;
          if (state.genreParentMap) renderStage();
        }
      }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
  }

  async function boot() {
    if (!Core) return;
    bindControls();

    const sb =
      typeof window.createSosaSupabaseClient === "function"
        ? window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY)
        : window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    state.sb = sb;

    const applyAdminState = (session, force = false) => {
      const nextAdmin =
        typeof window.sosaIsFullAdminSession === "function"
          ? window.sosaIsFullAdminSession(session)
          : Boolean(session);
      if (!force && nextAdmin === state.isAdmin) return;
      state.isAdmin = nextAdmin;
      document.querySelectorAll(".genres-admin-only").forEach((el) => {
        el.style.display = state.isAdmin ? "" : "none";
      });
      if (!state.isAdmin && state.viewMode === "remap") {
        state.viewMode = "tree";
        getEl("genresModeTreeBtn")?.classList.add("is-active");
        getEl("genresModeRemapBtn")?.classList.remove("is-active");
      }
      if (state.genreParentMap) {
        renderCrateRail();
        renderStage();
        renderDossier();
      }
    };

    try {
      const { data: sessData } = await sb.auth.getSession();
      applyAdminState(sessData && sessData.session, true);
      sb.auth.onAuthStateChange((_ev, session) => applyAdminState(session, false));
    } catch (_) {}

    const cacheApi = window.SosaDataCache;
    const fetchSpinsLite = async () => {
      const { data, error } = await sb
        .from("spins")
        .select("id, artist, title, year, log_date, cover_url, rating, genres, secondary_genres");
      if (error) throw error;
      return data || [];
    };
    const fetchBacklogLite = async () => {
      const { data, error } = await sb
        .from("challenge_backlog")
        .select("id, artist, title, release_year, cover_url, genres, secondary_genres, month, year");
      if (error) return [];
      return data || [];
    };
    const fetchGenreParents = async () => {
      const { data, error } = await sb.from("genre_parents").select("genre, parent_crate");
      if (error) return [];
      return data || [];
    };

    try {
      const [spinsData, backlogData, gpRows] = await Promise.all([
        cacheApi
          ? cacheApi.getOrFetch("spins", fetchSpinsLite, { minTier: "lite", tier: "lite" }).then((r) => r.data)
          : fetchSpinsLite(),
        fetchBacklogLite(),
        fetchGenreParents()
      ]);

      buildIndexes(spinsData || [], backlogData || [], gpRows);

      // Honor ?parent= / ?genre= / ?view= deep links; default to touch-friendly Columns on mobile
      const params = new URLSearchParams(window.location.search);
      const parentParam = params.get("parent");
      const genreParam = params.get("genre");
      const viewParam = (params.get("view") || "").toLowerCase();
      const isNarrowViewport =
        typeof window.matchMedia === "function" && window.matchMedia("(max-width: 768px)").matches;
      if (viewParam === "columns" || (isNarrowViewport && viewParam !== "tree")) {
        state.viewMode = "columns";
        getEl("genresModeTreeBtn")?.classList.remove("is-active");
        getEl("genresModeColsBtn")?.classList.add("is-active");
      }

      const orderedCrates = getCrateOrder();
      const defaultCrate = orderedCrates.length ? orderedCrates[0].meta.id : "Hip Hop";

      if (parentParam && (parentParam === "__ALL__" || state.crateGenreLists.has(parentParam))) {
        state.selectedCrate = parentParam;
      } else if (genreParam) {
        state.selectedCrate = Core.getParentCrateForGenre(genreParam, state.genreParentMap) || defaultCrate;
      } else {
        state.selectedCrate = defaultCrate;
      }

      state.selectedGenre = genreParam || (state.selectedCrate === "__ALL__" ? defaultCrate : state.selectedCrate);
      renderAll();
    } catch (err) {
      console.error("Genre Atlas load error:", err);
      const statusLeft = getEl("genresStatusLeft");
      if (statusLeft) statusLeft.textContent = `Error loading genre atlas: ${err.message}`;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
