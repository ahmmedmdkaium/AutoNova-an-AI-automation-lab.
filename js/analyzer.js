/* ==========================================================================
   FILE: js/analyzer.js  (used only by pages/analyzer.html)
   FEATURE 2 of 2: THE AI WORKFLOW ANALYZER
   The visitor describes a repetitive task in plain English and enters team size,
   hours per week and hourly cost. The analyser (rule-based "smart" engine from
   data.js) then:
     1) finds the matching automation templates and a confidence for each,
     2) estimates hours and yuan saved per month,
     3) calculates setup cost, payback time and 12-month net benefit,
     4) lets the visitor save the analysis to the Dashboard.
   It PROCESSES visitor input and gives a USEFUL RESULT.
   NOTE: it is NOT a language model; nothing leaves the browser.
   CONNECTED SERVICE - DESTINATION 2: analyzer.html?flow=<id> pre-fills the example text.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// ---------- Elements ----------
const form = document.querySelector("#analyzer-form");
const descInput = document.querySelector("#desc");
const teamInput = document.querySelector("#team");
const hoursInput = document.querySelector("#hours");
const rateInput = document.querySelector("#rate");
const analyseBtn = document.querySelector("#analyse-btn");
const thinking = document.querySelector("#thinking");
const resultBox = document.querySelector("#result");
const noMatch = document.querySelector("#nomatch");
const emptyNotice = document.querySelector("#empty-notice");
const carried = document.querySelector("#carried");
const examples = document.querySelector("#examples");

// Storage key for saved analyses (used by the Dashboard too).
const ANALYSES_KEY = "autonova.analyses";
// The last analysis (kept so the Save button knows what to save).
let lastAnalysis = null;

/* sleep(ms) returns a promise that finishes after ms milliseconds (used to pace the "thinking" animation). */
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

// ---------- Example sentence buttons ----------
// Three examples taken from the templates so the visitor can try the analyser with one click.
for (const id of ["invoice-chaser", "support-triage", "cv-screener"]) {
  const t = findById(AUTOMATIONS, id);
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn--small";
  b.textContent = "Try: " + t.name;
  b.addEventListener("click", () => { descInput.value = t.example; hideResults(); descInput.focus(); });
  examples.appendChild(b);
}

/* hideResults() hides every result area and shows the empty notice. */
function hideResults() {
  resultBox.hidden = true;
  noMatch.hidden = true;
  emptyNotice.hidden = false;
  lastAnalysis = null;
}

// ---------- The analysis itself (a PURE function: same input -> same output) ----------
/* analyse(input) returns an analysis object, or null when no template matches the text. */
function analyse(input) {
  // Top 3 matching templates.
  const ranked = scoreTemplates(input.text).slice(0, 3);
  // Nothing matched: nothing to recommend.
  if (ranked.length === 0) return null;
  // Sum of scores: used to give each template a share of the work.
  const totalScore = ranked.reduce((sum, r) => sum + r.score, 0);

  // Weighted average saving, plus total setup hours.
  let weighted = 0;
  let setupHours = 0;
  const recs = ranked.map((r) => {
    // This template's share of the matched evidence (shares add up to 1).
    const share = r.score / totalScore;
    // Contribute to the weighted saving.
    weighted += share * r.item.savePct;
    // Add its setup time.
    setupHours += r.item.setupHours;
    // Keep what the page needs to display.
    return { id: r.item.id, name: r.item.name, score: r.score, matched: r.matched, confidence: confidenceOf(r.score), share: share, savePct: r.item.savePct };
  });

  // Manual hours per month for the whole team (4.33 weeks per month).
  const monthlyHours = input.team * input.hours * 4.33;
  // Hours and money saved per month.
  const hoursSaved = monthlyHours * weighted;
  const moneySaved = hoursSaved * input.rate;
  // One-time setup cost.
  const setupCost = setupHours * SETUP_RATE;
  // Payback in months (null if nothing is saved).
  const payback = moneySaved > 0 ? setupCost / moneySaved : null;
  // Net benefit over 12 months.
  const net12 = moneySaved * 12 - setupCost;

  return {
    id: "A-" + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(),
    text: input.text, team: input.team, hours: input.hours, rate: input.rate,
    recs: recs, monthlyHours: monthlyHours, hoursSaved: hoursSaved, moneySaved: moneySaved,
    setupHours: setupHours, setupCost: setupCost, payback: payback, net12: net12
  };
}

// ---------- Error helpers ----------
/* showError(control, message) writes a message under a field and marks it invalid. */
function showError(control, message) {
  const el = document.querySelector("#" + control.id + "-error");
  el.textContent = message;
  el.hidden = false;
  control.setAttribute("aria-invalid", "true");
}
/* clearErrors() removes every message and invalid flag. */
function clearErrors() {
  for (const el of form.querySelectorAll(".error")) { el.textContent = ""; el.hidden = true; }
  for (const el of form.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
}

/* wholeNumber(text, min, max) returns the integer if valid, otherwise null. */
function wholeNumber(text, min, max) {
  // Empty text would become 0, so reject it first.
  if (text.trim() === "") return null;
  const n = Number(text);
  // Must be an integer inside the allowed range.
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

// ---------- Rendering ----------
/* stat(label, value) builds one statistic box. */
function stat(label, value) {
  const wrap = document.createElement("div");
  wrap.className = "stat";
  const strong = document.createElement("strong");
  strong.textContent = value;
  const span = document.createElement("span");
  span.textContent = label;
  wrap.append(strong, span);
  return wrap;
}

/* render(a) draws the analysis into the result box. */
function render(a) {
  // Heading and summary sentence.
  document.querySelector("#r-title").textContent = "Analysis " + a.id;
  document.querySelector("#r-summary").textContent = "Your team spends about " + Math.round(a.monthlyHours) + " hours per month on this work. The matching automations could save about " + Math.round(a.hoursSaved) + " of them.";

  // The four statistics.
  const stats = document.querySelector("#r-stats");
  stats.replaceChildren(
    stat("hours saved / month", String(Math.round(a.hoursSaved))),
    stat("money saved / month", formatYuan(a.moneySaved)),
    stat("payback time", a.payback === null ? "–" : (a.payback < 1 ? "< 1 month" : a.payback.toFixed(1) + " months")),
    stat("12-month net benefit", formatYuan(a.net12))
  );

  // Recommendations with confidence bars.
  const recs = document.querySelector("#r-recs");
  recs.replaceChildren();
  for (const r of a.recs) {
    const row = document.createElement("div");
    row.className = "rec";
    // Title line: name + confidence.
    const h = document.createElement("h3");
    const name = document.createElement("span");
    name.textContent = r.name;
    const conf = document.createElement("span");
    conf.className = "badge badge--accent";
    conf.textContent = r.confidence + "% match";
    h.append(name, conf);
    // Confidence bar (width animated after insertion).
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", r.confidence + " percent match");
    const fill = document.createElement("span");
    bar.appendChild(fill);
    // Why it matched: the keywords found.
    const why = document.createElement("p");
    why.className = "hint";
    why.textContent = "Detected words: " + r.matched.join(", ") + " · typical saving " + Math.round(r.savePct * 100) + "%";
    // Links: template page and builder (CONNECTED SERVICE).
    const links = document.createElement("div");
    links.className = "btn-row";
    const open = document.createElement("a");
    open.className = "btn btn--small";
    open.href = "template.html?flow=" + encodeURIComponent(r.id);
    open.textContent = "Open template: " + r.name;
    const build = document.createElement("a");
    build.className = "btn btn--small";
    build.href = "builder.html?flow=" + encodeURIComponent(r.id);
    build.textContent = "Simulate " + r.name;
    links.append(open, build);
    row.append(h, bar, why, links);
    recs.appendChild(row);
    // Fill the bar on the next animation frame so the CSS transition plays.
    requestAnimationFrame(() => { fill.style.width = r.confidence + "%"; });
  }

  // Link to the booking page carrying the analysis (CONNECTED SERVICE continues).
  const params = new URLSearchParams({ analysis: a.id, flow: a.recs[0].id, saving: String(Math.round(a.moneySaved)), payback: a.payback === null ? "0" : a.payback.toFixed(1) });
  document.querySelector("#demo-link").href = "contact.html?" + params.toString();

  // Show the result, hide the others.
  emptyNotice.hidden = true;
  noMatch.hidden = true;
  resultBox.hidden = false;
}

// ---------- Events ----------
// Any edit hides the old result so it can never disagree with the form.
form.addEventListener("input", () => { if (!analyseBtn.disabled) hideResults(); });

// SUBMIT: validate -> animate "thinking" -> analyse -> render.
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();
  let firstInvalid = null;
  const fail = (control, message) => { showError(control, message); firstInvalid = firstInvalid || control; };

  // Validation with specific messages.
  const text = descInput.value.trim();
  if (text.length < 15) fail(descInput, "Describe the task in at least 15 characters, for example “we type invoice reminders by hand”.");
  const team = wholeNumber(teamInput.value, 1, 500);
  if (team === null) fail(teamInput, "Enter a whole number of people from 1 to 500.");
  const hours = wholeNumber(hoursInput.value, 1, 40);
  if (hours === null) fail(hoursInput, "Enter a whole number of hours per person per week from 1 to 40.");
  const rate = wholeNumber(rateInput.value, 10, 2000);
  if (rate === null) fail(rateInput, "Enter an hourly cost in yuan from 10 to 2000.");

  // Problems: hide old results, focus the first invalid field, stop.
  if (firstInvalid) { hideResults(); firstInvalid.focus(); return; }

  // Start the "thinking" sequence. The button is disabled so the visitor cannot start twice.
  analyseBtn.disabled = true;
  hideResults();
  emptyNotice.hidden = true;
  const stepsText = ["Reading your description…", "Detecting keywords…", "Ranking automation templates…", "Calculating savings and payback…"];
  for (const line of stepsText) {
    thinking.textContent = "> " + line;
    // Pause between steps; no pause when effects are off.
    await sleep(window.motionDelay(450));
  }
  thinking.textContent = "";

  // Calculate.
  const analysis = analyse({ text: text, team: team, hours: hours, rate: rate });
  analyseBtn.disabled = false;
  if (analysis === null) {
    // No match: friendly message with advice.
    noMatch.hidden = false;
    noMatch.focus();
    return;
  }
  lastAnalysis = analysis;
  render(analysis);
  // Move focus to the result so keyboard and screen-reader users notice it.
  resultBox.focus();
});

// SAVE button: add the analysis to the saved list (newest first, max 12).
document.querySelector("#save-btn").addEventListener("click", () => {
  if (!lastAnalysis) return;
  const saved = storageGet(ANALYSES_KEY, []);
  if (saved.some((x) => x.id === lastAnalysis.id)) { window.showToast("This analysis is already saved."); return; }
  saved.unshift(lastAnalysis);
  saved.length = Math.min(saved.length, 12);
  if (storageSet(ANALYSES_KEY, saved)) window.showToast("Saved. Open the Dashboard to see it."); else window.showToast("Saving is blocked by your browser settings.");
});

// ---------- Starting state: pre-fill from ?flow= ----------
const params = new URLSearchParams(location.search);
const fromTemplate = findById(AUTOMATIONS, params.get("flow"));
if (fromTemplate) {
  descInput.value = fromTemplate.example;
  carried.textContent = "Example text from the " + fromTemplate.name + " template is filled in. Change it to match your own work.";
} else {
  carried.textContent = "Describe a repetitive task, or use one of the example buttons.";
}

})();
