/* ==========================================================================
   FILE: js/dashboard.js  (used only by pages/dashboard.html)
   PURPOSE: The IMPACT DASHBOARD. It reads the analyses saved by the Analyzer and
   the flows saved by the Builder (both in the browser's localStorage) and shows:
   statistics, an SVG bar chart of monthly savings, tables/lists with delete
   buttons, a CSV export, and a "delete all" button.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// Storage keys (same as analyzer.js and builder.js).
const ANALYSES_KEY = "autonova.analyses";
const FLOWS_KEY = "autonova.flows";
// SVG namespace for creating chart elements.
const SVG_NS = "http://www.w3.org/2000/svg";

// Elements.
const statsBox = document.querySelector("#stats");
const chart = document.querySelector("#chart");
const chartEmpty = document.querySelector("#chart-empty");
const tbody = document.querySelector("#analyses-body");
const analysesEmpty = document.querySelector("#analyses-empty");
const tableWrap = document.querySelector("#table-wrap");
const flowsList = document.querySelector("#flows-list");
const flowsEmpty = document.querySelector("#flows-empty");

/* stat(label, value) builds one statistic box (same look as on the analyzer page). */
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

/* svgEl(name, attributes) creates an SVG element with attributes in one call. */
function svgEl(name, attrs) {
  const el = document.createElementNS(SVG_NS, name);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  return el;
}

/* drawChart(analyses) draws one bar per analysis (oldest on the left). */
function drawChart(analyses) {
  chart.replaceChildren();
  // Hide the chart and show a message when there is no data.
  chart.hidden = analyses.length === 0;
  chartEmpty.hidden = analyses.length !== 0;
  if (analyses.length === 0) return;
  // Drawing area: 640 x 260 with margins for labels.
  const W = 640, H = 260, left = 60, bottom = 40, top = 20, right = 10;
  const plotW = W - left - right, plotH = H - top - bottom;
  // Oldest first.
  const data = analyses.slice().reverse();
  // Highest value (at least 1 to avoid dividing by zero).
  const max = Math.max(1, ...data.map((a) => a.moneySaved));
  // Horizontal grid lines with labels (4 steps).
  for (let i = 0; i <= 4; i++) {
    const y = top + plotH - (plotH * i) / 4;
    chart.appendChild(svgEl("line", { x1: left, x2: W - right, y1: y, y2: y, stroke: "rgba(255,255,255,0.15)" }));
    const label = svgEl("text", { x: left - 6, y: y + 4, "text-anchor": "end", "font-size": "11" });
    label.style.fill = "var(--muted)";
    label.textContent = formatYuan((max * i) / 4);
    chart.appendChild(label);
  }
  // Bars.
  const slot = plotW / data.length;
  const barW = Math.min(56, slot - 12);
  data.forEach((a, i) => {
    const h = (a.moneySaved / max) * plotH;
    const x = left + i * slot + (slot - barW) / 2;
    const bar = svgEl("rect", { x: x, y: top + plotH - h, width: barW, height: h, rx: 6 });
    bar.style.fill = "var(--accent)";
    chart.appendChild(bar);
    // Value above the bar.
    const value = svgEl("text", { x: x + barW / 2, y: top + plotH - h - 5, "text-anchor": "middle", "font-size": "11" });
    value.style.fill = "var(--text)";
    value.textContent = formatYuan(a.moneySaved);
    chart.appendChild(value);
    // Short id under the bar.
    const id = svgEl("text", { x: x + barW / 2, y: H - 16, "text-anchor": "middle", "font-size": "11" });
    id.style.fill = "var(--muted)";
    id.textContent = a.id.slice(-4);
    chart.appendChild(id);
  });
}

/* render() reads storage and redraws everything. */
function render() {
  const analyses = storageGet(ANALYSES_KEY, []);
  const flows = storageGet(FLOWS_KEY, []);

  // Totals.
  const totalHours = analyses.reduce((s, a) => s + a.hoursSaved, 0);
  const totalMoney = analyses.reduce((s, a) => s + a.moneySaved, 0);
  statsBox.replaceChildren(
    stat("saved analyses", String(analyses.length)),
    stat("hours saved / month", String(Math.round(totalHours))),
    stat("money saved / month", formatYuan(totalMoney)),
    stat("saved flows", String(flows.length))
  );

  // Chart.
  drawChart(analyses);

  // Analyses table.
  tbody.replaceChildren();
  analysesEmpty.hidden = analyses.length !== 0;
  tableWrap.hidden = analyses.length === 0;
  for (const a of analyses) {
    const tr = document.createElement("tr");
    // Helper to add one text cell.
    const cell = (text, cls) => { const td = document.createElement("td"); td.textContent = text; if (cls) td.className = cls; tr.appendChild(td); };
    cell(a.id);
    cell(a.recs[0].name);
    cell(String(Math.round(a.hoursSaved)), "num");
    cell(formatYuan(a.moneySaved), "num");
    cell(a.payback === null ? "–" : a.payback.toFixed(1) + " mo", "num");
    // Delete button cell.
    const td = document.createElement("td");
    const del = document.createElement("button");
    del.type = "button"; del.className = "btn btn--small"; del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete analysis " + a.id);
    del.addEventListener("click", () => {
      storageSet(ANALYSES_KEY, storageGet(ANALYSES_KEY, []).filter((x) => x.id !== a.id));
      render();
      window.showToast("Analysis " + a.id + " deleted.");
    });
    td.appendChild(del);
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  // Saved flows list.
  flowsList.replaceChildren();
  flowsEmpty.hidden = flows.length !== 0;
  for (const f of flows) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = f.name + " · " + (f.steps.length + 1) + " steps";
    li.appendChild(text);
    const group = document.createElement("span");
    // Open in the builder (CONNECTED SERVICE: carries the saved flow id).
    const open = document.createElement("a");
    open.className = "btn btn--small";
    open.href = "builder.html?saved=" + encodeURIComponent(f.id);
    open.textContent = "Open";
    open.setAttribute("aria-label", "Open flow " + f.name + " in the builder");
    const del = document.createElement("button");
    del.type = "button"; del.className = "btn btn--small"; del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete flow " + f.name);
    del.addEventListener("click", () => {
      storageSet(FLOWS_KEY, storageGet(FLOWS_KEY, []).filter((x) => x.id !== f.id));
      render();
      window.showToast("Flow deleted.");
    });
    group.append(open, " ", del);
    li.appendChild(group);
    flowsList.appendChild(li);
  }
}

// Export analyses as a CSV file created in the browser.
document.querySelector("#export-csv").addEventListener("click", () => {
  const analyses = storageGet(ANALYSES_KEY, []);
  if (analyses.length === 0) { window.showToast("Nothing to export yet."); return; }
  // Header row and one row per analysis; quotes inside text are doubled (CSV rule).
  const rows = [["id", "created", "team", "hours_per_week", "hourly_cost", "hours_saved_month", "money_saved_month", "setup_cost", "payback_months", "top_match"]];
  for (const a of analyses) rows.push([a.id, a.createdAt, a.team, a.hours, a.rate, a.hoursSaved.toFixed(1), Math.round(a.moneySaved), Math.round(a.setupCost), a.payback === null ? "" : a.payback.toFixed(1), a.recs[0].name]);
  const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url; link.download = "autonova-analyses.csv";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  window.showToast("CSV exported.");
});

// Delete everything.
document.querySelector("#clear-all").addEventListener("click", () => {
  storageSet(ANALYSES_KEY, []);
  storageSet(FLOWS_KEY, []);
  render();
  window.showToast("All saved data deleted.");
});

// First draw.
render();

})();
