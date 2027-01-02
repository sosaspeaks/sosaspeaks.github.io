import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const core = require("../assets/js/studio-invoice-core.js");

test("createDefaultInvoiceState uses generic placeholders with zero private client data", () => {
  const state = core.createDefaultInvoiceState("2026-12-07");
  assert.equal(state.invoiceNumber, "INV-2026-001");
  assert.equal(state.issueDate, "2026-12-07");
  assert.equal(state.dueDate, "2026-12-21");
  assert.equal(state.clientName, "Client Name");
  assert.equal(state.clientDomain, "clientdomain.com");
  assert.equal(state.items.length, 3);
  assert.equal(state.items[0].rate, 500);
  assert.match(state.items[1].description, /Cloudflare Hosting Setup & Domain Management/i);
  assert.equal(state.items[1].rate, 0);
  assert.equal(state.items[2].rate, -200);
  assert.equal(state.schedule.enabled, true);
  assert.equal(state.schedule.depositPct, 50);
  assert.equal(state.maintenance.enabled, true);
  assert.equal(state.maintenance.selectedOption, "none");
  assert.equal(state.maintenance.retainerRate, "$35.00/mo");
  assert.equal(state.maintenance.hourlyRate, "$30.00/hr");
  const serialized = JSON.stringify(state).toLowerCase();
  assert.equal(serialized.includes("jared"), false);
  assert.equal(serialized.includes("mbself"), false);
  assert.equal(serialized.includes("byrachellauren"), false);
});

test("calculateInvoiceTotals computes subtotal, complimentary $0 items, discounts, net total, and 50/50 split cleanly", () => {
  const res = core.calculateInvoiceTotals(
    [
      { description: "Custom Website Redesign & Static Prototype Build", qty: 1, rate: 500 },
      { description: "Cloudflare Hosting Setup & Domain Management", qty: 1, rate: 0 },
      { description: "Friends & Family Discount", qty: 1, rate: -200 }
    ],
    50
  );
  assert.equal(res.subtotalCents, 50000);
  assert.equal(res.discountCents, -20000);
  assert.equal(res.netTotalCents, 30000);
  assert.equal(res.lines[1].amountCents, 0);
  assert.equal(res.lines[1].isFree, true);
  assert.equal(res.lines[1].isDiscount, false);
  assert.equal(res.hasDiscounts, true);
  assert.equal(res.depositPct, 50);
  assert.equal(res.balancePct, 50);
  assert.equal(res.depositCents, 15000);
  assert.equal(res.balanceCents, 15000);
  assert.equal(core.formatCurrencyCents(res.discountCents), "-$200.00");
  assert.equal(core.formatCurrencyCents(res.netTotalCents), "$300.00");
});

test("calculateInvoiceTotals preserves odd-cent exact sum and clamps negative net totals", () => {
  const odd = core.calculateInvoiceTotals([{ qty: 1, rate: 100.01 }], 50);
  assert.equal(odd.netTotalCents, 10001);
  assert.equal(odd.depositCents + odd.balanceCents, odd.netTotalCents);

  const neg = core.calculateInvoiceTotals([{ qty: 1, rate: -50 }], 50);
  assert.equal(neg.netTotalCents, -5000);
  assert.equal(neg.depositCents, 0);
  assert.equal(neg.balanceCents, 0);

  const bad = core.calculateInvoiceTotals([{ qty: "abc", rate: "" }], 150);
  assert.equal(bad.netTotalCents, 0);
  assert.equal(bad.depositPct, 100);
  assert.equal(bad.balancePct, 0);
});

test("date helpers format ISO dates and compute due dates without timezone drift", () => {
  assert.equal(core.addDaysIso("2026-12-07", 14), "2026-12-21");
  assert.equal(core.formatIsoDateDisplay("2026-12-07"), "Dec 07, 2026");
  assert.equal(core.formatIsoDateDisplay("invalid"), "—");
});

test("storage helpers survive corrupted JSON and blocked storage, and preserve handles on client reset", () => {
  const brokenStorage = {
    getItem() {
      return "{bad-json";
    },
    setItem() {
      throw new Error("QuotaExceededError");
    }
  };
  const fallback = core.loadInvoiceDraft(brokenStorage, "2026-12-07");
  assert.equal(fallback.invoiceNumber, "INV-2026-001");
  assert.equal(core.saveInvoiceDraft(brokenStorage, fallback), false);

  const mem = new Map();
  const goodStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };
  const customHandles = {
    zelle: "555-0100",
    venmo: "@studio-handle",
    cashApp: "$studio",
    showZelle: true,
    showVenmo: true,
    showCashApp: false
  };
  assert.equal(core.savePaymentHandles(goodStorage, customHandles), true);
  const loaded = core.loadInvoiceDraft(goodStorage, "2026-12-07");
  assert.deepEqual(loaded.handles, customHandles);

  const edited = { ...loaded, clientName: "Acme Co", invoiceNumber: "INV-2026-009" };
  assert.equal(core.saveInvoiceDraft(goodStorage, edited), true);
  const reloaded = core.loadInvoiceDraft(goodStorage, "2026-12-07");
  assert.equal(reloaded.clientName, "Acme Co");
  assert.equal(reloaded.invoiceNumber, "INV-2026-009");

  const reset = core.resetClientDraftKeepHandles(edited, "2026-12-07");
  assert.equal(reset.clientName, "Client Name");
  assert.equal(reset.invoiceNumber, "INV-2026-001");
  assert.deepEqual(reset.handles, customHandles);
});

test("escapeInvoiceHtml and buildPdfDocumentTitle neutralize HTML and control characters", () => {
  assert.equal(
    core.escapeInvoiceHtml(`<script>alert("x" & 'y')</script>`),
    "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;"
  );
  assert.equal(
    core.buildPdfDocumentTitle("  INV-2026-042\n "),
    "INV-2026-042 — SosaSpeaks Studio"
  );
  assert.equal(core.buildPdfDocumentTitle(""), "Invoice — SosaSpeaks Studio");
});

test("normalizeInvoiceState preserves valid maintenance selectedOption and resets invalid values to none", () => {
  const retainer = core.normalizeInvoiceState({ maintenance: { selectedOption: "retainer" } }, "2026-12-07");
  assert.equal(retainer.maintenance.selectedOption, "retainer");

  const hourly = core.normalizeInvoiceState({ maintenance: { selectedOption: "hourly" } }, "2026-12-07");
  assert.equal(hourly.maintenance.selectedOption, "hourly");

  const bogus = core.normalizeInvoiceState({ maintenance: { selectedOption: "invalid-choice" } }, "2026-12-07");
  assert.equal(bogus.maintenance.selectedOption, "none");
});

test("computePrintFitScale returns 1 when content fits US Letter and scales cleanly when taller", () => {
  const fits = core.computePrintFitScale(880, 944);
  assert.equal(fits.fitsNaturally, true);
  assert.equal(fits.zoom, 1);

  const overflow = core.computePrintFitScale(1180, 944);
  assert.equal(overflow.fitsNaturally, false);
  assert.equal(overflow.zoom, 0.8);

  const extreme = core.computePrintFitScale(3000, 944);
  assert.equal(extreme.fitsNaturally, false);
  assert.equal(extreme.zoom, 0.65);
});

test("resolveStudioAccess separates signed-out, invoice-only, and full-admin sessions cleanly", () => {
  assert.deepEqual(core.resolveStudioAccess(null), {
    isSignedIn: false,
    role: "",
    isInvoiceOnly: false,
    canWrite: false,
    canUseInvoices: false
  });

  assert.deepEqual(
    core.resolveStudioAccess({ user: { email: "inv@example.com", app_metadata: { role: "invoice" } } }),
    {
      isSignedIn: true,
      role: "invoice",
      isInvoiceOnly: true,
      canWrite: false,
      canUseInvoices: true
    }
  );

  assert.deepEqual(
    core.resolveStudioAccess({ user: { email: "owner@example.com", app_metadata: {} } }),
    {
      isSignedIn: true,
      role: "",
      isInvoiceOnly: false,
      canWrite: true,
      canUseInvoices: true
    }
  );

  assert.deepEqual(
    core.resolveStudioAccess({ user: { email: "owner@example.com", app_metadata: { role: "ADMIN" } } }),
    {
      isSignedIn: true,
      role: "admin",
      isInvoiceOnly: false,
      canWrite: true,
      canUseInvoices: true
    }
  );
});
