// ============================================================
// SOSASPEAKS STUDIO — ADMIN INVOICE BUILDER CONTROLLER
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  const core = window.SosaInvoiceCore;
  if (!core) return;

  const ACTIVE_MODE_KEY = "sosa_studio_active_mode";

  // --- DOM REFERENCES ---
  const studioNavBadge = document.getElementById("studioNavBadge");
  const modeSwitcher = document.getElementById("studioModeSwitcher");
  const writingWorkspace = document.getElementById("studioWorkspace");
  const invoiceWorkspace = document.getElementById("invoiceWorkspace");
  const invoiceSplitBody = document.getElementById("invoiceSplitBody");
  const invoiceSheet = document.getElementById("invoiceSheet");
  const invoiceHeaderNumBadge = document.getElementById("invoiceHeaderNumBadge");
  const invSaveStatusText = document.getElementById("invSaveStatusText");
  const invScaleIndicator = document.getElementById("invScaleIndicator");
  const invoicePreviewScroll = document.getElementById("invoicePreviewScroll");
  const invoicePaperScaleWrap = document.getElementById("invoicePaperScaleWrap");

  const invNewClientBtn = document.getElementById("invNewClientBtn");
  const invResetAllBtn = document.getElementById("invResetAllBtn");
  const invExportPdfBtn = document.getElementById("invExportPdfBtn");

  // Form Inputs
  const invNumber = document.getElementById("invNumber");
  const invIssueDate = document.getElementById("invIssueDate");
  const invDueDate = document.getElementById("invDueDate");
  const invClientName = document.getElementById("invClientName");
  const invClientDomain = document.getElementById("invClientDomain");
  const invClientEmail = document.getElementById("invClientEmail");
  const invProjectSummary = document.getElementById("invProjectSummary");
  const invItemsList = document.getElementById("invItemsList");
  const invAddItemBtn = document.getElementById("invAddItemBtn");
  const invAddDiscountBtn = document.getElementById("invAddDiscountBtn");

  const invScheduleEnabled = document.getElementById("invScheduleEnabled");
  const invScheduleFields = document.getElementById("invScheduleFields");
  const invDepositPct = document.getElementById("invDepositPct");
  const invBalancePctReadout = document.getElementById("invBalancePctReadout");
  const invDepositLabel = document.getElementById("invDepositLabel");
  const invBalanceLabel = document.getElementById("invBalanceLabel");

  const invMaintEnabled = document.getElementById("invMaintEnabled");
  const invMaintFields = document.getElementById("invMaintFields");
  const invMaintSelectedOption = document.getElementById("invMaintSelectedOption");
  const invMaintRetainerRate = document.getElementById("invMaintRetainerRate");
  const invMaintHourlyRate = document.getElementById("invMaintHourlyRate");
  const invMaintRetainerDetails = document.getElementById("invMaintRetainerDetails");

  const invShowZelle = document.getElementById("invShowZelle");
  const invZelle = document.getElementById("invZelle");
  const invShowVenmo = document.getElementById("invShowVenmo");
  const invVenmo = document.getElementById("invVenmo");
  const invShowCashApp = document.getElementById("invShowCashApp");
  const invCashApp = document.getElementById("invCashApp");
  const invFooterNote = document.getElementById("invFooterNote");

  const studioToast = document.getElementById("studioToast");

  // --- STATE ---
  const initialAuth = window.__sosaStudioAuth || {
    isAdmin: Boolean(window.__sosaStudioIsAdmin),
    canUseInvoices: Boolean(window.__sosaStudioIsAdmin),
    isInvoiceOnly: false
  };
  let isAdmin = Boolean(initialAuth.isAdmin);
  let canUseInvoices = Boolean(initialAuth.canUseInvoices);
  let isInvoiceOnly = Boolean(initialAuth.isInvoiceOnly);
  let activeMode = "writing";
  let state = core.loadInvoiceDraft(getSafeLocalStorage());
  let savedOriginalTitle = null;
  let toastTimer = null;
  let saveIndicatorTimer = null;

  function getSafeLocalStorage() {
    try {
      return window.localStorage;
    } catch (_) {
      return null;
    }
  }

  function safeSessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      window.sessionStorage.setItem(key, val);
    } catch (_) {}
  }

  function showStudioToast(msg) {
    if (!studioToast) return;
    studioToast.textContent = msg;
    studioToast.classList.remove("is-error");
    studioToast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      studioToast.classList.remove("is-visible");
    }, 2800);
  }

  function persistState() {
    const saved = core.saveInvoiceDraft(getSafeLocalStorage(), state);
    if (invSaveStatusText) {
      invSaveStatusText.textContent = saved ? "Saved locally" : "Storage unavailable";
      clearTimeout(saveIndicatorTimer);
      if (saved) {
        saveIndicatorTimer = setTimeout(() => {
          if (invSaveStatusText) invSaveStatusText.textContent = "Saved locally";
        }, 1200);
      }
    }
  }

  // --- WORKSPACE MODE SWITCHING (ROLE & ADMIN GATED) ---
  function setStudioMode(mode, { updateHash = true } = {}) {
    if (!canUseInvoices) return;
    const next = isInvoiceOnly ? "invoices" : mode === "invoices" ? "invoices" : "writing";
    activeMode = next;
    safeSessionSet(ACTIVE_MODE_KEY, next);

    const isInvoices = next === "invoices";
    document.body.classList.toggle("studio-mode-invoices", isInvoices);
    if (writingWorkspace) writingWorkspace.style.display = isAdmin && !isInvoices ? "flex" : "none";
    if (invoiceWorkspace) invoiceWorkspace.style.display = isInvoices ? "flex" : "none";
    if (studioNavBadge) {
      studioNavBadge.textContent = isInvoices ? "Invoice Studio" : "Writing Studio";
    }

    if (modeSwitcher) {
      modeSwitcher.querySelectorAll("[data-studio-mode]").forEach((btn) => {
        const match = btn.getAttribute("data-studio-mode") === next;
        btn.classList.toggle("is-active", match);
        btn.setAttribute("aria-selected", match ? "true" : "false");
      });
    }

    if (updateHash && window.history && typeof window.history.replaceState === "function") {
      const targetHash = isInvoices ? "#invoices" : "";
      const baseUrl = window.location.pathname + window.location.search + targetHash;
      try {
        window.history.replaceState(null, "", baseUrl);
      } catch (_) {}
    }

    if (isInvoices) {
      requestAnimationFrame(() => updatePreviewScale());
    }
    requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }

  function applyAuthState(authDetail) {
    const detail =
      typeof authDetail === "boolean"
        ? { isAdmin: authDetail, canUseInvoices: authDetail, isInvoiceOnly: false }
        : authDetail || {};

    isAdmin = Boolean(detail.isAdmin);
    isInvoiceOnly = Boolean(detail.isInvoiceOnly);
    canUseInvoices = Boolean(
      detail.canUseInvoices !== undefined ? detail.canUseInvoices : isAdmin || isInvoiceOnly
    );

    if (!canUseInvoices) {
      activeMode = "writing";
      document.body.classList.remove("studio-mode-invoices");
      if (modeSwitcher) modeSwitcher.style.display = "none";
      if (invoiceWorkspace) invoiceWorkspace.style.display = "none";
      if (studioNavBadge) studioNavBadge.textContent = "Writing Studio";
      return;
    }

    if (isInvoiceOnly) {
      if (modeSwitcher) modeSwitcher.style.display = "none";
      setStudioMode("invoices", { updateHash: false });
      return;
    }

    if (modeSwitcher) modeSwitcher.style.display = "inline-flex";
    const wantInvoices =
      window.location.hash === "#invoices" ||
      safeSessionGet(ACTIVE_MODE_KEY) === "invoices";
    setStudioMode(wantInvoices ? "invoices" : "writing", { updateHash: false });
  }

  window.addEventListener("studio:auth-change", (ev) => {
    applyAuthState(ev.detail || {});
  });

  window.addEventListener("hashchange", () => {
    if (!canUseInvoices) return;
    if (window.location.hash === "#invoices") {
      setStudioMode("invoices", { updateHash: false });
    }
  });

  if (modeSwitcher) {
    modeSwitcher.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-studio-mode]");
      if (!btn || !isAdmin || isInvoiceOnly) return;
      setStudioMode(btn.getAttribute("data-studio-mode"));
    });
  }

  // --- LAYOUT MODE CAPSULE (SPLIT / FORM / PREVIEW) ---
  const invoiceLayoutCapsule = document.getElementById("invoiceLayoutCapsule");
  if (invoiceLayoutCapsule && invoiceSplitBody) {
    invoiceLayoutCapsule.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-inv-layout]");
      if (!btn) return;
      const layout = btn.getAttribute("data-inv-layout");
      invoiceLayoutCapsule.querySelectorAll("[data-inv-layout]").forEach((el) => {
        el.classList.toggle("is-active", el === btn);
      });
      invoiceSplitBody.classList.remove("mode-form", "mode-preview");
      if (layout === "form") invoiceSplitBody.classList.add("mode-form");
      if (layout === "preview") invoiceSplitBody.classList.add("mode-preview");
      requestAnimationFrame(() => updatePreviewScale());
    });
  }

  // --- RESPONSIVE US LETTER PREVIEW SCALING & 1-PAGE PRINT FIT ---
  function measureNaturalContentPx() {
    if (!invoiceSheet) return 0;
    let total = 0;
    const children = Array.from(invoiceSheet.children);
    for (const child of children) {
      const cs = window.getComputedStyle(child);
      const isFooter = child.classList.contains("inv-footer");
      const mt = isFooter ? 0 : parseFloat(cs.marginTop) || 0;
      const mb = parseFloat(cs.marginBottom) || 0;
      total += child.offsetHeight + mt + mb;
    }
    return total;
  }

  function syncOnePagePrintFit() {
    if (!invoiceSheet) return { fitsNaturally: true, zoom: 1 };
    const naturalContentPx = measureNaturalContentPx();
    const fit = core.computePrintFitScale(naturalContentPx, 944);
    invoiceSheet.style.setProperty("--inv-print-zoom", String(fit.zoom));
    invoiceSheet.classList.toggle("is-print-scaled", !fit.fitsNaturally);
    return fit;
  }

  function updatePreviewScale() {
    if (!invoicePreviewScroll || !invoicePaperScaleWrap || !invoiceSheet) return;
    if (invoiceWorkspace && invoiceWorkspace.style.display === "none") return;

    const fit = syncOnePagePrintFit();
    const sheetWidth = 816;
    const availWidth = Math.max(240, invoicePreviewScroll.clientWidth - 40);
    const scale = Math.min(1, availWidth / sheetWidth);
    invoicePaperScaleWrap.style.setProperty("--invoice-preview-scale", scale.toFixed(4));

    const naturalHeight = invoiceSheet.offsetHeight || 1056;
    invoicePaperScaleWrap.style.setProperty(
      "--invoice-preview-scaled-height",
      `${Math.ceil(naturalHeight * scale)}px`
    );

    if (invScaleIndicator) {
      const fitLabel = fit.fitsNaturally
        ? "Fits 1 Page"
        : `Auto-fit 1 Page (${Math.round(fit.zoom * 100)}%)`;
      invScaleIndicator.textContent = `8.5 × 11 in · ${fitLabel} · ${Math.round(scale * 100)}%`;
    }
  }

  if (typeof ResizeObserver === "function" && invoicePreviewScroll) {
    const ro = new ResizeObserver(() => updatePreviewScale());
    ro.observe(invoicePreviewScroll);
  }
  window.addEventListener("resize", updatePreviewScale, { passive: true });

  // --- SYNC FORM FROM STATE ---
  function syncFormFromState() {
    if (invNumber) invNumber.value = state.invoiceNumber;
    if (invIssueDate) invIssueDate.value = state.issueDate;
    if (invDueDate) invDueDate.value = state.dueDate;
    if (invClientName) invClientName.value = state.clientName;
    if (invClientDomain) invClientDomain.value = state.clientDomain;
    if (invClientEmail) invClientEmail.value = state.clientEmail;
    if (invProjectSummary) invProjectSummary.value = state.projectSummary;

    if (invScheduleEnabled) invScheduleEnabled.checked = state.schedule.enabled;
    if (invScheduleFields) invScheduleFields.style.display = state.schedule.enabled ? "grid" : "none";
    if (invDepositPct) invDepositPct.value = String(state.schedule.depositPct);
    if (invBalancePctReadout) invBalancePctReadout.value = `${100 - state.schedule.depositPct}%`;
    if (invDepositLabel) invDepositLabel.value = state.schedule.depositLabel;
    if (invBalanceLabel) invBalanceLabel.value = state.schedule.balanceLabel;

    if (invMaintEnabled) invMaintEnabled.checked = state.maintenance.enabled;
    if (invMaintFields) invMaintFields.style.display = state.maintenance.enabled ? "grid" : "none";
    if (invMaintSelectedOption) invMaintSelectedOption.value = state.maintenance.selectedOption || "none";
    if (invMaintRetainerRate) invMaintRetainerRate.value = state.maintenance.retainerRate;
    if (invMaintHourlyRate) invMaintHourlyRate.value = state.maintenance.hourlyRate;
    if (invMaintRetainerDetails) invMaintRetainerDetails.value = state.maintenance.retainerDetails;

    if (invShowZelle) invShowZelle.checked = state.handles.showZelle;
    if (invZelle) invZelle.value = state.handles.zelle;
    if (invShowVenmo) invShowVenmo.checked = state.handles.showVenmo;
    if (invVenmo) invVenmo.value = state.handles.venmo;
    if (invShowCashApp) invShowCashApp.checked = state.handles.showCashApp;
    if (invCashApp) invCashApp.value = state.handles.cashApp;
    if (invFooterNote) invFooterNote.value = state.footerNote;

    renderItemEditors();
  }

  function renderItemEditors() {
    if (!invItemsList) return;
    const esc = core.escapeInvoiceHtml;
    invItemsList.innerHTML = state.items
      .map((item, idx) => {
        const rateNum = Number(item.rate);
        const isDiscount = rateNum < 0;
        const isFree = rateNum === 0;
        const idxLabel = String(idx + 1).padStart(2, "0");
        const rowTypeLabel = isDiscount
          ? "DISCOUNT / CREDIT"
          : isFree
          ? "COMPLIMENTARY ($0)"
          : "SERVICE ITEM";
        return `
          <div class="inv-item-editor-row ${isDiscount ? "is-discount-row" : isFree ? "is-free-row" : ""}" data-item-index="${idx}">
            <div class="inv-item-editor-top">
              <span class="inv-item-index-tag">[${idxLabel}] ${rowTypeLabel}</span>
              <button type="button" class="inv-item-remove-btn" data-remove-item="${idx}" title="Remove line item" aria-label="Remove line item ${idx + 1}" ${state.items.length <= 1 ? "disabled style='opacity:0.4;cursor:not-allowed;'" : ""}>
                <i class="bx bx-x" aria-hidden="true"></i>
              </button>
            </div>
            <input
              type="text"
              class="studio-input"
              data-item-field="description"
              data-item-index="${idx}"
              value="${esc(item.description)}"
              placeholder="Deliverable or discount description"
            >
            <input
              type="text"
              class="studio-input"
              data-item-field="sublabel"
              data-item-index="${idx}"
              value="${esc(item.sublabel)}"
              placeholder="Optional sub-label or domain (e.g. clientdomain.com)"
              style="font-size:0.78rem;"
            >
            <div class="inv-item-numbers-grid">
              <div class="meta-field">
                <label class="meta-label">Qty</label>
                <input
                  type="number"
                  step="any"
                  class="studio-input inv-form-mono-input"
                  data-item-field="qty"
                  data-item-index="${idx}"
                  value="${esc(String(item.qty))}"
                >
              </div>
              <div class="meta-field">
                <label class="meta-label">Rate (USD, negative for discount)</label>
                <input
                  type="number"
                  step="0.01"
                  class="studio-input inv-form-mono-input"
                  data-item-field="rate"
                  data-item-index="${idx}"
                  value="${esc(String(item.rate))}"
                >
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // --- RENDER LIVE US LETTER INVOICE SHEET ---
  function renderInvoiceSheet() {
    if (!invoiceSheet) return;
    const esc = core.escapeInvoiceHtml;
    const totals = core.calculateInvoiceTotals(state.items, state.schedule.depositPct);

    if (invoiceHeaderNumBadge) {
      invoiceHeaderNumBadge.textContent = state.invoiceNumber.trim() || "DRAFT";
    }
    if (invBalancePctReadout) {
      invBalancePctReadout.value = `${totals.balancePct}%`;
    }

    const issueFormatted = core.formatIsoDateDisplay(state.issueDate);
    const dueFormatted = core.formatIsoDateDisplay(state.dueDate);
    const invoiceNumDisplay = state.invoiceNumber.trim() || "INV-2026-001";
    const clientNameDisplay = state.clientName.trim() || "Client Name";
    const clientDomainDisplay = state.clientDomain.trim();
    const clientEmailDisplay = state.clientEmail.trim();
    const projectSummaryDisplay = state.projectSummary.trim() || "Web Design & Development Commission";

    const rowsHtml = state.items
      .map((item, idx) => {
        const lineCalc = totals.lines[idx] || { qty: 0, rateCents: 0, amountCents: 0, isDiscount: false, isFree: false };
        const idxStr = String(idx + 1).padStart(2, "0");
        const qtyDisplay = Number.isInteger(lineCalc.qty) ? String(lineCalc.qty) : lineCalc.qty.toFixed(2);
        const rowClass = lineCalc.isDiscount
          ? "is-discount-line"
          : lineCalc.isFree
          ? "is-free-line"
          : "";
        const rateCellHtml = lineCalc.isFree
          ? `<span class="inv-free-badge inv-mono">INCLUDED</span>`
          : esc(core.formatCurrencyCents(lineCalc.rateCents));
        return `
          <tr class="${rowClass}">
            <td class="col-idx inv-mono">${idxStr}</td>
            <td>
              <div class="inv-line-title">${esc(item.description || "Untitled Line Item")}</div>
              ${item.sublabel && item.sublabel.trim() ? `<div class="inv-line-sublabel inv-mono">${esc(item.sublabel.trim())}</div>` : ""}
            </td>
            <td class="is-num inv-mono inv-line-qty">${esc(qtyDisplay)}</td>
            <td class="is-num inv-mono inv-line-rate">${rateCellHtml}</td>
            <td class="is-num inv-mono inv-line-amount">${esc(core.formatCurrencyCents(lineCalc.amountCents))}</td>
          </tr>
        `;
      })
      .join("");

    const scheduleSectionHtml = state.schedule.enabled
      ? `
        <section class="inv-schedule-section" aria-label="Payment Schedule">
          <div class="inv-section-kicker">
            <span class="inv-section-kicker-num">02 //</span>
            <span>Payment Schedule Breakdown</span>
          </div>
          <div class="inv-schedule-grid">
            <div class="inv-schedule-card is-kickoff">
              <div>
                <div class="inv-schedule-label">${esc(state.schedule.depositLabel || "Deposit Due Upon Kickoff")}</div>
                <div class="inv-schedule-pct inv-mono">${totals.depositPct}% OF NET TOTAL</div>
              </div>
              <div class="inv-schedule-amt inv-mono">${esc(core.formatCurrencyCents(totals.depositCents))}</div>
            </div>
            <div class="inv-schedule-card">
              <div>
                <div class="inv-schedule-label">${esc(state.schedule.balanceLabel || "Balance Due Upon Launch")}</div>
                <div class="inv-schedule-pct inv-mono">${totals.balancePct}% OF NET TOTAL</div>
              </div>
              <div class="inv-schedule-amt inv-mono">${esc(core.formatCurrencyCents(totals.balanceCents))}</div>
            </div>
          </div>
        </section>
      `
      : "";

    const isRetainerChecked = state.maintenance.selectedOption === "retainer";
    const isHourlyChecked = state.maintenance.selectedOption === "hourly";

    const renderCheckboxSvg = (checked) =>
      checked
        ? `<svg class="inv-maint-checkbox-svg" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="1.5" fill="#047857" stroke="#047857" stroke-width="1.5"/><path d="M4 8.2L6.8 11L12.2 5.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"/></svg>`
        : `<svg class="inv-maint-checkbox-svg" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="1.5" fill="#FFFFFF" stroke="#111315" stroke-width="1.5"/></svg>`;

    const maintSectionHtml = state.maintenance.enabled
      ? `
        <section class="inv-maint-section" aria-label="Optional Ongoing Maintenance">
          <div class="inv-section-kicker">
            <span class="inv-section-kicker-num">${state.schedule.enabled ? "03" : "02"} //</span>
            <span>${esc(state.maintenance.title || "Optional Ongoing Maintenance (Post-Launch)")}</span>
          </div>
          <div class="inv-maint-checklist">
            <div class="inv-maint-check-row ${isRetainerChecked ? "is-selected" : ""}" data-maint-choice="retainer" role="checkbox" aria-checked="${isRetainerChecked ? "true" : "false"}" title="Click to toggle selection">
              <span class="inv-maint-checkbox ${isRetainerChecked ? "is-checked" : ""}" aria-hidden="true">${renderCheckboxSvg(isRetainerChecked)}</span>
              <div class="inv-maint-check-copy">
                <span class="inv-maint-opt-title">${esc(state.maintenance.retainerLabel || "Monthly Care Retainer")}</span>
                ${state.maintenance.retainerDetails && state.maintenance.retainerDetails.trim()
                  ? `<span class="inv-maint-details"> &mdash; ${esc(state.maintenance.retainerDetails.trim())}</span>`
                  : ""}
              </div>
              <span class="inv-maint-rate inv-mono">${esc(state.maintenance.retainerRate || "$35.00/mo")}</span>
            </div>
            <div class="inv-maint-check-row ${isHourlyChecked ? "is-selected" : ""}" data-maint-choice="hourly" role="checkbox" aria-checked="${isHourlyChecked ? "true" : "false"}" title="Click to toggle selection">
              <span class="inv-maint-checkbox ${isHourlyChecked ? "is-checked" : ""}" aria-hidden="true">${renderCheckboxSvg(isHourlyChecked)}</span>
              <div class="inv-maint-check-copy">
                <span class="inv-maint-opt-title">${esc(state.maintenance.hourlyLabel || "Pay-As-You-Go")}</span>
                <span class="inv-maint-details"> &mdash; billed hourly as updates are requested</span>
              </div>
              <span class="inv-maint-rate inv-mono">${esc(state.maintenance.hourlyRate || "$30.00/hr")}</span>
            </div>
          </div>
        </section>
      `
      : "";

    const activeMethods = [];
    if (state.handles.showZelle) {
      activeMethods.push({ name: "Zelle", value: state.handles.zelle.trim(), placeholder: "Phone / email upon request" });
    }
    if (state.handles.showVenmo) {
      activeMethods.push({ name: "Venmo", value: state.handles.venmo.trim(), placeholder: "@handle" });
    }
    if (state.handles.showCashApp) {
      activeMethods.push({ name: "Cash App", value: state.handles.cashApp.trim(), placeholder: "$cashtag" });
    }

    const paymentMethodsGridStyle =
      activeMethods.length > 0
        ? `style="grid-template-columns: repeat(${activeMethods.length}, minmax(0, 1fr));"`
        : "";

    const paymentMethodsHtml =
      activeMethods.length > 0
        ? `
          <div class="inv-payment-methods-box">
            <div class="inv-section-kicker" style="margin-bottom:4px;">
              <span class="inv-section-kicker-num">REMIT //</span>
              <span>Accepted Payment Methods</span>
            </div>
            <div class="inv-payment-methods-grid" ${paymentMethodsGridStyle}>
              ${activeMethods
                .map((m) => {
                  const hasVal = Boolean(m.value);
                  return `
                    <div class="inv-pay-method">
                      <div class="inv-pay-method-name">${esc(m.name)}</div>
                      <div class="inv-pay-method-val inv-mono ${hasVal ? "" : "is-placeholder"}">${esc(hasVal ? m.value : m.placeholder)}</div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        `
        : "";

    invoiceSheet.innerHTML = `
      <div class="inv-top-bar inv-mono">
        <span>SOSASPEAKS STUDIO // COMMISSION LEDGER</span>
        <span class="inv-top-bar-status">
          <span class="inv-top-bar-dot" aria-hidden="true"></span>
          <span>USD · OFFICIAL INVOICE</span>
        </span>
      </div>

      <header class="inv-header">
        <div class="inv-brand-block">
          <div class="inv-logo-lockup">
            <img src="assets/images/homepics/Sosa-Icon-V3.png" alt="SosaSpeaks Mark" class="inv-logo-mark">
            <div class="inv-brand-wordmark-col">
              <div class="inv-wordmark-row">
                <img src="assets/images/homepics/sosaspeaks-logo-3-dark.png" alt="SosaSpeaks" class="inv-logo-wordmark">
                <span class="inv-studio-sbu-badge">Studio</span>
              </div>
              <div class="inv-brand-subline">An SBU of SosaSpeaks · Independent Web Design &amp; Engineering</div>
            </div>
          </div>
          <div class="inv-brand-meta inv-mono">
            <span>sosaspeaks.org</span>
            <span class="inv-brand-meta-sep">/</span>
            <span>sosa@sosaspeaks.org</span>
          </div>
        </div>

        <div class="inv-doc-meta-box">
          <div class="inv-doc-heading-row">
            <span class="inv-doc-word">Invoice</span>
            <span class="inv-doc-number inv-mono">#${esc(invoiceNumDisplay)}</span>
          </div>
          <div class="inv-meta-kv-list inv-mono">
            <div class="inv-meta-kv">
              <span class="inv-meta-k">Issue Date</span>
              <span class="inv-meta-v">${esc(issueFormatted)}</span>
            </div>
            <div class="inv-meta-kv">
              <span class="inv-meta-k">Due Date</span>
              <span class="inv-meta-v">${esc(dueFormatted)}</span>
            </div>
            <div class="inv-meta-kv">
              <span class="inv-meta-k">Net Total</span>
              <span class="inv-meta-v">${esc(core.formatCurrencyCents(totals.netTotalCents))}</span>
            </div>
          </div>
        </div>
      </header>

      <section class="inv-parties-grid" aria-label="Client and Project Details">
        <div>
          <div class="inv-section-kicker">
            <span class="inv-section-kicker-num">00 //</span>
            <span>Billed To</span>
          </div>
          <h2 class="inv-client-name">${esc(clientNameDisplay)}</h2>
          <p class="inv-client-sub">
            ${clientDomainDisplay ? `<span class="inv-client-domain inv-mono">${esc(clientDomainDisplay)}</span>` : ""}
            ${clientDomainDisplay && clientEmailDisplay ? ` <span>&middot;</span> ` : ""}
            ${clientEmailDisplay ? `<span class="inv-mono">${esc(clientEmailDisplay)}</span>` : ""}
          </p>
        </div>
        <div class="inv-project-box">
          <div class="inv-section-kicker">
            <span class="inv-section-kicker-num">REF //</span>
            <span>Commission Scope</span>
          </div>
          <p class="inv-project-summary">${esc(projectSummaryDisplay)}</p>
          <p class="inv-project-currency-note inv-mono">Currency: USD · All figures tabular</p>
        </div>
      </section>

      <section class="inv-items-section" aria-label="Itemized Services">
        <div class="inv-section-kicker">
          <span class="inv-section-kicker-num">01 //</span>
          <span>Itemized Statement</span>
        </div>
        <table class="inv-table">
          <thead>
            <tr>
              <th class="col-idx">#</th>
              <th>Description</th>
              <th class="is-num col-qty">Qty</th>
              <th class="is-num col-rate">Rate</th>
              <th class="is-num col-amount">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="inv-totals-wrap">
          <div class="inv-totals-box">
            <div class="inv-total-row">
              <span>Subtotal</span>
              <span class="inv-mono">${esc(core.formatCurrencyCents(totals.subtotalCents))}</span>
            </div>
            ${totals.hasDiscounts
              ? `
                <div class="inv-total-row is-discount">
                  <span>Discounts / Adjustments</span>
                  <span class="inv-mono">${esc(core.formatCurrencyCents(totals.discountCents))}</span>
                </div>
              `
              : ""}
            <div class="inv-total-row is-net">
              <span>Net Project Total</span>
              <span class="inv-mono">${esc(core.formatCurrencyCents(totals.netTotalCents))}</span>
            </div>
          </div>
        </div>
      </section>

      ${scheduleSectionHtml}
      ${maintSectionHtml}

      <footer class="inv-footer">
        ${paymentMethodsHtml}
        <div class="inv-footer-bottom">
          <span class="inv-thank-you">${esc(state.footerNote || "Thank you for working with SosaSpeaks Studio.")}</span>
          <span class="inv-footer-sig inv-mono">SOSASPEAKS STUDIO · SBU OF SOSASPEAKS · SOSASPEAKS.ORG</span>
        </div>
      </footer>
    `;

    requestAnimationFrame(() => updatePreviewScale());
  }

  function commitChange() {
    persistState();
    renderInvoiceSheet();
  }

  // --- BIND FORM EVENTS ---
  function bindInput(el, updater) {
    if (!el) return;
    el.addEventListener("input", () => {
      updater(el.value);
      commitChange();
    });
  }

  bindInput(invNumber, (v) => { state.invoiceNumber = v; });
  bindInput(invIssueDate, (v) => { state.issueDate = v; });
  bindInput(invDueDate, (v) => { state.dueDate = v; });
  bindInput(invClientName, (v) => { state.clientName = v; });
  bindInput(invClientDomain, (v) => { state.clientDomain = v; });
  bindInput(invClientEmail, (v) => { state.clientEmail = v; });
  bindInput(invProjectSummary, (v) => { state.projectSummary = v; });

  if (invScheduleEnabled) {
    invScheduleEnabled.addEventListener("change", () => {
      state.schedule.enabled = invScheduleEnabled.checked;
      if (invScheduleFields) invScheduleFields.style.display = state.schedule.enabled ? "grid" : "none";
      commitChange();
    });
  }
  bindInput(invDepositPct, (v) => {
    const parsed = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    state.schedule.depositPct = parsed;
  });
  bindInput(invDepositLabel, (v) => { state.schedule.depositLabel = v; });
  bindInput(invBalanceLabel, (v) => { state.schedule.balanceLabel = v; });

  if (invMaintEnabled) {
    invMaintEnabled.addEventListener("change", () => {
      state.maintenance.enabled = invMaintEnabled.checked;
      if (invMaintFields) invMaintFields.style.display = state.maintenance.enabled ? "grid" : "none";
      commitChange();
    });
  }
  if (invMaintSelectedOption) {
    invMaintSelectedOption.addEventListener("change", () => {
      const val = invMaintSelectedOption.value;
      state.maintenance.selectedOption = val === "retainer" || val === "hourly" ? val : "none";
      commitChange();
    });
  }
  if (invoiceSheet) {
    invoiceSheet.addEventListener("click", (ev) => {
      const row = ev.target.closest("[data-maint-choice]");
      if (!row) return;
      const choice = row.getAttribute("data-maint-choice");
      if (choice !== "retainer" && choice !== "hourly") return;
      state.maintenance.selectedOption =
        state.maintenance.selectedOption === choice ? "none" : choice;
      if (invMaintSelectedOption) invMaintSelectedOption.value = state.maintenance.selectedOption;
      commitChange();
    });
  }
  bindInput(invMaintRetainerRate, (v) => { state.maintenance.retainerRate = v; });
  bindInput(invMaintHourlyRate, (v) => { state.maintenance.hourlyRate = v; });
  bindInput(invMaintRetainerDetails, (v) => { state.maintenance.retainerDetails = v; });

  if (invShowZelle) {
    invShowZelle.addEventListener("change", () => {
      state.handles.showZelle = invShowZelle.checked;
      commitChange();
    });
  }
  bindInput(invZelle, (v) => { state.handles.zelle = v; });

  if (invShowVenmo) {
    invShowVenmo.addEventListener("change", () => {
      state.handles.showVenmo = invShowVenmo.checked;
      commitChange();
    });
  }
  bindInput(invVenmo, (v) => { state.handles.venmo = v; });

  if (invShowCashApp) {
    invShowCashApp.addEventListener("change", () => {
      state.handles.showCashApp = invShowCashApp.checked;
      commitChange();
    });
  }
  bindInput(invCashApp, (v) => { state.handles.cashApp = v; });
  bindInput(invFooterNote, (v) => { state.footerNote = v; });

  // Dynamic Line Item Delegation
  if (invItemsList) {
    invItemsList.addEventListener("input", (ev) => {
      const target = ev.target.closest("[data-item-field]");
      if (!target) return;
      const idx = Number(target.getAttribute("data-item-index"));
      const field = target.getAttribute("data-item-field");
      if (!Number.isInteger(idx) || !state.items[idx]) return;

      if (field === "qty" || field === "rate") {
        state.items[idx][field] = target.value === "" ? 0 : Number(target.value);
        const rowEl = target.closest(".inv-item-editor-row");
        if (rowEl && field === "rate") {
          const r = Number(state.items[idx].rate);
          rowEl.classList.toggle("is-discount-row", r < 0);
          rowEl.classList.toggle("is-free-row", r === 0);
        }
      } else {
        state.items[idx][field] = target.value;
      }
      commitChange();
    });

    invItemsList.addEventListener("click", (ev) => {
      const removeBtn = ev.target.closest("[data-remove-item]");
      if (!removeBtn || state.items.length <= 1) return;
      const idx = Number(removeBtn.getAttribute("data-remove-item"));
      if (!Number.isInteger(idx)) return;
      state.items.splice(idx, 1);
      renderItemEditors();
      commitChange();
    });
  }

  if (invAddItemBtn) {
    invAddItemBtn.addEventListener("click", () => {
      state.items.push({
        id: `item-${Date.now()}`,
        description: "Additional Deliverable",
        sublabel: "",
        qty: 1,
        rate: 100
      });
      renderItemEditors();
      commitChange();
    });
  }

  if (invAddDiscountBtn) {
    invAddDiscountBtn.addEventListener("click", () => {
      state.items.push({
        id: `disc-${Date.now()}`,
        description: "Discount / Credit",
        sublabel: "Studio adjustment",
        qty: 1,
        rate: -50
      });
      renderItemEditors();
      commitChange();
    });
  }

  // Command Bar Buttons
  if (invNewClientBtn) {
    invNewClientBtn.addEventListener("click", () => {
      state = core.resetClientDraftKeepHandles(state);
      syncFormFromState();
      commitChange();
      showStudioToast("Cleared client & line items (payment handles kept)");
    });
  }

  if (invResetAllBtn) {
    invResetAllBtn.addEventListener("click", () => {
      if (!window.confirm("Reset all invoice fields AND clear saved payment handles?")) {
        return;
      }
      state = core.createDefaultInvoiceState();
      syncFormFromState();
      commitChange();
      showStudioToast("Reset invoice & payment handles to defaults");
    });
  }

  // Handle Ctrl+S cleanly in Invoices mode (local save without native Save Page dialog)
  window.addEventListener("keydown", (e) => {
    if (
      canUseInvoices &&
      document.body.classList.contains("studio-mode-invoices") &&
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "s"
    ) {
      e.preventDefault();
      persistState();
      showStudioToast("Invoice draft saved locally");
    }
  });

  // --- CLEAN PDF PRINT FLOW ---
  function applyPrintTitle() {
    if (!document.body.classList.contains("studio-mode-invoices")) return;
    syncOnePagePrintFit();
    if (savedOriginalTitle === null) {
      savedOriginalTitle = document.title;
    }
    document.title = core.buildPdfDocumentTitle(state.invoiceNumber, "SosaSpeaks Studio");
  }

  function restorePrintTitle() {
    if (savedOriginalTitle !== null) {
      document.title = savedOriginalTitle;
      savedOriginalTitle = null;
    }
  }

  window.addEventListener("beforeprint", applyPrintTitle);
  window.addEventListener("afterprint", restorePrintTitle);

  if (invExportPdfBtn) {
    invExportPdfBtn.addEventListener("click", () => {
      if (!canUseInvoices) return;
      applyPrintTitle();
      window.print();
    });
  }

  // --- INITIALIZE ---
  syncFormFromState();
  renderInvoiceSheet();
  applyAuthState({ isAdmin, canUseInvoices, isInvoiceOnly });
});
