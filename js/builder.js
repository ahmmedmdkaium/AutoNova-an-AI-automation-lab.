/* ==========================================================================
   FILE: js/builder.js  (used only by pages/builder.html)
   PURPOSE: A visual WORKFLOW BUILDER with a LIVE SIMULATION.
   The visitor chooses a trigger, adds condition/action steps, reorders them with
   buttons (keyboard friendly - no drag needed), and presses Run. A terminal-style
   log shows what each step would do with a sample event (invoice email,
   customer question or job application).
   EXTRAS: SVG flow diagram, save to browser, export as JSON.
   CONNECTED SERVICE: opens with builder.html?flow=<template id> (preset steps)
   or builder.html?saved=<saved flow id> (a flow saved earlier).
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// ---------- Elements ----------
const triggerSelect = document.querySelector("#trigger");
const addSelect = document.querySelector("#add-select");
const addBtn = document.querySelector("#add-btn");
const stepList = document.querySelector("#step-list");
const svgBox = document.querySelector("#flow-svg");
const sampleSelect = document.querySelector("#sample");
const runBtn = document.querySelector("#run-btn");
const logBox = document.querySelector("#log");
const nameInput = document.querySelector("#flow-name");
const errorBox = document.querySelector("#builder-error");
const carried = document.querySelector("#carried");

// Storage key for saved flows (the Dashboard reads it too).
const FLOWS_KEY = "autonova.flows";
// Maximum number of steps after the trigger.
const MAX_STEPS = 8;
// The workflow being edited: a trigger id (or null) and a list of step ids.
const flow = { trigger: null, steps: [] };
// SVG namespace (needed to create SVG elements with JavaScript).
const SVG_NS = "http://www.w3.org/2000/svg";

// ---------- Fill the menus from the step catalogue ----------
// Trigger menu: placeholder + triggers.
triggerSelect.add(new Option("Choose a trigger…", ""));
for (const s of STEPS.filter((x) => x.kind === "trigger")) triggerSelect.add(new Option(s.name, s.id));
// "Add step" menu with two option groups.
for (const [label, kind] of [["Conditions", "condition"], ["Actions", "action"]]) {
  const group = document.createElement("optgroup");
  group.label = label;
  for (const s of STEPS.filter((x) => x.kind === kind)) group.appendChild(new Option(s.name, s.id));
  addSelect.appendChild(group);
}
// Sample event menu.
for (const s of SAMPLES) sampleSelect.add(new Option(s.label, s.id));

// ---------- Small helpers ----------
/* showError(text) shows a message under the controls (empty text hides it). */
function showError(text) {
  errorBox.textContent = text;
  errorBox.hidden = text === "";
}
/* sleep(ms) pauses an async function. */
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

// ---------- Rendering the flow ----------
/* render() redraws the step list and the SVG diagram from the current flow state. */
function render() {
  // Keep the trigger menu in sync with the state.
  triggerSelect.value = flow.trigger || "";
  // ----- Step list (text version; also the accessible version of the diagram) -----
  stepList.replaceChildren();
  flow.steps.forEach((id, index) => {
    const step = findById(STEPS, id);
    const li = document.createElement("li");
    li.dataset.kind = step.kind;
    // Text: "1. ACTION: Send an email reply".
    const label = document.createElement("span");
    label.textContent = (index + 1) + ". " + step.kind.toUpperCase() + ": " + step.name;
    li.appendChild(label);
    // Buttons: up, down, remove. aria-labels make each button's purpose unique for screen readers.
    const group = document.createElement("span");
    for (const [text, aria, action] of [["↑", "Move up", "up"], ["↓", "Move down", "down"], ["✕", "Remove", "remove"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn--small";
      b.textContent = text;
      b.setAttribute("aria-label", aria + " step " + (index + 1) + ": " + step.name);
      // Disable impossible moves.
      if ((action === "up" && index === 0) || (action === "down" && index === flow.steps.length - 1)) b.disabled = true;
      b.addEventListener("click", () => moveStep(index, action));
      group.append(b, " ");
    }
    li.appendChild(group);
    stepList.appendChild(li);
  });
  // ----- SVG diagram -----
  drawDiagram();
}

/* moveStep(index, action) moves or removes one step, then redraws. */
function moveStep(index, action) {
  if (action === "remove") flow.steps.splice(index, 1);
  else {
    // Swap with the neighbour above or below.
    const other = action === "up" ? index - 1 : index + 1;
    [flow.steps[index], flow.steps[other]] = [flow.steps[other], flow.steps[index]];
  }
  showError("");
  render();
  // Announce the change politely.
  window.showToast(action === "remove" ? "Step removed." : "Step moved.");
}

/* drawDiagram() draws the trigger and steps as connected glowing boxes. */
function drawDiagram() {
  // Remove the old drawing.
  svgBox.replaceChildren();
  // List of node descriptions: trigger first.
  const nodes = [];
  if (flow.trigger) nodes.push(findById(STEPS, flow.trigger));
  for (const id of flow.steps) nodes.push(findById(STEPS, id));
  // Size of the drawing: 44px boxes with 26px gaps.
  const height = Math.max(70, nodes.length * 70);
  svgBox.setAttribute("viewBox", "0 0 320 " + height);
  // Empty state text inside the SVG.
  if (nodes.length === 0) {
    const t = document.createElementNS(SVG_NS, "text");
    t.setAttribute("x", "160"); t.setAttribute("y", "40"); t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", "13"); t.style.fill = "var(--muted)";
    t.textContent = "Choose a trigger to start your flow";
    svgBox.appendChild(t);
    return;
  }
  nodes.forEach((step, i) => {
    const y = i * 70 + 4;
    // Colour by kind: trigger = accent, condition = yellow, action = violet.
    const colour = step.kind === "trigger" ? "var(--accent)" : step.kind === "condition" ? "var(--warn)" : "var(--accent2)";
    // Connector line from the previous node.
    if (i > 0) {
      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", "M160 " + (y - 26) + " L160 " + y);
      line.style.stroke = colour; line.setAttribute("stroke-width", "2"); line.setAttribute("fill", "none");
      svgBox.appendChild(line);
    }
    // The box.
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "20"); rect.setAttribute("y", String(y)); rect.setAttribute("width", "280"); rect.setAttribute("height", "44"); rect.setAttribute("rx", "10");
    rect.style.stroke = colour; rect.setAttribute("stroke-width", "2"); rect.style.fill = "rgba(255,255,255,0.06)";
    svgBox.appendChild(rect);
    // The label (kind + name).
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", "34"); text.setAttribute("y", String(y + 27)); text.setAttribute("font-size", "13");
    text.style.fill = "var(--text)";
    text.textContent = step.name.length > 36 ? step.name.slice(0, 35) + "…" : step.name;
    svgBox.appendChild(text);
  });
}

// ---------- Add / trigger events ----------
triggerSelect.addEventListener("change", () => { flow.trigger = triggerSelect.value || null; showError(""); render(); });
addBtn.addEventListener("click", () => {
  if (flow.steps.length >= MAX_STEPS) { showError("A flow can have at most " + MAX_STEPS + " steps after the trigger. Remove one first."); return; }
  flow.steps.push(addSelect.value);
  showError("");
  render();
});

// ---------- The simulation ----------
/* stamp() returns the current time as HH:MM:SS for the log lines. */
function stamp() { return new Date().toLocaleTimeString("en-GB"); }

/* addLine(text, cls) appends one line to the terminal log and scrolls down. */
function addLine(text, cls) {
  const p = document.createElement("p");
  if (cls) p.className = cls;
  p.textContent = "[" + stamp() + "] " + text;
  logBox.appendChild(p);
  logBox.scrollTop = logBox.scrollHeight;
}

/* firstWords(text, n) returns the first n words followed by an ellipsis. */
function firstWords(text, n) { const w = text.split(/\s+/); return w.slice(0, n).join(" ") + (w.length > n ? "…" : ""); }

/* classify(text) is the rule-based topic detector used by the "AI: classify" step. */
function classify(text) {
  const t = text.toLowerCase();
  if (/(invoice|payment|paid|bill)/.test(t)) return "Finance";
  if (/(order|delivery|arrived|refund)/.test(t)) return "Support";
  if (/(apply|cv|position|candidate)/.test(t)) return "HR";
  return "General";
}

/* runStep(step, ctx) performs one simulated step and returns {text, cls, stop}. */
function runStep(step, ctx) {
  const s = ctx.sample;
  switch (step.id) {
    // Triggers just announce the event.
    case "t-email": case "t-form": case "t-daily": case "t-file": case "t-payment":
      return { text: "Trigger fired: " + step.name + " → sample “" + s.label + "”", cls: "t-ok" };
    // Conditions can stop the flow.
    case "c-urgent": {
      const pass = /urgent/i.test(s.text);
      return { text: "Condition “urgent” → " + (pass ? "TRUE, continuing" : "FALSE, flow stops here"), cls: pass ? "t-ok" : "t-warn", stop: !pass };
    }
    case "c-amount": {
      const amount = ctx.amount !== null ? ctx.amount : s.amount;
      const pass = amount > 1000;
      return { text: "Condition amount > ¥1,000 (amount = ¥" + amount.toLocaleString("en-US") + ") → " + (pass ? "TRUE, continuing" : "FALSE, flow stops here"), cls: pass ? "t-ok" : "t-warn", stop: !pass };
    }
    case "c-vip":
      return { text: "Condition VIP customer → " + (s.vip ? "TRUE, continuing" : "FALSE, flow stops here"), cls: s.vip ? "t-ok" : "t-warn", stop: !s.vip };
    // AI steps (rule-based simulation).
    case "a-classify":
      ctx.topic = classify(s.text);
      return { text: "AI classified the topic as “" + ctx.topic + "”", cls: "t-ai" };
    case "a-summarize":
      ctx.summary = firstWords(s.text, 9);
      return { text: "AI summary: “" + ctx.summary + "”", cls: "t-ai" };
    case "a-extract": {
      // Find a yuan amount and a date like "15 January".
      const money = s.text.match(/¥\s?([\d,]+)/);
      const date = s.text.match(/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/i);
      ctx.amount = money ? Number(money[1].replace(/,/g, "")) : null;
      ctx.date = date ? date[0] : null;
      return { text: "AI extracted amount: " + (ctx.amount !== null ? "¥" + ctx.amount.toLocaleString("en-US") : "none") + ", date: " + (ctx.date || "none"), cls: "t-ai" };
    }
    // Normal actions.
    case "a-email": return { text: "Sent a reply to " + s.sender + " (subject: “Re: " + (ctx.topic || "your message") + "”)", cls: "t-ok" };
    case "a-task": return { text: "Created task “Handle " + (ctx.topic || "message") + "” for the team", cls: "t-ok" };
    case "a-sheet": return { text: "Added spreadsheet row: " + s.sender + " | " + (ctx.amount !== null ? "¥" + ctx.amount : "no amount") + " | " + (ctx.topic || "no topic"), cls: "t-ok" };
    case "a-chat": return { text: "Posted to #team: “" + (ctx.summary || firstWords(s.text, 8)) + "”", cls: "t-ok" };
    case "a-wait": return { text: "Waiting one day… (simulated instantly)", cls: "t-dim" };
    default: return { text: "Unknown step", cls: "t-warn" };
  }
}

// Prevents two simulations running at once.
let running = false;

/* runFlow() runs the whole simulation with a short pause between steps. */
async function runFlow() {
  // Validation: a trigger and at least one step are needed.
  if (!flow.trigger) { showError("Choose a trigger first."); triggerSelect.focus(); return; }
  if (flow.steps.length === 0) { showError("Add at least one step after the trigger."); addSelect.focus(); return; }
  showError("");
  if (running) return;
  running = true;
  runBtn.disabled = true;
  // Clear the log and start.
  logBox.replaceChildren();
  const sample = findById(SAMPLES, sampleSelect.value);
  // ctx remembers what earlier steps found (topic, summary, amount).
  const ctx = { sample: sample, topic: null, summary: null, amount: null, date: null };
  addLine("Starting simulation with sample “" + sample.label + "”", "t-dim");
  let done = 0;
  let stopped = false;
  for (const id of [flow.trigger, ...flow.steps]) {
    await sleep(window.motionDelay(450));
    const step = findById(STEPS, id);
    const out = runStep(step, ctx);
    addLine(out.text, out.cls);
    done += 1;
    // A false condition stops the flow (this is normal, not an error).
    if (out.stop) { stopped = true; break; }
  }
  await sleep(window.motionDelay(300));
  // Summary line: each automated step saves about 2 minutes of manual work.
  addLine((stopped ? "Flow stopped by a condition after " : "Flow finished after ") + done + " steps. Estimated manual time saved per run: about " + done * 2 + " minutes.", stopped ? "t-warn" : "t-ok");
  runBtn.disabled = false;
  running = false;
}
runBtn.addEventListener("click", runFlow);

// ---------- Save, export, reset ----------
document.querySelector("#save-btn").addEventListener("click", () => {
  const name = nameInput.value.trim();
  if (!flow.trigger || flow.steps.length === 0) { showError("Add a trigger and at least one step before saving."); return; }
  if (name.length < 2 || name.length > 40) { showError("Give your flow a name of 2 to 40 characters."); nameInput.focus(); return; }
  showError("");
  const saved = storageGet(FLOWS_KEY, []);
  saved.unshift({ id: "F-" + Date.now().toString(36).toUpperCase(), name: name, trigger: flow.trigger, steps: flow.steps.slice(), createdAt: new Date().toISOString() });
  saved.length = Math.min(saved.length, 10);
  if (storageSet(FLOWS_KEY, saved)) window.showToast("Flow “" + name + "” saved. See it on the Dashboard."); else window.showToast("Saving is blocked by your browser settings.");
});

document.querySelector("#export-btn").addEventListener("click", () => {
  if (!flow.trigger) { showError("Choose a trigger before exporting."); return; }
  showError("");
  // Build a readable JSON object with step names too.
  const data = { name: nameInput.value.trim() || "My workflow", trigger: findById(STEPS, flow.trigger).name, steps: flow.steps.map((id) => findById(STEPS, id).name) };
  // Blob + temporary link = a downloadable file created in the browser.
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "autonova-flow.json";
  document.body.appendChild(a); a.click(); a.remove();
  // Free the temporary URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  window.showToast("Flow exported as JSON.");
});

document.querySelector("#reset-btn").addEventListener("click", () => {
  flow.trigger = null; flow.steps = [];
  nameInput.value = "";
  logBox.replaceChildren();
  showError("");
  render();
});

// ---------- Starting state: load from the address ----------
const params = new URLSearchParams(location.search);
const fromTemplate = findById(AUTOMATIONS, params.get("flow"));
const fromSaved = findById(storageGet(FLOWS_KEY, []), params.get("saved"));
if (fromTemplate) {
  // Copy the template's preset into the editable flow.
  flow.trigger = fromTemplate.flow.trigger;
  flow.steps = fromTemplate.flow.steps.slice();
  nameInput.value = fromTemplate.name;
  carried.textContent = "Steps copied from the " + fromTemplate.name + " template. Edit them, then press Run.";
} else if (fromSaved) {
  flow.trigger = fromSaved.trigger;
  flow.steps = fromSaved.steps.slice();
  nameInput.value = fromSaved.name;
  carried.textContent = "Your saved flow “" + fromSaved.name + "” is loaded.";
} else {
  carried.textContent = "Start by choosing a trigger, or open a template from the library.";
}
render();

})();
