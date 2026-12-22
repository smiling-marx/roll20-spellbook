// ==UserScript==
// @name        Roll20 Spellbook
// @namespace   https://github.com/smiling-marx/roll20-spellbook
// @match       https://storage.googleapis.com/roll20-cdn/production/legacy-sheets/*
// @grant       none
// @version     0.1
// @author      smiling-marx
// @updateURL   https://raw.githubusercontent.com/smiling-marx/roll20-spellbook/main/roll20-spellbook.user.js
// @downloadURL https://raw.githubusercontent.com/smiling-marx/roll20-spellbook/main/roll20-spellbook.user.js
// ==/UserScript==

// src/index.ts
var POPUP_ID = "spellbook-compendium-popup";
var STYLE_ID = "spellbook-compendium-popup-style";
var ANCHOR_NAME = "--spellbook-active-spell-form";
var popup = null;
var activeForm = null;
function getOptionsFlag(form) {
  return form.closest(".wrapper")?.querySelector("input.options-flag") ?? null;
}
function spellFormForFlag(flag) {
  return flag.closest(".wrapper")?.querySelector("div.options") ?? null;
}
function isOpenForm(form) {
  const flag = getOptionsFlag(form);
  return !!flag?.checked && form.getClientRects().length > 0;
}
function ensureStyle() {
  if (document.getElementById(STYLE_ID))
    return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #${POPUP_ID} {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      width: 440px;
      height: 440px;
      border: 1px solid #000;
      background: #fff;
      color: #000;
      position-anchor: ${ANCHOR_NAME};
      top: anchor(top);
      left: calc(anchor(right) + 8px);
      position-try-fallbacks: --spellbook-right-above, --spellbook-right-below, --spellbook-left,
        --spellbook-left-above, --spellbook-left-below, --spellbook-below, --spellbook-above;
      z-index: 2147483647;
    }

    @position-try --spellbook-right-above {
      top: auto;
      bottom: calc(anchor(top) + 8px);
    }

    @position-try --spellbook-right-below {
      top: calc(anchor(bottom) + 8px);
    }

    @position-try --spellbook-left {
      left: auto;
      right: calc(anchor(left) + 8px);
    }

    @position-try --spellbook-left-above {
      left: auto;
      right: calc(anchor(left) + 8px);
      top: auto;
      bottom: calc(anchor(top) + 8px);
    }

    @position-try --spellbook-left-below {
      left: auto;
      right: calc(anchor(left) + 8px);
      top: calc(anchor(bottom) + 8px);
    }

    @position-try --spellbook-below {
      top: calc(anchor(bottom) + 8px);
      left: anchor(left);
    }

    @position-try --spellbook-above {
      top: auto;
      bottom: calc(anchor(top) + 8px);
      left: anchor(left);
    }
  `;
  document.documentElement.append(style);
}
function ensurePopup() {
  if (popup?.isConnected)
    return popup;
  popup = document.createElement("div");
  popup.id = POPUP_ID;
  popup.setAttribute("popover", "manual");
  document.body.append(popup);
  return popup;
}
function showPopupFor(form) {
  if (!isOpenForm(form)) {
    if (activeForm === form)
      closePopup();
    return;
  }
  ensureStyle();
  const el = ensurePopup();
  if (activeForm && activeForm !== form) {
    activeForm.style.removeProperty("anchor-name");
  }
  activeForm = form;
  form.style.setProperty("anchor-name", ANCHOR_NAME);
  if (!el.matches(":popover-open"))
    el.showPopover();
}
function closePopup() {
  if (activeForm) {
    activeForm.style.removeProperty("anchor-name");
    activeForm = null;
  }
  if (popup?.matches(":popover-open"))
    popup.hidePopover();
}
function openFormFromTarget(target) {
  if (!(target instanceof Element))
    return null;
  const form = target.closest("div.options");
  return form && isOpenForm(form) ? form : null;
}
document.addEventListener("click", (event) => {
  const target = event.target;
  if (popup?.contains(target))
    return;
  const form = openFormFromTarget(target);
  if (form) {
    showPopupFor(form);
    return;
  }
  closePopup();
}, true);
document.addEventListener("focusin", (event) => {
  const target = event.target;
  if (!(target instanceof Element))
    return;
  if (popup?.contains(target)) {
    if (activeForm && isOpenForm(activeForm))
      showPopupFor(activeForm);
    return;
  }
  const form = openFormFromTarget(target);
  if (form)
    showPopupFor(form);
});
document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.matches("input.options-flag"))
    return;
  const form = spellFormForFlag(target);
  if (!form)
    return;
  if (target.checked && isOpenForm(form))
    showPopupFor(form);
  else if (activeForm === form)
    closePopup();
});
document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element))
    return;
  const addButton = target.closest(".repcontrol_add");
  if (!addButton)
    return;
  const section = addButton.closest("fieldset, .repcontainer") ?? document;
  setTimeout(() => {
    if (!section.isConnected)
      return;
    const spells = section.querySelectorAll(".spell");
    const last = spells[spells.length - 1];
    const form = last?.querySelector("div.options");
    if (form && isOpenForm(form))
      showPopupFor(form);
  }, 0);
});
