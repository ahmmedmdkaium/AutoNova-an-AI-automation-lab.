/* ==========================================================================
   FILE: js/home.js  (used only by index.html)
   PURPOSE: 1) A typewriter effect for the hero headline.
            2) Animated counters for the statistics (numbers count up).
   Both effects switch off automatically when "Effects: Off" is chosen.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// The span that shows the typed phrase.
const typed = document.querySelector("#typed");
// Phrases that complete the sentence "Automation that ...".
const PHRASES = ["answers your customer emails", "chases unpaid invoices", "writes your weekly report", "screens job applications", "fills your spreadsheets"];
// Which phrase is on screen, and how many letters are visible.
let phraseIndex = 0;
let letters = 0;
// true while deleting letters.
let deleting = false;

/* tick() shows one more (or one fewer) letter and schedules itself again. */
function tick() {
  // If the visitor switched effects off, stop the animation and show the first phrase as plain text.
  if (document.documentElement.dataset.effects !== "on") { typed.textContent = PHRASES[0]; return; }
  // The full current phrase.
  const full = PHRASES[phraseIndex];
  // Add or remove one letter.
  letters += deleting ? -1 : 1;
  // Show the first "letters" characters.
  typed.textContent = full.slice(0, letters);
  // Default delay: typing is fast, deleting is faster.
  let delay = deleting ? 35 : 70;
  if (!deleting && letters === full.length) {
    // Finished typing: pause, then start deleting.
    deleting = true; delay = 1400;
  } else if (deleting && letters === 0) {
    // Finished deleting: move to the next phrase.
    deleting = false; phraseIndex = (phraseIndex + 1) % PHRASES.length; delay = 350;
  }
  setTimeout(tick, delay);
}
// Only animate when effects are on; otherwise show the first phrase as plain text.
if (typed) {
  if (document.documentElement.dataset.effects === "on") tick(); else typed.textContent = PHRASES[0];
}

// ---------- Animated counters ----------
// The numbers come from the data file so they are always correct.
const FACTS = { templates: AUTOMATIONS.length, steps: STEPS.length };
// Every element with data-fact="templates" or "steps".
for (const el of document.querySelectorAll("[data-fact]")) {
  // The final number for this element.
  const target = FACTS[el.dataset.fact];
  // Without effects: show the final number immediately.
  if (document.documentElement.dataset.effects !== "on") { el.textContent = target; continue; }
  // Otherwise count up from 0 over about one second.
  let value = 0;
  const timer = setInterval(() => {
    value += 1;
    el.textContent = value;
    // Stop at the target.
    if (value >= target) clearInterval(timer);
  }, Math.max(40, Math.round(1000 / target)));
}

})();
