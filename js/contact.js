/* ==========================================================================
   FILE: js/contact.js  (used only by pages/contact.html)
   PURPOSE: A professional demo-booking form.
   - Reads ?flow=&analysis=&saving=&payback= (from the template, analyzer or
     dashboard pages) and pre-fills the form with a visible summary.
   - Validates every field with specific messages; focus moves to the first problem.
   - Counts message characters, limits the call date, and shows a LOCAL
     confirmation with a reference number and a downloadable text file.
     (No email is really sent.)
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// Elements.
const form = document.querySelector("#contact-form");
const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const companyInput = document.querySelector("#company");
const interestSelect = document.querySelector("#interest");
const dateInput = document.querySelector("#date");
const messageInput = document.querySelector("#message");
const consentBox = document.querySelector("#consent");
const counter = document.querySelector("#counter");
const confirmBox = document.querySelector("#confirm");
const carried = document.querySelector("#carried");
// Maximum message length (also in the HTML maxlength attribute).
const MAX_MESSAGE = 500;

// Fill the interest menu: custom option + every template.
interestSelect.add(new Option("A custom automation", "custom"));
for (const a of AUTOMATIONS) interestSelect.add(new Option(a.name, a.id));

// Earliest allowed date: today, built from local date parts (toISOString would use UTC and might be a day off).
const now = new Date();
const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
dateInput.min = today;

// ---------- Read what was carried in the link ----------
const params = new URLSearchParams(location.search);
const template = findById(AUTOMATIONS, params.get("flow"));
const analysisId = params.get("analysis");
const saving = Number(params.get("saving"));
const payback = Number(params.get("payback"));
// Build a summary of the analysis only when every part is valid.
let analysisText = "";
if (analysisId && /^A-[A-Z0-9]+$/.test(analysisId) && Number.isFinite(saving) && saving > 0 && Number.isFinite(payback) && payback >= 0) {
  analysisText = "Analysis " + analysisId + ": about " + formatYuan(saving) + " saved per month" + (payback > 0 ? ", payback " + payback.toFixed(1) + " months" : "");
}
// Preselect the template.
if (template) interestSelect.value = template.id;
// Tell the visitor what was carried so the connection is visible.
if (analysisText) carried.textContent = "Your analysis is attached. " + analysisText + ".";
else if (template) carried.textContent = "You chose the " + template.name + " template, so it is selected below.";
else carried.textContent = "Tell us what you would like to automate and choose a day for a free 20-minute demo call.";
// Pre-fill the message from the template's example.
if (template) messageInput.value = "I am interested in the " + template.name + " automation.";

/* updateCounter() shows how many characters remain. */
function updateCounter() { counter.textContent = (MAX_MESSAGE - messageInput.value.length) + " characters left"; }
messageInput.addEventListener("input", updateCounter);
updateCounter();

/* setError / resetErrors: same pattern as the other forms. */
function setError(control, message) {
  const el = document.querySelector("#" + control.id + "-error");
  el.textContent = message; el.hidden = false;
  control.setAttribute("aria-invalid", "true");
}
function resetErrors() {
  for (const el of form.querySelectorAll(".error")) { el.textContent = ""; el.hidden = true; }
  for (const el of form.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
}

// ---------- Submit ----------
form.addEventListener("submit", (event) => {
  event.preventDefault();
  resetErrors();
  confirmBox.hidden = true;
  let firstInvalid = null;
  const fail = (control, message) => { setError(control, message); firstInvalid = firstInvalid || control; };

  const visitorName = nameInput.value.trim();
  const email = emailInput.value.trim();
  if (visitorName.length < 2) fail(nameInput, "Enter your name (at least 2 letters).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(emailInput, "Enter an email address like name@example.com.");
  if (dateInput.value === "") fail(dateInput, "Choose a date for your demo call.");
  else if (dateInput.value < today) fail(dateInput, "Choose today or a later date.");
  if (messageInput.value.trim().length < 10) fail(messageInput, "Describe your goal in at least 10 characters.");
  if (!consentBox.checked) fail(consentBox, "Tick the box to confirm we may contact you about this request.");
  if (firstInvalid) { firstInvalid.focus(); return; }

  // Success: reference number and confirmation text.
  const reference = "AN-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const chosen = interestSelect.value === "custom" ? "a custom automation" : findById(AUTOMATIONS, interestSelect.value).name;
  document.querySelector("#confirm-text").textContent = "Thank you, " + visitorName + ". Reference " + reference + ": a demo about " + chosen + " on " + dateInput.value + (analysisText ? " (" + analysisText + ")" : "") + " is recorded on this page only. No email was sent because this is a student demonstration site.";

  // Downloadable text copy created with a Blob.
  const lines = ["AutoNova demo request " + reference, "Name: " + visitorName, "Email: " + email, "Company: " + (companyInput.value.trim() || "not given"), "Interest: " + chosen, "Date: " + dateInput.value, analysisText || "No analysis attached", "", "Message:", messageInput.value.trim()];
  const download = document.querySelector("#download-link");
  if (download.dataset.url) URL.revokeObjectURL(download.dataset.url);
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" }));
  download.dataset.url = url;
  download.href = url;
  download.download = reference + ".txt";

  confirmBox.hidden = false;
  confirmBox.focus();
  window.showToast("Request " + reference + " recorded.");
});

// Editing any field hides an old confirmation.
form.addEventListener("input", () => { confirmBox.hidden = true; });

})();
