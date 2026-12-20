/**
 * ============================================================================
 * SosaGenreHierarchyModal — Shared Split-Pane Aero Genre Directory & Multi-Level Chart
 * Mirrors the Concept A Windows 7 Aero Artist Directory (#artistDirectoryModal)
 * with a true recursive multi-level RYM Lineage Chart (up to 5+ levels deep),
 * searchable Parent Picker (assign under ANY top-level crate OR subgenre),
 * Directory List with full lineage breadcrumbs, and Admin Unmapped Mapper.
 * ============================================================================
 */
(function initSosaGenreHierarchyModal(global) {
  "use strict";

  const LOCAL_FALLBACK_KEY = "sosa_genre_parents_local_v1";

  let modalEl = null;
  let floatingPickerEl = null;
  let keyBound = false;

  let state = {
    isOpen: false,
    sb: null,
    isAdmin: false,
    activeTab: "chart", // "chart" | "list" | "unmapped"
    selectedParent: "__ALL__",
    chartZoom: 1,
    searchQuery: "",
    newMappingParent: "Hip Hop",
    genreParentMap: null,
    knownGenres: [],
    usageCounts: new Map(),
    crateCounts: new Map(),
    remoteAvailable: true,
    onMapUpdated: null,
    onSelectSubgenre: null
  };

  function getCore() {
    return global.CratesCore || null;
  }

  function escapeHtml(str) {
    if (global.SosaShared && typeof global.SosaShared.escapeHtml === "function") {
      return global.SosaShared.escapeHtml(str);
    }
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readLocalOverrides() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(LOCAL_FALLBACK_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalOverride(genre, parentCrate) {
    try {
      const existing = readLocalOverrides().filter(
        (r) => r && String(r.genre || "").toLowerCase() !== String(genre || "").toLowerCase()
      );
      existing.push({ genre, parent_crate: parentCrate });
      global.localStorage && global.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(existing));
    } catch (_) {}
  }

  function closeFloatingPicker() {
    if (floatingPickerEl) {
      floatingPickerEl.remove();
      floatingPickerEl = null;
    }
  }

  function ensureModalDom() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.getElementById("genreHierarchyModal");
    if (modalEl) return modalEl;

    modalEl = document.createElement("div");
    modalEl.id = "genreHierarchyModal";
    modalEl.className = "sosa-modal-backdrop genre-dir-backdrop";
    modalEl.style.display = "none";
    modalEl.innerHTML = `
      <div class="window glass w7-modal-window genre-dir-window" role="dialog" aria-modal="true" aria-labelledby="genreDirTitle">
        <div class="title-bar">
          <div class="title-bar-text" id="genreDirTitle">
            <i class='bx bx-git-branch' style="color: #10b981; vertical-align: middle; margin-right: 6px; font-size: 1rem;"></i>
            <span>Genre Hierarchy &amp; Multi-Level RYM Lineage Chart</span>
          </div>
          <div class="title-bar-controls">
            <button type="button" id="closeGenreDirBtn" aria-label="Close" class="is-close"></button>
          </div>
        </div>

        <div class="genre-dir-body">
          <div class="genre-dir-toolbar">
            <div class="genre-dir-search-wrap">
              <i class='bx bx-search' aria-hidden="true"></i>
              <input type="search" id="genreDirSearchInput" class="genre-dir-search-input" placeholder="Search genre, subgenre, or parent lineage..." autocomplete="off">
            </div>

            <div class="genre-dir-toolbar-right">
              <div class="genre-dir-tabs" role="tablist" aria-label="Genre Hierarchy View">
                <button type="button" class="genre-dir-tab active" data-gh-tab="chart" role="tab" aria-selected="true">
                  <i class='bx bx-sitemap'></i> Chart
                </button>
                <button type="button" class="genre-dir-tab" data-gh-tab="list" role="tab" aria-selected="false">
                  <i class='bx bx-list-ul'></i> Directory <span class="genre-dir-tab-count" id="ghTabMappedCount">0</span>
                </button>
                <button type="button" class="genre-dir-tab" data-gh-tab="unmapped" role="tab" aria-selected="false">
                  <i class='bx bx-error-circle'></i> Unmapped <span class="genre-dir-tab-count" id="ghTabUnmappedCount">0</span>
                </button>
              </div>
            </div>
          </div>

          <div class="genre-dir-split">
            <aside class="genre-dir-sidebar" id="genreDirSidebar" aria-label="RYM Parent Crates"></aside>

            <div class="genre-dir-main">
              <form id="genreDirAddForm" class="genre-dir-add-bar" style="display: none;">
                <input type="text" id="genreDirNewGenreInput" class="sosa-search-input" placeholder="New genre (e.g. Traditional Black Gospel)..." required>
                <span style="font-size:0.75rem;font-weight:700;opacity:0.75;">under →</span>
                <button type="button" id="genreDirNewParentBtn" class="aero-command-btn crates-parent-picker-btn" aria-haspopup="listbox">
                  <span id="genreDirNewParentLabel">Hip Hop</span>
                  <i class='bx bx-chevron-down'></i>
                </button>
                <button type="submit" class="aero-btn-action primary-save-btn">Map Genre</button>
              </form>

              <div id="genreDirChartControls" class="gh-chart-controls" style="display: none;">
                <div class="gh-zoom-group" role="group" aria-label="Chart zoom">
                  <button type="button" id="ghZoomOutBtn" class="aero-command-btn crates-mini-btn" title="Zoom out (−)"><i class='bx bx-zoom-out'></i></button>
                  <span id="ghZoomReadout" class="gh-zoom-readout">100%</span>
                  <button type="button" id="ghZoomInBtn" class="aero-command-btn crates-mini-btn" title="Zoom in (+)"><i class='bx bx-zoom-in'></i></button>
                  <button type="button" id="ghZoomFitBtn" class="aero-command-btn crates-mini-btn" title="Zoom out to overview (65%)">Overview</button>
                  <button type="button" id="ghZoomResetBtn" class="aero-command-btn crates-mini-btn" title="Reset zoom to 100%">100%</button>
                </div>
                <div class="gh-export-group">
                  <button type="button" id="ghOpenTabBtn" class="aero-command-btn crates-mini-btn" title="Open full interactive vector hierarchy chart in a new tab">
                    <i class='bx bx-link-external'></i> Open in Tab
                  </button>
                  <button type="button" id="ghExportPngBtn" class="aero-command-btn crates-mini-btn" title="Download high-DPI PNG image of this hierarchy chart">
                    <i class='bx bx-image'></i> PNG
                  </button>
                  <button type="button" id="ghExportSvgBtn" class="aero-command-btn crates-mini-btn" title="Download infinite-zoom vector SVG of this hierarchy chart">
                    <i class='bx bx-download'></i> SVG
                  </button>
                </div>
              </div>

              <div class="genre-dir-stage" id="genreDirStage"></div>
            </div>
          </div>

          <div class="genre-dir-footer">
            <span id="genreDirFooterText">Multi-level RYM lineage backed by public.genre_parents</span>
            <button type="button" id="doneGenreDirBtn" class="aero-btn-action">Close</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) close();
    });
    modalEl.querySelector("#closeGenreDirBtn")?.addEventListener("click", close);
    modalEl.querySelector("#doneGenreDirBtn")?.addEventListener("click", close);

    const searchInput = modalEl.querySelector("#genreDirSearchInput");
    searchInput?.addEventListener("input", () => {
      state.searchQuery = searchInput.value || "";
      renderAll();
    });

    modalEl.querySelectorAll(".genre-dir-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeFloatingPicker();
        state.activeTab = btn.dataset.ghTab || "chart";
        renderAll();
      });
    });

    const newParentBtn = modalEl.querySelector("#genreDirNewParentBtn");
    newParentBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const newGenreVal = String(modalEl.querySelector("#genreDirNewGenreInput")?.value || "").trim();
      openParentPicker(newParentBtn, "Pick Parent Crate or Subgenre", state.newMappingParent, newGenreVal, (picked) => {
        state.newMappingParent = picked;
        const lbl = modalEl.querySelector("#genreDirNewParentLabel");
        if (lbl) lbl.textContent = picked;
      });
    });

    const addForm = modalEl.querySelector("#genreDirAddForm");
    addForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.isAdmin) return;
      const inp = modalEl.querySelector("#genreDirNewGenreInput");
      const genreName = String(inp ? inp.value : "").trim();
      if (!genreName) return;
      await assignGenreParent(genreName, state.newMappingParent);
      if (inp) inp.value = "";
    });

    // Zoom & Export Controls
    const setZoom = (next) => {
      state.chartZoom = Math.min(1.5, Math.max(0.4, Math.round(next * 100) / 100));
      applyChartZoom();
    };
    modalEl.querySelector("#ghZoomOutBtn")?.addEventListener("click", () => setZoom(state.chartZoom - 0.15));
    modalEl.querySelector("#ghZoomInBtn")?.addEventListener("click", () => setZoom(state.chartZoom + 0.15));
    modalEl.querySelector("#ghZoomFitBtn")?.addEventListener("click", () => setZoom(0.65));
    modalEl.querySelector("#ghZoomResetBtn")?.addEventListener("click", () => setZoom(1));
    modalEl.querySelector("#ghOpenTabBtn")?.addEventListener("click", () => openChartInNewTab());
    modalEl.querySelector("#ghExportSvgBtn")?.addEventListener("click", () => downloadChartSvg());
    modalEl.querySelector("#ghExportPngBtn")?.addEventListener("click", () => downloadChartPng());

    const stageEl = modalEl.querySelector("#genreDirStage");
    stageEl?.addEventListener(
      "wheel",
      (e) => {
        if (state.activeTab !== "chart" || !e.ctrlKey) return;
        e.preventDefault();
        setZoom(state.chartZoom + (e.deltaY < 0 ? 0.1 : -0.1));
      },
      { passive: false }
    );

    if (!keyBound) {
      keyBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (floatingPickerEl) {
            closeFloatingPicker();
          } else if (state.isOpen) {
            close();
          }
        }
      });
      document.addEventListener("click", (e) => {
        if (floatingPickerEl && !floatingPickerEl.contains(e.target)) {
          closeFloatingPicker();
        }
      });
    }

    return modalEl;
  }

  /**
   * Searchable Aero Parent Picker supporting BOTH Top-Level RYM Crates AND
   * any existing intermediate subgenre (e.g. "Black Gospel", "Trap", "Plugg", "House")
   * with cycle prevention and lineage breadcrumbs!
   */
  function openParentPicker(anchorEl, heading, currentVal, childGenreForCycleCheck, onPick) {
    closeFloatingPicker();
    const core = getCore();
    if (!core || !anchorEl) return;

    const picker = document.createElement("div");
    picker.className = "gh-floating-picker";
    picker.setAttribute("role", "listbox");

    const topCrates = core.getAllParentCrateIds(state.genreParentMap);
    const topCrateSet = new Set(topCrates.map((c) => core.normalizeGenreKey(c)));

    const subCandidates = [];
    for (const entry of state.genreParentMap.values()) {
      if (!entry || !entry.genre) continue;
      const k = core.normalizeGenreKey(entry.genre);
      if (topCrateSet.has(k)) continue;
      if (childGenreForCycleCheck && core.wouldCreateCycle(childGenreForCycleCheck, entry.genre, state.genreParentMap)) {
        continue;
      }
      const lin = core.resolveGenreLineage(entry.genre, state.genreParentMap);
      subCandidates.push({
        name: entry.genre,
        topCrate: lin[0] || entry.parent_crate,
        lineageText: lin.slice(0, -1).join(" › "),
        isTop: false
      });
    }
    subCandidates.sort((a, b) => a.name.localeCompare(b.name));

    const allOptions = [
      ...topCrates
        .filter((p) => !childGenreForCycleCheck || !core.wouldCreateCycle(childGenreForCycleCheck, p, state.genreParentMap))
        .map((p) => ({
          name: p,
          topCrate: p,
          lineageText: "Top-Level Crate",
          isTop: true
        })),
      ...subCandidates
    ];

    picker.innerHTML = `
      <div class="gh-floating-picker-head">${escapeHtml(heading)}</div>
      <div class="gh-picker-search-wrap">
        <input type="search" class="gh-picker-search-input" placeholder="Search crate or subgenre..." autocomplete="off">
      </div>
      <div class="gh-picker-options-list"></div>
    `;

    const listEl = picker.querySelector(".gh-picker-options-list");
    const searchEl = picker.querySelector(".gh-picker-search-input");

    const renderOptions = (qRaw) => {
      const q = String(qRaw || "").trim().toLowerCase();
      const filtered = q
        ? allOptions
            .filter((o) => o.name.toLowerCase().includes(q) || o.lineageText.toLowerCase().includes(q))
            .slice(0, 60)
        : allOptions.slice(0, 45);

      if (!filtered.length) {
        listEl.innerHTML = `<div style="padding:10px;font-size:0.75rem;opacity:0.7;text-align:center;">No matching parent genres</div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((opt) => {
          const meta = core.getCrateMeta(opt.topCrate);
          const isCurr = core.normalizeGenreKey(opt.name) === core.normalizeGenreKey(currentVal);
          return `
            <button type="button" class="aero-menu-item${isCurr ? " is-selected" : ""}" data-pick-parent="${escapeHtml(opt.name)}" role="option" aria-selected="${isCurr}">
              <span style="display:flex;flex-direction:column;min-width:0;gap:1px;">
                <span style="display:inline-flex;align-items:center;gap:6px;">
                  <span class="crate-dot" style="background:${escapeHtml(meta.accent)};"></span>
                  <span style="font-weight:700;">${escapeHtml(opt.name)}</span>
                </span>
                <span class="gh-picker-opt-sub">${escapeHtml(opt.lineageText)}</span>
              </span>
              ${isCurr ? "<i class='bx bx-check'></i>" : ""}
            </button>
          `;
        })
        .join("");
    };

    renderOptions("");
    document.body.appendChild(picker);
    floatingPickerEl = picker;

    const rect = anchorEl.getBoundingClientRect();
    const pw = 272;
    const ph = 330;
    let left = rect.left;
    if (left + pw > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - pw - 12);
    }
    let top = rect.bottom + 6;
    if (top + ph > window.innerHeight - 12) {
      top = Math.max(12, rect.top - ph - 6);
    }
    picker.style.left = `${left}px`;
    picker.style.top = `${top}px`;

    picker.addEventListener("click", (e) => {
      e.stopPropagation();
      const btn = e.target.closest("[data-pick-parent]");
      if (!btn) return;
      const picked = btn.getAttribute("data-pick-parent");
      closeFloatingPicker();
      if (picked && typeof onPick === "function") {
        onPick(picked);
      }
    });

    searchEl?.addEventListener("input", () => renderOptions(searchEl.value));
    setTimeout(() => searchEl && searchEl.focus(), 20);
  }

  async function assignGenreParent(genreName, parentGenre) {
    const core = getCore();
    if (!core) return false;
    const cleanGenre = String(genreName || "").trim();
    const cleanParent = String(parentGenre || "").trim();
    if (!cleanGenre || !cleanParent) return false;

    if (core.wouldCreateCycle(cleanGenre, cleanParent, state.genreParentMap)) {
      alert(`Cannot place "${cleanGenre}" under "${cleanParent}" because it would create a circular hierarchy.`);
      return false;
    }

    const key = core.normalizeGenreKey(cleanGenre);
    let savedToDb = false;

    if (state.sb && state.isAdmin) {
      try {
        const { error } = await state.sb
          .from("genre_parents")
          .upsert([{ genre: cleanGenre, parent_crate: cleanParent }], { onConflict: "genre" });
        if (error) throw error;
        savedToDb = true;
        state.remoteAvailable = true;
      } catch (err) {
        console.warn("genre_parents upsert failed, saving locally:", err);
        state.remoteAvailable = false;
      }
    }

    if (!savedToDb) {
      saveLocalOverride(cleanGenre, cleanParent);
    }

    state.genreParentMap.set(key, {
      genre: cleanGenre,
      parent_crate: cleanParent,
      source: savedToDb ? "db" : "local"
    });

    if (!state.knownGenres.some((g) => core.normalizeGenreKey(g) === key)) {
      state.knownGenres.push(cleanGenre);
    }

    if (typeof state.onMapUpdated === "function") {
      state.onMapUpdated(state.genreParentMap, {
        genre: cleanGenre,
        parent_crate: cleanParent,
        lineage: core.resolveGenreLineage(cleanGenre, state.genreParentMap),
        savedToDb
      });
    }

    renderAll();
    return true;
  }

  function getGroupedByTopCrate() {
    const core = getCore();
    const byTop = new Map();
    if (!core || !state.genreParentMap) return byTop;

    for (const topId of core.getAllParentCrateIds(state.genreParentMap)) {
      byTop.set(topId, []);
    }

    const q = String(state.searchQuery || "").trim().toLowerCase();
    for (const entry of state.genreParentMap.values()) {
      if (!entry || !entry.genre) continue;
      const lineage = core.resolveGenreLineage(entry.genre, state.genreParentMap);
      const topCrate = lineage[0] || entry.parent_crate;
      const lineageStr = lineage.join(" > ").toLowerCase();
      if (q && !entry.genre.toLowerCase().includes(q) && !lineageStr.includes(q)) {
        continue;
      }
      if (!byTop.has(topCrate)) byTop.set(topCrate, []);
      byTop.get(topCrate).push({
        ...entry,
        topCrate,
        lineage
      });
    }

    for (const list of byTop.values()) {
      list.sort((a, b) => {
        if (a.lineage.length !== b.lineage.length) return a.lineage.length - b.lineage.length;
        const ua = state.usageCounts.get(core.normalizeGenreKey(a.genre)) || 0;
        const ub = state.usageCounts.get(core.normalizeGenreKey(b.genre)) || 0;
        if (ub !== ua) return ub - ua;
        return a.genre.localeCompare(b.genre);
      });
    }

    return byTop;
  }

  function renderSidebar(byTop, unmappedList) {
    const sidebar = modalEl.querySelector("#genreDirSidebar");
    const core = getCore();
    if (!sidebar || !core) return;

    let totalMapped = 0;
    for (const list of byTop.values()) totalMapped += list.length;

    const allRow = `
      <button type="button" class="genre-parent-row-btn${state.selectedParent === "__ALL__" ? " is-active" : ""}" data-select-parent="__ALL__">
        <span class="genre-parent-row-left">
          <i class='bx bx-sitemap' style="color:#10b981;font-size:0.95rem;"></i>
          <span class="genre-parent-row-name">All Crates (Tree)</span>
        </span>
        <span class="genre-parent-row-count">${totalMapped}</span>
      </button>
    `;

    const parentRows = Array.from(byTop.entries())
      .filter(([, list]) => !state.searchQuery.trim() || list.length > 0)
      .map(([parentId, list]) => {
        const meta = core.getCrateMeta(parentId);
        const isActive = state.selectedParent === parentId;
        const crateCnt = state.crateCounts.get(parentId) || 0;
        const countText = crateCnt > 0 ? `${list.length} · ${crateCnt}×7"` : `${list.length}`;
        return `
          <button type="button" class="genre-parent-row-btn${isActive ? " is-active" : ""}" data-select-parent="${escapeHtml(parentId)}">
            <span class="genre-parent-row-left">
              <span class="crate-dot" style="background:${escapeHtml(meta.accent)};"></span>
              <span class="genre-parent-row-name">${escapeHtml(parentId)}</span>
            </span>
            <span class="genre-parent-row-count">${escapeHtml(countText)}</span>
          </button>
        `;
      })
      .join("");

    const unmappedNotice =
      unmappedList.length > 0
        ? `
          <button type="button" class="genre-parent-row-btn" data-jump-unmapped="1" style="margin-top:4px;border-color:rgba(217,119,6,0.45);background:rgba(245,158,11,0.12);">
            <span class="genre-parent-row-left">
              <i class='bx bx-error-circle' style="color:#d97706;"></i>
              <span class="genre-parent-row-name">Unmapped</span>
            </span>
            <span class="genre-parent-row-count" style="background:#d97706;color:#fff;">${unmappedList.length}</span>
          </button>
        `
        : "";

    sidebar.innerHTML = allRow + parentRows + unmappedNotice;

    sidebar.querySelectorAll("[data-select-parent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeFloatingPicker();
        state.selectedParent = btn.getAttribute("data-select-parent") || "__ALL__";
        if (state.activeTab === "unmapped") state.activeTab = "chart";
        renderAll();
      });
    });

    sidebar.querySelector("[data-jump-unmapped]")?.addEventListener("click", () => {
      closeFloatingPicker();
      state.activeTab = "unmapped";
      renderAll();
    });
  }

  /**
   * Recursively filters a nested tree node by search query (keeping branches
   * if the node OR any descendant matches).
   */
  function filterTreeNode(node, lowerQuery) {
    if (!lowerQuery) return node;
    const selfMatch = node.genre.toLowerCase().includes(lowerQuery);
    const filteredKids = (node.children || [])
      .map((c) => filterTreeNode(c, selfMatch ? "" : lowerQuery))
      .filter(Boolean);
    if (!selfMatch && !filteredKids.length) return null;
    return { ...node, children: filteredKids };
  }

  function renderRecursiveSubtreeHtml(node, topCrateId) {
    const core = getCore();
    const immediateParent = core.getImmediateParent(node.genre, state.genreParentMap) || topCrateId;
    const hasKids = Array.isArray(node.children) && node.children.length > 0;
    const editBtn = state.isAdmin
      ? `<button type="button" class="gh-leaf-edit-btn" data-reassign-genre="${escapeHtml(node.genre)}" data-current-parent="${escapeHtml(immediateParent)}" title="Change parent genre" aria-label="Reassign ${escapeHtml(node.genre)}"><i class='bx bx-transfer-alt'></i></button>`
      : "";

    if (!hasKids) {
      return `
        <div class="gh-leaf-node is-depth-${Math.min(5, node.depth)}">
          <span class="gh-leaf-label" data-click-subgenre="${escapeHtml(node.genre)}" title="${escapeHtml(node.genre)}">${escapeHtml(node.genre)}</span>
          <span class="gh-leaf-right">
            ${node.usage > 0 ? `<span class="gh-leaf-usage" title="Uses across SosaSpins">${node.usage}</span>` : ""}
            ${editBtn}
          </span>
        </div>
      `;
    }

    return `
      <div class="gh-nested-branch is-depth-${Math.min(5, node.depth)}">
        <div class="gh-leaf-node is-branch-head">
          <span class="gh-leaf-label" data-click-subgenre="${escapeHtml(node.genre)}" title="${escapeHtml(node.genre)}">
            <i class='bx bx-subdirectory-right' style="opacity:0.65;margin-right:2px;"></i>${escapeHtml(node.genre)}
          </span>
          <span class="gh-leaf-right">
            <span class="gh-branch-subcnt" title="${node.descendantCount} child genres">${node.descendantCount}</span>
            ${node.usage > 0 ? `<span class="gh-leaf-usage">${node.usage}</span>` : ""}
            ${editBtn}
          </span>
        </div>
        <div class="gh-nested-children">
          ${node.children.map((ch) => renderRecursiveSubtreeHtml(ch, topCrateId)).join("")}
        </div>
      </div>
    `;
  }

  function applyChartZoom() {
    if (!modalEl) return;
    const readout = modalEl.querySelector("#ghZoomReadout");
    if (readout) readout.textContent = `${Math.round(state.chartZoom * 100)}%`;
    const canvas = modalEl.querySelector(".gh-chart-zoom-canvas");
    if (canvas) {
      if ("zoom" in canvas.style) {
        canvas.style.zoom = String(state.chartZoom);
        canvas.style.transform = "";
      } else {
        canvas.style.transform = `scale(${state.chartZoom})`;
      }
    }
  }

  /**
   * Deterministic crisp vector SVG Hierarchy Tree builder for:
   *  - "Open in Tab" (standalone full-screen zoomable/pannable HTML+SVG page)
   *  - "Download SVG" (infinite-zoom vector diagram)
   *  - "Export PNG" (@2x high-DPI raster poster)
   */
  function buildHierarchyChartSvg() {
    const core = getCore();
    if (!core) return { svg: "", width: 1200, height: 800, title: "SosaSpins Genre Hierarchy" };

    const isDark = document.body && document.body.classList.contains("dark-mode");
    const isAll = state.selectedParent === "__ALL__";
    const bg = isDark ? "#0d1420" : "#f4f9fd";
    const cardBg = isDark ? "#172234" : "#ffffff";
    const cardBorder = isDark ? "#334766" : "#b8d0e4";
    const lineCol = isDark ? "#4d678c" : "#8da9c4";
    const textMain = isDark ? "#f1f5f9" : "#0f172a";
    const textMuted = isDark ? "#94a3b8" : "#475569";

    const escXml = (s) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const trunc = (s, max) => (s.length > max ? s.slice(0, max - 1) + "…" : s);

    // Build tree data: either All Top-Level Crates OR a focused Top-Level Crate
    let rootTitle = "SosaSpins RYM Genre Hierarchy";
    let rootAccent = "#10b981";
    let rootSub = "";
    let trees = [];

    if (isAll) {
      const topIds = core.getAllParentCrateIds(state.genreParentMap);
      trees = topIds
        .map((id) => ({
          id,
          meta: core.getCrateMeta(id),
          tree: core.buildGenreSubtree(id, state.genreParentMap, state.usageCounts)
        }))
        .filter((t) => t.tree.descendantCount > 0 || state.genreParentMap.has(core.normalizeGenreKey(t.id)));
      rootSub = `${trees.length} Top-Level Crates · ${state.genreParentMap.size} Mapped Genres`;
    } else {
      const meta = core.getCrateMeta(state.selectedParent);
      const tree = core.buildGenreSubtree(state.selectedParent, state.genreParentMap, state.usageCounts);
      rootTitle = `${state.selectedParent} — Lineage Chart`;
      rootAccent = meta.accent;
      rootSub = `${tree.descendantCount} Nested Subgenres · SosaSpins`;
      // Group each Level-2 node as its own tree column card, plus Direct Leaves
      const branches = tree.children.filter((n) => n.children && n.children.length > 0);
      const leaves = tree.children.filter((n) => !n.children || n.children.length === 0);
      trees = branches.map((b) => ({ id: b.genre, meta, tree: b }));
      if (leaves.length) {
        trees.push({
          id: `Direct ${state.selectedParent}`,
          meta,
          tree: { genre: `Direct ${state.selectedParent}`, depth: 1, descendantCount: leaves.length, children: leaves }
        });
      }
    }

    // Flatten each tree into indented outline rows for clean vertical tree-chart layout
    const flattenTree = (node, depth = 0, out = []) => {
      for (const ch of node.children || []) {
        out.push({ genre: ch.genre, depth, isBranch: (ch.children || []).length > 0, usage: ch.usage || 0 });
        flattenTree(ch, depth + 1, out);
      }
      return out;
    };

    const colsPerRow = isAll ? 5 : Math.min(4, Math.max(1, trees.length));
    const cardW = 248;
    const gapX = 18;
    const gapY = 24;
    const padX = 36;
    const headerH = 128;
    const rowH = 22;
    const cardHeadH = 38;
    const cardPadBot = 12;

    const preparedCards = trees.map((t) => {
      const rows = flattenTree(t.tree, 0, []);
      const height = cardHeadH + Math.max(1, rows.length) * rowH + cardPadBot;
      return { ...t, rows, height };
    });

    // Pack cards into balanced rows
    const rowGroups = [];
    for (let i = 0; i < preparedCards.length; i += colsPerRow) {
      rowGroups.push(preparedCards.slice(i, i + colsPerRow));
    }

    const totalW = padX * 2 + Math.max(1, Math.min(colsPerRow, preparedCards.length)) * cardW + Math.max(0, Math.min(colsPerRow, preparedCards.length) - 1) * gapX;
    let curY = headerH + 26;
    const parts = [];

    // Root Node Banner
    const rootW = Math.min(460, totalW - 40);
    const rootX = Math.round((totalW - rootW) / 2);
    parts.push(`
      <rect x="${rootX}" y="26" width="${rootW}" height="68" rx="12" fill="${cardBg}" stroke="${rootAccent}" stroke-width="2.2"/>
      <rect x="${rootX}" y="26" width="${rootW}" height="6" rx="3" fill="${rootAccent}"/>
      <text x="${totalW / 2}" y="58" text-anchor="middle" font-family="Plus Jakarta Sans, Segoe UI, sans-serif" font-size="19" font-weight="800" fill="${textMain}">${escXml(rootTitle)}</text>
      <text x="${totalW / 2}" y="79" text-anchor="middle" font-family="Noto Sans Mono, monospace" font-size="11" fill="${textMuted}">${escXml(rootSub)}</text>
      <line x1="${totalW / 2}" y1="94" x2="${totalW / 2}" y2="${headerH}" stroke="${rootAccent}" stroke-width="2.2"/>
    `);

    for (let rIdx = 0; rIdx < rowGroups.length; rIdx++) {
      const group = rowGroups[rIdx];
      const maxH = Math.max(...group.map((c) => c.height));
      const rowTotalW = group.length * cardW + (group.length - 1) * gapX;
      const startX = Math.round((totalW - rowTotalW) / 2);
      const busY = curY - 14;

      if (rIdx === 0 && group.length > 1) {
        parts.push(`<line x1="${startX + cardW / 2}" y1="${busY}" x2="${startX + rowTotalW - cardW / 2}" y2="${busY}" stroke="${lineCol}" stroke-width="2"/>`);
      }

      group.forEach((card, cIdx) => {
        const x = startX + cIdx * (cardW + gapX);
        const y = curY;
        const accent = card.meta.accent || rootAccent;
        if (rIdx === 0) {
          parts.push(`<line x1="${x + cardW / 2}" y1="${busY}" x2="${x + cardW / 2}" y2="${y}" stroke="${lineCol}" stroke-width="2"/>`);
        }

        // Card frame
        parts.push(`
          <rect x="${x}" y="${y}" width="${cardW}" height="${card.height}" rx="9" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1.2"/>
          <rect x="${x}" y="${y}" width="${cardW}" height="4" rx="2" fill="${accent}"/>
          <text x="${x + 12}" y="${y + 24}" font-family="Plus Jakarta Sans, Segoe UI, sans-serif" font-size="13" font-weight="800" fill="${textMain}">${escXml(trunc(card.id, 24))}</text>
          <text x="${x + cardW - 12}" y="${y + 24}" text-anchor="end" font-family="Noto Sans Mono, monospace" font-size="10.5" font-weight="700" fill="${textMuted}">${card.rows.length}</text>
          <line x1="${x + 10}" y1="${y + 33}" x2="${x + cardW - 10}" y2="${y + 33}" stroke="${cardBorder}" stroke-width="1"/>
        `);

        // Tree rows with genuine multi-level elbow connector lines
        card.rows.forEach((row, idx) => {
          const ry = y + cardHeadH + idx * rowH + 14;
          const indent = row.depth * 14;
          const spineX = x + 15 + indent;
          // Vertical spine tick + horizontal elbow tick
          parts.push(`
            <line x1="${spineX}" y1="${ry - rowH + 5}" x2="${spineX}" y2="${ry - 3}" stroke="${lineCol}" stroke-width="1.3" opacity="0.75"/>
            <line x1="${spineX}" y1="${ry - 3}" x2="${spineX + 9}" y2="${ry - 3}" stroke="${lineCol}" stroke-width="1.3" opacity="0.75"/>
            <circle cx="${spineX + 9}" cy="${ry - 3}" r="${row.isBranch ? 2.6 : 1.8}" fill="${row.isBranch ? accent : lineCol}"/>
            <text x="${spineX + 15}" y="${ry}" font-family="Plus Jakarta Sans, Segoe UI, sans-serif" font-size="${row.isBranch ? "11.5" : "11"}" font-weight="${row.isBranch ? "700" : "500"}" fill="${row.isBranch ? textMain : textMuted}">${escXml(trunc(row.genre, Math.max(14, 28 - row.depth * 2)))}</text>
          `);
        });
      });

      curY += maxH + gapY;
    }

    const totalH = Math.max(360, curY + 26);
    parts.push(`<text x="${totalW - padX}" y="${totalH - 12}" text-anchor="end" font-family="Noto Sans Mono, monospace" font-size="10" fill="${textMuted}">sosaspeaks.org/crates · RYM Genre Hierarchy</text>`);

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <rect width="100%" height="100%" fill="${bg}"/>
  ${parts.join("\n")}
</svg>`;

    return { svg, width: totalW, height: totalH, title: rootTitle };
  }

  function openChartInNewTab() {
    const parent = state.selectedParent && state.selectedParent !== "__ALL__" ? state.selectedParent : "";
    const rawTarget = parent ? `/genres?parent=${encodeURIComponent(parent)}` : "/genres";
    const resolved = typeof global.sosaPageUrl === "function" ? global.sosaPageUrl(rawTarget) : rawTarget;
    global.open(resolved, "_blank", "noopener");
  }

  function _legacyOpenChartBlobUnused() {
    const { svg, title } = buildHierarchyChartSvg();
    if (!svg) return;
    const isDark = document.body && document.body.classList.contains("dark-mode");
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(title)} — SosaSpins</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: ${isDark ? "#0d1420" : "#f4f9fd"}; color: ${isDark ? "#f1f5f9" : "#0f172a"}; font-family: system-ui, -apple-system, sans-serif; }
  .bar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; background: ${isDark ? "rgba(15,23,42,0.92)" : "rgba(255,255,255,0.92)"}; backdrop-filter: blur(12px); border-bottom: 1px solid ${isDark ? "rgba(148,195,255,0.2)" : "rgba(140,175,210,0.45)"}; }
  .bar button { padding: 5px 11px; border-radius: 6px; border: 1px solid rgba(140,175,210,0.6); background: ${isDark ? "#1e293b" : "#fff"}; color: inherit; font-weight: 700; font-size: 12px; cursor: pointer; }
  .wrap { padding: 16px; overflow: auto; }
  #stage { transform-origin: top left; display: inline-block; }
</style>
</head>
<body>
  <div class="bar">
    <strong>${escapeHtml(title)}</strong>
    <div style="display:flex;gap:6px;align-items:center;">
      <button onclick="setZ(z-0.15)">−</button>
      <span id="zr" style="font-family:monospace;font-size:12px;min-width:44px;text-align:center;">100%</span>
      <button onclick="setZ(z+0.15)">+</button>
      <button onclick="fitW()">Fit Width</button>
      <button onclick="setZ(1)">100%</button>
    </div>
  </div>
  <div class="wrap"><div id="stage">${svg}</div></div>
  <script>
    let z = 1;
    const st = document.getElementById('stage');
    const zr = document.getElementById('zr');
    function setZ(v){ z = Math.min(2.2, Math.max(0.25, Math.round(v*100)/100)); st.style.zoom = z; zr.textContent = Math.round(z*100)+'%'; }
    function fitW(){ const s = st.querySelector('svg'); if(!s) return; const w = s.viewBox.baseVal.width || 1200; setZ((window.innerWidth - 40) / w); }
    fitW();
  </script>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadChartSvg() {
    const { svg } = buildHierarchyChartSvg();
    if (!svg) return;
    const slug = (state.selectedParent === "__ALL__" ? "all-crates" : state.selectedParent)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sosa-genre-hierarchy-${slug}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function downloadChartPng() {
    const { svg, width, height } = buildHierarchyChartSvg();
    if (!svg) return;
    const slug = (state.selectedParent === "__ALL__" ? "all-crates" : state.selectedParent)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const scale = Math.min(2, Math.max(1, 3200 / Math.max(width, height)));
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d");
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = `sosa-genre-hierarchy-${slug}.png`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
        }, "image/png");
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }

  function renderChartStage(byTop) {
    const stage = modalEl.querySelector("#genreDirStage");
    const core = getCore();
    if (!stage || !core) return;

    // Macro Overview Tree: All RYM top-level crates branching from SosaSpins Root
    if (state.selectedParent === "__ALL__") {
      const visibleParents = Array.from(byTop.entries()).filter(([, list]) => list.length > 0);
      const totalGenres = visibleParents.reduce((sum, [, l]) => sum + l.length, 0);

      if (!visibleParents.length) {
        stage.innerHTML = `<div class="crates-empty-state"><i class='bx bx-search-alt'></i><strong>No matching genres found.</strong></div>`;
        return;
      }

      const branchesHtml = visibleParents
        .map(([parentId, list]) => {
          const meta = core.getCrateMeta(parentId);
          const subtree = core.buildGenreSubtree(parentId, state.genreParentMap, state.usageCounts);
          const topBranches = (subtree.children || []).slice(0, 6);
          const remaining = Math.max(0, (subtree.children || []).length - topBranches.length);
          return `
            <button type="button" class="gh-macro-branch" style="--branch-accent:${escapeHtml(meta.accent)};" data-drill-parent="${escapeHtml(parentId)}">
              <div class="gh-macro-branch-head">
                <span class="gh-macro-branch-name">${escapeHtml(parentId)}</span>
                <span class="gh-macro-branch-cnt">${list.length}</span>
              </div>
              <div class="gh-macro-leaves">
                ${topBranches
                  .map(
                    (b) =>
                      `<div class="gh-macro-leaf">${escapeHtml(b.genre)}${
                        b.descendantCount > 0 ? ` <span class="gh-macro-kid-tag">+${b.descendantCount}</span>` : ""
                      }</div>`
                  )
                  .join("")}
                ${remaining > 0 ? `<div class="gh-macro-more">+ ${remaining} more branches →</div>` : ""}
              </div>
            </button>
          `;
        })
        .join("");

      stage.innerHTML = `
        <div class="gh-chart-zoom-canvas">
          <div class="gh-chart-root-wrap" style="--node-accent:#10b981;">
            <div class="gh-root-node">
              <span class="gh-root-badge">Multi-Level RYM Lineage Tree</span>
              <span class="gh-root-title">SosaSpins Genre Hierarchy</span>
              <span class="gh-root-meta">${visibleParents.length} top-level crates · ${totalGenres} genres — click any crate to inspect its multi-level tree</span>
            </div>
            <div class="gh-trunk-stem" aria-hidden="true"></div>
            <div class="gh-branch-bus">
              <div class="gh-macro-grid">${branchesHtml}</div>
            </div>
          </div>
        </div>
      `;
      applyChartZoom();

      stage.querySelectorAll("[data-drill-parent]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedParent = btn.getAttribute("data-drill-parent") || "__ALL__";
          renderAll();
        });
      });
      return;
    }

    // Focused Multi-Level Tree for a Single Top-Level Crate
    const parentId = state.selectedParent;
    const meta = core.getCrateMeta(parentId);
    const rawTree = core.buildGenreSubtree(parentId, state.genreParentMap, state.usageCounts);
    const q = String(state.searchQuery || "").trim().toLowerCase();
    const filteredTree = q ? filterTreeNode(rawTree, q) : rawTree;
    const crateCount = state.crateCounts.get(parentId) || 0;

    if (!filteredTree || (!filteredTree.children.length && q)) {
      stage.innerHTML = `<div class="crates-empty-state"><i class='bx bx-git-branch'></i><strong>No subgenres match in ${escapeHtml(parentId)}.</strong></div>`;
      return;
    }

    // Separate Level-2 nodes with nested children (multi-level sub-trees) from direct leaves
    const branchNodes = filteredTree.children.filter((n) => n.children && n.children.length > 0);
    const directLeaves = filteredTree.children.filter((n) => !n.children || n.children.length === 0);

    const branchCardsHtml = branchNodes
      .map((branch) => {
        const immediateParent = core.getImmediateParent(branch.genre, state.genreParentMap) || parentId;
        const editBtn = state.isAdmin
          ? `<button type="button" class="gh-leaf-edit-btn" data-reassign-genre="${escapeHtml(branch.genre)}" data-current-parent="${escapeHtml(immediateParent)}" title="Change parent genre"><i class='bx bx-transfer-alt'></i></button>`
          : "";
        return `
          <div class="gh-branch-card">
            <div class="gh-branch-card-head">
              <span class="gh-branch-card-title" data-click-subgenre="${escapeHtml(branch.genre)}">${escapeHtml(branch.genre)}</span>
              <span class="gh-leaf-right">
                <span class="gh-branch-subcnt">${branch.descendantCount} sub</span>
                ${editBtn}
              </span>
            </div>
            <div class="gh-nested-children">
              ${branch.children.map((ch) => renderRecursiveSubtreeHtml(ch, parentId)).join("")}
            </div>
          </div>
        `;
      })
      .join("");

    const directLeavesCardHtml = directLeaves.length
      ? `
        <div class="gh-branch-card is-direct-leaves">
          <div class="gh-branch-card-head">
            <span class="gh-branch-card-title">Direct ${escapeHtml(parentId)} Subgenres</span>
            <span class="gh-branch-subcnt">${directLeaves.length}</span>
          </div>
          <div class="gh-nested-children">
            ${directLeaves.map((leaf) => renderRecursiveSubtreeHtml(leaf, parentId)).join("")}
          </div>
        </div>
      `
      : "";

    stage.innerHTML = `
      <div class="gh-chart-zoom-canvas">
        <div class="gh-chart-root-wrap" style="--node-accent:${escapeHtml(meta.accent)};">
          <div class="gh-root-node">
            <span class="gh-root-badge">${escapeHtml(meta.code)} · Level 1 Top Crate</span>
            <span class="gh-root-title">${escapeHtml(parentId)}</span>
            <span class="gh-root-meta">${rawTree.descendantCount} nested genres · ${branchNodes.length} sub-lineages${crateCount > 0 ? ` · ${crateCount} queued 7&quot; singles` : ""}</span>
          </div>
          <div class="gh-trunk-stem" aria-hidden="true"></div>
          <div class="gh-branch-bus">
            <div class="gh-multilevel-grid">
              ${branchCardsHtml}
              ${directLeavesCardHtml}
            </div>
          </div>
        </div>
      </div>
    `;
    applyChartZoom();

    stage.querySelectorAll("[data-reassign-genre]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const genre = btn.getAttribute("data-reassign-genre");
        const curr = btn.getAttribute("data-current-parent");
        openParentPicker(btn, `Parent for "${genre}":`, curr, genre, (picked) => {
          assignGenreParent(genre, picked);
        });
      });
    });

    if (typeof state.onSelectSubgenre === "function") {
      stage.querySelectorAll("[data-click-subgenre]").forEach((el) => {
        el.addEventListener("click", () => {
          const g = el.getAttribute("data-click-subgenre");
          close();
          state.onSelectSubgenre(parentId, g);
        });
      });
    }
  }

  function renderDirectoryListStage(byTop) {
    const stage = modalEl.querySelector("#genreDirStage");
    const core = getCore();
    if (!stage || !core) return;

    const entries =
      state.selectedParent === "__ALL__"
        ? Array.from(byTop.values()).flat()
        : byTop.get(state.selectedParent) || [];

    if (!entries.length) {
      stage.innerHTML = `<div class="crates-empty-state"><i class='bx bx-search-alt'></i><strong>No genres match your filter.</strong></div>`;
      return;
    }

    const capped = entries.slice(0, 260);
    stage.innerHTML = `
      <div class="gh-list-wrap">
        ${capped
          .map((entry) => {
            const meta = core.getCrateMeta(entry.topCrate);
            const usage = state.usageCounts.get(core.normalizeGenreKey(entry.genre)) || 0;
            const pathText = entry.lineage && entry.lineage.length > 1 ? entry.lineage.slice(0, -1).join(" › ") : "Top-Level Crate";
            return `
              <div class="gh-list-row">
                <span class="gh-list-genre-col">
                  <span class="gh-list-genre">
                    <span class="crate-dot" style="background:${escapeHtml(meta.accent)};"></span>
                    <span>${escapeHtml(entry.genre)}</span>
                    ${usage > 0 ? `<span class="gh-leaf-usage">${usage}</span>` : ""}
                  </span>
                  <span class="gh-list-lineage">${escapeHtml(pathText)}</span>
                </span>
                <span class="gh-list-controls">
                  ${
                    state.isAdmin
                      ? `<button type="button" class="aero-command-btn crates-mini-btn" data-reassign-genre="${escapeHtml(entry.genre)}" data-current-parent="${escapeHtml(entry.parent_crate)}">${escapeHtml(entry.parent_crate)} <i class='bx bx-chevron-down'></i></button>`
                      : `<span class="crates-ac-parent">${escapeHtml(entry.parent_crate)}</span>`
                  }
                </span>
              </div>
            `;
          })
          .join("")}
        ${entries.length > capped.length ? `<div style="text-align:center;font-size:0.75rem;opacity:0.75;padding:6px;">Showing ${capped.length} of ${entries.length} genres — narrow by search or parent crate.</div>` : ""}
      </div>
    `;

    stage.querySelectorAll("[data-reassign-genre]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const genre = btn.getAttribute("data-reassign-genre");
        const curr = btn.getAttribute("data-current-parent");
        openParentPicker(btn, `Parent for "${genre}"`, curr, genre, (picked) => {
          assignGenreParent(genre, picked);
        });
      });
    });
  }

  function renderUnmappedStage(unmappedList) {
    const stage = modalEl.querySelector("#genreDirStage");
    if (!stage) return;

    const q = String(state.searchQuery || "").trim().toLowerCase();
    const visible = q ? unmappedList.filter((g) => g.toLowerCase().includes(q)) : unmappedList;

    if (!visible.length) {
      stage.innerHTML = `
        <div class="crates-empty-state">
          <i class='bx bx-check-circle' style="color:#10b981;"></i>
          <strong>All known SosaSpins genres are mapped!</strong>
          <span style="font-size:0.78rem;">Any new genre you add to spins, challenge backlog, or 7&quot; crates will appear here automatically.</span>
        </div>
      `;
      return;
    }

    stage.innerHTML = `
      <div class="gh-list-wrap">
        ${visible
          .map(
            (genre) => `
              <div class="gh-list-row is-unmapped">
                <span class="gh-list-genre">
                  <i class='bx bx-error-circle' style="color:#d97706;"></i>
                  <span>${escapeHtml(genre)}</span>
                </span>
                <span class="gh-list-controls">
                  ${
                    state.isAdmin
                      ? `<button type="button" class="aero-command-btn crates-mini-btn" data-assign-unmapped="${escapeHtml(genre)}">Pick Parent Genre <i class='bx bx-chevron-down'></i></button>`
                      : `<span class="crates-ac-parent">Unmapped</span>`
                  }
                </span>
              </div>
            `
          )
          .join("")}
      </div>
    `;

    stage.querySelectorAll("[data-assign-unmapped]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const genre = btn.getAttribute("data-assign-unmapped");
        openParentPicker(btn, `Assign "${genre}" under:`, "", genre, (picked) => {
          assignGenreParent(genre, picked);
        });
      });
    });
  }

  function renderAll() {
    if (!modalEl) return;
    const core = getCore();
    if (!core) return;

    const byTop = getGroupedByTopCrate();
    const unmappedList = core.findUnmappedGenres(state.knownGenres, state.genreParentMap);

    const mappedCountEl = modalEl.querySelector("#ghTabMappedCount");
    const unmappedCountEl = modalEl.querySelector("#ghTabUnmappedCount");
    if (mappedCountEl) mappedCountEl.textContent = String(state.genreParentMap.size);
    if (unmappedCountEl) unmappedCountEl.textContent = String(unmappedList.length);

    modalEl.querySelectorAll(".genre-dir-tab").forEach((btn) => {
      const isAct = btn.dataset.ghTab === state.activeTab;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });

    const addForm = modalEl.querySelector("#genreDirAddForm");
    if (addForm) addForm.style.display = state.isAdmin ? "flex" : "none";

    const chartCtrl = modalEl.querySelector("#genreDirChartControls");
    if (chartCtrl) chartCtrl.style.display = state.activeTab === "chart" ? "flex" : "none";

    const footerEl = modalEl.querySelector("#genreDirFooterText");
    if (footerEl) {
      footerEl.textContent = state.isAdmin
        ? (state.remoteAvailable
            ? "Admin Mode: Assign any genre under a top-level crate OR any subgenre (multi-level tree synced to Supabase genre_parents)."
            : "Local Mode: Saving multi-level mappings to browser storage until sql/023_seven_inch_crates.sql is run.")
        : "Read-only view · Sign in as Admin to edit multi-level genre lineages.";
    }

    renderSidebar(byTop, unmappedList);
    if (state.activeTab === "chart") renderChartStage(byTop);
    else if (state.activeTab === "list") renderDirectoryListStage(byTop);
    else renderUnmappedStage(unmappedList);
  }

  async function hydrateStandaloneData(sb) {
    const core = getCore();
    if (!core) return;

    let remoteRows = [];
    if (sb) {
      try {
        const { data, error } = await sb.from("genre_parents").select("genre,parent_crate");
        if (!error && Array.isArray(data)) {
          remoteRows = data;
          state.remoteAvailable = true;
        } else {
          state.remoteAvailable = false;
        }
      } catch (_) {
        state.remoteAvailable = false;
      }
    }

    const localRows = readLocalOverrides();
    state.genreParentMap = core.buildGenreParentMap([...remoteRows, ...localRows], { includeDefaults: true });

    const counts = new Map();
    const known = new Set();
    const ingestRows = (rows) => {
      if (!Array.isArray(rows)) return;
      for (const r of rows) {
        const gs = [...core.toStringArray(r && r.genres), ...core.toStringArray(r && r.secondary_genres)];
        for (const g of gs) {
          known.add(g);
          const k = core.normalizeGenreKey(g);
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      }
    };

    if (global.SosaDataCache && typeof global.SosaDataCache.getTable === "function") {
      try {
        const [cachedSpins, cachedBacklog] = await Promise.all([
          global.SosaDataCache.getTable("spins", { minTier: "lite" }),
          global.SosaDataCache.getTable("challenge_backlog", { minTier: "lite" })
        ]);
        ingestRows(cachedSpins);
        ingestRows(cachedBacklog);
      } catch (_) {}
    }

    if (counts.size === 0 && sb) {
      try {
        const { data } = await sb.from("spins").select("genres,secondary_genres").limit(1000);
        ingestRows(data);
      } catch (_) {}
    }

    state.usageCounts = counts;
    state.knownGenres = Array.from(known);
  }

  async function open(options = {}) {
    const core = getCore();
    if (!core) return;
    ensureModalDom();

    state.sb = options.sb || global.supabaseClient || null;
    state.isAdmin = Boolean(options.isAdmin);
    state.activeTab = options.initialTab || "chart";
    state.selectedParent = options.selectedParent || "__ALL__";
    state.searchQuery = "";
    state.onMapUpdated = typeof options.onMapUpdated === "function" ? options.onMapUpdated : null;
    state.onSelectSubgenre = typeof options.onSelectSubgenre === "function" ? options.onSelectSubgenre : null;

    const searchInput = modalEl.querySelector("#genreDirSearchInput");
    if (searchInput) searchInput.value = "";

    if (options.genreParentMap instanceof Map) {
      state.genreParentMap = options.genreParentMap;
      state.knownGenres = Array.isArray(options.knownGenres) ? options.knownGenres.slice() : [];
      state.usageCounts = options.usageCounts instanceof Map ? options.usageCounts : new Map();
      state.crateCounts = options.crateCounts instanceof Map ? options.crateCounts : new Map();
      state.remoteAvailable = options.remoteAvailable !== false;
    } else {
      state.crateCounts = new Map();
      await hydrateStandaloneData(state.sb);
    }

    state.isOpen = true;
    modalEl.style.display = "flex";
    renderAll();
  }

  function close() {
    closeFloatingPicker();
    state.isOpen = false;
    if (modalEl) modalEl.style.display = "none";
  }

  global.SosaGenreHierarchyModal = Object.freeze({
    open,
    close,
    readLocalOverrides,
    saveLocalOverride
  });
})(window);
