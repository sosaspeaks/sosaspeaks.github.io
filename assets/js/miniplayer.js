/**
 * ============================================================================
 * SosaMiniPlayer — Shared Cross-Portal Windows Media Player Aero Dock + Queue
 * Works across sosaspins.html, top100.html, challenge.html, sotd.html, article.html
 * Zero-build vanilla ES6+ — auto-mounts #miniPlayerDock if absent in page HTML.
 * ============================================================================
 */
(function initSosaMiniPlayer(global) {
  "use strict";

  const SESSION_KEY = "sosa_miniplayer_last_v1";

  let playTrackSeq = 0;
  let activeFsCleanup = null;
  let wmpIsSeeking = false;
  let dragInitialized = false;

  // Queue state
  let currentQueue = [];
  let currentQueueIndex = -1;
  let queueDrawerOpen = false;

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

  function sanitizeExternalPlayUrl(rawUrl) {
    const clean = String(rawUrl || "").trim();
    if (!clean) return "";
    try {
      const parsed = new URL(clean, global.location.href);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return clean;
    } catch (_) {
      return "";
    }
  }

  function sanitizeCssUrl(rawUrl) {
    const clean = sanitizeExternalPlayUrl(rawUrl);
    if (!clean) return "";
    return clean.replace(/['"()\\\r\n]/g, (c) => encodeURIComponent(c));
  }

  function formatWmpTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  function parseYouTubeStartSeconds(url) {
    try {
      const parsed = new URL(url);
      const raw = parsed.searchParams.get("t") || parsed.searchParams.get("start") || "";
      if (!raw) return 0;
      if (/^\d+$/.test(raw)) return parseInt(raw, 10);
      const m = raw.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
      if (!m) return 0;
      return (parseInt(m[1] || "0", 10) * 3600) +
             (parseInt(m[2] || "0", 10) * 60) +
             parseInt(m[3] || "0", 10);
    } catch (_) {
      return 0;
    }
  }

  function getDominantColorFromImg(imgUrl) {
    if (!imgUrl) return Promise.resolve("10b981");
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve("10b981"), 1200);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 16;
          canvas.height = 16;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, 16, 16);
          const data = ctx.getImageData(0, 0, 16, 16).data;
          let bestR = 16, bestG = 185, bestB = 129, bestScore = -1;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            if (a < 180) continue;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const sat = max === 0 ? 0 : (max - min) / max;
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            if (lum < 0.18 || lum > 0.88) continue;
            const score = sat * (1 - Math.abs(lum - 0.52));
            if (score > bestScore) {
              bestScore = score;
              bestR = r; bestG = g; bestB = b;
            }
          }
          const hex = [bestR, bestG, bestB]
            .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
            .join("");
          resolve(hex);
        } catch (_) {
          resolve("10b981");
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve("10b981");
      };
      img.src = imgUrl;
    });
  }

  function renderArtistMarkup(artist) {
    const clean = String(artist || "").trim();
    if (!clean) return "Unknown Artist";
    if (typeof global.renderClickableArtists === "function") {
      return global.renderClickableArtists(clean);
    }
    return escapeHtml(clean);
  }

  function ensureMiniPlayerDom() {
    let dock = document.getElementById("miniPlayerDock");
    if (!dock) {
      dock = document.createElement("div");
      dock.id = "miniPlayerDock";
      dock.className = "aero-player-dock";
      dock.style.display = "none";
      dock.innerHTML = `
        <div id="miniPlayerBg" class="aero-player-bg"></div>
        <div class="aero-player-titlebar">
          <div class="aero-now-playing-indicator">
            <span class="aero-equalizer-bars" id="wmpEqualizer">
              <span></span><span></span><span></span><span></span>
            </span>
            <span class="aero-status-text" id="wmpStatusText">NOW PLAYING</span>
          </div>
          <button type="button" class="aero-player-close" onclick="closeMiniPlayer()" title="Close Player" aria-label="Close Player">
            <img src="assets/icons/aero/close.ico" alt="Close" class="mini-close-icon">
          </button>
        </div>

        <div class="aero-player-meta">
          <div id="miniPlayerTrack" class="aero-meta-track">Track Title</div>
          <div class="aero-meta-sub">
            <span id="miniPlayerArtist" class="aero-meta-artist">Artist</span>
            <span class="aero-meta-sep"> • </span>
            <span id="miniPlayerAlbum" class="aero-meta-album">Album</span>
          </div>
        </div>

        <div id="miniPlayerFrameWrap" class="aero-player-frame-wrap"></div>

        <div id="wmpControlsBar" class="wmp-controls-bar" style="display: none;">
          <div class="wmp-scrubber-section">
            <span class="wmp-time-text" id="wmpCurrentTime">0:00</span>
            <div class="wmp-scrubber-track" id="wmpScrubberTrack" role="slider" aria-label="Timeline Scrubber" tabindex="0">
              <div class="wmp-progress-fill" id="wmpProgressFill">
                <span class="wmp-scrubber-knob"></span>
              </div>
            </div>
            <span class="wmp-time-text" id="wmpDuration">0:00</span>
          </div>

          <div class="wmp-buttons-row">
            <button type="button" class="wmp-ctrl-btn" id="wmpRwBtn" onclick="wmpSkip(-10)" title="Rewind 10s">
              <i class='bx bx-rewind'></i>
            </button>
            <button type="button" class="wmp-ctrl-btn" id="wmpStopBtn" onclick="wmpStop()" title="Stop">
              <i class='bx bx-stop'></i>
            </button>
            <div class="wmp-orb-stage">
              <button type="button" class="wmp-orb-btn" id="wmpPlayPauseBtn" onclick="wmpTogglePlayPause()" title="Play / Pause">
                <div class="wmp-orb-glass-reflection"></div>
                <img src="assets/icons/aero/play.ico" alt="Play" class="wmp-orb-icon" id="wmpOrbPlayIcon">
                <img src="assets/icons/aero/pause.ico" alt="Pause" class="wmp-orb-icon wmp-orb-pause-icon" id="wmpOrbPauseIcon" style="display: none;">
              </button>
            </div>
            <button type="button" class="wmp-ctrl-btn" id="wmpFfBtn" onclick="wmpSkip(10)" title="Fast Forward 10s">
              <i class='bx bx-fast-forward'></i>
            </button>
            <button type="button" class="wmp-ctrl-btn" id="wmpLoopBtn" onclick="wmpToggleLoop()" title="Loop Track">
              <i class='bx bx-repeat'></i>
            </button>
          </div>

          <div class="wmp-sub-bar">
            <div class="wmp-volume-wrap">
              <button type="button" class="wmp-vol-btn" onclick="wmpToggleMute()" title="Mute / Unmute">
                <i class='bx bx-volume-full' id="wmpVolIcon"></i>
              </button>
              <input type="range" id="wmpVolumeSlider" class="wmp-aero-slider" min="0" max="1" step="0.05" value="1" oninput="wmpSetVolume(this.value)" title="Volume">
            </div>
            <button type="button" class="wmp-sub-btn" id="wmpFullscreenBtn" onclick="wmpToggleFullscreen()" title="Fullscreen Video" style="display: none;">
              <i class='bx bx-fullscreen'></i>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(dock);
    }

    // Ensure Queue Bar + Up Next Drawer exist inside #miniPlayerDock
    if (!document.getElementById("wmpQueueBar")) {
      const qBar = document.createElement("div");
      qBar.id = "wmpQueueBar";
      qBar.className = "wmp-queue-bar";
      qBar.style.display = "none";
      qBar.innerHTML = `
        <div class="wmp-queue-nav">
          <button type="button" class="wmp-q-btn" id="wmpQueuePrevBtn" title="Previous Track" aria-label="Previous Track">
            <i class='bx bx-skip-previous'></i>
          </button>
          <button type="button" class="wmp-q-toggle-btn" id="wmpQueueToggleBtn" aria-expanded="false">
            <i class='bx bx-list-ul'></i>
            <span id="wmpQueueCountLabel">Queue (0/0)</span>
            <i class='bx bx-chevron-down wmp-q-chev'></i>
          </button>
          <button type="button" class="wmp-q-btn" id="wmpQueueNextBtn" title="Next Track" aria-label="Next Track">
            <i class='bx bx-skip-next'></i>
          </button>
        </div>
        <div id="wmpQueueDrawer" class="wmp-queue-drawer" style="display: none;" role="list"></div>
      `;
      dock.appendChild(qBar);

      qBar.querySelector("#wmpQueuePrevBtn")?.addEventListener("click", () => playPrevInQueue());
      qBar.querySelector("#wmpQueueNextBtn")?.addEventListener("click", () => playNextInQueue());
      qBar.querySelector("#wmpQueueToggleBtn")?.addEventListener("click", () => {
        queueDrawerOpen = !queueDrawerOpen;
        renderQueueUi();
      });
      qBar.querySelector("#wmpQueueDrawer")?.addEventListener("click", (e) => {
        const row = e.target.closest(".wmp-queue-item[data-q-index]");
        if (!row) return;
        const idx = parseInt(row.getAttribute("data-q-index"), 10);
        if (Number.isInteger(idx) && idx >= 0 && idx < currentQueue.length) {
          playQueueIndex(idx);
        }
      });
    }

    initDockDragging(dock);
    return dock;
  }

  function initDockDragging(dock) {
    if (dragInitialized || !dock || dock.dataset.dragBound === "1") return;
    const titlebar = dock.querySelector(".aero-player-titlebar");
    if (!titlebar) return;
    dragInitialized = true;

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    const startDrag = (clientX, clientY) => {
      // Defer cleanly to miniplayer-drag.js when it is loaded on this page
      if (dock.dataset.dragBound === "1") return;
      const rect = dock.getBoundingClientRect();
      isDragging = true;
      offsetX = clientX - rect.left;
      offsetY = clientY - rect.top;
      dock.classList.add("is-dragged");
      dock.style.setProperty("right", "auto", "important");
      dock.style.setProperty("bottom", "auto", "important");
      dock.style.setProperty("left", `${rect.left}px`, "important");
      dock.style.setProperty("top", `${rect.top}px`, "important");
      dock.classList.add("is-dragging");
    };

    const moveDrag = (clientX, clientY) => {
      if (!isDragging) return;
      const maxX = Math.max(8, global.innerWidth - dock.offsetWidth - 8);
      const maxY = Math.max(8, global.innerHeight - dock.offsetHeight - 8);
      const nextX = Math.max(8, Math.min(maxX, clientX - offsetX));
      const nextY = Math.max(8, Math.min(maxY, clientY - offsetY));
      dock.style.setProperty("left", `${nextX}px`, "important");
      dock.style.setProperty("top", `${nextY}px`, "important");
    };

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      dock.classList.remove("is-dragging");
    };

    titlebar.addEventListener("mousedown", (e) => {
      if (dock.dataset.dragBound === "1" || e.target.closest("button, a, .aero-titlebar-actions")) return;
      startDrag(e.clientX, e.clientY);
      e.preventDefault();
    });
    global.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
    global.addEventListener("mouseup", endDrag);

    titlebar.addEventListener("touchstart", (e) => {
      if (dock.dataset.dragBound === "1" || e.target.closest("button, a, .aero-titlebar-actions") || !e.touches.length) return;
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    global.addEventListener("touchmove", (e) => {
      if (isDragging && e.touches.length) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    global.addEventListener("touchend", endDrag);
  }

  function syncTitlebarYoutubeLink(watchUrl) {
    const dock = document.getElementById("miniPlayerDock");
    if (!dock) return;
    const titlebar = dock.querySelector(".aero-player-titlebar");
    if (!titlebar) return;
    const closeBtn = titlebar.querySelector(".aero-player-close");
    let actions = titlebar.querySelector(".aero-titlebar-actions");
    if (!actions && closeBtn) {
      actions = document.createElement("div");
      actions.className = "aero-titlebar-actions";
      titlebar.insertBefore(actions, closeBtn);
      actions.appendChild(closeBtn);
    }
    let ytBtn = document.getElementById("wmpYtExternalBtn") || document.getElementById("wmpTitlebarYtLink");
    if (!watchUrl) {
      if (ytBtn) ytBtn.remove();
      return;
    }
    if (!ytBtn) {
      ytBtn = document.createElement("a");
      ytBtn.id = "wmpYtExternalBtn";
      ytBtn.className = "aero-yt-ext-btn";
      ytBtn.target = "_blank";
      ytBtn.rel = "noopener noreferrer";
      ytBtn.title = "Open on YouTube";
      ytBtn.setAttribute("aria-label", "Open video on YouTube");
      ytBtn.innerHTML = `<i class='bx bxl-youtube'></i>`;
      if (actions) actions.insertBefore(ytBtn, actions.firstChild);
      else if (closeBtn) titlebar.insertBefore(ytBtn, closeBtn);
      else titlebar.appendChild(ytBtn);
    }
    ytBtn.href = watchUrl;
    ytBtn.style.display = "inline-flex";
  }

  function wmpUpdatePlayPauseUI(isPlaying) {
    const playIcon = document.getElementById("wmpOrbPlayIcon");
    const pauseIcon = document.getElementById("wmpOrbPauseIcon");
    const eq = document.getElementById("wmpEqualizer");
    if (playIcon && pauseIcon) {
      playIcon.style.display = isPlaying ? "none" : "block";
      pauseIcon.style.display = isPlaying ? "block" : "none";
    }
    if (eq) {
      eq.style.animationPlayState = isPlaying ? "running" : "paused";
      eq.querySelectorAll("span").forEach((s) => {
        s.style.animationPlayState = isPlaying ? "running" : "paused";
      });
    }
  }

  function renderQueueUi() {
    const qBar = document.getElementById("wmpQueueBar");
    const countLabel = document.getElementById("wmpQueueCountLabel");
    const prevBtn = document.getElementById("wmpQueuePrevBtn");
    const nextBtn = document.getElementById("wmpQueueNextBtn");
    const toggleBtn = document.getElementById("wmpQueueToggleBtn");
    const drawer = document.getElementById("wmpQueueDrawer");
    if (!qBar) return;

    if (!currentQueue || currentQueue.length <= 1) {
      qBar.style.display = "none";
      if (drawer) drawer.style.display = "none";
      return;
    }

    qBar.style.display = "block";
    if (countLabel) {
      countLabel.textContent = `Up Next (${currentQueueIndex + 1}/${currentQueue.length})`;
    }
    if (prevBtn) prevBtn.disabled = currentQueueIndex <= 0;
    if (nextBtn) nextBtn.disabled = currentQueueIndex >= currentQueue.length - 1;
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", queueDrawerOpen ? "true" : "false");
      toggleBtn.classList.toggle("is-open", queueDrawerOpen);
    }

    if (drawer) {
      drawer.style.display = queueDrawerOpen ? "flex" : "none";
      if (queueDrawerOpen) {
        drawer.innerHTML = currentQueue
          .map((item, idx) => {
            const isCur = idx === currentQueueIndex;
            const durHtml = item.duration ? `<span class="wmp-q-dur">${escapeHtml(item.duration)}</span>` : "";
            return `
              <button type="button" class="wmp-queue-item ${isCur ? "is-current" : ""}" data-q-index="${idx}" role="listitem">
                <span class="wmp-q-num">${isCur ? "<i class='bx bx-volume-full'></i>" : (idx + 1)}</span>
                <span class="wmp-q-title">${escapeHtml(item.title || "Track")}</span>
                ${durHtml}
              </button>
            `;
          })
          .join("");
        const activeRow = drawer.querySelector(".wmp-queue-item.is-current");
        if (activeRow && typeof activeRow.scrollIntoView === "function") {
          activeRow.scrollIntoView({ block: "nearest" });
        }
      }
    }
  }

  function saveLastPlayedMeta(entry) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        url: entry.url,
        title: entry.title,
        artist: entry.artist,
        album: entry.album,
        coverUrl: entry.coverUrl,
        ts: Date.now()
      }));
    } catch (_) {}
  }

  function getLastPlayedMeta() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.url ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function playQueueIndex(idx) {
    if (!currentQueue.length || idx < 0 || idx >= currentQueue.length) return;
    currentQueueIndex = idx;
    const item = currentQueue[idx];
    try {
      global.dispatchEvent(new CustomEvent("sosa:miniplayer-track", {
        detail: { item, index: idx, queue: currentQueue }
      }));
    } catch (_) {}
    playAudioTrack(item.url, item.title, item.artist, item.album, item.coverUrl, {
      preserveQueue: true
    });
  }

  function playNextInQueue() {
    if (currentQueueIndex + 1 < currentQueue.length) {
      playQueueIndex(currentQueueIndex + 1);
      return true;
    }
    return false;
  }

  function playPrevInQueue() {
    if (currentQueueIndex > 0) {
      playQueueIndex(currentQueueIndex - 1);
      return true;
    }
    return false;
  }

  function initWmpScrubber(media) {
    const track = document.getElementById("wmpScrubberTrack");
    const fill = document.getElementById("wmpProgressFill");
    const curTime = document.getElementById("wmpCurrentTime");
    const durEl = document.getElementById("wmpDuration");
    if (!track || !media) return;

    function seek(e) {
      const rect = track.getBoundingClientRect();
      if (!rect.width) return;
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      if (media.duration) media.currentTime = pos * media.duration;
    }

    track.onmousedown = function (e) {
      wmpIsSeeking = true;
      seek(e);
      function onMove(ev) { if (wmpIsSeeking) seek(ev); }
      function onUp() {
        wmpIsSeeking = false;
        global.removeEventListener("mousemove", onMove);
        global.removeEventListener("mouseup", onUp);
      }
      global.addEventListener("mousemove", onMove);
      global.addEventListener("mouseup", onUp);
    };

    track.onkeydown = function (e) {
      if (!media.duration) return;
      if (e.key === "ArrowLeft") media.currentTime = Math.max(0, media.currentTime - 5);
      else if (e.key === "ArrowRight") media.currentTime = Math.min(media.duration, media.currentTime + 5);
    };

    media.ontimeupdate = function () {
      if (!wmpIsSeeking && media.duration) {
        const pct = (media.currentTime / media.duration) * 100;
        if (fill) fill.style.width = `${pct}%`;
        if (curTime) curTime.textContent = formatWmpTime(media.currentTime);
      }
    };
    media.onloadedmetadata = function () { if (durEl) durEl.textContent = formatWmpTime(media.duration); };
    media.ondurationchange = function () { if (durEl) durEl.textContent = formatWmpTime(media.duration); };
    media.onplay = function () { wmpUpdatePlayPauseUI(true); };
    media.onpause = function () { wmpUpdatePlayPauseUI(false); };
    media.onended = function () {
      wmpUpdatePlayPauseUI(false);
      if (!media.loop) playNextInQueue();
    };
  }

  async function playAudioTrack(url, track = "Track", artist = "", album = "", coverUrl = "", queueOpts = null) {
    const safeUrl = sanitizeExternalPlayUrl(url);
    if (!safeUrl) return;
    url = safeUrl;

    if (queueOpts && Array.isArray(queueOpts.queue)) {
      currentQueue = queueOpts.queue
        .map((q) => ({
          url: sanitizeExternalPlayUrl(q.url),
          title: String(q.title || "Track").replace(/^["“]|["”]$/g, ""),
          artist: String(q.artist || artist || ""),
          album: String(q.album || album || ""),
          coverUrl: q.coverUrl || coverUrl || "",
          duration: q.duration || ""
        }))
        .filter((q) => q.url);
      const reqIdx = Number.isInteger(queueOpts.index) ? queueOpts.index : currentQueue.findIndex((q) => q.url === url);
      currentQueueIndex = reqIdx >= 0 ? reqIdx : 0;
    } else if (!queueOpts || !queueOpts.preserveQueue) {
      currentQueue = [];
      currentQueueIndex = -1;
      queueDrawerOpen = false;
    }

    const mySeq = ++playTrackSeq;
    if (activeFsCleanup) {
      activeFsCleanup();
      activeFsCleanup = null;
    }

    const dock = ensureMiniPlayerDom();
    const trackEl = document.getElementById("miniPlayerTrack");
    const artistEl = document.getElementById("miniPlayerArtist");
    const albumEl = document.getElementById("miniPlayerAlbum");
    const sepEl = dock.querySelector(".aero-meta-sep");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    const bgEl = document.getElementById("miniPlayerBg");
    const controlsBar = document.getElementById("wmpControlsBar");
    const fsBtn = document.getElementById("wmpFullscreenBtn");
    const statusEl = document.getElementById("wmpStatusText");
    if (!dock || !wrap) return;

    syncTitlebarYoutubeLink("");
    dock.classList.remove("is-video", "is-youtube", "is-embed-video");

    const cleanTrack = String(track || "Track").replace(/^["“]|["”]$/g, "");
    if (trackEl) trackEl.textContent = cleanTrack;
    if (artistEl) artistEl.innerHTML = renderArtistMarkup(artist);
    if (albumEl) albumEl.textContent = album || "";
    if (sepEl) sepEl.style.display = album ? "inline" : "none";

    if (bgEl) {
      const safeBg = sanitizeCssUrl(coverUrl);
      if (safeBg) {
        bgEl.style.backgroundImage = `url('${safeBg}')`;
        bgEl.style.opacity = "";
      } else {
        bgEl.style.backgroundImage = "none";
        bgEl.style.opacity = "0";
      }
    }

    wrap.innerHTML = "";

    // 1. Direct Video (.mp4 / .webm)
    if (url.match(/\.(mp4|webm)(\?.*)?$/i)) {
      dock.classList.add("is-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) {
        const artistPart = artist ? `<span class="wmp-tb-sep">•</span><span class="wmp-tb-artist">${renderArtistMarkup(artist)}</span>` : "";
        statusEl.innerHTML = `<span class="wmp-tb-track" title="${escapeHtml(cleanTrack)}">${escapeHtml(cleanTrack)}</span>${artistPart}`;
        statusEl.title = "SosaSpins Video Player";
      }

      wrap.innerHTML = `
        <div class="wmp-video-stage is-paused" id="wmpVideoStage">
          <video id="wmpActiveMedia" src="${escapeHtml(url)}" preload="metadata" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback" class="wmp-video-element"></video>
          <div class="wmp-video-whisper" aria-hidden="true"><span id="wmpVideoWhisperFill"></span></div>
          <div class="wmp-video-scrim" id="wmpVideoScrim">
            <div class="wmp-scrubber-section">
              <span class="wmp-time-text" id="wmpVidCur">0:00</span>
              <div class="wmp-scrubber-track" id="wmpVidTrack" role="slider" aria-label="Video Scrubber" tabindex="0">
                <div class="wmp-progress-fill" id="wmpVidFill"><span class="wmp-scrubber-knob"></span></div>
              </div>
              <span class="wmp-time-text" id="wmpVidDur">0:00</span>
            </div>
            <div class="wmp-video-hud-row">
              <div class="wmp-video-hud-left">
                <div class="wmp-volume-wrap">
                  <button type="button" class="wmp-vol-btn" id="wmpVidMuteBtn" title="Mute / Unmute" aria-label="Mute or Unmute">
                    <i class='bx bx-volume-full' id="wmpVidVolIcon"></i>
                  </button>
                  <input type="range" id="wmpVidVolSlider" class="wmp-aero-slider" min="0" max="1" step="0.05" value="1" title="Volume" aria-label="Volume">
                </div>
              </div>
              <div class="wmp-video-hud-center">
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidRwBtn" title="Rewind 10s" aria-label="Rewind 10 seconds">
                  <i class='bx bx-rewind'></i>
                </button>
                <button type="button" class="wmp-vid-orb-btn" id="wmpVidPlayBtn" title="Play / Pause" aria-label="Play or Pause">
                  <img src="assets/icons/aero/play.ico" alt="Play" id="wmpVidPlayIcon">
                  <img src="assets/icons/aero/pause.ico" alt="Pause" id="wmpVidPauseIcon" style="display: none;">
                </button>
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidFfBtn" title="Forward 10s" aria-label="Forward 10 seconds">
                  <i class='bx bx-fast-forward'></i>
                </button>
              </div>
              <div class="wmp-video-hud-right">
                <button type="button" class="wmp-ctrl-btn wmp-vid-ctrl-sm" id="wmpVidLoopBtn" title="Loop Video" aria-label="Loop Video">
                  <i class='bx bx-repeat'></i>
                </button>
                <button type="button" class="wmp-sub-btn" id="wmpVidFsBtn" title="Fullscreen" aria-label="Fullscreen">
                  <i class='bx bx-fullscreen' id="wmpVidFsIcon"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      const stage = document.getElementById("wmpVideoStage");
      const video = document.getElementById("wmpActiveMedia");
      const scrim = document.getElementById("wmpVideoScrim");
      if (stage && video) {
        video.controls = false;
        video.disablePictureInPicture = true;
        const curEl = document.getElementById("wmpVidCur");
        const durEl = document.getElementById("wmpVidDur");
        const vidTrackEl = document.getElementById("wmpVidTrack");
        const fillEl = document.getElementById("wmpVidFill");
        const whisperEl = document.getElementById("wmpVideoWhisperFill");
        const playBtn = document.getElementById("wmpVidPlayBtn");
        const playIcon = document.getElementById("wmpVidPlayIcon");
        const pauseIcon = document.getElementById("wmpVidPauseIcon");
        const rwBtn = document.getElementById("wmpVidRwBtn");
        const ffBtn = document.getElementById("wmpVidFfBtn");
        const loopBtn = document.getElementById("wmpVidLoopBtn");
        const muteBtn = document.getElementById("wmpVidMuteBtn");
        const volIcon = document.getElementById("wmpVidVolIcon");
        const volSlider = document.getElementById("wmpVidVolSlider");
        const fsToggleBtn = document.getElementById("wmpVidFsBtn");
        const fsIcon = document.getElementById("wmpVidFsIcon");

        let hudTimer = null;
        let isVidSeeking = false;
        const bumpHud = () => {
          stage.classList.add("is-hud-active");
          clearTimeout(hudTimer);
          if (!video.paused) hudTimer = setTimeout(() => stage.classList.remove("is-hud-active"), 2200);
        };
        const syncPlayUI = () => {
          const playing = !video.paused && !video.ended;
          stage.classList.toggle("is-playing", playing);
          stage.classList.toggle("is-paused", !playing);
          if (playIcon) playIcon.style.display = playing ? "none" : "block";
          if (pauseIcon) pauseIcon.style.display = playing ? "block" : "none";
          wmpUpdatePlayPauseUI(playing);
          if (playing) bumpHud();
          else { clearTimeout(hudTimer); stage.classList.add("is-hud-active"); }
        };
        const togglePlay = () => {
          if (video.paused) video.play().catch(() => {});
          else video.pause();
        };
        const toggleFs = () => {
          if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
          else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
          else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        };
        const syncVolIcon = () => {
          if (!volIcon) return;
          if (video.muted || video.volume === 0) volIcon.className = "bx bx-volume-mute";
          else if (video.volume < 0.5) volIcon.className = "bx bx-volume-low";
          else volIcon.className = "bx bx-volume-full";
        };

        if (scrim) scrim.addEventListener("click", (e) => e.stopPropagation());
        video.addEventListener("click", togglePlay);
        video.addEventListener("dblclick", toggleFs);
        if (playBtn) playBtn.addEventListener("click", togglePlay);
        if (rwBtn) rwBtn.addEventListener("click", () => { video.currentTime = Math.max(0, (video.currentTime || 0) - 10); bumpHud(); });
        if (ffBtn) ffBtn.addEventListener("click", () => { video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 10); bumpHud(); });
        if (loopBtn) loopBtn.addEventListener("click", () => { video.loop = !video.loop; loopBtn.classList.toggle("is-active", video.loop); bumpHud(); });
        if (muteBtn) muteBtn.addEventListener("click", () => {
          video.muted = !video.muted;
          if (volSlider) volSlider.value = video.muted ? 0 : video.volume;
          syncVolIcon();
          bumpHud();
        });
        if (volSlider) volSlider.addEventListener("input", () => {
          video.volume = parseFloat(volSlider.value);
          video.muted = video.volume === 0;
          syncVolIcon();
          bumpHud();
        });
        if (fsToggleBtn) fsToggleBtn.addEventListener("click", toggleFs);

        const onFsChange = () => {
          if (!stage.isConnected) {
            document.removeEventListener("fullscreenchange", onFsChange);
            return;
          }
          if (fsIcon) fsIcon.className = document.fullscreenElement === stage ? "bx bx-exit-fullscreen" : "bx bx-fullscreen";
        };
        document.addEventListener("fullscreenchange", onFsChange);
        activeFsCleanup = () => document.removeEventListener("fullscreenchange", onFsChange);

        const seekAtClientX = (clientX) => {
          if (!vidTrackEl || !video.duration) return;
          const rect = vidTrackEl.getBoundingClientRect();
          if (!rect.width) return;
          const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          video.currentTime = pct * video.duration;
          if (fillEl) fillEl.style.width = `${pct * 100}%`;
          if (whisperEl) whisperEl.style.width = `${pct * 100}%`;
          if (curEl) curEl.textContent = formatWmpTime(video.currentTime);
        };

        if (vidTrackEl) {
          vidTrackEl.addEventListener("mousedown", (e) => {
            isVidSeeking = true;
            seekAtClientX(e.clientX);
            const onMove = (ev) => { if (isVidSeeking) seekAtClientX(ev.clientX); };
            const onUp = () => {
              isVidSeeking = false;
              global.removeEventListener("mousemove", onMove);
              global.removeEventListener("mouseup", onUp);
            };
            global.addEventListener("mousemove", onMove);
            global.addEventListener("mouseup", onUp);
          });
          vidTrackEl.addEventListener("touchstart", (e) => { if (e.touches.length) { isVidSeeking = true; seekAtClientX(e.touches[0].clientX); } }, { passive: true });
          vidTrackEl.addEventListener("touchmove", (e) => { if (isVidSeeking && e.touches.length) seekAtClientX(e.touches[0].clientX); }, { passive: true });
          vidTrackEl.addEventListener("touchend", () => { isVidSeeking = false; });
          vidTrackEl.addEventListener("keydown", (e) => {
            if (!video.duration) return;
            if (e.key === "ArrowLeft") video.currentTime = Math.max(0, video.currentTime - 5);
            else if (e.key === "ArrowRight") video.currentTime = Math.min(video.duration, video.currentTime + 5);
          });
        }

        stage.addEventListener("mousemove", bumpHud, { passive: true });
        stage.addEventListener("touchstart", bumpHud, { passive: true });
        video.addEventListener("loadedmetadata", () => { if (durEl) durEl.textContent = formatWmpTime(video.duration); });
        video.addEventListener("durationchange", () => { if (durEl) durEl.textContent = formatWmpTime(video.duration); });
        video.addEventListener("timeupdate", () => {
          if (!isVidSeeking && video.duration) {
            const pct = Math.min(100, (video.currentTime / video.duration) * 100);
            if (fillEl) fillEl.style.width = `${pct}%`;
            if (whisperEl) whisperEl.style.width = `${pct}%`;
            if (curEl) curEl.textContent = formatWmpTime(video.currentTime);
          }
        });
        video.addEventListener("play", syncPlayUI);
        video.addEventListener("pause", syncPlayUI);
        video.addEventListener("ended", () => {
          syncPlayUI();
          if (!video.loop) playNextInQueue();
        });
        video.play().catch(() => {});
      }
    }
    // 2. Direct HTML5 Audio
    else if (url.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i)) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "flex";
      if (statusEl) statusEl.textContent = "WINDOWS MEDIA PLAYER";

      const safeAudioCover = escapeHtml(coverUrl || "assets/images/spins/placeholder.png");
      const safeAudioCoverCss = escapeHtml(sanitizeCssUrl(coverUrl) || "assets/images/spins/placeholder.png");
      wrap.innerHTML = `
        <div class="wmp-audio-stage">
          <div class="wmp-audio-art-wrap">
            <img src="${safeAudioCover}" alt="Cover" class="wmp-audio-art">
            <div class="wmp-audio-art-reflection" style="background-image: url('${safeAudioCoverCss}');"></div>
          </div>
          <audio id="wmpActiveMedia" src="${escapeHtml(url)}" preload="metadata"></audio>
        </div>
      `;
      const audio = document.getElementById("wmpActiveMedia");
      if (audio) {
        initWmpScrubber(audio);
        audio.play().catch(() => {});
      }
    }
    // 3. YouTube
    else if (url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)) {
      dock.classList.add("is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "YOUTUBE PLAYER";

      const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
      const videoId = ytMatch[1];
      const startSeconds = parseYouTubeStartSeconds(url);
      const startParam = startSeconds > 0 ? `&start=${startSeconds}` : "";
      const watchUrl = `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ""}`;
      syncTitlebarYoutubeLink(watchUrl);

      wrap.innerHTML = `
        <div class="wmp-video-stage is-youtube-stage">
          <iframe
            src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&iv_load_policy=3&color=white&playsinline=1${startParam}"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen>
          </iframe>
        </div>
      `;
      wmpUpdatePlayPauseUI(true);
    }
    // 4. SoundCloud
    else if (url.includes("soundcloud.com")) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "SOUNDCLOUD PLAYER";

      const dynamicHex = await getDominantColorFromImg(coverUrl);
      if (mySeq !== playTrackSeq) return;
      const encoded = encodeURIComponent(url);
      wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px; display: block;" src="https://w.soundcloud.com/player/?url=${encoded}&color=%23${dynamicHex}&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false"></iframe>`;
      wmpUpdatePlayPauseUI(true);
    }
    // 5. Bandcamp
    else if (url.includes("bandcamp.com/EmbeddedPlayer") || url.includes("bandcamp.com")) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "BANDCAMP PLAYER";

      const dynamicHex = await getDominantColorFromImg(coverUrl);
      if (mySeq !== playTrackSeq) return;
      if (url.includes("EmbeddedPlayer")) {
        let playerSrc = url;
        if (!playerSrc.includes("transparent=")) playerSrc += "/transparent=true";
        if (playerSrc.includes("linkcol=")) {
          playerSrc = playerSrc.replace(/linkcol=[^/&]+/, `linkcol=${dynamicHex}`);
        } else {
          playerSrc += `/linkcol=${dynamicHex}`;
        }
        wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px;" src="${escapeHtml(playerSrc)}" seamless></iframe>`;
        wmpUpdatePlayPauseUI(true);
      } else {
        global.open(url, "_blank", "noopener,noreferrer");
        return;
      }
    }
    // 6. Vimeo
    else if (url.includes("vimeo.com")) {
      dock.classList.add("is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "VIMEO PLAYER";

      const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/);
      if (vimeoMatch && vimeoMatch[3]) {
        const vimeoId = vimeoMatch[3];
        const dynamicHex = await getDominantColorFromImg(coverUrl);
        if (mySeq !== playTrackSeq) return;
        wrap.innerHTML = `<iframe src="https://player.vimeo.com/video/${vimeoId}?autoplay=1&color=${dynamicHex}&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        wmpUpdatePlayPauseUI(true);
      } else {
        global.open(url, "_blank", "noopener,noreferrer");
        return;
      }
    }
    // 7. Fallback
    else {
      global.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (mySeq !== playTrackSeq) return;
    saveLastPlayedMeta({ url, title: cleanTrack, artist, album, coverUrl });
    renderQueueUi();
    dock.style.display = "block";
  }

  function closeMiniPlayer() {
    playTrackSeq++;
    if (activeFsCleanup) {
      activeFsCleanup();
      activeFsCleanup = null;
    }
    syncTitlebarYoutubeLink("");
    const dock = document.getElementById("miniPlayerDock");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    const media = document.getElementById("wmpActiveMedia");
    if (media) {
      try { media.pause(); media.src = ""; } catch (_) {}
    }
    if (dock) {
      dock.style.display = "none";
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
    }
    if (wrap) wrap.innerHTML = "";
    currentQueue = [];
    currentQueueIndex = -1;
    queueDrawerOpen = false;
    renderQueueUi();
    wmpUpdatePlayPauseUI(false);
  }

  function playQueue(tracks, startIndex = 0) {
    if (!Array.isArray(tracks) || !tracks.length) return;
    const valid = tracks.filter((t) => t && sanitizeExternalPlayUrl(t.url));
    if (!valid.length) return;
    const clampedIdx = Math.max(0, Math.min(startIndex, valid.length - 1));
    const target = valid[clampedIdx];
    try {
      global.dispatchEvent(new CustomEvent("sosa:miniplayer-track", {
        detail: { item: target, index: clampedIdx, queue: valid }
      }));
    } catch (_) {}
    playAudioTrack(target.url, target.title, target.artist, target.album, target.coverUrl, {
      queue: valid,
      index: clampedIdx
    });
  }

  // Expose WMP control globals for inline buttons & backwards compatibility
  global.wmpUpdatePlayPauseUI = wmpUpdatePlayPauseUI;
  global.initWmpScrubber = initWmpScrubber;
  global.wmpTogglePlayPause = function () {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    if (media.paused) media.play().catch(() => {});
    else media.pause();
  };
  global.wmpStop = function () {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    media.pause();
    media.currentTime = 0;
    const fill = document.getElementById("wmpProgressFill");
    const cur = document.getElementById("wmpCurrentTime");
    if (fill) fill.style.width = "0%";
    if (cur) cur.textContent = "0:00";
    wmpUpdatePlayPauseUI(false);
  };
  global.wmpSkip = function (delta) {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    media.currentTime = Math.max(0, Math.min(media.duration || 0, media.currentTime + delta));
  };
  global.wmpToggleLoop = function () {
    const media = document.getElementById("wmpActiveMedia");
    const loopBtn = document.getElementById("wmpLoopBtn");
    if (!media || !loopBtn) return;
    media.loop = !media.loop;
    loopBtn.classList.toggle("is-active", media.loop);
  };
  global.wmpToggleMute = function () {
    const media = document.getElementById("wmpActiveMedia");
    const volIcon = document.getElementById("wmpVolIcon");
    if (!media) return;
    media.muted = !media.muted;
    if (volIcon) {
      volIcon.className = (media.muted || media.volume === 0) ? "bx bx-volume-mute" : "bx bx-volume-full";
    }
  };
  global.wmpSetVolume = function (val) {
    const media = document.getElementById("wmpActiveMedia");
    const volIcon = document.getElementById("wmpVolIcon");
    if (!media) return;
    media.volume = parseFloat(val);
    media.muted = false;
    if (volIcon) {
      if (media.volume === 0) volIcon.className = "bx bx-volume-mute";
      else if (media.volume < 0.5) volIcon.className = "bx bx-volume-low";
      else volIcon.className = "bx bx-volume-full";
    }
  };
  global.wmpToggleFullscreen = function () {
    const media = document.getElementById("wmpActiveMedia");
    if (!media) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (media.requestFullscreen) media.requestFullscreen().catch(() => {});
    else if (media.webkitEnterFullscreen) media.webkitEnterFullscreen();
  };

  function playAudioTrackFromEl(el) {
    if (!el || !el.dataset) return;
    const url = el.dataset.playUrl;
    if (!url) return;
    const track = el.dataset.playTrack || "Track";
    const artist = el.dataset.playArtist || "";
    const album = el.dataset.playAlbum || "";
    const coverUrl = el.dataset.playCover || "";
    const duration = el.dataset.playDuration || "";

    const container = el.closest(".track-ratings-list, .fav-tracks-row");
    if (container) {
      const nodes = Array.from(container.querySelectorAll("[data-play-url]"));
      const seenUrls = new Set();
      const queue = [];
      let clickedIdx = -1;
      for (const n of nodes) {
        const u = sanitizeExternalPlayUrl(n.dataset.playUrl);
        if (!u || seenUrls.has(u)) continue;
        seenUrls.add(u);
        if (u === sanitizeExternalPlayUrl(url)) clickedIdx = queue.length;
        queue.push({
          url: u,
          title: n.dataset.playTrack || "Track",
          artist: n.dataset.playArtist || artist,
          album: n.dataset.playAlbum || album,
          coverUrl: n.dataset.playCover || coverUrl,
          duration: n.dataset.playDuration || ""
        });
      }
      if (queue.length > 1) {
        playQueue(queue, clickedIdx >= 0 ? clickedIdx : 0);
        return;
      }
    }
    playAudioTrack(url, track, artist, album, coverUrl);
  }

  global.playAudioTrack = playAudioTrack;
  global.playAudioTrackFromEl = playAudioTrackFromEl;
  global.closeMiniPlayer = closeMiniPlayer;
  global.SosaMiniPlayer = Object.freeze({
    play: playAudioTrack,
    playFromEl: playAudioTrackFromEl,
    playQueue,
    next: playNextInQueue,
    prev: playPrevInQueue,
    close: closeMiniPlayer,
    getLastPlayed: getLastPlayedMeta,
    getQueueState: () => ({ queue: currentQueue.slice(), index: currentQueueIndex })
  });

  // Always mount/enhance #miniPlayerDock early so miniplayer-drag.js (defer) binds on every page
  if (document.body) {
    ensureMiniPlayerDom();
  } else {
    document.addEventListener("DOMContentLoaded", ensureMiniPlayerDom);
  }
})(window);
