/* ==========================================================================
   FILE: js/template.js  (used only by pages/template.html)
   CONNECTED SERVICE - DESTINATION 1
   Reads ?flow=<id>, finds the template in data.js and writes it into the page.
   Then links onward with the SAME id to: the Builder (preset flow), the
   Analyzer (example text) and the booking page.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// Read the "flow" value from the address (string or null).
const params = new URLSearchParams(location.search);
const item = findById(AUTOMATIONS, params.get("flow"));
// Containers: real content and fallback.
const content = document.querySelector("#content");
const missing = document.querySelector("#missing");

if (item) {
  content.hidden = false;
  missing.hidden = true;
  document.title = item.name + " · AutoNova";
  document.querySelector("#crumb").textContent = item.name;
  document.querySelector("#t-name").textContent = item.name;
  document.querySelector("#t-summary").textContent = item.summary;
  document.querySelector("#t-description").textContent = item.description;

  // Badges.
  const meta = document.querySelector("#t-meta");
  meta.replaceChildren();
  for (const text of [item.category, item.level, item.setupHours + " h setup", "saves ~" + Math.round(item.savePct * 100) + "%"]) {
    const badge = document.createElement("span");
    badge.className = "badge badge--accent";
    badge.textContent = text;
    meta.appendChild(badge);
  }

  // Tools list.
  const tools = document.querySelector("#t-tools");
  tools.replaceChildren();
  for (const tool of item.tools) {
    const li = document.createElement("li");
    li.textContent = tool;
    tools.appendChild(li);
  }

  // The workflow steps: trigger first, then the steps in order. Each step id is looked up in STEPS.
  const list = document.querySelector("#t-steps");
  list.replaceChildren();
  for (const id of [item.flow.trigger, ...item.flow.steps]) {
    const step = findById(STEPS, id);
    const li = document.createElement("li");
    // Show the kind in capitals, then the step name.
    li.textContent = step.kind.toUpperCase() + ": " + step.name;
    list.appendChild(li);
  }

  // Keywords the analyser looks for.
  const kw = document.querySelector("#t-keywords");
  kw.replaceChildren();
  for (const word of item.keywords) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = word;
    kw.appendChild(badge);
  }

  // NEXT STEPS of the connected service: all use the same id.
  document.querySelector("#builder-link").href = "builder.html?flow=" + encodeURIComponent(item.id);
  document.querySelector("#analyzer-link").href = "analyzer.html?flow=" + encodeURIComponent(item.id);
  document.querySelector("#demo-link").href = "contact.html?flow=" + encodeURIComponent(item.id);

  // Previous / next template (wraps around).
  const index = AUTOMATIONS.indexOf(item);
  const prev = AUTOMATIONS[(index - 1 + AUTOMATIONS.length) % AUTOMATIONS.length];
  const next = AUTOMATIONS[(index + 1) % AUTOMATIONS.length];
  const prevLink = document.querySelector("#prev-link");
  const nextLink = document.querySelector("#next-link");
  prevLink.href = "template.html?flow=" + encodeURIComponent(prev.id);
  prevLink.textContent = "← " + prev.name;
  nextLink.href = "template.html?flow=" + encodeURIComponent(next.id);
  nextLink.textContent = next.name + " →";
} else {
  // Unknown or missing id: friendly fallback.
  content.hidden = true;
  missing.hidden = false;
  document.title = "Choose a template · AutoNova";
}

})();
