/* ==========================================================================
   FILE: js/assistant.js  (loaded on EVERY page)
   PURPOSE: The floating "Nova" assistant: a small chat panel that answers
            questions about the site and recommends automation templates.
   HOW IT WORKS: it is RULE-BASED. It looks for words in the question
            (regular expressions) and for template keywords (scoreTemplates in
            data.js). There is no language model and no network request.
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// Where are we? <body data-root=""> on the home page, data-root="../" on pages in /pages.
const siteRoot = document.body.dataset.root || "";
// Pages live in "pages/" when we are on the home page, otherwise in the same folder.
const pagesDir = siteRoot === "" ? "pages/" : "";

/* link(label, page) describes a link the assistant can show. */
function link(label, page) { return { label: label, href: pagesDir + page }; }

// ---------- Build the widget (button + panel) with JavaScript ----------
// Floating round button.
const fab = document.createElement("button");
fab.className = "chat-fab";
fab.type = "button";
fab.textContent = "AI";
// Accessible name and state: the button controls the panel.
fab.setAttribute("aria-label", "Open the Nova assistant");
fab.setAttribute("aria-expanded", "false");
fab.setAttribute("aria-controls", "chat-panel");

// The panel (hidden at first).
const panel = document.createElement("section");
panel.id = "chat-panel";
panel.className = "chat-panel";
panel.hidden = true;
panel.setAttribute("aria-label", "Nova assistant chat");
// innerHTML is safe here because the text is written by me, not by a visitor.
panel.innerHTML =
  '<div class="chat-head"><span>Nova · site assistant</span><button class="icon-btn" type="button" id="chat-close" aria-label="Close assistant">✕</button></div>' +
  '<div class="chat-log" id="chat-log" role="log" aria-live="polite"></div>' +
  '<div class="chat-quick" id="chat-quick"></div>' +
  '<form class="chat-form" id="chat-form"><label class="visually-hidden" for="chat-input">Ask Nova a question</label>' +
  '<input type="text" id="chat-input" autocomplete="off" placeholder="Ask about a task to automate…"><button class="btn btn--small btn--primary" type="submit">Send</button></form>';
// Add both to the page.
document.body.append(panel, fab);

// Shortcuts to the inner elements.
const log = panel.querySelector("#chat-log");
const quick = panel.querySelector("#chat-quick");
const form = panel.querySelector("#chat-form");
const input = panel.querySelector("#chat-input");

/* addMessage(who, text, links) appends a chat bubble; links is an optional list of {label, href}. */
function addMessage(who, text, links) {
  // The bubble.
  const bubble = document.createElement("div");
  bubble.className = "msg msg--" + who;
  // Text part (textContent = safe plain text).
  const p = document.createElement("span");
  p.textContent = text;
  bubble.appendChild(p);
  // Optional link buttons.
  if (links) {
    bubble.appendChild(document.createElement("br"));
    for (const l of links) {
      const a = document.createElement("a");
      a.href = l.href;
      a.textContent = l.label + " →";
      bubble.appendChild(a);
    }
  }
  log.appendChild(bubble);
  // Scroll to the newest message.
  log.scrollTop = log.scrollHeight;
}

/* reply(question) decides what Nova answers. Returns {text, links}. */
function reply(question) {
  // Lowercase for easier matching.
  const q = question.toLowerCase();
  // Greeting.
  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(q)) return { text: "Hello! I am Nova. Tell me a task you do again and again, and I will suggest an automation." };
  // About honesty and privacy.
  if (/(privacy|private|secure|server|real ai|gpt|language model|llm|how do you work)/.test(q)) return { text: "I am a rule-based assistant. I match words in your text with automation templates, entirely inside your browser. Nothing you type is sent to a server." };
  // Analyzer / savings.
  if (/(saving|savings|roi|payback|hours|how much|cost|price)/.test(q)) return { text: "The AI Analyzer estimates hours and yuan saved per month and the payback time from your description.", links: [link("Open the AI Analyzer", "analyzer.html")] };
  // Builder.
  if (/(build|builder|workflow|simulat|drag|steps)/.test(q)) return { text: "In the Workflow Builder you choose a trigger, add steps and run a live simulation.", links: [link("Open the Builder", "builder.html")] };
  // Library.
  if (/(library|template|catalog|catalogue|examples)/.test(q)) return { text: "The Automation Library has ten ready templates you can search and filter.", links: [link("Open the Library", "library.html")] };
  // Dashboard.
  if (/(dashboard|history|saved|chart)/.test(q)) return { text: "The Dashboard shows your saved analyses and flows with a chart.", links: [link("Open the Dashboard", "dashboard.html")] };
  // Contact.
  if (/(demo|contact|book|talk|call|human)/.test(q)) return { text: "You can book a free demo call and attach your analysis.", links: [link("Book a demo", "contact.html")] };
  // Otherwise try the smart template matcher.
  const found = scoreTemplates(question).slice(0, 2);
  if (found.length > 0) {
    // Text names the matches and their confidence.
    const names = found.map((r) => r.item.name + " (" + confidenceOf(r.score) + "% match)").join(" and ");
    return { text: "That sounds like: " + names + ".", links: found.map((r) => link("See " + r.item.name, "template.html?flow=" + r.item.id)) };
  }
  // Fallback with a helpful example.
  return { text: "I am not sure yet. Try describing a task, for example “we type invoice reminders by hand” or “we answer customer emails every day”." };
}

/* ask(question) shows the visitor's message and then Nova's answer (with a short "thinking" delay). */
function ask(question) {
  addMessage("me", question);
  // Compute the answer now, show it after a short pause (no pause when effects are off).
  const answer = reply(question);
  setTimeout(() => addMessage("bot", answer.text, answer.links), window.motionDelay(450));
}

// Quick-reply buttons.
for (const text of ["What can you do?", "Automate invoices", "Answer customer emails", "Is this real AI?"]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn--small";
  b.textContent = text;
  b.addEventListener("click", () => ask(text));
  quick.appendChild(b);
}

// Sending the form.
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  // Ignore empty messages.
  if (text === "") return;
  input.value = "";
  ask(text);
});

/* setOpen(open) shows or hides the panel and manages focus. */
function setOpen(open) {
  panel.hidden = !open;
  fab.setAttribute("aria-expanded", String(open));
  // On opening: greet once and focus the input. On closing: return focus to the button.
  if (open) {
    if (log.children.length === 0) addMessage("bot", "Hi, I am Nova, the AutoNova assistant. Describe a repetitive task and I will suggest an automation.");
    input.focus();
  } else {
    fab.focus();
  }
}
// Open/close with the floating button.
fab.addEventListener("click", () => setOpen(panel.hidden));
// Close button.
panel.querySelector("#chat-close").addEventListener("click", () => setOpen(false));
// Escape closes the panel (keyboard users).
panel.addEventListener("keydown", (event) => { if (event.key === "Escape") setOpen(false); });

})();
