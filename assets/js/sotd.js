document.addEventListener("DOMContentLoaded", async () => {
  const SUPABASE_URL = "https://gxgfuomkjrhixcjfvhvj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_tgeBo35B4k__uyfMyaxXnA_O5KUKlL7";
  const R2_PUBLIC_BASE = "https://assets.sosaspeaks.org";
  const R2_UPLOAD_ENDPOINT = localStorage.getItem("r2_upload_endpoint") || "https://upload.sosaspeaks.org/upload";
  const RESOLVE_TRACKS_ENDPOINT = "https://upload.sosaspeaks.org/resolve-tracks";
  const FALLBACK_PLACEHOLDER = "assets/images/spins/placeholder.png";
  const ICON_LOCKED = "assets/icons/aero/lock_closed.png";
  const ICON_UNLOCKED = "assets/icons/aero/lock_open.png";

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function isHostedAssetUrl(url) {
    const u = String(url || "").trim();
    return u.includes("assets.sosaspeaks.org");
  }

  function normalizeCoverUrl(url) {
    if (!url) return "";
    let raw = String(url).trim();
    const prefix = "https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/";
    if (raw.startsWith(prefix)) {
      const rest = raw.slice(prefix.length);
      if (
        rest.startsWith("covers/") ||
        rest.startsWith("artists/") ||
        rest.startsWith("article-images/")
      ) {
        raw = `${R2_PUBLIC_BASE}/${rest}`;
      }
    }
    if (raw.startsWith("../assets/")) raw = raw.replace(/^\.\.\//, "");
    return raw;
  }

  function getCoverThumbUrl(url) {
    if (window.SosaShared && typeof window.SosaShared.getCoverThumbUrl === "function") {
      return window.SosaShared.getCoverThumbUrl(url);
    }
    return url;
  }

  function r2CrossOriginAttr(url) {
    if (window.SosaShared && typeof window.SosaShared.r2CrossOriginAttr === "function") {
      return window.SosaShared.r2CrossOriginAttr(url);
    }
    const origin = window.location ? window.location.origin : "";
    const allowed = origin === "https://sosaspeaks.org" || origin === "https://sosaspeaks.github.io";
    return allowed && /^https:\/\/assets\.sosaspeaks\.org\//i.test(String(url || "").trim())
      ? ' crossorigin="anonymous"'
      : "";
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toIsoDate(year, monthIdx, day) {
    return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function getTodayIso() {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseIsoDate(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }

  function formatPrettyDate(iso) {
    const d = parseIsoDate(iso);
    if (!d) return iso || "";
    return `${DAY_NAMES[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  function formatShortDate(iso) {
    const d = parseIsoDate(iso);
    if (!d) return iso || "";
    return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
  }

  let sb = window.supabaseClient;
  if (!sb && typeof window.createSosaSupabaseClient === "function") {
    sb = window.createSosaSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else if (!sb && window.supabase) {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    window.supabaseClient = sb;
  }

  // DOM References
  const header = document.getElementById("siteHeader");
  const adminTriggerBtn = document.getElementById("adminTriggerBtn");
  const adminLockIcon = document.getElementById("adminLockIcon");
  const themeToggleBtn = document.querySelector(".theme-toggle");
  const sotdPrevPeriodBtn = document.getElementById("sotdPrevPeriodBtn");
  const sotdNextPeriodBtn = document.getElementById("sotdNextPeriodBtn");
  const sotdPeriodTitle = document.getElementById("sotdPeriodTitle");
  const sotdJumpTodayBtn = document.getElementById("sotdJumpTodayBtn");
  const sotdWeekViewBtn = document.getElementById("sotdWeekViewBtn");
  const sotdMonthViewBtn = document.getElementById("sotdMonthViewBtn");
  const sotdYearViewBtn = document.getElementById("sotdYearViewBtn");
  const sotdPlayMonthBtn = document.getElementById("sotdPlayMonthBtn");
  const sotdPlayMonthLabel = document.getElementById("sotdPlayMonthLabel");
  const openSotdLogModalBtn = document.getElementById("openSotdLogModalBtn");
  const sotdSetupNotice = document.getElementById("sotdSetupNotice");
  const sotdHeroStrip = document.getElementById("sotdHeroStrip");
  const sotdWeekView = document.getElementById("sotdWeekView");
  const sotdMonthView = document.getElementById("sotdMonthView");
  const sotdWallGrid = document.getElementById("sotdWallGrid");
  const sotdYearView = document.getElementById("sotdYearView");
  const sotdStatusLeft = document.getElementById("sotdStatusLeft");
  const sotdStatusRight = document.getElementById("sotdStatusRight");

  // Log Modal DOM
  const sotdLogModal = document.getElementById("sotdLogModal");
  const closeSotdLogModalBtn = document.getElementById("closeSotdLogModalBtn");
  const sotdLogModalTitleText = document.getElementById("sotdLogModalTitleText");
  const sotdLogForm = document.getElementById("sotdLogForm");
  const sotdOriginalDate = document.getElementById("sotdOriginalDate");
  const sotdSpinId = document.getElementById("sotdSpinId");
  const sotdQuickPickInput = document.getElementById("sotdQuickPickInput");
  const sotdQuickPickDropdown = document.getElementById("sotdQuickPickDropdown");
  const sotdPreviewImg = document.getElementById("sotdPreviewImg");
  const sotdDateInput = document.getElementById("sotdDateInput");
  const sotdYearInput = document.getElementById("sotdYearInput");
  const sotdTitleInput = document.getElementById("sotdTitleInput");
  const sotdArtistInput = document.getElementById("sotdArtistInput");
  const sotdAlbumInput = document.getElementById("sotdAlbumInput");
  const sotdCoverUrlInput = document.getElementById("sotdCoverUrlInput");
  const sotdAudioUrlInput = document.getElementById("sotdAudioUrlInput");
  const sotdNoteInput = document.getElementById("sotdNoteInput");
  const sotdDeleteEntryBtn = document.getElementById("sotdDeleteEntryBtn");
  const sotdSaveBtn = document.getElementById("sotdSaveBtn");

  // Auth Modal DOM
  const adminAuthModal = document.getElementById("adminAuthModal");
  const adminAuthForm = document.getElementById("adminAuthForm");
  const authEmailInput = document.getElementById("authEmailInput");
  const authPasswordInput = document.getElementById("authPasswordInput");
  const authErrorMessage = document.getElementById("authErrorMessage");
  const closeAdminAuthModalBtn = document.getElementById("closeAdminAuthModalBtn");
  const cancelAuthBtn = document.getElementById("cancelAuthBtn");
  const submitAuthBtn = document.getElementById("submitAuthBtn");
  const togglePassVisibilityBtn = document.getElementById("togglePassVisibilityBtn");
  const togglePassEyeIcon = document.getElementById("togglePassEyeIcon");

  // Queue Strip DOM
  const sotdQueueStrip = document.getElementById("sotdQueueStrip");
  const sotdQueuePrevBtn = document.getElementById("sotdQueuePrevBtn");
  const sotdQueueNextBtn = document.getElementById("sotdQueueNextBtn");
  const sotdQueueReadout = document.getElementById("sotdQueueReadout");

  function getSundayOfWeek(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  }

  function addDays(d, delta) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta);
  }

  // State
  const todayIso = getTodayIso();
  const todayObj = new Date();
  let viewYear = todayObj.getFullYear();
  let viewMonth = todayObj.getMonth(); // 0..11
  let viewWeekStart = getSundayOfWeek(todayObj);
  let viewMode = "month"; // "week" | "month" | "year"
  let selectedDateIso = todayIso;
  let isAdmin = false;
  let isDataLoaded = false;
  let tableUnavailable = false;
  let entriesByDate = new Map();
  let allEntries = [];
  let spinTrackPool = [];
  let spinsList = [];

  // Play Month Queue State
  let activeQueue = [];
  let activeQueueIndex = -1;

  // Theme & Header Shadow
  if (header) {
    window.addEventListener("scroll", () => {
      header.classList.toggle("shadow", window.scrollY > 0);
    }, { passive: true });
  }

  if (themeToggleBtn) {
    const applyTheme = (enabled) => {
      document.body.classList.toggle("dark-mode", enabled);
      themeToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
      localStorage.setItem("darkMode", enabled ? "enabled" : null);
    };
    applyTheme(localStorage.getItem("darkMode") === "enabled");
    themeToggleBtn.addEventListener("click", () => {
      applyTheme(!document.body.classList.contains("dark-mode"));
    });
  }

  // Modal helpers
  function openAeroModal(backdrop) {
    if (!backdrop) return;
    if (backdrop._closeTimer) {
      clearTimeout(backdrop._closeTimer);
      backdrop._closeTimer = null;
    }
    backdrop.classList.remove("is-closing");
    backdrop.style.display = "flex";
  }

  function closeAeroModal(backdrop, onClosed) {
    if (!backdrop || backdrop.style.display === "none") {
      if (typeof onClosed === "function") onClosed();
      return;
    }
    if (backdrop._closeTimer) return;
    backdrop.classList.add("is-closing");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      backdrop._closeTimer = null;
      backdrop.classList.remove("is-closing");
      backdrop.style.display = "none";
      if (typeof onClosed === "function") onClosed();
    };
    if (reduced) finish();
    else backdrop._closeTimer = setTimeout(finish, 200);
  }

  // Admin Visibility & Auth
  function updateAdminVisibility() {
    document.body.classList.toggle("is-admin", isAdmin);
    if (adminLockIcon) {
      adminLockIcon.src = isAdmin ? ICON_UNLOCKED : ICON_LOCKED;
      adminLockIcon.alt = isAdmin ? "Unlocked" : "Locked";
    }
    document.querySelectorAll(".admin-only").forEach(el => {
      if (isAdmin) el.style.removeProperty("display");
      else el.style.setProperty("display", "none", "important");
    });
    if (!isAdmin && sotdLogModal) {
      sotdLogModal.style.setProperty("display", "none", "important");
    }
    if (isDataLoaded) renderAll();
  }

  const isFullAdminSession = (sess) =>
    typeof window.sosaIsFullAdminSession === "function"
      ? window.sosaIsFullAdminSession(sess)
      : !!sess;

  if (sb && sb.auth) {
    try {
      const { data: { session } } = await sb.auth.getSession();
      isAdmin = isFullAdminSession(session);
      updateAdminVisibility();
    } catch (e) {
      console.warn("SOTD auth check:", e);
    }

    sb.auth.onAuthStateChange((_event, newSession) => {
      const nextAdmin = isFullAdminSession(newSession);
      if (nextAdmin === isAdmin) return;
      isAdmin = nextAdmin;
      updateAdminVisibility();
    });
  }

  function openAuthDialog() {
    if (!adminAuthModal) return;
    if (authErrorMessage) authErrorMessage.style.display = "none";
    openAeroModal(adminAuthModal);
    setTimeout(() => { if (authEmailInput) authEmailInput.focus(); }, 40);
  }

  function closeAuthDialog() {
    closeAeroModal(adminAuthModal, () => {
      if (authErrorMessage) authErrorMessage.style.display = "none";
    });
  }

  if (adminTriggerBtn) {
    adminTriggerBtn.addEventListener("click", async () => {
      if (isAdmin) {
        if (confirm("Log out of Admin mode?")) await sb.auth.signOut();
      } else {
        openAuthDialog();
      }
    });
  }

  window.addEventListener("keydown", async (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      if (isAdmin) {
        if (confirm("Log out of Admin mode?")) await sb.auth.signOut();
      } else {
        openAuthDialog();
      }
    } else if (e.key === "Escape") {
      if (adminAuthModal && adminAuthModal.style.display === "flex") closeAuthDialog();
      if (sotdLogModal && sotdLogModal.style.display === "flex") closeAeroModal(sotdLogModal);
      if (sotdExportStudioModal && sotdExportStudioModal.style.display === "flex") closeSotdExportStudio();
    }
  });

  if (closeAdminAuthModalBtn) closeAdminAuthModalBtn.addEventListener("click", closeAuthDialog);
  if (cancelAuthBtn) cancelAuthBtn.addEventListener("click", closeAuthDialog);
  if (adminAuthModal) {
    adminAuthModal.addEventListener("click", (e) => {
      if (e.target === adminAuthModal) closeAuthDialog();
    });
  }

  if (togglePassVisibilityBtn && authPasswordInput) {
    togglePassVisibilityBtn.addEventListener("click", () => {
      const hidden = authPasswordInput.type === "password";
      authPasswordInput.type = hidden ? "text" : "password";
      if (togglePassEyeIcon) togglePassEyeIcon.className = hidden ? "bx bx-show" : "bx bx-hide";
      authPasswordInput.focus();
    });
  }

  if (adminAuthForm) {
    adminAuthForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (authEmailInput?.value || "").trim();
      const password = authPasswordInput?.value || "";
      if (!email || !password) return;
      if (submitAuthBtn) submitAuthBtn.disabled = true;
      try {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          if (authErrorMessage) {
            const sp = authErrorMessage.querySelector(".auth-error-text");
            if (sp) sp.textContent = error.message;
            authErrorMessage.style.display = "flex";
          }
        } else {
          adminAuthForm.reset();
          closeAuthDialog();
        }
      } catch (err) {
        if (authErrorMessage) {
          const sp = authErrorMessage.querySelector(".auth-error-text");
          if (sp) sp.textContent = err.message || "Authentication failed.";
          authErrorMessage.style.display = "flex";
        }
      } finally {
        if (submitAuthBtn) submitAuthBtn.disabled = false;
      }
    });
  }

  // ============================================================
  // WMP MINI-PLAYER ENGINE (Full parity with sosaspins.js)
  // ============================================================
  let wmpMediaEl = null;
  let wmpIsSeeking = false;

  function getDominantColorFromImg(imgUrl) {
    return new Promise((resolve) => {
      if (!imgUrl || imgUrl.includes("placeholder.png")) {
        return resolve("10b981");
      }
      let settled = false;
      const done = (hex) => {
        if (settled) return;
        settled = true;
        resolve(hex);
      };
      const timer = setTimeout(() => done("10b981"), 900);
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, 1, 1);
          const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
          const hex = ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
          done(hex);
        } catch (_) {
          done("10b981");
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        done("10b981");
      };
      img.src = imgUrl;
    });
  }

  function parseYouTubeStartSeconds(rawUrl) {
    try {
      const parsed = new URL(rawUrl, window.location.href);
      const t = parsed.searchParams.get("t") || parsed.searchParams.get("start") || "";
      if (!t) return 0;
      if (/^\d+$/.test(t)) return parseInt(t, 10);
      let secs = 0;
      const h = t.match(/(\d+)h/i);
      const m = t.match(/(\d+)m/i);
      const s = t.match(/(\d+)s/i);
      if (h) secs += parseInt(h[1], 10) * 3600;
      if (m) secs += parseInt(m[1], 10) * 60;
      if (s) secs += parseInt(s[1], 10);
      return secs;
    } catch (_) {
      return 0;
    }
  }

  function syncTitlebarYoutubeLink(ytUrl) {
    const titlebar = document.querySelector("#miniPlayerDock .aero-player-titlebar");
    if (!titlebar) return;
    let actions = titlebar.querySelector(".aero-titlebar-actions");
    const closeBtn = titlebar.querySelector(".aero-player-close");
    if (!actions && closeBtn) {
      actions = document.createElement("div");
      actions.className = "aero-titlebar-actions";
      titlebar.insertBefore(actions, closeBtn);
      actions.appendChild(closeBtn);
    }
    if (!actions) return;
    let extBtn = document.getElementById("wmpYtExternalBtn");
    if (ytUrl) {
      if (!extBtn) {
        extBtn = document.createElement("a");
        extBtn.id = "wmpYtExternalBtn";
        extBtn.className = "aero-yt-ext-btn";
        extBtn.target = "_blank";
        extBtn.rel = "noopener noreferrer";
        extBtn.title = "Open on YouTube";
        extBtn.setAttribute("aria-label", "Open on YouTube");
        extBtn.innerHTML = "<i class='bx bxl-youtube'></i>";
        actions.insertBefore(extBtn, actions.firstChild);
      }
      extBtn.href = ytUrl;
      extBtn.style.display = "inline-flex";
    } else if (extBtn) {
      extBtn.style.display = "none";
      extBtn.removeAttribute("href");
    }
  }

  function formatWmpTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function wmpUpdatePlayPauseUI(isPlaying) {
    const playIcon = document.getElementById("wmpOrbPlayIcon");
    const pauseIcon = document.getElementById("wmpOrbPauseIcon");
    const orbBtn = document.getElementById("wmpPlayPauseBtn");
    const eq = document.getElementById("wmpEqualizer");
    const vidHud = document.getElementById("wmpVideoHud");
    if (playIcon) playIcon.style.display = isPlaying ? "none" : "block";
    if (pauseIcon) pauseIcon.style.display = isPlaying ? "block" : "none";
    if (vidHud) {
      vidHud.innerHTML = isPlaying ? "<i class='bx bx-pause'></i>" : "<i class='bx bx-play'></i>";
    }
    if (orbBtn) orbBtn.classList.toggle("is-playing", isPlaying);
    if (eq) {
      eq.classList.toggle("is-paused", !isPlaying);
      eq.querySelectorAll("span").forEach(s => {
        s.style.animationPlayState = isPlaying ? "running" : "paused";
      });
    }
  }

  function initWmpScrubber(media) {
    wmpMediaEl = media;
    const curEl = document.getElementById("wmpCurrentTime");
    const durEl = document.getElementById("wmpDuration");
    const fillEl = document.getElementById("wmpProgressFill");
    const trackEl = document.getElementById("wmpScrubberTrack");

    if (fillEl) fillEl.style.width = "0%";
    if (curEl) curEl.textContent = "0:00";
    if (durEl) durEl.textContent = "0:00";

    const seekAtEvent = (e) => {
      if (!trackEl || !wmpMediaEl || !wmpMediaEl.duration) return;
      const rect = trackEl.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      wmpMediaEl.currentTime = pct * wmpMediaEl.duration;
      if (fillEl) fillEl.style.width = `${pct * 100}%`;
      if (curEl) curEl.textContent = formatWmpTime(wmpMediaEl.currentTime);
    };

    media.addEventListener("loadedmetadata", () => {
      if (durEl) durEl.textContent = formatWmpTime(media.duration);
    });
    media.addEventListener("durationchange", () => {
      if (durEl) durEl.textContent = formatWmpTime(media.duration);
    });
    media.addEventListener("timeupdate", () => {
      if (wmpIsSeeking) return;
      if (curEl) curEl.textContent = formatWmpTime(media.currentTime);
      if (fillEl && media.duration > 0) {
        fillEl.style.width = `${Math.min(100, (media.currentTime / media.duration) * 100)}%`;
      }
    });
    media.addEventListener("play", () => wmpUpdatePlayPauseUI(true));
    media.addEventListener("pause", () => wmpUpdatePlayPauseUI(false));
    media.addEventListener("ended", () => {
      wmpUpdatePlayPauseUI(false);
      if (!media.loop && activeQueue.length > 0 && activeQueueIndex + 1 < activeQueue.length) {
        playQueueIndex(activeQueueIndex + 1);
      }
    });

    if (trackEl && !trackEl.dataset.bound) {
      trackEl.dataset.bound = "1";
      trackEl.addEventListener("mousedown", (e) => {
        wmpIsSeeking = true;
        seekAtEvent(e);
        const onMove = (ev) => { if (wmpIsSeeking) seekAtEvent(ev); };
        const onUp = () => {
          wmpIsSeeking = false;
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
      trackEl.addEventListener("keydown", (e) => {
        if (!wmpMediaEl || !wmpMediaEl.duration) return;
        if (e.key === "ArrowLeft") wmpMediaEl.currentTime = Math.max(0, wmpMediaEl.currentTime - 5);
        else if (e.key === "ArrowRight") wmpMediaEl.currentTime = Math.min(wmpMediaEl.duration, wmpMediaEl.currentTime + 5);
      });
    }
  }

  if (!window.SosaMiniPlayer) {
  window.wmpTogglePlayPause = function() {
    if (!wmpMediaEl) return;
    if (wmpMediaEl.paused) wmpMediaEl.play().catch(() => {});
    else wmpMediaEl.pause();
  };

  window.wmpStop = function() {
    if (!wmpMediaEl) return;
    wmpMediaEl.pause();
    wmpMediaEl.currentTime = 0;
    const fillEl = document.getElementById("wmpProgressFill");
    const curEl = document.getElementById("wmpCurrentTime");
    if (fillEl) fillEl.style.width = "0%";
    if (curEl) curEl.textContent = "0:00";
    wmpUpdatePlayPauseUI(false);
  };

  window.wmpSkip = function(delta) {
    if (!wmpMediaEl) return;
    wmpMediaEl.currentTime = Math.max(0, Math.min(wmpMediaEl.duration || 0, wmpMediaEl.currentTime + delta));
  };

  window.wmpToggleLoop = function() {
    if (!wmpMediaEl) return;
    wmpMediaEl.loop = !wmpMediaEl.loop;
    const btn = document.getElementById("wmpLoopBtn");
    if (btn) btn.classList.toggle("is-active", wmpMediaEl.loop);
  };

  window.wmpToggleMute = function() {
    if (!wmpMediaEl) return;
    wmpMediaEl.muted = !wmpMediaEl.muted;
    const icon = document.getElementById("wmpVolIcon");
    if (icon) icon.className = (wmpMediaEl.muted || wmpMediaEl.volume === 0) ? "bx bx-volume-mute" : "bx bx-volume-full";
  };

  window.wmpSetVolume = function(val) {
    if (!wmpMediaEl) return;
    wmpMediaEl.volume = parseFloat(val);
    wmpMediaEl.muted = wmpMediaEl.volume === 0;
    const icon = document.getElementById("wmpVolIcon");
    if (icon) {
      if (wmpMediaEl.volume === 0) icon.className = "bx bx-volume-mute";
      else if (wmpMediaEl.volume < 0.5) icon.className = "bx bx-volume-low";
      else icon.className = "bx bx-volume-full";
    }
  };

  window.wmpToggleFullscreen = function() {
    if (!wmpMediaEl) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (wmpMediaEl.requestFullscreen) wmpMediaEl.requestFullscreen().catch(() => {});
    else if (wmpMediaEl.webkitEnterFullscreen) wmpMediaEl.webkitEnterFullscreen();
  };
  } // end legacy WMP controls guard

  function updateQueueStripUI() {
    if (!sotdQueueStrip) return;
    if (window.SosaMiniPlayer) {
      sotdQueueStrip.style.display = "none";
      return;
    }
    if (activeQueue.length <= 1 || activeQueueIndex < 0) {
      sotdQueueStrip.style.display = "none";
      return;
    }
    const cur = activeQueue[activeQueueIndex];
    sotdQueueStrip.style.display = "flex";
    if (sotdQueueReadout) {
      sotdQueueReadout.textContent = `${activeQueueIndex + 1} / ${activeQueue.length} • ${formatShortDate(cur.entry_date)}`;
    }
    if (sotdQueuePrevBtn) sotdQueuePrevBtn.disabled = activeQueueIndex <= 0;
    if (sotdQueueNextBtn) sotdQueueNextBtn.disabled = activeQueueIndex >= activeQueue.length - 1;
  }

  function playEntry(entry, { fromQueue = false } = {}) {
    if (!entry || !entry.audio_url) return;
    if (!fromQueue) {
      activeQueue = [];
      activeQueueIndex = -1;
      updateQueueStripUI();
    }
    selectedDateIso = entry.entry_date;
    renderHeroStrip();
    syncSelectedWallHighlight();
    window.playAudioTrack(
      entry.audio_url,
      entry.title,
      entry.artist,
      entry.album || formatShortDate(entry.entry_date),
      normalizeCoverUrl(entry.cover_url) || FALLBACK_PLACEHOLDER
    );
  }

  function playQueueIndex(idx) {
    if (idx < 0 || idx >= activeQueue.length) return;
    activeQueueIndex = idx;
    updateQueueStripUI();
    playEntry(activeQueue[idx], { fromQueue: true });
  }

  if (sotdQueuePrevBtn) sotdQueuePrevBtn.addEventListener("click", () => playQueueIndex(activeQueueIndex - 1));
  if (sotdQueueNextBtn) sotdQueueNextBtn.addEventListener("click", () => playQueueIndex(activeQueueIndex + 1));

  // Keep SOTD hero strip & calendar selection synced when SosaMiniPlayer advances a queued day
  window.addEventListener("sosa:miniplayer-track", (ev) => {
    const iso = ev?.detail?.item?._sotdDate;
    if (iso && entriesByDate.has(iso)) {
      selectedDateIso = iso;
      renderHeroStrip();
      syncSelectedWallHighlight();
    }
  });

  if (!window.SosaMiniPlayer) {
  window.playAudioTrack = async function(url, track = "Track", artist = "", album = "", coverUrl = "") {
    const dock = document.getElementById("miniPlayerDock");
    const trackEl = document.getElementById("miniPlayerTrack");
    const artistEl = document.getElementById("miniPlayerArtist");
    const albumEl = document.getElementById("miniPlayerAlbum");
    const sepEl = document.querySelector(".aero-meta-sep");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    const bgEl = document.getElementById("miniPlayerBg");
    const controlsBar = document.getElementById("wmpControlsBar");
    const fsBtn = document.getElementById("wmpFullscreenBtn");
    const statusEl = document.getElementById("wmpStatusText");
    if (!dock || !wrap || !url) return;

    syncTitlebarYoutubeLink("");
    dock.classList.remove("is-video", "is-youtube", "is-embed-video");

    const cleanTrack = String(track || "Track").replace(/^["“]|["”]$/g, "");
    const cleanArtist = String(artist || "Unknown Artist").trim();
    if (trackEl) trackEl.textContent = cleanTrack;
    if (artistEl) {
      artistEl.innerHTML = `<a href="/sosaspins?artist=${encodeURIComponent(cleanArtist)}" title="Filter SosaSpins by ${escapeHtml(cleanArtist)}">${escapeHtml(cleanArtist)}</a>`;
    }
    if (albumEl) albumEl.textContent = album || "";
    if (sepEl) sepEl.style.display = album ? "inline" : "none";

    if (bgEl) {
      bgEl.style.backgroundImage = coverUrl ? `url('${coverUrl}')` : "none";
      bgEl.style.opacity = coverUrl ? "" : "0";
    }

    wrap.innerHTML = "";
    wmpMediaEl = null;

    if (url.match(/\.(mp4|webm)(\?.*)?$/i)) {
      dock.classList.add("is-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) {
        const artistPart = cleanArtist
          ? `<span class="wmp-tb-sep">•</span><span class="wmp-tb-artist"><a href="/sosaspins?artist=${encodeURIComponent(cleanArtist)}" title="Filter SosaSpins by ${escapeHtml(cleanArtist)}">${escapeHtml(cleanArtist)}</a></span>`
          : "";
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
                  <img src="assets/icons/aero/play.png" alt="Play" id="wmpVidPlayIcon">
                  <img src="assets/icons/aero/pause.png" alt="Pause" id="wmpVidPauseIcon" style="display: none;">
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
        wmpMediaEl = video;
        video.controls = false;
        video.disablePictureInPicture = true;

        const curEl = document.getElementById("wmpVidCur");
        const durEl = document.getElementById("wmpVidDur");
        const trackEl = document.getElementById("wmpVidTrack");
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
          if (!video.paused) {
            hudTimer = setTimeout(() => stage.classList.remove("is-hud-active"), 2200);
          }
        };

        const syncPlayUI = () => {
          const playing = !video.paused && !video.ended;
          stage.classList.toggle("is-playing", playing);
          stage.classList.toggle("is-paused", !playing);
          if (playIcon) playIcon.style.display = playing ? "none" : "block";
          if (pauseIcon) pauseIcon.style.display = playing ? "block" : "none";
          wmpUpdatePlayPauseUI(playing);
          if (playing) bumpHud();
          else {
            clearTimeout(hudTimer);
            stage.classList.add("is-hud-active");
          }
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

        const seekAtClientX = (clientX) => {
          if (!trackEl || !video.duration) return;
          const rect = trackEl.getBoundingClientRect();
          if (!rect.width) return;
          const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          video.currentTime = pct * video.duration;
          if (fillEl) fillEl.style.width = `${pct * 100}%`;
          if (whisperEl) whisperEl.style.width = `${pct * 100}%`;
          if (curEl) curEl.textContent = formatWmpTime(video.currentTime);
        };

        if (trackEl) {
          trackEl.addEventListener("mousedown", (e) => {
            isVidSeeking = true;
            seekAtClientX(e.clientX);
            const onMove = (ev) => { if (isVidSeeking) seekAtClientX(ev.clientX); };
            const onUp = () => {
              isVidSeeking = false;
              window.removeEventListener("mousemove", onMove);
              window.removeEventListener("mouseup", onUp);
            };
            window.addEventListener("mousemove", onMove);
            window.addEventListener("mouseup", onUp);
          });
          trackEl.addEventListener("touchstart", (e) => { if (e.touches.length) { isVidSeeking = true; seekAtClientX(e.touches[0].clientX); } }, { passive: true });
          trackEl.addEventListener("touchmove", (e) => { if (isVidSeeking && e.touches.length) seekAtClientX(e.touches[0].clientX); }, { passive: true });
          trackEl.addEventListener("touchend", () => { isVidSeeking = false; });
          trackEl.addEventListener("keydown", (e) => {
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
          if (!video.loop && activeQueue.length > 0 && activeQueueIndex + 1 < activeQueue.length) {
            playQueueIndex(activeQueueIndex + 1);
          }
        });

        video.play().catch(() => {});
      }
    } else if (url.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i)) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "flex";
      if (statusEl) statusEl.textContent = "WINDOWS MEDIA PLAYER";
      const safeCover = coverUrl || FALLBACK_PLACEHOLDER;
      wrap.innerHTML = `
        <div class="wmp-audio-stage">
          <div class="wmp-audio-art-wrap">
            <img src="${escapeHtml(safeCover)}" alt="Cover" class="wmp-audio-art">
            <div class="wmp-audio-art-reflection" style="background-image: url('${escapeHtml(safeCover)}');"></div>
          </div>
          <audio id="wmpActiveMedia" src="${escapeHtml(url)}" preload="metadata"></audio>
        </div>
      `;
      const audio = document.getElementById("wmpActiveMedia");
      if (audio) {
        initWmpScrubber(audio);
        audio.play().catch(() => {});
      }
    } else if (url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)) {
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
    } else if (url.includes("soundcloud.com")) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "SOUNDCLOUD PLAYER";
      dock.style.display = "block";
      const dynamicHex = await getDominantColorFromImg(coverUrl);
      const encoded = encodeURIComponent(url);
      wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px; display: block;" src="https://w.soundcloud.com/player/?url=${encoded}&color=%23${dynamicHex}&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false"></iframe>`;
      wmpUpdatePlayPauseUI(true);
      return;
    } else if (url.includes("bandcamp.com/EmbeddedPlayer") || url.includes("bandcamp.com")) {
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "BANDCAMP PLAYER";
      if (url.includes("EmbeddedPlayer")) {
        dock.style.display = "block";
        const dynamicHex = await getDominantColorFromImg(coverUrl);
        let playerSrc = url.replace(/\/+$/, "");
        if (!playerSrc.includes("transparent=")) playerSrc += "/transparent=true";
        if (playerSrc.includes("linkcol=")) {
          playerSrc = playerSrc.replace(/linkcol=[^/&]+/, `linkcol=${dynamicHex}`);
        } else {
          playerSrc += `/linkcol=${dynamicHex}`;
        }
        playerSrc += "/";
        wrap.innerHTML = `<iframe style="border: 0; width: 100%; height: 120px;" src="${escapeHtml(playerSrc)}" seamless></iframe>`;
        wmpUpdatePlayPauseUI(true);
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    } else if (url.includes("vimeo.com")) {
      dock.classList.add("is-youtube", "is-embed-video");
      if (fsBtn) fsBtn.style.display = "none";
      if (controlsBar) controlsBar.style.display = "none";
      if (statusEl) statusEl.textContent = "VIMEO PLAYER";
      const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/);
      if (vimeoMatch && vimeoMatch[3]) {
        dock.style.display = "block";
        const dynamicHex = await getDominantColorFromImg(coverUrl);
        wrap.innerHTML = `<iframe src="https://player.vimeo.com/video/${vimeoMatch[3]}?autoplay=1&color=${dynamicHex}&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        wmpUpdatePlayPauseUI(true);
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    dock.style.display = "block";
  };

  window.closeMiniPlayer = function() {
    syncTitlebarYoutubeLink("");
    const dock = document.getElementById("miniPlayerDock");
    const wrap = document.getElementById("miniPlayerFrameWrap");
    if (wmpMediaEl) {
      try {
        wmpMediaEl.pause();
        wmpMediaEl.src = "";
      } catch (_) {}
      wmpMediaEl = null;
    }
    activeQueue = [];
    activeQueueIndex = -1;
    updateQueueStripUI();
    if (dock) {
      dock.style.display = "none";
      dock.classList.remove("is-video", "is-youtube", "is-embed-video");
    }
    if (wrap) wrap.innerHTML = "";
    wmpUpdatePlayPauseUI(false);
  };
  } // end legacy playAudioTrack / closeMiniPlayer guard

  // ============================================================
  // DATA LOADING & QUICK-PICK TRACK POOL
  // ============================================================
  function buildSpinTrackPool(spins) {
    const pool = [];
    const seen = new Set();

    const pushTrack = (item) => {
      const key = `${item.artist.toLowerCase()}::${item.title.toLowerCase()}`;
      if (!item.title || !item.artist || seen.has(key)) return;
      seen.add(key);
      pool.push(item);
    };

    (spins || []).forEach(s => {
      const artist = String(s.artist || "").trim();
      const album = String(s.title || "").trim();
      const cover = normalizeCoverUrl(s.cover_url);
      const year = s.year || null;
      const isSingle = String(s.type || "").trim().toLowerCase() === "single";

      if (Array.isArray(s.track_ratings)) {
        s.track_ratings.forEach(tr => {
          if (!tr || !tr.title) return;
          pushTrack({
            title: String(tr.title).trim(),
            artist,
            album,
            year,
            cover_url: cover,
            audio_url: tr.url ? String(tr.url).trim() : "",
            spin_id: s.id
          });
        });
      }

      const rawFavs = Array.isArray(s.fav_tracks)
        ? s.fav_tracks
        : (typeof s.fav_tracks === "string" && s.fav_tracks.trim() ? s.fav_tracks.split(/\s*;\s*/) : []);
      rawFavs.forEach(raw => {
        const parts = String(raw || "").split("|");
        const tTitle = (parts[0] || "").trim().replace(/^["“]|["”]$/g, "");
        const tUrl = parts[1] ? parts[1].trim() : (isSingle && String(raw).startsWith("http") ? String(raw).trim() : "");
        if (tTitle && !tTitle.startsWith("http")) {
          pushTrack({
            title: tTitle,
            artist,
            album: isSingle ? "" : album,
            year,
            cover_url: cover,
            audio_url: tUrl,
            spin_id: s.id
          });
        }
      });

      if (isSingle && album) {
        const singleUrl = rawFavs.length && String(rawFavs[0]).includes("|")
          ? String(rawFavs[0]).split("|")[1].trim()
          : (rawFavs.length && String(rawFavs[0]).startsWith("http") ? String(rawFavs[0]).trim() : "");
        pushTrack({
          title: album,
          artist,
          album: "",
          year,
          cover_url: cover,
          audio_url: singleUrl,
          spin_id: s.id
        });
      }
    });

    spinTrackPool = pool;
  }

  function findMatchingSpinId(entry) {
    if (entry.spin_id) return entry.spin_id;
    const a = String(entry.artist || "").trim().toLowerCase();
    const alb = String(entry.album || "").trim().toLowerCase();
    if (!a || !alb) return null;
    const match = spinsList.find(s =>
      String(s.artist || "").trim().toLowerCase() === a &&
      String(s.title || "").trim().toLowerCase() === alb
    );
    return match ? match.id : null;
  }

  let spinsLoaded = false;
  let spinsLoadPromise = null;

  async function ensureAdminSpinsLoaded(force = false) {
    if (!isAdmin) return spinsList;
    if (spinsLoaded && !force) return spinsList;
    if (spinsLoadPromise && !force) return spinsLoadPromise;
    spinsLoadPromise = (async () => {
      try {
        const cacheApi = window.SosaDataCache;
        let data = null;
        if (cacheApi && !force) {
          // Reuse full spins cache from /sosaspins if available; never overwrite shared "spins" with SOTD's 8-col subset
          data = await cacheApi.getTable("spins", { minTier: "full" });
        }
        if (!Array.isArray(data)) {
          const res = await sb
            .from("spins")
            .select("id, artist, title, year, type, cover_url, fav_tracks, track_ratings")
            .order("id", { ascending: false })
            .limit(500);
          if (!res.error && Array.isArray(res.data)) {
            data = res.data;
          }
        }
        if (Array.isArray(data)) {
          spinsList = data;
          buildSpinTrackPool(spinsList);
          spinsLoaded = true;
        }
      } catch (err) {
        console.warn("Could not lazy-load spins for SOTD quick-pick:", err);
      } finally {
        spinsLoadPromise = null;
      }
      return spinsList;
    })();
    return spinsLoadPromise;
  }

  function rebuildSotdEntryMaps() {
    allEntries.sort((a, b) => String(b.entry_date || "").localeCompare(String(a.entry_date || "")));
    entriesByDate = new Map(allEntries.map(r => [r.entry_date, r]));
  }

  async function loadData(forceRefresh = false) {
    try {
      const cacheApi = window.SosaDataCache;
      let sotdRes = null;
      if (cacheApi && !forceRefresh) {
        const cachedRows = await cacheApi.getTable("song_of_the_day", { minTier: "full" });
        if (cachedRows !== null) {
          sotdRes = { data: cachedRows, error: null };
        }
      }
      if (!sotdRes) {
        sotdRes = await sb
          .from("song_of_the_day")
          .select("*")
          .order("entry_date", { ascending: false });
        if (!sotdRes.error && Array.isArray(sotdRes.data) && cacheApi) {
          cacheApi.setTable("song_of_the_day", sotdRes.data, { tier: "full" });
        }
      }

      if (sotdRes.error) {
        const msg = String(sotdRes.error.message || "").toLowerCase();
        if (msg.includes("song_of_the_day") || msg.includes("relation") || msg.includes("does not exist") || sotdRes.error.code === "42P01" || sotdRes.error.code === "PGRST205") {
          tableUnavailable = true;
          allEntries = [];
          entriesByDate = new Map();
        } else {
          throw sotdRes.error;
        }
      } else {
        tableUnavailable = false;
        allEntries = (sotdRes.data || []).map(row => ({
          ...row,
          entry_date: String(row.entry_date || "").slice(0, 10),
          cover_url: normalizeCoverUrl(row.cover_url)
        }));
        entriesByDate = new Map(allEntries.map(r => [r.entry_date, r]));
      }

      // Check URL params (?date=YYYY-MM-DD, ?view=week|month|year, or ?log=today)
      const params = new URLSearchParams(window.location.search);
      const qDate = params.get("date");
      const qView = (params.get("view") || "").toLowerCase();
      const qLog = params.get("log");
      if (qView === "week" || qView === "month" || qView === "year") {
        viewMode = qView;
      }
      if (qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate)) {
        const parsed = parseIsoDate(qDate);
        if (parsed) {
          viewYear = parsed.getFullYear();
          viewMonth = parsed.getMonth();
          viewWeekStart = getSundayOfWeek(parsed);
          selectedDateIso = qDate;
        }
      } else if (!entriesByDate.has(selectedDateIso) && allEntries.length > 0) {
        selectedDateIso = allEntries[0].entry_date;
      }

      isDataLoaded = true;
      renderAll();

      if (qLog === "today" && isAdmin && !tableUnavailable) {
        openSotdLogModal(todayIso);
      }
    } catch (err) {
      console.error("Failed to load Song of the Day data:", err);
      if (sotdWallGrid) {
        sotdWallGrid.innerHTML = `<div class="grid-loader" style="color:#ef4444;grid-column:1/-1;">Failed to load Song of the Day calendar: ${escapeHtml(err.message)}</div>`;
      }
    }
  }

  // ============================================================
  // STREAK & STATS HELPERS
  // ============================================================
  function computeCurrentStreak() {
    if (!entriesByDate.size) return 0;
    let streak = 0;
    const cursor = new Date(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());
    // If today isn't logged yet, allow streak ending yesterday
    if (!entriesByDate.has(toIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (entriesByDate.has(toIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function getWeekDays(weekStart) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(weekStart, i);
      days.push({
        date: d,
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
        dowShort: SHORT_DAYS[d.getDay()],
        dowFull: DAY_NAMES[d.getDay()],
        monthShort: SHORT_MONTHS[d.getMonth()],
        dayNum: d.getDate()
      });
    }
    return days;
  }

  function getWeekEntries(weekStart) {
    const isoSet = new Set(getWeekDays(weekStart).map(d => d.iso));
    return allEntries
      .filter(e => isoSet.has(e.entry_date))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  }

  function formatWeekRange(weekStart) {
    const end = addDays(weekStart, 6);
    const sm = SHORT_MONTHS[weekStart.getMonth()];
    const em = SHORT_MONTHS[end.getMonth()];
    if (weekStart.getFullYear() !== end.getFullYear()) {
      return `${sm} ${weekStart.getDate()}, ${weekStart.getFullYear()} – ${em} ${end.getDate()}, ${end.getFullYear()}`;
    }
    if (weekStart.getMonth() !== end.getMonth()) {
      return `${sm} ${weekStart.getDate()} – ${em} ${end.getDate()}, ${end.getFullYear()}`;
    }
    return `${sm} ${weekStart.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }

  function isCurrentWeek(weekStart) {
    return getWeekDays(weekStart).some(d => d.iso === todayIso);
  }

  function getMonthEntries(year, monthIdx) {
    const prefix = `${year}-${String(monthIdx + 1).padStart(2, "0")}-`;
    return allEntries
      .filter(e => e.entry_date.startsWith(prefix))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  }

  function getYearEntries(year) {
    const prefix = `${year}-`;
    return allEntries
      .filter(e => e.entry_date.startsWith(prefix))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date));
  }

  // ============================================================
  // RENDERERS (Hero Strip, Week View, Month Cover Wall, Year 365)
  // ============================================================
  function syncSelectedWallHighlight() {
    if (sotdWallGrid) {
      sotdWallGrid.querySelectorAll(".sotd-wall-cell").forEach(cell => {
        const d = cell.getAttribute("data-date");
        cell.classList.toggle("is-selected", d === selectedDateIso && d !== todayIso);
      });
    }
    if (sotdWeekView) {
      sotdWeekView.querySelectorAll(".sotd-week-card").forEach(card => {
        const d = card.getAttribute("data-date");
        card.classList.toggle("is-selected", d === selectedDateIso && d !== todayIso);
      });
    }
  }

  function renderHeroStrip() {
    if (!sotdHeroStrip) return;
    const entry = entriesByDate.get(selectedDateIso) || (allEntries.length ? allEntries[0] : null);

    if (!entry) {
      if (isAdmin && !tableUnavailable) {
        sotdHeroStrip.style.display = "flex";
        sotdHeroStrip.innerHTML = `
          <div class="sotd-hero-left">
            <div class="sotd-hero-copy">
              <div class="sotd-hero-kicker-row">
                <span class="sotd-hero-kicker"><i class='bx bxs-music'></i> ${escapeHtml(formatPrettyDate(todayIso))}</span>
              </div>
              <div class="sotd-hero-song">No song logged yet!</div>
              <div class="sotd-hero-sub">Click “Log Today's Song” or any calendar square to kick off your Song of the Day archive.</div>
            </div>
          </div>
          <div class="sotd-hero-actions">
            <button type="button" class="aero-command-btn add-emerald-btn" data-hero-action="log-today"><i class='bx bx-plus'></i> Log Today's Song</button>
          </div>
        `;
      } else {
        sotdHeroStrip.style.display = "none";
        sotdHeroStrip.innerHTML = "";
      }
      return;
    }

    const isTodayEntry = entry.entry_date === todayIso;
    const coverSrc = normalizeCoverUrl(entry.cover_url) || FALLBACK_PLACEHOLDER;
    const hasAudio = !!(entry.audio_url && entry.audio_url.trim());
    const spinId = findMatchingSpinId(entry);
    const kickerPrefix = isTodayEntry ? "Today's Song" : "Selected Day";
    const backToTodayHtml = (!isTodayEntry && entriesByDate.has(todayIso))
      ? `<button type="button" class="sotd-back-today-btn" data-hero-action="back-today"><i class='bx bx-left-arrow-alt'></i> Back to Today</button>`
      : "";

    const albumSuffix = entry.album
      ? ` &bull; <i>${escapeHtml(entry.album)}</i>${entry.release_year ? ` (${escapeHtml(entry.release_year)})` : ""}`
      : (entry.release_year ? ` (${escapeHtml(entry.release_year)})` : "");

    const noteHtml = entry.note
      ? `<div class="sotd-hero-note">“${escapeHtml(entry.note)}”</div>`
      : "";

    const playBtnHtml = hasAudio
      ? `<button type="button" class="aero-command-btn sotd-play-month-btn" data-hero-action="play" data-date="${escapeHtml(entry.entry_date)}"><img src="assets/icons/aero/play.png" alt="" class="sotd-btn-play-icon"> Play Track</button>`
      : "";

    const spinLinkHtml = spinId
      ? `<a href="/sosaspins?highlight=${encodeURIComponent(spinId)}" class="aero-command-btn" title="Jump to album spin"><i class='bx bx-disc'></i> View Spin ↗</a>`
      : "";

    const exportDayBtnHtml = `<button type="button" class="aero-command-btn" data-hero-action="export-day" data-date="${escapeHtml(entry.entry_date)}" title="Export this day's song card"><i class='bx bx-export'></i> Export</button>`;

    const adminBtnsHtml = isAdmin
      ? `<button type="button" class="aero-command-btn sotd-hero-admin-btn" data-hero-action="edit" data-date="${escapeHtml(entry.entry_date)}" title="Edit this day's song"><i class='bx bx-edit-alt'></i> Edit</button>`
      : "";

    sotdHeroStrip.style.display = "flex";
    sotdHeroStrip.innerHTML = `
      <div class="sotd-hero-left">
        <button type="button" class="sotd-hero-cover-btn ${hasAudio ? "is-playable" : ""}" data-hero-action="${hasAudio ? "play" : "none"}" data-date="${escapeHtml(entry.entry_date)}" title="${hasAudio ? "Play Track" : escapeHtml(entry.title)}">
          <img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(entry.title)}" class="sotd-hero-cover"${r2CrossOriginAttr(coverSrc)} onerror="this.onerror=null;this.src='${FALLBACK_PLACEHOLDER}';">
          ${hasAudio ? `<span class="sotd-hero-play-veil"><img src="assets/icons/aero/play.png" alt=""></span>` : ""}
        </button>
        <div class="sotd-hero-copy">
          <div class="sotd-hero-kicker-row">
            <span class="sotd-hero-kicker"><i class='bx bxs-music'></i> ${kickerPrefix} &bull; ${escapeHtml(formatPrettyDate(entry.entry_date))}</span>
            ${backToTodayHtml}
          </div>
          <div class="sotd-hero-song">${escapeHtml(entry.title)}</div>
          <div class="sotd-hero-sub">
            <a href="/sosaspins?artist=${encodeURIComponent(entry.artist)}">${escapeHtml(entry.artist)}</a>${albumSuffix}
          </div>
          ${noteHtml}
        </div>
      </div>
      <div class="sotd-hero-actions">
        ${playBtnHtml}
        ${spinLinkHtml}
        ${exportDayBtnHtml}
        ${adminBtnsHtml}
      </div>
    `;
  }

  function renderWeekView() {
    if (!sotdWeekView) return;
    const days = getWeekDays(viewWeekStart);
    const cards = days.map(day => {
      const entry = entriesByDate.get(day.iso);
      const isToday = day.iso === todayIso;
      const isFuture = day.iso > todayIso;
      const isSelected = day.iso === selectedDateIso && !isToday;

      if (entry) {
        const coverSrc = normalizeCoverUrl(entry.cover_url) || FALLBACK_PLACEHOLDER;
        const hasAudio = !!(entry.audio_url && entry.audio_url.trim());
        const spinId = findMatchingSpinId(entry);
        const albumText = entry.album
          ? `${escapeHtml(entry.album)}${entry.release_year ? ` (${escapeHtml(entry.release_year)})` : ""}`
          : (entry.release_year ? `${escapeHtml(entry.release_year)}` : "");
        const noteHtml = entry.note
          ? `<div class="sotd-wk-note">“${escapeHtml(entry.note)}”</div>`
          : "";
        const playHtml = hasAudio
          ? `<button type="button" class="sotd-wk-play-btn" data-week-play="${day.iso}" title="Play ${escapeHtml(entry.title)}" aria-label="Play ${escapeHtml(entry.title)}"><img src="assets/icons/aero/play.png" alt="Play"></button>`
          : "";
        const spinHtml = spinId
          ? `<a href="/sosaspins?highlight=${encodeURIComponent(spinId)}" class="sotd-wk-icon-link" title="View Album Spin" aria-label="View Album Spin"><i class='bx bx-disc'></i></a>`
          : "";
        const editHtml = isAdmin
          ? `<button type="button" class="sotd-wk-icon-link" data-week-edit="${day.iso}" title="Edit Day" aria-label="Edit Day"><i class='bx bx-edit-alt'></i></button>`
          : "";

        return `
          <article class="sotd-week-card has-song ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" data-date="${day.iso}">
            <div class="sotd-wk-head">
              <span class="sotd-wk-dow">${day.dowShort}</span>
              ${isToday ? `<span class="sotd-wk-today-badge">Today</span>` : `<span class="sotd-wk-date-num">${day.monthShort} ${day.dayNum}</span>`}
            </div>
            <div class="sotd-wk-body">
              <div class="sotd-wk-cover-wrap">
                <img src="${escapeHtml(getCoverThumbUrl(coverSrc))}" data-full-src="${escapeHtml(coverSrc)}" alt="${escapeHtml(entry.title)}" class="sotd-wk-cover" loading="lazy"${r2CrossOriginAttr(coverSrc)} onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this, '${FALLBACK_PLACEHOLDER}') : (this.onerror=null,this.src='${FALLBACK_PLACEHOLDER}');">
              </div>
              <div class="sotd-wk-copy">
                <div class="sotd-wk-song" title="${escapeHtml(entry.title)}">${escapeHtml(entry.title)}</div>
                <div class="sotd-wk-artist"><a href="/sosaspins?artist=${encodeURIComponent(entry.artist)}">${escapeHtml(entry.artist)}</a></div>
                ${albumText ? `<div class="sotd-wk-album" title="${albumText}">${albumText}</div>` : ""}
                ${noteHtml}
              </div>
              ${(playHtml || spinHtml || editHtml) ? `
                <div class="sotd-wk-actions">
                  ${playHtml}
                  ${(spinHtml || editHtml) ? `<div class="sotd-wk-mini-links">${spinHtml}${editHtml}</div>` : ""}
                </div>
              ` : ""}
            </div>
          </article>
        `;
      }

      const loggable = !tableUnavailable;
      return `
        <article class="sotd-week-card is-empty ${isToday ? "is-today" : ""} ${isFuture ? "is-future" : ""} ${loggable ? "is-empty-loggable" : ""}" data-date="${day.iso}">
          <div class="sotd-wk-head">
            <span class="sotd-wk-dow">${day.dowShort}</span>
            ${isToday ? `<span class="sotd-wk-today-badge">Today</span>` : `<span class="sotd-wk-date-num">${day.monthShort} ${day.dayNum}</span>`}
          </div>
          <div class="sotd-wk-empty-body">
            <i class='bx bx-music'></i>
            <span>${isFuture ? "Upcoming" : "No song logged"}</span>
            <span class="sotd-wk-empty-add"><i class='bx bx-plus'></i> Log</span>
          </div>
        </article>
      `;
    });

    sotdWeekView.innerHTML = cards.join("");
  }

  function renderMonthWall() {
    if (!sotdWallGrid) return;
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDow; i++) {
      cells.push(`<div class="sotd-wall-spacer" aria-hidden="true"></div>`);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      const entry = entriesByDate.get(iso);
      const isToday = iso === todayIso;
      const isFuture = iso > todayIso;
      const isSelected = iso === selectedDateIso && !isToday;

      if (entry) {
        const coverSrc = normalizeCoverUrl(entry.cover_url) || FALLBACK_PLACEHOLDER;
        const hasAudio = !!(entry.audio_url && entry.audio_url.trim());
        cells.push(`
          <div class="sotd-wall-cell has-song ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}"
               data-date="${iso}"
               title="${escapeHtml(formatShortDate(iso))}: ${escapeHtml(entry.artist)} — ${escapeHtml(entry.title)}">
            <span class="sotd-day-num">${day}</span>
            ${isToday ? `<span class="sotd-today-pill">Today</span>` : ""}
            ${hasAudio ? `<button type="button" class="sotd-cell-play-btn" data-cell-play="${iso}" title="Play ${escapeHtml(entry.title)}"><img src="assets/icons/aero/play.png" alt="Play"></button>` : ""}
            <img src="${escapeHtml(getCoverThumbUrl(coverSrc))}" data-full-src="${escapeHtml(coverSrc)}" alt="${escapeHtml(entry.title)}" class="sotd-wall-art" loading="lazy"${r2CrossOriginAttr(coverSrc)} onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this, '${FALLBACK_PLACEHOLDER}') : (this.onerror=null,this.src='${FALLBACK_PLACEHOLDER}');">
            <div class="sotd-wall-caption">
              <div class="sotd-wall-song">${escapeHtml(entry.title)}</div>
              <div class="sotd-wall-artist">${escapeHtml(entry.artist)}</div>
            </div>
          </div>
        `);
      } else {
        const loggable = !tableUnavailable;
        cells.push(`
          <div class="sotd-wall-cell ${isToday ? "is-today" : ""} ${isFuture ? "is-future" : ""} ${loggable ? "is-empty-loggable" : ""}"
               data-date="${iso}"
               title="${escapeHtml(formatShortDate(iso))}">
            <span class="sotd-day-num">${day}</span>
            ${isToday ? `<span class="sotd-today-pill">Today</span>` : ""}
            <span class="sotd-empty-add-hint">+ Add</span>
          </div>
        `);
      }
    }

    sotdWallGrid.innerHTML = cells.join("");
  }

  function renderYearOverview() {
    if (!sotdYearView) return;
    const cards = [];
    for (let m = 0; m < 12; m++) {
      const firstDow = new Date(viewYear, m, 1).getDay();
      const daysInMonth = new Date(viewYear, m + 1, 0).getDate();
      const monthEntries = getMonthEntries(viewYear, m);

      const dots = [];
      for (let i = 0; i < firstDow; i++) {
        dots.push(`<span class="sotd-year-dot is-spacer" aria-hidden="true"></span>`);
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = toIsoDate(viewYear, m, day);
        const entry = entriesByDate.get(iso);
        const isToday = iso === todayIso;
        if (entry) {
          const coverSrc = normalizeCoverUrl(entry.cover_url) || FALLBACK_PLACEHOLDER;
          dots.push(`
            <button type="button" class="sotd-year-dot has-song ${isToday ? "is-today" : ""}" data-year-date="${iso}" data-year-month="${m}" title="${escapeHtml(formatShortDate(iso))}: ${escapeHtml(entry.artist)} — ${escapeHtml(entry.title)}">
              <img src="${escapeHtml(getCoverThumbUrl(coverSrc))}" data-full-src="${escapeHtml(coverSrc)}" alt="" loading="lazy" onerror="window.sosaCoverFallback ? window.sosaCoverFallback(this, '${FALLBACK_PLACEHOLDER}') : (this.onerror=null,this.src='${FALLBACK_PLACEHOLDER}');">
            </button>
          `);
        } else {
          dots.push(`<span class="sotd-year-dot ${isToday ? "is-today" : ""}" title="${escapeHtml(formatShortDate(iso))}"></span>`);
        }
      }

      cards.push(`
        <div class="sotd-year-month-card">
          <div class="sotd-year-month-head" data-jump-month="${m}">
            <span class="sotd-year-month-name">${MONTH_NAMES[m]}</span>
            <span class="sotd-year-month-count">${monthEntries.length} / ${daysInMonth}</span>
          </div>
          <div class="sotd-year-mini-grid">${dots.join("")}</div>
        </div>
      `);
    }
    sotdYearView.innerHTML = cards.join("");
  }

  function renderAll() {
    if (sotdSetupNotice) {
      if (tableUnavailable) {
        sotdSetupNotice.style.display = "block";
        sotdSetupNotice.innerHTML = `<i class='bx bx-info-circle'></i> <strong>One-time setup needed:</strong> Run <code>sql/016_song_of_the_day.sql</code> in your Supabase SQL Editor to provision the <code>song_of_the_day</code> table, then refresh this page.`;
      } else {
        sotdSetupNotice.style.display = "none";
      }
    }

    if (sotdPeriodTitle) {
      if (viewMode === "week") {
        sotdPeriodTitle.textContent = formatWeekRange(viewWeekStart);
      } else if (viewMode === "month") {
        sotdPeriodTitle.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
      } else {
        sotdPeriodTitle.textContent = `${viewYear}`;
      }
    }

    const isCurrentPeriod = viewMode === "week"
      ? isCurrentWeek(viewWeekStart)
      : (viewMode === "month"
        ? (viewYear === todayObj.getFullYear() && viewMonth === todayObj.getMonth())
        : (viewYear === todayObj.getFullYear()));
    if (sotdJumpTodayBtn) {
      sotdJumpTodayBtn.classList.toggle("is-hidden", isCurrentPeriod);
      sotdJumpTodayBtn.style.display = isCurrentPeriod ? "none" : "inline-flex";
    }

    if (sotdWeekViewBtn) {
      sotdWeekViewBtn.classList.toggle("active", viewMode === "week");
      sotdWeekViewBtn.setAttribute("aria-pressed", String(viewMode === "week"));
    }
    if (sotdMonthViewBtn && sotdYearViewBtn) {
      sotdMonthViewBtn.classList.toggle("active", viewMode === "month");
      sotdMonthViewBtn.setAttribute("aria-pressed", String(viewMode === "month"));
      sotdYearViewBtn.classList.toggle("active", viewMode === "year");
      sotdYearViewBtn.setAttribute("aria-pressed", String(viewMode === "year"));
    }

    if (sotdWeekView) sotdWeekView.style.display = viewMode === "week" ? "grid" : "none";
    if (sotdMonthView) sotdMonthView.style.display = viewMode === "month" ? "flex" : "none";
    if (sotdYearView) sotdYearView.style.display = viewMode === "year" ? "grid" : "none";

    const periodEntries = viewMode === "week"
      ? getWeekEntries(viewWeekStart)
      : (viewMode === "month" ? getMonthEntries(viewYear, viewMonth) : getYearEntries(viewYear));
    const playableEntries = periodEntries.filter(e => e.audio_url && e.audio_url.trim());
    if (sotdPlayMonthBtn && sotdPlayMonthLabel) {
      sotdPlayMonthBtn.disabled = playableEntries.length === 0;
      if (viewMode === "week") {
        sotdPlayMonthLabel.textContent = `Play Week (${playableEntries.length})`;
      } else if (viewMode === "month") {
        sotdPlayMonthLabel.textContent = `Play Month (${playableEntries.length})`;
      } else {
        sotdPlayMonthLabel.textContent = `Play ${viewYear} (${playableEntries.length})`;
      }
    }

    renderHeroStrip();
    if (viewMode === "week") renderWeekView();
    else if (viewMode === "month") renderMonthWall();
    else renderYearOverview();

    // Status bar telemetry
    const streak = computeCurrentStreak();
    const yearTotal = getYearEntries(viewYear).length;
    if (sotdStatusLeft) {
      const streakSuffix = streak > 0 ? ` • ${streak}-day streak` : "";
      if (viewMode === "week") {
        const wkDays = getWeekDays(viewWeekStart);
        const denom = isCurrentWeek(viewWeekStart)
          ? wkDays.filter(d => d.iso <= todayIso).length
          : 7;
        const pct = denom > 0 ? Math.min(100, Math.round((periodEntries.length / denom) * 100)) : 0;
        sotdStatusLeft.textContent = `${formatWeekRange(viewWeekStart)} • ${periodEntries.length} / ${denom} days logged (${pct}%)${streakSuffix}`;
      } else if (viewMode === "month") {
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const isCurrentMonth = viewYear === todayObj.getFullYear() && viewMonth === todayObj.getMonth();
        const denom = isCurrentMonth ? todayObj.getDate() : daysInMonth;
        const pct = denom > 0 ? Math.min(100, Math.round((periodEntries.length / denom) * 100)) : 0;
        sotdStatusLeft.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear} • ${periodEntries.length} / ${denom} days logged (${pct}%)${streakSuffix}`;
      } else {
        sotdStatusLeft.textContent = `${viewYear} Overview • ${yearTotal} songs logged${streakSuffix}`;
      }
    }
    if (sotdStatusRight) {
      sotdStatusRight.textContent = `${viewYear} Total: ${yearTotal} ${yearTotal === 1 ? "song" : "songs"}`;
    }
  }

  // ============================================================
  // NAVIGATION & INTERACTION LISTENERS
  // ============================================================
  if (sotdPrevPeriodBtn) {
    sotdPrevPeriodBtn.addEventListener("click", () => {
      if (viewMode === "week") {
        viewWeekStart = addDays(viewWeekStart, -7);
        const mid = addDays(viewWeekStart, 3);
        viewYear = mid.getFullYear();
        viewMonth = mid.getMonth();
      } else if (viewMode === "month") {
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      } else {
        viewYear--;
      }
      renderAll();
    });
  }

  if (sotdNextPeriodBtn) {
    sotdNextPeriodBtn.addEventListener("click", () => {
      if (viewMode === "week") {
        viewWeekStart = addDays(viewWeekStart, 7);
        const mid = addDays(viewWeekStart, 3);
        viewYear = mid.getFullYear();
        viewMonth = mid.getMonth();
      } else if (viewMode === "month") {
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      } else {
        viewYear++;
      }
      renderAll();
    });
  }

  if (sotdJumpTodayBtn) {
    sotdJumpTodayBtn.addEventListener("click", () => {
      viewYear = todayObj.getFullYear();
      viewMonth = todayObj.getMonth();
      viewWeekStart = getSundayOfWeek(todayObj);
      if (entriesByDate.has(todayIso)) selectedDateIso = todayIso;
      renderAll();
    });
  }

  if (sotdWeekViewBtn) {
    sotdWeekViewBtn.addEventListener("click", () => {
      if (viewMode !== "week") {
        const selObj = parseIsoDate(selectedDateIso);
        if (selObj && selObj.getFullYear() === viewYear && selObj.getMonth() === viewMonth) {
          viewWeekStart = getSundayOfWeek(selObj);
        } else if (viewYear === todayObj.getFullYear() && viewMonth === todayObj.getMonth()) {
          viewWeekStart = getSundayOfWeek(todayObj);
        } else {
          const monthList = getMonthEntries(viewYear, viewMonth);
          const anchor = monthList.length ? parseIsoDate(monthList[monthList.length - 1].entry_date) : new Date(viewYear, viewMonth, 1);
          viewWeekStart = getSundayOfWeek(anchor || new Date(viewYear, viewMonth, 1));
        }
      }
      viewMode = "week";
      renderAll();
    });
  }

  if (sotdMonthViewBtn) {
    sotdMonthViewBtn.addEventListener("click", () => {
      viewMode = "month";
      renderAll();
    });
  }

  if (sotdYearViewBtn) {
    sotdYearViewBtn.addEventListener("click", () => {
      viewMode = "year";
      renderAll();
    });
  }

  if (sotdPlayMonthBtn) {
    sotdPlayMonthBtn.addEventListener("click", () => {
      const periodEntries = viewMode === "week"
        ? getWeekEntries(viewWeekStart)
        : (viewMode === "month" ? getMonthEntries(viewYear, viewMonth) : getYearEntries(viewYear));
      const playable = periodEntries.filter(e => e.audio_url && e.audio_url.trim());
      if (!playable.length) return;
      if (window.SosaMiniPlayer && typeof window.SosaMiniPlayer.playQueue === "function") {
        window.SosaMiniPlayer.playQueue(
          playable.map((e) => ({
            url: e.audio_url,
            title: e.title,
            artist: e.artist,
            album: e.album || formatShortDate(e.entry_date),
            coverUrl: normalizeCoverUrl(e.cover_url) || FALLBACK_PLACEHOLDER,
            duration: formatShortDate(e.entry_date),
            _sotdDate: e.entry_date
          })),
          0
        );
        return;
      }
      activeQueue = playable;
      playQueueIndex(0);
    });
  }

  if (sotdWeekView) {
    sotdWeekView.addEventListener("click", (e) => {
      const playBtn = e.target.closest("[data-week-play]");
      if (playBtn) {
        e.stopPropagation();
        const iso = playBtn.getAttribute("data-week-play");
        const entry = entriesByDate.get(iso);
        if (entry) playEntry(entry);
        return;
      }
      const editBtn = e.target.closest("[data-week-edit]");
      if (editBtn && isAdmin) {
        e.stopPropagation();
        openSotdLogModal(editBtn.getAttribute("data-week-edit"));
        return;
      }
      if (e.target.closest("a")) return;

      const card = e.target.closest(".sotd-week-card[data-date]");
      if (!card) return;
      const iso = card.getAttribute("data-date");
      const entry = entriesByDate.get(iso);
      if (entry) {
        selectedDateIso = iso;
        renderHeroStrip();
        syncSelectedWallHighlight();
      } else if (isAdmin && !tableUnavailable) {
        openSotdLogModal(iso);
      }
    });
  }

  if (sotdHeroStrip) {
    sotdHeroStrip.addEventListener("click", (e) => {
      const actionEl = e.target.closest("[data-hero-action]");
      if (!actionEl) return;
      const action = actionEl.getAttribute("data-hero-action");
      const date = actionEl.getAttribute("data-date");
      if (action === "play" && date) {
        const entry = entriesByDate.get(date);
        if (entry) playEntry(entry);
      } else if (action === "export-day" && date) {
        openSotdExportStudio("day", date);
      } else if (action === "edit" && date && isAdmin) {
        openSotdLogModal(date);
      } else if (action === "log-today" && isAdmin) {
        openSotdLogModal(todayIso);
      } else if (action === "back-today") {
        selectedDateIso = todayIso;
        viewYear = todayObj.getFullYear();
        viewMonth = todayObj.getMonth();
        viewWeekStart = getSundayOfWeek(todayObj);
        renderAll();
      }
    });
  }

  if (sotdWallGrid) {
    sotdWallGrid.addEventListener("click", (e) => {
      const playBtn = e.target.closest("[data-cell-play]");
      if (playBtn) {
        e.stopPropagation();
        const iso = playBtn.getAttribute("data-cell-play");
        const entry = entriesByDate.get(iso);
        if (entry) playEntry(entry);
        return;
      }

      const cell = e.target.closest(".sotd-wall-cell[data-date]");
      if (!cell) return;
      const iso = cell.getAttribute("data-date");
      const entry = entriesByDate.get(iso);
      if (entry) {
        selectedDateIso = iso;
        renderHeroStrip();
        syncSelectedWallHighlight();
      } else if (isAdmin && !tableUnavailable) {
        openSotdLogModal(iso);
      }
    });
  }

  if (sotdYearView) {
    sotdYearView.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-year-date]");
      if (dot) {
        const iso = dot.getAttribute("data-year-date");
        const m = parseInt(dot.getAttribute("data-year-month"), 10);
        if (!isNaN(m)) viewMonth = m;
        selectedDateIso = iso;
        viewMode = "month";
        renderAll();
        return;
      }
      const head = e.target.closest("[data-jump-month]");
      if (head) {
        const m = parseInt(head.getAttribute("data-jump-month"), 10);
        if (!isNaN(m)) {
          viewMonth = m;
          viewMode = "month";
          renderAll();
        }
      }
    });
  }

  // ============================================================
  // ADMIN LOG / EDIT MODAL + QUICK-PICK + COVER / AUDIO FETCHERS
  // ============================================================
  function openSotdLogModal(targetIso = todayIso) {
    if (!isAdmin || !sotdLogModal) return;
    const existing = entriesByDate.get(targetIso) || null;

    if (sotdLogForm) sotdLogForm.reset();
    if (sotdQuickPickInput) sotdQuickPickInput.value = "";
    if (sotdQuickPickDropdown) sotdQuickPickDropdown.style.display = "none";

    if (sotdOriginalDate) sotdOriginalDate.value = existing ? existing.entry_date : "";
    if (sotdDateInput) sotdDateInput.value = targetIso || todayIso;
    if (sotdTitleInput) sotdTitleInput.value = existing ? (existing.title || "") : "";
    if (sotdArtistInput) sotdArtistInput.value = existing ? (existing.artist || "") : "";
    if (sotdAlbumInput) sotdAlbumInput.value = existing ? (existing.album || "") : "";
    if (sotdYearInput) sotdYearInput.value = existing && existing.release_year ? existing.release_year : "";
    if (sotdCoverUrlInput) sotdCoverUrlInput.value = existing ? (existing.cover_url || "") : "";
    if (sotdAudioUrlInput) sotdAudioUrlInput.value = existing ? (existing.audio_url || "") : "";
    if (sotdNoteInput) sotdNoteInput.value = existing ? (existing.note || "") : "";
    if (sotdSpinId) sotdSpinId.value = existing && existing.spin_id ? String(existing.spin_id) : "";
    if (sotdPreviewImg) sotdPreviewImg.src = (existing && existing.cover_url) ? normalizeCoverUrl(existing.cover_url) : FALLBACK_PLACEHOLDER;

    if (sotdLogModalTitleText) {
      sotdLogModalTitleText.innerHTML = `<i class='bx bxs-music' style="color: #10b981; vertical-align: middle; margin-right: 4px;"></i> <span>${existing ? "Edit Song of the Day" : "Log Song of the Day"}</span>`;
    }
    if (sotdDeleteEntryBtn) sotdDeleteEntryBtn.style.display = existing ? "inline-flex" : "none";
    if (sotdSaveBtn) sotdSaveBtn.textContent = existing ? "Update Song of the Day" : "Save Song of the Day";

    openAeroModal(sotdLogModal);
    setTimeout(() => { if (sotdQuickPickInput) sotdQuickPickInput.focus(); }, 50);
    // Lazy-load logged spins ONLY for authenticated admins when opening the log modal
    ensureAdminSpinsLoaded().then(() => {
      if (sotdQuickPickInput && sotdQuickPickInput.value.trim()) {
        sotdQuickPickInput.dispatchEvent(new Event("input"));
      }
    });
  }
  window.openSotdLogModal = openSotdLogModal;

  if (openSotdLogModalBtn) {
    openSotdLogModalBtn.addEventListener("click", () => openSotdLogModal(todayIso));
  }
  if (closeSotdLogModalBtn) {
    closeSotdLogModalBtn.addEventListener("click", () => closeAeroModal(sotdLogModal));
  }
  if (sotdLogModal) {
    sotdLogModal.addEventListener("click", (e) => {
      if (e.target === sotdLogModal) closeAeroModal(sotdLogModal);
    });
  }

  if (sotdCoverUrlInput && sotdPreviewImg) {
    sotdCoverUrlInput.addEventListener("input", () => {
      const val = sotdCoverUrlInput.value.trim();
      sotdPreviewImg.src = val || FALLBACK_PLACEHOLDER;
    });
  }

  // Quick-Pick Autocomplete from Logged Spins
  if (sotdQuickPickInput && sotdQuickPickDropdown) {
    const renderQuickPick = () => {
      const q = sotdQuickPickInput.value.trim().toLowerCase();
      if (!q || !spinTrackPool.length) {
        sotdQuickPickDropdown.style.display = "none";
        return;
      }
      const tokens = q.split(/\s+/).filter(Boolean);
      const matches = spinTrackPool.filter(item => {
        const hay = `${item.title} ${item.artist} ${item.album}`.toLowerCase();
        return tokens.every(t => hay.includes(t));
      }).slice(0, 10);

      if (!matches.length) {
        sotdQuickPickDropdown.style.display = "none";
        return;
      }

      sotdQuickPickDropdown.innerHTML = matches.map((m, idx) => `
        <div class="aero-autocomplete-item sotd-qp-item" data-qp-idx="${idx}">
          <img src="${escapeHtml(m.cover_url || FALLBACK_PLACEHOLDER)}" alt="" onerror="this.src='${FALLBACK_PLACEHOLDER}'">
          <div class="sotd-qp-meta">
            <div class="sotd-qp-song">${escapeHtml(m.title)}</div>
            <div class="sotd-qp-sub">${escapeHtml(m.artist)}${m.album ? ` • ${escapeHtml(m.album)}` : ""}${m.audio_url ? " • ▶" : ""}</div>
          </div>
        </div>
      `).join("");
      sotdQuickPickDropdown.style.display = "block";

      sotdQuickPickDropdown.querySelectorAll(".sotd-qp-item").forEach(el => {
        el.onmousedown = (e) => {
          e.preventDefault();
          const item = matches[parseInt(el.getAttribute("data-qp-idx"), 10)];
          if (!item) return;
          if (sotdTitleInput) sotdTitleInput.value = item.title || "";
          if (sotdArtistInput) sotdArtistInput.value = item.artist || "";
          if (sotdAlbumInput) sotdAlbumInput.value = item.album || "";
          if (sotdYearInput && item.year) sotdYearInput.value = item.year;
          if (sotdCoverUrlInput) sotdCoverUrlInput.value = item.cover_url || "";
          if (sotdPreviewImg) sotdPreviewImg.src = item.cover_url || FALLBACK_PLACEHOLDER;
          if (sotdAudioUrlInput && item.audio_url) sotdAudioUrlInput.value = item.audio_url;
          if (sotdSpinId) sotdSpinId.value = item.spin_id ? String(item.spin_id) : "";
          sotdQuickPickInput.value = "";
          sotdQuickPickDropdown.style.display = "none";
        };
      });
    };

    sotdQuickPickInput.addEventListener("input", renderQuickPick);
    document.addEventListener("click", (e) => {
      if (!sotdQuickPickInput.contains(e.target) && !sotdQuickPickDropdown.contains(e.target)) {
        sotdQuickPickDropdown.style.display = "none";
      }
    });
  }

  async function mirrorCoverToR2(imageUrl, artist, title) {
    if (!imageUrl || !imageUrl.startsWith("http") || isHostedAssetUrl(imageUrl)) return imageUrl;
    try {
      const { data: sess } = await sb.auth.getSession();
      const token = sess?.session?.access_token;
      if (!token) return imageUrl;
      const cleanA = (artist || "unknown").toLowerCase().replace(/[^a-z0-9]/g, "_");
      const cleanT = (title || "unknown").toLowerCase().replace(/[^a-z0-9]/g, "_");
      const fileName = `sotd_${cleanA}_${cleanT}_${Date.now()}.jpg`;
      const res = await fetch(R2_UPLOAD_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ sourceUrl: imageUrl, folder: "covers", filename: fileName })
      });
      const payload = await res.json().catch(() => ({}));
      return res.ok && payload.url ? payload.url : imageUrl;
    } catch (_) {
      return imageUrl;
    }
  }

  if (sotdLogForm) {
    sotdLogForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isAdmin) return;
      if (tableUnavailable) {
        alert("Please run sql/016_song_of_the_day.sql in Supabase SQL Editor first.");
        return;
      }

      const entryDate = (sotdDateInput?.value || "").trim();
      const title = (sotdTitleInput?.value || "").trim();
      const artist = (sotdArtistInput?.value || "").trim();
      const album = (sotdAlbumInput?.value || "").trim() || null;
      const releaseYear = sotdYearInput && sotdYearInput.value.trim() ? parseInt(sotdYearInput.value.trim(), 10) : null;
      let coverUrl = (sotdCoverUrlInput?.value || "").trim();
      const audioUrl = (sotdAudioUrlInput?.value || "").trim() || null;
      const note = (sotdNoteInput?.value || "").trim() || null;
      const spinIdVal = sotdSpinId && sotdSpinId.value.trim() ? parseInt(sotdSpinId.value.trim(), 10) : null;
      const origDate = (sotdOriginalDate?.value || "").trim();

      if (!entryDate || !title || !artist) return;

      if (sotdSaveBtn) {
        sotdSaveBtn.disabled = true;
        sotdSaveBtn.textContent = "Saving...";
      }

      try {
        if (coverUrl && coverUrl.startsWith("http") && !isHostedAssetUrl(coverUrl)) {
          coverUrl = await mirrorCoverToR2(coverUrl, artist, title);
        }

        const payload = {
          entry_date: entryDate,
          title,
          artist,
          album,
          release_year: Number.isFinite(releaseYear) ? releaseYear : null,
          cover_url: coverUrl || null,
          audio_url: audioUrl,
          note,
          spin_id: Number.isFinite(spinIdVal) ? spinIdVal : null
        };

        const { error } = await sb
          .from("song_of_the_day")
          .upsert(payload, { onConflict: "entry_date" });
        if (error) throw error;

        if (origDate && origDate !== entryDate) {
          await sb.from("song_of_the_day").delete().eq("entry_date", origDate);
        }

        const dObj = parseIsoDate(entryDate);
        if (dObj) {
          viewYear = dObj.getFullYear();
          viewMonth = dObj.getMonth();
          viewWeekStart = getSundayOfWeek(dObj);
        }
        selectedDateIso = entryDate;

        // Update local state in-place instead of re-downloading the full table
        const normalizedSaved = {
          ...payload,
          entry_date: String(payload.entry_date || "").slice(0, 10),
          cover_url: normalizeCoverUrl(payload.cover_url)
        };
        allEntries = allEntries.filter(
          (r) => r.entry_date !== normalizedSaved.entry_date && (!origDate || r.entry_date !== origDate)
        );
        allEntries.push(normalizedSaved);
        rebuildSotdEntryMaps();

        closeAeroModal(sotdLogModal);
        renderAll();
      } catch (err) {
        console.error("Failed saving SOTD:", err);
        alert("Failed to save Song of the Day: " + err.message);
      } finally {
        if (sotdSaveBtn) {
          sotdSaveBtn.disabled = false;
          sotdSaveBtn.textContent = "Save Song of the Day";
        }
      }
    });
  }

  if (sotdDeleteEntryBtn) {
    sotdDeleteEntryBtn.addEventListener("click", async () => {
      if (!isAdmin) return;
      const origDate = (sotdOriginalDate?.value || "").trim();
      if (!origDate) return;
      if (!confirm(`Remove the Song of the Day for ${formatPrettyDate(origDate)}?`)) return;

      sotdDeleteEntryBtn.disabled = true;
      try {
        const { error } = await sb.from("song_of_the_day").delete().eq("entry_date", origDate);
        if (error) throw error;
        allEntries = allEntries.filter((r) => r.entry_date !== origDate);
        rebuildSotdEntryMaps();
        if (selectedDateIso === origDate && !entriesByDate.has(selectedDateIso) && allEntries.length > 0) {
          selectedDateIso = allEntries[0].entry_date;
        }
        closeAeroModal(sotdLogModal);
        renderAll();
      } catch (err) {
        alert("Failed to delete entry: " + err.message);
      } finally {
        sotdDeleteEntryBtn.disabled = false;
      }
    });
  }

  // ============================================================
  // SOTD EXPORT STUDIO (Single Day & Single Week)
  // ============================================================
  const openSotdExportBtn = document.getElementById("openSotdExportBtn");
  const sotdExportStudioModal = document.getElementById("sotdExportStudioModal");
  const closeSotdExportModalBtn = document.getElementById("closeSotdExportModalBtn");
  const sotdExportScopeGroup = document.getElementById("sotdExportScopeGroup");
  const sotdExportPeriodKindLabel = document.getElementById("sotdExportPeriodKindLabel");
  const sotdExportPrevBtn = document.getElementById("sotdExportPrevBtn");
  const sotdExportNextBtn = document.getElementById("sotdExportNextBtn");
  const sotdExportPeriodLabel = document.getElementById("sotdExportPeriodLabel");
  const sotdExportThemeGroup = document.getElementById("sotdExportThemeGroup");
  const sotdExportFormatGroup = document.getElementById("sotdExportFormatGroup");
  const sotdExportNotesToggle = document.getElementById("sotdExportNotesToggle");
  const sotdExportAlbumInfoToggle = document.getElementById("sotdExportAlbumInfoToggle");
  const sotdExportCanvas = document.getElementById("sotdExportCanvas");
  const sotdExportLoading = document.getElementById("sotdExportLoading");
  const sotdExportDimReadout = document.getElementById("sotdExportDimReadout");

  let sotdExportScriptPromise = null;
  function ensureSotdExportLoaded() {
    if (window.SosaSotdExport) return Promise.resolve(window.SosaSotdExport);
    if (sotdExportScriptPromise) return sotdExportScriptPromise;
    sotdExportScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "assets/js/sotd-export.js?v=20261221a";
      s.onload = () => (window.SosaSotdExport ? resolve(window.SosaSotdExport) : reject(new Error("SosaSotdExport unavailable")));
      s.onerror = () => reject(new Error("Failed to load sotd-export.js"));
      document.head.appendChild(s);
    });
    return sotdExportScriptPromise;
  }

  const sotdExportState = {
    scope: "day",
    dateIso: todayIso,
    weekStart: getSundayOfWeek(todayObj),
    theme: "aero",
    dayFormat: "square",
    weekFormat: "poster",
    showNotes: true,
    showAlbumInfo: true,
    renderSeq: 0,
    viewer: null
  };

  let exportSpinsMetaList = null;
  let exportSpinsMetaPromise = null;

  async function ensureExportSpinsMetaLoaded() {
    if (Array.isArray(exportSpinsMetaList)) return exportSpinsMetaList;
    if (exportSpinsMetaPromise) return exportSpinsMetaPromise;
    exportSpinsMetaPromise = (async () => {
      try {
        if (window.SosaDataCache && typeof window.SosaDataCache.getTable === "function") {
          const cached = await window.SosaDataCache.getTable("spins", { minTier: "lite" });
          if (Array.isArray(cached) && cached.length) {
            exportSpinsMetaList = cached;
            return exportSpinsMetaList;
          }
        }
        if (sb) {
          const { data, error } = await sb
            .from("spins")
            .select("id, artist, title, year, type, rating, runtime, genres, secondary_genres, descriptors")
            .order("id", { ascending: false })
            .limit(1000);
          if (!error && Array.isArray(data)) {
            exportSpinsMetaList = data;
            return exportSpinsMetaList;
          }
        }
      } catch (err) {
        console.warn("Could not load spin metadata for SOTD export:", err);
      } finally {
        exportSpinsMetaPromise = null;
      }
      exportSpinsMetaList = [];
      return exportSpinsMetaList;
    })();
    return exportSpinsMetaPromise;
  }

  function findSpinMetaForEntry(entry) {
    if (!entry || !Array.isArray(exportSpinsMetaList) || !exportSpinsMetaList.length) return null;
    let match = null;
    if (entry.spin_id) {
      match = exportSpinsMetaList.find((s) => String(s.id) === String(entry.spin_id)) || null;
    }
    if (!match) {
      const a = String(entry.artist || "").trim().toLowerCase();
      const alb = String(entry.album || "").trim().toLowerCase();
      const ttl = String(entry.title || "").trim().toLowerCase();
      if (a && alb) {
        match = exportSpinsMetaList.find(
          (s) =>
            String(s.artist || "").trim().toLowerCase() === a &&
            String(s.title || "").trim().toLowerCase() === alb
        ) || null;
      }
      if (!match && a && ttl) {
        match = exportSpinsMetaList.find(
          (s) =>
            String(s.artist || "").trim().toLowerCase() === a &&
            String(s.title || "").trim().toLowerCase() === ttl
        ) || null;
      }
    }
    if (!match) return null;
    const toArr = (v) =>
      Array.isArray(v)
        ? v.map((x) => String(x || "").trim()).filter(Boolean)
        : typeof v === "string" && v.trim()
        ? v.split(",").map((x) => x.trim()).filter(Boolean)
        : [];
    return {
      rating: match.rating !== null && match.rating !== undefined && Number(match.rating) > 0 ? Number(match.rating) : null,
      runtime: String(match.runtime || "").trim(),
      type: String(match.type || "").trim(),
      genres: toArr(match.genres),
      secondary_genres: toArr(match.secondary_genres),
      descriptors: toArr(match.descriptors)
    };
  }

  function getSotdExportFilename() {
    if (sotdExportState.scope === "week") {
      const startIso = toIsoDate(
        sotdExportState.weekStart.getFullYear(),
        sotdExportState.weekStart.getMonth(),
        sotdExportState.weekStart.getDate()
      );
      return `sotd-week-${startIso}-${sotdExportState.weekFormat}-${sotdExportState.theme}.png`;
    }
    return `sotd-${sotdExportState.dateIso}-${sotdExportState.dayFormat}-${sotdExportState.theme}.png`;
  }

  function ensureSotdExportViewer() {
    if (sotdExportState.viewer) return sotdExportState.viewer;
    if (!window.SosaExportStudioUI || !sotdExportCanvas) return null;
    sotdExportState.viewer = window.SosaExportStudioUI.attachViewer({
      stageEl: document.getElementById("sotdExportStage"),
      canvasEl: sotdExportCanvas,
      zoomFitBtn: document.getElementById("sotdZoomFitBtn"),
      zoom100Btn: document.getElementById("sotdZoom100Btn"),
      zoomOutBtn: document.getElementById("sotdZoomOutBtn"),
      zoomInBtn: document.getElementById("sotdZoomInBtn"),
      zoomReadoutEl: document.getElementById("sotdZoomReadout"),
      openTabBtn: document.getElementById("sotdExportOpenTabBtn"),
      copyBtn: document.getElementById("sotdExportCopyBtn"),
      downloadBtn: document.getElementById("sotdExportDownloadBtn"),
      getFilename: getSotdExportFilename
    });
    return sotdExportState.viewer;
  }

  function syncSotdExportControls() {
    const isWeek = sotdExportState.scope === "week";
    if (sotdExportScopeGroup) {
      sotdExportScopeGroup.querySelectorAll("[data-sotd-scope]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-sotd-scope") === sotdExportState.scope);
      });
    }
    if (sotdExportPeriodKindLabel) {
      sotdExportPeriodKindLabel.textContent = isWeek ? "Week" : "Day";
    }
    if (sotdExportPeriodLabel) {
      if (isWeek) {
        const endDate = addDays(sotdExportState.weekStart, 6);
        const sIso = toIsoDate(sotdExportState.weekStart.getFullYear(), sotdExportState.weekStart.getMonth(), sotdExportState.weekStart.getDate());
        const eIso = toIsoDate(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
        sotdExportPeriodLabel.textContent = `${formatShortDate(sIso)} – ${formatShortDate(eIso)}`;
      } else {
        sotdExportPeriodLabel.textContent = formatShortDate(sotdExportState.dateIso);
      }
    }
    if (sotdExportThemeGroup) {
      sotdExportThemeGroup.querySelectorAll("[data-sotd-theme]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-sotd-theme") === sotdExportState.theme);
      });
    }
    if (sotdExportFormatGroup) {
      const activeFmt = isWeek ? sotdExportState.weekFormat : sotdExportState.dayFormat;
      sotdExportFormatGroup.querySelectorAll("[data-sotd-format]").forEach((btn) => {
        const only = btn.getAttribute("data-scope-only");
        const visible = only === sotdExportState.scope;
        btn.style.display = visible ? "" : "none";
        btn.classList.toggle("is-active", visible && btn.getAttribute("data-sotd-format") === activeFmt);
      });
    }
    if (sotdExportNotesToggle) {
      sotdExportNotesToggle.classList.toggle("is-active", sotdExportState.showNotes);
      sotdExportNotesToggle.setAttribute("aria-pressed", sotdExportState.showNotes ? "true" : "false");
    }
    if (sotdExportAlbumInfoToggle) {
      sotdExportAlbumInfoToggle.classList.toggle("is-active", sotdExportState.showAlbumInfo);
      sotdExportAlbumInfoToggle.setAttribute("aria-pressed", sotdExportState.showAlbumInfo ? "true" : "false");
    }
  }

  async function renderSotdExportPreview() {
    if (!sotdExportCanvas) return;
    const seq = ++sotdExportState.renderSeq;
    if (sotdExportLoading) sotdExportLoading.style.display = "flex";
    if (sotdExportDimReadout) sotdExportDimReadout.textContent = "Rendering...";

    try {
      const [exporter] = await Promise.all([
        ensureSotdExportLoaded(),
        sotdExportState.showAlbumInfo ? ensureExportSpinsMetaLoaded() : Promise.resolve()
      ]);
      if (seq !== sotdExportState.renderSeq) return;

      const enrichEntry = (e) => {
        if (!e) return null;
        if (!sotdExportState.showAlbumInfo) return e;
        const spinMeta = findSpinMetaForEntry(e);
        return spinMeta ? { ...e, spinMeta } : e;
      };

      const isWeek = sotdExportState.scope === "week";
      let payload;
      if (isWeek) {
        const rawDays = getWeekDays(sotdExportState.weekStart);
        payload = {
          scope: "week",
          days: rawDays.map((d) => ({
            iso: d.iso,
            dayOfWeek: d.date.getDay(),
            entry: enrichEntry(entriesByDate.get(d.iso) || null)
          }))
        };
      } else {
        payload = {
          scope: "day",
          dateIso: sotdExportState.dateIso,
          entry: enrichEntry(entriesByDate.get(sotdExportState.dateIso) || null)
        };
      }

      const res = await exporter.renderPoster(sotdExportCanvas, payload, {
        theme: sotdExportState.theme,
        format: isWeek ? sotdExportState.weekFormat : sotdExportState.dayFormat,
        showNotes: sotdExportState.showNotes,
        showAlbumInfo: sotdExportState.showAlbumInfo,
        scale: 2
      });
      if (seq !== sotdExportState.renderSeq) return;

      const viewer = ensureSotdExportViewer();
      if (viewer) viewer.setFit();
      if (sotdExportDimReadout && res) {
        sotdExportDimReadout.textContent = `${res.width} × ${res.height} px · PNG`;
      }
    } catch (err) {
      console.error("SOTD export render failed:", err);
      if (sotdExportDimReadout) sotdExportDimReadout.textContent = "Render failed";
    } finally {
      if (seq === sotdExportState.renderSeq && sotdExportLoading) {
        sotdExportLoading.style.display = "none";
      }
    }
  }

  function openSotdExportStudio(initialScope, initialDateIso) {
    if (!sotdExportStudioModal) return;
    const targetIso = initialDateIso || selectedDateIso || (allEntries[0] ? allEntries[0].entry_date : todayIso);
    sotdExportState.scope = initialScope === "week" ? "week" : "day";
    sotdExportState.dateIso = targetIso;
    const dObj = parseIsoDate(targetIso);
    sotdExportState.weekStart = initialScope === "week"
      ? new Date(viewWeekStart.getFullYear(), viewWeekStart.getMonth(), viewWeekStart.getDate())
      : getSundayOfWeek(dObj || todayObj);

    syncSotdExportControls();
    openAeroModal(sotdExportStudioModal);
    ensureSotdExportViewer();
    renderSotdExportPreview();
  }

  function closeSotdExportStudio() {
    if (!sotdExportStudioModal) return;
    closeAeroModal(sotdExportStudioModal, () => {
      if (sotdExportState.viewer) sotdExportState.viewer.cleanup();
    });
  }

  if (openSotdExportBtn) {
    openSotdExportBtn.addEventListener("click", () => {
      openSotdExportStudio(viewMode === "week" ? "week" : "day", selectedDateIso);
    });
  }
  if (closeSotdExportModalBtn) {
    closeSotdExportModalBtn.addEventListener("click", closeSotdExportStudio);
  }
  if (sotdExportStudioModal) {
    sotdExportStudioModal.addEventListener("click", (e) => {
      if (e.target === sotdExportStudioModal) closeSotdExportStudio();
    });
  }
  if (sotdExportScopeGroup) {
    sotdExportScopeGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sotd-scope]");
      if (!btn) return;
      const next = btn.getAttribute("data-sotd-scope");
      if (next && next !== sotdExportState.scope) {
        sotdExportState.scope = next;
        if (next === "week") {
          const dObj = parseIsoDate(sotdExportState.dateIso);
          if (dObj) sotdExportState.weekStart = getSundayOfWeek(dObj);
        }
        syncSotdExportControls();
        renderSotdExportPreview();
      }
    });
  }
  if (sotdExportPrevBtn) {
    sotdExportPrevBtn.addEventListener("click", () => {
      if (sotdExportState.scope === "week") {
        sotdExportState.weekStart = addDays(sotdExportState.weekStart, -7);
      } else {
        const dObj = parseIsoDate(sotdExportState.dateIso) || todayObj;
        const prev = addDays(dObj, -1);
        sotdExportState.dateIso = toIsoDate(prev.getFullYear(), prev.getMonth(), prev.getDate());
      }
      syncSotdExportControls();
      renderSotdExportPreview();
    });
  }
  if (sotdExportNextBtn) {
    sotdExportNextBtn.addEventListener("click", () => {
      if (sotdExportState.scope === "week") {
        sotdExportState.weekStart = addDays(sotdExportState.weekStart, 7);
      } else {
        const dObj = parseIsoDate(sotdExportState.dateIso) || todayObj;
        const next = addDays(dObj, 1);
        sotdExportState.dateIso = toIsoDate(next.getFullYear(), next.getMonth(), next.getDate());
      }
      syncSotdExportControls();
      renderSotdExportPreview();
    });
  }
  if (sotdExportThemeGroup) {
    sotdExportThemeGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sotd-theme]");
      if (!btn) return;
      const next = btn.getAttribute("data-sotd-theme");
      if (next && next !== sotdExportState.theme) {
        sotdExportState.theme = next;
        syncSotdExportControls();
        renderSotdExportPreview();
      }
    });
  }
  if (sotdExportFormatGroup) {
    sotdExportFormatGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sotd-format]");
      if (!btn) return;
      const next = btn.getAttribute("data-sotd-format");
      if (!next) return;
      if (sotdExportState.scope === "week") {
        if (next === sotdExportState.weekFormat) return;
        sotdExportState.weekFormat = next;
      } else {
        if (next === sotdExportState.dayFormat) return;
        sotdExportState.dayFormat = next;
      }
      syncSotdExportControls();
      renderSotdExportPreview();
    });
  }
  if (sotdExportNotesToggle) {
    sotdExportNotesToggle.addEventListener("click", () => {
      sotdExportState.showNotes = !sotdExportState.showNotes;
      syncSotdExportControls();
      renderSotdExportPreview();
    });
  }
  if (sotdExportAlbumInfoToggle) {
    sotdExportAlbumInfoToggle.addEventListener("click", () => {
      sotdExportState.showAlbumInfo = !sotdExportState.showAlbumInfo;
      syncSotdExportControls();
      renderSotdExportPreview();
    });
  }

  await loadData();
});
