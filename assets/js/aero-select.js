(function (global) {
  "use strict";

  const CHEVRON_SVG =
    '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true">' +
    '<path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  const instanceMap = new WeakMap();
  let activeInstance = null;
  let globalListenersBound = false;
  let pendingScan = false;

  const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  const nativeIndexDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
  const nativeDisabledDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "disabled");

  function shouldSkipSelect(selectEl) {
    if (!selectEl || selectEl.tagName !== "SELECT") return true;
    if (selectEl.dataset.aeroSelectEnhanced === "1") return true;
    if (selectEl.hasAttribute("data-native-select")) return true;
    if (selectEl.multiple) return true;
    if (selectEl.style && selectEl.style.display === "none") return true;
    return false;
  }

  function getSelectedLabel(selectEl) {
    const idx = selectEl.selectedIndex;
    if (idx >= 0 && selectEl.options[idx]) {
      return selectEl.options[idx].textContent.trim();
    }
    if (selectEl.options.length > 0) {
      return selectEl.options[0].textContent.trim();
    }
    return "";
  }

  function closeActiveMenu(restoreFocus) {
    if (!activeInstance) return;
    const inst = activeInstance;
    activeInstance = null;
    inst.isOpen = false;
    inst.trigger.setAttribute("aria-expanded", "false");
    if (inst.menu && inst.menu.parentNode) {
      inst.menu.parentNode.removeChild(inst.menu);
    }
    inst.menu = null;
    inst.optionButtons = [];
    inst.highlightedIndex = -1;
    if (restoreFocus && inst.trigger && document.contains(inst.trigger)) {
      inst.trigger.focus();
    }
  }

  function positionMenu(inst) {
    if (!inst.isOpen || !inst.menu || !inst.trigger) return;
    const rect = inst.trigger.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      closeActiveMenu(false);
      return;
    }

    const menu = inst.menu;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const gap = 4;
    const pad = 8;

    menu.style.minWidth = Math.max(rect.width, 150) + "px";
    menu.style.maxWidth = Math.min(Math.max(rect.width + 80, 260), vw - pad * 2) + "px";

    const menuHeight = Math.min(menu.scrollHeight || 240, 300);
    const spaceBelow = vh - rect.bottom - pad;
    const spaceAbove = rect.top - pad;
    const openUp = spaceBelow < Math.min(menuHeight, 180) && spaceAbove > spaceBelow;

    menu.classList.toggle("is-flipped", openUp);

    let top = openUp ? Math.max(pad, rect.top - menuHeight - gap) : rect.bottom + gap;
    if (!openUp && top + menuHeight > vh - pad) {
      top = Math.max(pad, vh - menuHeight - pad);
    }

    const menuWidth = menu.offsetWidth || Math.max(rect.width, 150);
    let left = rect.left;
    if (left + menuWidth > vw - pad) {
      left = Math.max(pad, vw - menuWidth - pad);
    }
    if (left < pad) left = pad;

    menu.style.top = Math.round(top) + "px";
    menu.style.left = Math.round(left) + "px";
  }

  function highlightIndex(inst, nextIdx) {
    const buttons = inst.optionButtons;
    if (!buttons || buttons.length === 0) return;

    let idx = nextIdx;
    const len = buttons.length;
    if (idx < 0) idx = len - 1;
    if (idx >= len) idx = 0;

    // Skip disabled options
    let guard = 0;
    while (buttons[idx] && buttons[idx].disabled && guard < len) {
      idx = (idx + 1) % len;
      guard++;
    }
    if (!buttons[idx] || buttons[idx].disabled) return;

    buttons.forEach(function (btn, i) {
      btn.classList.toggle("is-highlighted", i === idx);
    });
    inst.highlightedIndex = idx;
    buttons[idx].scrollIntoView({ block: "nearest" });
  }

  function selectOptionValue(inst, optIndex) {
    const selectEl = inst.select;
    if (optIndex < 0 || optIndex >= selectEl.options.length) return;
    const changed = selectEl.selectedIndex !== optIndex;
    if (nativeIndexDesc && nativeIndexDesc.set) {
      nativeIndexDesc.set.call(selectEl, optIndex);
    } else {
      selectEl.selectedIndex = optIndex;
    }
    syncInstance(inst);
    closeActiveMenu(true);
    if (changed) {
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      selectEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function buildOptionButton(inst, optEl, optionIndex) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "aero-select-option";
    btn.setAttribute("role", "option");
    const isSelected = inst.select.selectedIndex === optionIndex;
    btn.setAttribute("aria-selected", isSelected ? "true" : "false");
    if (isSelected) btn.classList.add("is-selected");
    if (optEl.disabled) btn.disabled = true;

    const labelSpan = document.createElement("span");
    labelSpan.textContent = optEl.textContent.trim();
    btn.appendChild(labelSpan);

    if (isSelected) {
      const checkSpan = document.createElement("span");
      checkSpan.className = "aero-select-check";
      checkSpan.setAttribute("aria-hidden", "true");
      checkSpan.textContent = "✓";
      btn.appendChild(checkSpan);
    }

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!btn.disabled) {
        selectOptionValue(inst, optionIndex);
      }
    });

    btn.addEventListener("mouseenter", function () {
      const bIdx = inst.optionButtons.indexOf(btn);
      if (bIdx >= 0) {
        inst.optionButtons.forEach(function (b, i) {
          b.classList.toggle("is-highlighted", i === bIdx);
        });
        inst.highlightedIndex = bIdx;
      }
    });

    return btn;
  }

  function openMenu(inst) {
    if (inst.select.disabled) return;
    if (activeInstance && activeInstance !== inst) {
      closeActiveMenu(false);
    }

    const menu = document.createElement("div");
    menu.className = "aero-select-portal-menu";
    menu.setAttribute("role", "listbox");
    const ariaLabel = inst.select.getAttribute("aria-label") || inst.select.title || "";
    if (ariaLabel) menu.setAttribute("aria-label", ariaLabel);

    const buttons = [];
    let optionIndex = 0;

    Array.from(inst.select.children).forEach(function (child) {
      if (child.tagName === "OPTGROUP") {
        const groupLabel = document.createElement("div");
        groupLabel.className = "aero-select-group-label";
        groupLabel.textContent = child.label || "";
        menu.appendChild(groupLabel);
        Array.from(child.children).forEach(function (opt) {
          if (opt.tagName !== "OPTION") return;
          const btn = buildOptionButton(inst, opt, optionIndex);
          buttons.push(btn);
          menu.appendChild(btn);
          optionIndex++;
        });
      } else if (child.tagName === "OPTION") {
        const btn = buildOptionButton(inst, child, optionIndex);
        buttons.push(btn);
        menu.appendChild(btn);
        optionIndex++;
      }
    });

    document.body.appendChild(menu);
    inst.menu = menu;
    inst.optionButtons = buttons;
    inst.isOpen = true;
    activeInstance = inst;
    inst.trigger.setAttribute("aria-expanded", "true");

    positionMenu(inst);

    const selIdx = inst.select.selectedIndex >= 0 ? inst.select.selectedIndex : 0;
    if (buttons[selIdx]) {
      inst.highlightedIndex = selIdx;
      buttons[selIdx].scrollIntoView({ block: "nearest" });
    }
  }

  function syncInstance(inst) {
    if (!inst || !inst.select || !inst.trigger) return;
    inst.labelEl.textContent = getSelectedLabel(inst.select);
    inst.trigger.disabled = !!inst.select.disabled;
  }

  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    document.addEventListener("mousedown", function (e) {
      if (!activeInstance) return;
      if (
        activeInstance.wrap.contains(e.target) ||
        (activeInstance.menu && activeInstance.menu.contains(e.target))
      ) {
        return;
      }
      closeActiveMenu(false);
    });

    document.addEventListener("keydown", function (e) {
      if (!activeInstance) return;
      const inst = activeInstance;
      if (e.key === "Escape") {
        e.preventDefault();
        closeActiveMenu(true);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        highlightIndex(inst, inst.highlightedIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        highlightIndex(inst, inst.highlightedIndex - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        highlightIndex(inst, 0);
      } else if (e.key === "End") {
        e.preventDefault();
        highlightIndex(inst, inst.optionButtons.length - 1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (inst.highlightedIndex >= 0 && inst.optionButtons[inst.highlightedIndex]) {
          inst.optionButtons[inst.highlightedIndex].click();
        } else {
          closeActiveMenu(true);
        }
      } else if (e.key === "Tab") {
        closeActiveMenu(false);
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const ch = e.key.toLowerCase();
        const matchIdx = inst.optionButtons.findIndex(function (btn, i) {
          return i > inst.highlightedIndex && !btn.disabled && btn.textContent.trim().toLowerCase().startsWith(ch);
        });
        const fallbackIdx =
          matchIdx >= 0
            ? matchIdx
            : inst.optionButtons.findIndex(function (btn) {
                return !btn.disabled && btn.textContent.trim().toLowerCase().startsWith(ch);
              });
        if (fallbackIdx >= 0) {
          highlightIndex(inst, fallbackIdx);
        }
      }
    });

    window.addEventListener(
      "resize",
      function () {
        if (activeInstance) positionMenu(activeInstance);
      },
      { passive: true }
    );

    window.addEventListener(
      "scroll",
      function (e) {
        if (!activeInstance) return;
        if (activeInstance.menu && e.target === activeInstance.menu) return;
        positionMenu(activeInstance);
      },
      { passive: true, capture: true }
    );
  }

  function enhance(selectEl) {
    if (shouldSkipSelect(selectEl)) return instanceMap.get(selectEl) || null;
    bindGlobalListeners();

    selectEl.dataset.aeroSelectEnhanced = "1";

    const wrap = document.createElement("div");
    wrap.className = "aero-select-wrap";
    if (
      selectEl.classList.contains("aero-select-compact") ||
      selectEl.classList.contains("compact-meta-input") ||
      selectEl.classList.contains("curator-scope-select") ||
      selectEl.classList.contains("bank-sort-select")
    ) {
      wrap.classList.add("is-compact");
    }
    if (
      selectEl.classList.contains("aero-select-compact") ||
      selectEl.classList.contains("curator-scope-select")
    ) {
      wrap.classList.add("is-inline");
    }

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "aero-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    if (selectEl.id) {
      trigger.dataset.forSelect = selectEl.id;
    }
    const ariaLabel = selectEl.getAttribute("aria-label") || selectEl.title;
    if (ariaLabel) {
      trigger.setAttribute("aria-label", ariaLabel);
    }

    const labelEl = document.createElement("span");
    labelEl.className = "aero-select-trigger-text";

    const arrowEl = document.createElement("span");
    arrowEl.className = "aero-select-arrow";
    arrowEl.innerHTML = CHEVRON_SVG;

    trigger.appendChild(labelEl);
    trigger.appendChild(arrowEl);

    const parent = selectEl.parentNode;
    if (parent) {
      parent.insertBefore(wrap, selectEl);
      wrap.appendChild(selectEl);
      wrap.appendChild(trigger);
    }

    selectEl.classList.add("aero-select-native-hidden");
    selectEl.tabIndex = -1;

    const inst = {
      select: selectEl,
      wrap: wrap,
      trigger: trigger,
      labelEl: labelEl,
      isOpen: false,
      menu: null,
      optionButtons: [],
      highlightedIndex: -1,
    };
    instanceMap.set(selectEl, inst);
    syncInstance(inst);

    trigger.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (inst.isOpen) {
        closeActiveMenu(false);
      } else {
        openMenu(inst);
      }
    });

    trigger.addEventListener("keydown", function (e) {
      if (inst.isOpen) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu(inst);
      }
    });

    selectEl.addEventListener("change", function () {
      syncInstance(inst);
    });

    // Keep programmatic .value / .selectedIndex / .disabled assignments in sync
    if (nativeValueDesc && nativeValueDesc.get && nativeValueDesc.set) {
      try {
        Object.defineProperty(selectEl, "value", {
          configurable: true,
          get: function () {
            return nativeValueDesc.get.call(this);
          },
          set: function (val) {
            nativeValueDesc.set.call(this, val);
            syncInstance(inst);
          },
        });
      } catch (_) {}
    }

    if (nativeIndexDesc && nativeIndexDesc.get && nativeIndexDesc.set) {
      try {
        Object.defineProperty(selectEl, "selectedIndex", {
          configurable: true,
          get: function () {
            return nativeIndexDesc.get.call(this);
          },
          set: function (val) {
            nativeIndexDesc.set.call(this, val);
            syncInstance(inst);
          },
        });
      } catch (_) {}
    }

    if (nativeDisabledDesc && nativeDisabledDesc.get && nativeDisabledDesc.set) {
      try {
        Object.defineProperty(selectEl, "disabled", {
          configurable: true,
          get: function () {
            return nativeDisabledDesc.get.call(this);
          },
          set: function (val) {
            nativeDisabledDesc.set.call(this, val);
            syncInstance(inst);
          },
        });
      } catch (_) {}
    }

    // Watch dynamic <option> / attribute mutations
    if (typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(function () {
        syncInstance(inst);
      });
      obs.observe(selectEl, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "aria-label", "title"],
      });
    }

    return inst;
  }

  function enhanceAll(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const selects = scope.querySelectorAll("select");
    selects.forEach(function (sel) {
      enhance(sel);
    });
  }

  function sync(selectEl) {
    const inst = instanceMap.get(selectEl);
    if (inst) syncInstance(inst);
  }

  function scheduleAutoScan() {
    if (pendingScan) return;
    pendingScan = true;
    Promise.resolve().then(function () {
      pendingScan = false;
      enhanceAll(document);
    });
  }

  function init() {
    enhanceAll(document);
    if (typeof MutationObserver !== "undefined" && document.body) {
      const bodyObs = new MutationObserver(function (mutations) {
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.nodeType !== 1) continue;
            if (node.tagName === "SELECT" || (node.querySelector && node.querySelector("select"))) {
              scheduleAutoScan();
              return;
            }
          }
        }
      });
      bodyObs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.SosaAeroSelect = {
    enhance: enhance,
    enhanceAll: enhanceAll,
    sync: sync,
    closeAll: function () {
      closeActiveMenu(false);
    },
  };
})(window);
