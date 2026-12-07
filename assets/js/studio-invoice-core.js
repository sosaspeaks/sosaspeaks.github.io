/**
 * SosaSpeaks Studio — Pure Invoice Calculation, Formatting & Storage Core
 * UMD module exported as window.SosaInvoiceCore in browser and module.exports in Node.
 */
(function initSosaInvoiceCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SosaInvoiceCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function buildSosaInvoiceCore() {
  const DRAFT_STORAGE_KEY = "sosa_studio_invoice_draft_v1";
  const HANDLES_STORAGE_KEY = "sosa_studio_invoice_handles_v1";

  const MONTH_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  function toIsoDateString(dateObj) {
    const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function parseIsoParts(isoDate) {
    if (typeof isoDate !== "string") return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (
      probe.getUTCFullYear() !== year ||
      probe.getUTCMonth() !== month - 1 ||
      probe.getUTCDate() !== day
    ) {
      return null;
    }
    return { year, month, day, utcMs: probe.getTime() };
  }

  function addDaysIso(isoDate, days) {
    const parsed = parseIsoParts(isoDate);
    if (!parsed) return "";
    const delta = Number.isFinite(Number(days)) ? Math.trunc(Number(days)) : 0;
    const next = new Date(parsed.utcMs + delta * 86400000);
    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, "0");
    const d = String(next.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatIsoDateDisplay(isoDate) {
    const parsed = parseIsoParts(isoDate);
    if (!parsed) return "—";
    const mName = MONTH_SHORT[parsed.month - 1];
    const dStr = String(parsed.day).padStart(2, "0");
    return `${mName} ${dStr}, ${parsed.year}`;
  }

  function parseNumber(val, fallback) {
    if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
    if (typeof val === "string") {
      const cleaned = val.replace(/[$,\s]/g, "").trim();
      if (!cleaned) return fallback;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  }

  function parseDollarsToCents(value) {
    const num = parseNumber(value, 0);
    return Math.round(num * 100);
  }

  function formatCurrencyCents(cents) {
    const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
    const negative = safe < 0;
    const absCents = Math.abs(safe);
    const dollars = Math.floor(absCents / 100);
    const rem = String(absCents % 100).padStart(2, "0");
    const formattedDollars = dollars.toLocaleString("en-US");
    return `${negative ? "-" : ""}$${formattedDollars}.${rem}`;
  }

  function calculateInvoiceTotals(items, depositPctInput) {
    const list = Array.isArray(items) ? items : [];
    let subtotalCents = 0;
    let discountCents = 0;

    const lines = list.map((item) => {
      const rawQty = parseNumber(item && item.qty, 0);
      const qty = Number.isFinite(rawQty) ? rawQty : 0;
      const rateCents = parseDollarsToCents(item && item.rate);
      const amountCents = Math.round(qty * rateCents);
      if (amountCents >= 0) {
        subtotalCents += amountCents;
      } else {
        discountCents += amountCents;
      }
      return {
        qty,
        rateCents,
        amountCents,
        isDiscount: amountCents < 0,
        isFree: amountCents === 0
      };
    });

    const netTotalCents = subtotalCents + discountCents;
    const rawPct = parseNumber(depositPctInput, 50);
    const depositPct = Math.max(0, Math.min(100, Math.round(rawPct)));
    const balancePct = 100 - depositPct;

    const payableCents = Math.max(0, netTotalCents);
    const depositCents = Math.round((payableCents * depositPct) / 100);
    const balanceCents = payableCents - depositCents;

    return {
      lines,
      subtotalCents,
      discountCents,
      netTotalCents,
      hasDiscounts: discountCents < 0,
      depositPct,
      balancePct,
      depositCents,
      balanceCents
    };
  }

  function createDefaultPaymentHandles() {
    return {
      zelle: "",
      venmo: "",
      cashApp: "",
      showZelle: true,
      showVenmo: true,
      showCashApp: true
    };
  }

  function createDefaultInvoiceState(todayIso) {
    const issueDate = parseIsoParts(todayIso) ? todayIso : toIsoDateString(new Date());
    const dueDate = addDaysIso(issueDate, 14);
    return {
      invoiceNumber: "INV-2026-001",
      issueDate,
      dueDate,
      clientName: "Client Name",
      clientDomain: "clientdomain.com",
      clientEmail: "",
      projectSummary: "Web Design & Static Prototype Build",
      items: [
        {
          id: "item-1",
          description: "Custom Website Redesign & Static Prototype Build",
          sublabel: "clientdomain.com",
          qty: 1,
          rate: 500
        },
        {
          id: "item-2",
          description: "Cloudflare Hosting Setup & Domain Management",
          sublabel: "DNS configuration, SSL/TLS & edge deployment",
          qty: 1,
          rate: 0
        },
        {
          id: "item-3",
          description: "Friends & Family Discount",
          sublabel: "Promotional studio adjustment",
          qty: 1,
          rate: -200
        }
      ],
      schedule: {
        enabled: true,
        depositPct: 50,
        depositLabel: "Deposit Due Upon Kickoff",
        balanceLabel: "Balance Due Upon Launch"
      },
      maintenance: {
        enabled: true,
        selectedOption: "none",
        title: "Optional Ongoing Maintenance (Post-Launch)",
        retainerLabel: "Monthly Care Retainer",
        retainerRate: "$35.00/mo",
        retainerDetails: "minor content updates, backups, uptime checks",
        hourlyLabel: "Pay-As-You-Go",
        hourlyRate: "$30.00/hr"
      },
      footerNote: "Thank you for working with SosaSpeaks Studio.",
      handles: createDefaultPaymentHandles()
    };
  }

  function normalizePaymentHandles(raw) {
    const base = createDefaultPaymentHandles();
    if (!raw || typeof raw !== "object") return base;
    return {
      zelle: typeof raw.zelle === "string" ? raw.zelle : base.zelle,
      venmo: typeof raw.venmo === "string" ? raw.venmo : base.venmo,
      cashApp: typeof raw.cashApp === "string" ? raw.cashApp : base.cashApp,
      showZelle: typeof raw.showZelle === "boolean" ? raw.showZelle : base.showZelle,
      showVenmo: typeof raw.showVenmo === "boolean" ? raw.showVenmo : base.showVenmo,
      showCashApp: typeof raw.showCashApp === "boolean" ? raw.showCashApp : base.showCashApp
    };
  }

  function normalizeInvoiceState(raw, todayIso) {
    const base = createDefaultInvoiceState(todayIso);
    if (!raw || typeof raw !== "object") return base;

    const items = Array.isArray(raw.items) && raw.items.length > 0
      ? raw.items.map((item, idx) => ({
          id: typeof item?.id === "string" && item.id ? item.id : `item-${idx + 1}`,
          description: typeof item?.description === "string" ? item.description : "",
          sublabel: typeof item?.sublabel === "string" ? item.sublabel : "",
          qty: parseNumber(item?.qty, 1),
          rate: parseNumber(item?.rate, 0)
        }))
      : base.items;

    const sched = raw.schedule && typeof raw.schedule === "object" ? raw.schedule : {};
    const maint = raw.maintenance && typeof raw.maintenance === "object" ? raw.maintenance : {};

    return {
      invoiceNumber: typeof raw.invoiceNumber === "string" ? raw.invoiceNumber : base.invoiceNumber,
      issueDate: parseIsoParts(raw.issueDate) ? raw.issueDate : base.issueDate,
      dueDate: parseIsoParts(raw.dueDate) ? raw.dueDate : base.dueDate,
      clientName: typeof raw.clientName === "string" ? raw.clientName : base.clientName,
      clientDomain: typeof raw.clientDomain === "string" ? raw.clientDomain : base.clientDomain,
      clientEmail: typeof raw.clientEmail === "string" ? raw.clientEmail : base.clientEmail,
      projectSummary: typeof raw.projectSummary === "string" ? raw.projectSummary : base.projectSummary,
      items,
      schedule: {
        enabled: typeof sched.enabled === "boolean" ? sched.enabled : base.schedule.enabled,
        depositPct: Math.max(0, Math.min(100, Math.round(parseNumber(sched.depositPct, base.schedule.depositPct)))),
        depositLabel: typeof sched.depositLabel === "string" ? sched.depositLabel : base.schedule.depositLabel,
        balanceLabel: typeof sched.balanceLabel === "string" ? sched.balanceLabel : base.schedule.balanceLabel
      },
      maintenance: {
        enabled: typeof maint.enabled === "boolean" ? maint.enabled : base.maintenance.enabled,
        selectedOption:
          maint.selectedOption === "retainer" || maint.selectedOption === "hourly"
            ? maint.selectedOption
            : "none",
        title: typeof maint.title === "string" ? maint.title : base.maintenance.title,
        retainerLabel: typeof maint.retainerLabel === "string" ? maint.retainerLabel : base.maintenance.retainerLabel,
        retainerRate: typeof maint.retainerRate === "string" ? maint.retainerRate : base.maintenance.retainerRate,
        retainerDetails: typeof maint.retainerDetails === "string" ? maint.retainerDetails : base.maintenance.retainerDetails,
        hourlyLabel: typeof maint.hourlyLabel === "string" ? maint.hourlyLabel : base.maintenance.hourlyLabel,
        hourlyRate: typeof maint.hourlyRate === "string" ? maint.hourlyRate : base.maintenance.hourlyRate
      },
      footerNote: typeof raw.footerNote === "string" ? raw.footerNote : base.footerNote,
      handles: normalizePaymentHandles(raw.handles)
    };
  }

  function safeReadJson(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function safeWriteJson(storage, key, val) {
    if (!storage || typeof storage.setItem !== "function") return false;
    try {
      storage.setItem(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadPaymentHandles(storage) {
    const parsed = safeReadJson(storage, HANDLES_STORAGE_KEY);
    return normalizePaymentHandles(parsed);
  }

  function savePaymentHandles(storage, handles) {
    return safeWriteJson(storage, HANDLES_STORAGE_KEY, normalizePaymentHandles(handles));
  }

  function loadInvoiceDraft(storage, todayIso) {
    const storedHandles = safeReadJson(storage, HANDLES_STORAGE_KEY);
    const storedDraft = safeReadJson(storage, DRAFT_STORAGE_KEY);
    const normalized = normalizeInvoiceState(storedDraft, todayIso);
    if (storedHandles && typeof storedHandles === "object") {
      normalized.handles = normalizePaymentHandles(storedHandles);
    }
    return normalized;
  }

  function saveInvoiceDraft(storage, state) {
    const normalized = normalizeInvoiceState(state);
    const okDraft = safeWriteJson(storage, DRAFT_STORAGE_KEY, normalized);
    const okHandles = safeWriteJson(storage, HANDLES_STORAGE_KEY, normalized.handles);
    return okDraft && okHandles;
  }

  function resetClientDraftKeepHandles(currentState, todayIso) {
    const fresh = createDefaultInvoiceState(todayIso);
    fresh.handles = normalizePaymentHandles(currentState && currentState.handles);
    return fresh;
  }

  function escapeInvoiceHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildPdfDocumentTitle(invoiceNumber, studioName) {
    const cleanStudio = String(studioName || "SosaSpeaks Studio").replace(/[\r\n\t]+/g, " ").trim() || "SosaSpeaks Studio";
    const cleanNum = String(invoiceNumber || "").replace(/[\r\n\t]+/g, " ").trim();
    if (!cleanNum) return `Invoice — ${cleanStudio}`;
    return `${cleanNum} — ${cleanStudio}`;
  }

  function computePrintFitScale(naturalContentPx, maxPrintablePx) {
    const maxPx = Number.isFinite(Number(maxPrintablePx)) && Number(maxPrintablePx) > 0 ? Number(maxPrintablePx) : 944;
    const contentPx = Number.isFinite(Number(naturalContentPx)) ? Number(naturalContentPx) : 0;
    if (contentPx <= 0 || contentPx <= maxPx) {
      return { fitsNaturally: true, zoom: 1 };
    }
    const rawZoom = Math.floor((maxPx / contentPx) * 1000) / 1000;
    const zoom = Math.max(0.65, Math.min(1, rawZoom));
    return { fitsNaturally: false, zoom };
  }

  function resolveStudioAccess(session) {
    if (!session || typeof session !== "object") {
      return {
        isSignedIn: false,
        role: "",
        isInvoiceOnly: false,
        canWrite: false,
        canUseInvoices: false
      };
    }
    const rawRole = session.user && session.user.app_metadata && session.user.app_metadata.role;
    const role = typeof rawRole === "string" ? rawRole.trim().toLowerCase() : "";
    const isInvoiceOnly = role === "invoice";
    return {
      isSignedIn: true,
      role,
      isInvoiceOnly,
      canWrite: !isInvoiceOnly,
      canUseInvoices: true
    };
  }

  return {
    DRAFT_STORAGE_KEY,
    HANDLES_STORAGE_KEY,
    toIsoDateString,
    addDaysIso,
    formatIsoDateDisplay,
    parseDollarsToCents,
    formatCurrencyCents,
    calculateInvoiceTotals,
    createDefaultPaymentHandles,
    createDefaultInvoiceState,
    normalizePaymentHandles,
    normalizeInvoiceState,
    loadPaymentHandles,
    savePaymentHandles,
    loadInvoiceDraft,
    saveInvoiceDraft,
    resetClientDraftKeepHandles,
    escapeInvoiceHtml,
    buildPdfDocumentTitle,
    computePrintFitScale,
    resolveStudioAccess
  };
});
