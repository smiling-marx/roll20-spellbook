// ==UserScript==
// @name         Roll20 Spellbook Dev Bridge
// @namespace    https://github.com/smiling-marx/roll20-spellbook
// @match        https://app.roll20.net/characters/sheet/*
// @match        https://app.roll20.net/editor/*
// @match        https://storage.googleapis.com/roll20-cdn/production/legacy-sheets/*
// @grant        none
// @run-at       document-idle
// @version      0.1
// ==/UserScript==

// Dev-only bridge between the outer Roll20 page and the cross-origin legacy sheet
// iframe. Lets browser automation read state from and evaluate expressions in the
// iframe through a small command bar on the outer page. Not part of the userscript.

const TAG = "__roll20_spellbook_bridge__";
const isTop = window === window.top;

function serialize(value) {
  const seen = new WeakSet();
  const replacer = (_key, v) => {
    if (v instanceof Node) {
      if (v.nodeType === 1) return v.outerHTML.slice(0, 50000);
      return v.textContent;
    }
    if (typeof v === "function") return `[Function ${v.name || "anonymous"}]`;
    if (typeof v === "object" && v !== null) {
      if (seen.has(v)) return "[Circular]";
      seen.add(v);
    }
    return v;
  };
  if (typeof value === "string") return value;
  if (value === undefined) return "undefined";
  try {
    const json = JSON.stringify(value, replacer, 2);
    return json === undefined ? String(value) : json;
  } catch {
    return String(value);
  }
}

if (isTop) {
  const root = document.createElement("div");
  root.id = "spellbook-bridge";
  root.style.cssText =
    "position:fixed;left:0;right:0;bottom:0;z-index:2147483647;font:12px/1.4 monospace;background:#111;color:#ddd;";

  const input = document.createElement("input");
  input.id = "spellbook-bridge-input";
  input.type = "text";
  input.placeholder = "Evaluate in sheet iframe (JS expression)…";
  input.style.cssText =
    "box-sizing:border-box;width:100%;padding:6px 8px;border:0;border-top:1px solid #444;background:#111;color:#fff;font:inherit;";

  const output = document.createElement("pre");
  output.id = "spellbook-bridge-output";
  output.style.cssText =
    "display:none;margin:0;padding:8px;max-height:300px;overflow:auto;white-space:pre-wrap;word-break:break-word;border-top:1px solid #444;";
  output.textContent = "bridge: top ready\n";

  root.append(output, input);
  document.documentElement.append(root);

  const MAX_OUTPUT = 16000;

  const setOutput = (text) => {
    output.style.display = "block";
    output.textContent =
      text.length > MAX_OUTPUT ? `${text.slice(0, MAX_OUTPUT)}\n… truncated ${text.length - MAX_OUTPUT} chars\n` : text;
    output.scrollTop = output.scrollHeight;
  };

  const log = (text) => setOutput(`${output.textContent}${text}\n`);

  const getIframe = () =>
    document.getElementById("character-iframe") ||
    document.querySelector("iframe[name='character-sheet']") ||
    document.querySelector("iframe[name^='iframe_']");

  let nextId = 1;
  const pending = new Map();
  let topEvalId = 0;

  const respond = (id, code, ok, text) => {
    setOutput(`>>> ${code}\n${ok ? "" : "ERROR: "}${text}\n`);
  };

  const evalInWindow = (win, id, code) => {
    let result;
    try {
      result = win.eval(code);
    } catch (error) {
      respond(id, code, false, String(error?.stack || error));
      return;
    }
    Promise.resolve(result).then(
      (value) => respond(id, code, true, serialize(value)),
      (error) => respond(id, code, false, String(error?.stack || error)),
    );
  };

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const raw = input.value.trim();
    if (!raw) return;
    input.value = "";
    if (raw.startsWith("top:")) {
      const code = raw.slice(4).trim();
      const id = --topEvalId;
      respond(id, code, true, "…");
      evalInWindow(window, id, code);
      return;
    }
    const code = raw;
    const iframe = getIframe();
    if (!iframe?.contentWindow) {
      log("bridge: no sheet iframe found");
      return;
    }
    let sameOrigin = false;
    try {
      sameOrigin = Boolean(iframe.contentDocument);
    } catch {
      sameOrigin = false;
    }
    if (sameOrigin) {
      const id = --topEvalId;
      respond(id, code, true, "…");
      evalInWindow(iframe.contentWindow, id, code);
      return;
    }
    const id = nextId++;
    pending.set(id, code);
    setOutput(`>>> ${code}\n…\n`);
    iframe.contentWindow.postMessage({ [TAG]: true, kind: "eval", id, code }, "*");
  });

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || data[TAG] !== true) return;
    if (data.kind === "response") {
      const code = pending.get(data.id);
      pending.delete(data.id);
      setOutput(`>>> ${code}\n${data.ok ? "" : "ERROR: "}${data.text}\n`);
    } else if (data.kind === "hello") {
      log(`bridge: iframe ready (${data.href})`);
    } else if (data.kind === "log") {
      log(`[iframe] ${data.text}`);
    }
  });

  const ping = () => {
    const iframe = getIframe();
    iframe?.contentWindow?.postMessage({ [TAG]: true, kind: "ping" }, "*");
  };
  ping();
  setTimeout(ping, 3000);
  setTimeout(ping, 10000);
} else {
  const post = (message) => window.parent.postMessage({ [TAG]: true, ...message }, "*");

  window.addEventListener("error", (event) => {
    post({ kind: "log", text: `error: ${event.message}` });
  });
  window.addEventListener("unhandledrejection", (event) => {
    post({ kind: "log", text: `unhandledrejection: ${String(event.reason)}` });
  });

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || data[TAG] !== true) return;
    if (data.kind === "ping") {
      post({ kind: "hello", href: location.href });
      return;
    }
    if (data.kind !== "eval") return;
    const { id, code } = data;
    const fail = (error) => post({ kind: "response", id, ok: false, text: String(error?.stack || error) });
    let result;
    try {
      result = (0, eval)(code);
    } catch (error) {
      fail(error);
      return;
    }
    Promise.resolve(result).then((value) => post({ kind: "response", id, ok: true, text: serialize(value) }), fail);
  });

  post({ kind: "hello", href: location.href });
}
