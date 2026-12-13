/* ============================================================================
   SosaSpins — Shared Export Studio Viewer Controller
   Provides zoom (Fit / 100% / +/- / Ctrl+Wheel), drag-to-pan, Open in New Tab,
   Copy PNG, and Download PNG for both Challenge & Top 100/50 Export Studios.
   ============================================================================ */
(function () {
  "use strict";

  const MIN_ZOOM = 0.25;
  const MAX_ZOOM = 2.0;
  const ZOOM_STEP = 0.25;

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (!canvas || typeof canvas.toBlob !== "function") {
        reject(new Error("Canvas unavailable"));
        return;
      }
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not encode PNG"));
      }, "image/png");
    });
  }

  function attachViewer(opts = {}) {
    const {
      stageEl,
      canvasEl,
      zoomOutBtn,
      zoomInBtn,
      zoomFitBtn,
      zoom100Btn,
      zoomReadoutEl,
      openTabBtn,
      copyBtn,
      downloadBtn,
      getFilename = () => "sosaspins-export.png"
    } = opts;

    let mode = "fit"; // "fit" | "manual"
    let zoom = 1;
    let lastBlobUrl = null;
    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let panScrollLeft = 0;
    let panScrollTop = 0;

    function getLogicalWidth() {
      if (!canvasEl) return 0;
      const attrW = parseFloat(canvasEl.dataset.logicalWidth || "0");
      if (attrW > 0) return attrW;
      return Math.round((canvasEl.width || 0) / 2) || canvasEl.width || 0;
    }

    function getLogicalHeight() {
      if (!canvasEl) return 0;
      const attrH = parseFloat(canvasEl.dataset.logicalHeight || "0");
      if (attrH > 0) return attrH;
      return Math.round((canvasEl.height || 0) / 2) || canvasEl.height || 0;
    }

    function applyZoomUI() {
      if (!stageEl || !canvasEl) return;
      const logicalW = getLogicalWidth();
      const logicalH = getLogicalHeight();

      if (mode === "fit" || !logicalW) {
        stageEl.classList.remove("is-zoomed");
        if (logicalW > 0 && logicalH > 0 && stageEl.clientWidth > 60 && stageEl.clientHeight > 80) {
          const availW = Math.max(120, stageEl.clientWidth - 44);
          const availH = Math.max(120, stageEl.clientHeight - 82);
          const fitScale = Math.min(1, availW / logicalW, availH / logicalH);
          canvasEl.style.width = `${Math.max(120, Math.round(logicalW * fitScale))}px`;
        } else {
          canvasEl.style.width = "";
        }
        if (zoomReadoutEl) zoomReadoutEl.textContent = "Fit";
      } else {
        stageEl.classList.add("is-zoomed");
        canvasEl.style.width = `${Math.round(logicalW * zoom)}px`;
        if (zoomReadoutEl) zoomReadoutEl.textContent = `${Math.round(zoom * 100)}%`;
      }

      if (zoomFitBtn) zoomFitBtn.classList.toggle("is-active", mode === "fit");
      if (zoom100Btn) zoom100Btn.classList.toggle("is-active", mode === "manual" && Math.abs(zoom - 1) < 0.01);
    }

    function setFit() {
      mode = "fit";
      zoom = 1;
      applyZoomUI();
      if (stageEl) {
        stageEl.scrollTop = 0;
        stageEl.scrollLeft = 0;
      }
    }

    function setZoom(nextZoom) {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
      mode = "manual";
      zoom = clamped;
      applyZoomUI();
    }

    function getCurrentEffectiveZoom() {
      if (mode === "manual") return zoom;
      const logicalW = getLogicalWidth();
      if (!logicalW || !canvasEl) return 1;
      const renderedW = canvasEl.getBoundingClientRect().width;
      return renderedW > 0 ? Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, renderedW / logicalW)) : 1;
    }

    if (zoomFitBtn) zoomFitBtn.addEventListener("click", setFit);
    if (zoom100Btn) zoom100Btn.addEventListener("click", () => setZoom(1));
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => setZoom(getCurrentEffectiveZoom() - ZOOM_STEP));
    if (zoomInBtn) zoomInBtn.addEventListener("click", () => setZoom(getCurrentEffectiveZoom() + ZOOM_STEP));

    if (stageEl) {
      stageEl.addEventListener("wheel", (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.15 : -0.15;
        setZoom(getCurrentEffectiveZoom() + delta);
      }, { passive: false });

      stageEl.addEventListener("mousedown", (e) => {
        if (mode !== "manual" || e.button !== 0) return;
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        panScrollLeft = stageEl.scrollLeft;
        panScrollTop = stageEl.scrollTop;
        stageEl.classList.add("is-panning");
      });

      window.addEventListener("mousemove", (e) => {
        if (!isPanning) return;
        stageEl.scrollLeft = panScrollLeft - (e.clientX - panStartX);
        stageEl.scrollTop = panScrollTop - (e.clientY - panStartY);
      });

      window.addEventListener("mouseup", () => {
        if (!isPanning) return;
        isPanning = false;
        stageEl.classList.remove("is-panning");
      });
    }

    if (openTabBtn) {
      openTabBtn.addEventListener("click", async () => {
        if (!canvasEl || !canvasEl.width) return;
        const origHtml = openTabBtn.innerHTML;
        openTabBtn.disabled = true;
        try {
          const blob = await canvasToPngBlob(canvasEl);
          if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
          lastBlobUrl = URL.createObjectURL(blob);
          const win = window.open(lastBlobUrl, "_blank", "noopener,noreferrer");
          if (!win) {
            const a = document.createElement("a");
            a.href = lastBlobUrl;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
        } catch (err) {
          console.error("Open in new tab failed:", err);
        } finally {
          openTabBtn.disabled = false;
          openTabBtn.innerHTML = origHtml;
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        if (!canvasEl || !canvasEl.width) return;
        const origHtml = copyBtn.innerHTML;
        if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
          alert("Clipboard image copy isn't supported in this browser — use Open in New Tab or Download PNG.");
          return;
        }
        try {
          copyBtn.disabled = true;
          const blob = await canvasToPngBlob(canvasEl);
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          copyBtn.innerHTML = `<i class='bx bx-check'></i> Copied!`;
          setTimeout(() => {
            copyBtn.innerHTML = origHtml;
            copyBtn.disabled = false;
          }, 1600);
        } catch (err) {
          console.error("Copy image failed:", err);
          copyBtn.innerHTML = origHtml;
          copyBtn.disabled = false;
          alert("Could not copy image to clipboard — try Download PNG instead.");
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", async () => {
        if (!canvasEl || !canvasEl.width) return;
        try {
          const blob = await canvasToPngBlob(canvasEl);
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = String(getFilename() || "sosaspins-export.png");
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        } catch (err) {
          console.error("PNG download failed:", err);
          alert("Could not generate PNG download.");
        }
      });
    }

    function cleanup() {
      if (lastBlobUrl) {
        URL.revokeObjectURL(lastBlobUrl);
        lastBlobUrl = null;
      }
      setFit();
    }

    applyZoomUI();

    return {
      setFit,
      setZoom,
      refresh: applyZoomUI,
      cleanup
    };
  }

  window.SosaExportStudioUI = {
    attachViewer
  };
})();
