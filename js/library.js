/* ==========================================================================
   FILE: js/library.js  (used only by pages/library.html)
   FEATURE 1 of 2: LIVE AUTOMATION LIBRARY FILTER
   DATA     : AUTOMATIONS (data.js)
   EVENTS   : "input" (search), "click" (category chips), "change" (level + sort menus), "click" (Clear)
   FUNCTION : render() rebuilds the cards from the matching templates
   EXTRA    : filters are saved in the address bar (?q=&cat=&level=&sort=) and restored on load.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// Elements.
const searchBox = document.querySelector("#search");
const levelMenu = document.querySelector("#level");
const sortMenu = document.querySelector("#sort");
const chipBox = document.querySelector("#chips");
const clearButton = document.querySelector("#clear");
const resultList = document.querySelector("#results");
const statusLine = document.querySelector("#status");
const emptyBox = document.querySelector("#empty");

// Currently selected category ("All" = no category filter).
let activeCategory = "All";

// Build the category chips from the data (a Set removes duplicates).
const categories = ["All", ...new Set(AUTOMATIONS.map((a) => a.category))];
for (const name of categories) {
  const btn = document.createElement("button");
  btn.className = "btn btn--small chip";
  btn.type = "button";
  btn.dataset.cat = name;
  btn.textContent = name;
  // aria-pressed says whether the chip is selected.
  btn.setAttribute("aria-pressed", "false");
  chipBox.appendChild(btn);
}

/* setActive(name) marks exactly one chip as pressed. */
function setActive(name) {
  activeCategory = name;
  for (const chip of chipBox.querySelectorAll(".chip")) chip.setAttribute("aria-pressed", String(chip.dataset.cat === name));
}

/* matches(item, term, category, level) is true when one template passes ALL filters. */
function matches(item, term, category, level) {
  const categoryOk = category === "All" || item.category === category;
  const levelOk = level === "all" || item.level === level;
  // One lowercase text with name, summary, category, tools and keywords so any of them can be searched.
  const haystack = [item.name, item.summary, item.category, ...item.tools, ...item.keywords].join(" ").toLowerCase();
  const textOk = term === "" || haystack.includes(term);
  return categoryOk && levelOk && textOk;
}

/* makeCard(item) builds one card with safe DOM methods (no innerHTML). */
function makeCard(item) {
  const li = document.createElement("li");
  li.className = "card";
  // Easy templates get the featured modifier class.
  if (item.level === "Easy") li.classList.add("card--featured");

  const title = document.createElement("h2");
  title.textContent = item.name;
  li.appendChild(title);

  // Badges: category, level, setup hours.
  const meta = document.createElement("p");
  meta.className = "meta";
  for (const [text, accent] of [[item.category, true], [item.level, false], [item.setupHours + " h setup", false]]) {
    const badge = document.createElement("span");
    badge.className = "badge" + (accent ? " badge--accent" : "");
    badge.textContent = text;
    meta.appendChild(badge);
  }
  li.appendChild(meta);

  const summary = document.createElement("p");
  summary.textContent = item.summary;
  li.appendChild(summary);

  // Typical saving as a small bar (width set from data).
  const label = document.createElement("p");
  label.className = "hint";
  label.textContent = "Typical time saved: " + Math.round(item.savePct * 100) + "%";
  li.appendChild(label);
  const bar = document.createElement("div");
  bar.className = "bar";
  const fill = document.createElement("span");
  // Bars in cards are drawn immediately (no animation delay needed).
  fill.style.width = Math.round(item.savePct * 100) + "%";
  bar.appendChild(fill);
  li.appendChild(bar);

  // CONNECTED SERVICE STARTS HERE: the link carries the template id in the query string.
  const link = document.createElement("a");
  link.className = "btn btn--primary";
  link.style.marginTop = "1rem";
  link.href = "template.html?flow=" + encodeURIComponent(item.id);
  link.textContent = "Open template: " + item.name;
  li.appendChild(link);
  return li;
}

/* syncAddress(...) writes the filter state into the address bar without reloading. */
function syncAddress(term, category, level, sort) {
  const params = new URLSearchParams();
  if (term) params.set("q", term);
  if (category !== "All") params.set("cat", category);
  if (level !== "all") params.set("level", level);
  if (sort !== "savings") params.set("sort", sort);
  const query = params.toString();
  // replaceState may be refused in some browsers for local files, so protect it.
  try { history.replaceState(null, "", location.pathname + (query ? "?" + query : "")); } catch (error) { /* ignore */ }
}

/* render() filters, sorts and redraws. */
function render() {
  const term = searchBox.value.trim().toLowerCase();
  const level = levelMenu.value;
  const sort = sortMenu.value;
  // filter() returns a NEW array; the original data is untouched.
  const found = AUTOMATIONS.filter((a) => matches(a, term, activeCategory, level));
  // Sort the copy.
  if (sort === "savings") found.sort((a, b) => b.savePct - a.savePct);
  else if (sort === "setup") found.sort((a, b) => a.setupHours - b.setupHours);
  else found.sort((a, b) => a.name.localeCompare(b.name));
  // Remove all old cards, then add the new ones.
  resultList.replaceChildren();
  for (const item of found) resultList.appendChild(makeCard(item));
  // Empty state and status message.
  emptyBox.hidden = found.length !== 0;
  statusLine.textContent = "> " + found.length + (found.length === 1 ? " template" : " templates") + " shown of " + AUTOMATIONS.length;
  syncAddress(searchBox.value.trim(), activeCategory, level, sort);
}

// Events.
searchBox.addEventListener("input", render);
levelMenu.addEventListener("change", render);
sortMenu.addEventListener("change", render);
// One listener on the container handles every chip (event delegation).
chipBox.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  setActive(chip.dataset.cat);
  render();
});
clearButton.addEventListener("click", () => {
  searchBox.value = "";
  levelMenu.value = "all";
  sortMenu.value = "savings";
  setActive("All");
  render();
  searchBox.focus();
});

// Restore filters from the address.
const start = new URLSearchParams(location.search);
searchBox.value = start.get("q") || "";
levelMenu.value = ["Easy", "Medium", "Advanced"].includes(start.get("level")) ? start.get("level") : "all";
sortMenu.value = ["savings", "setup", "name"].includes(start.get("sort")) ? start.get("sort") : "savings";
setActive(categories.includes(start.get("cat")) ? start.get("cat") : "All");
render();

})();
