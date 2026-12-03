/* ==========================================================================
   FILE: js/main.js  (shared script, loaded on EVERY page after data.js)
   PROJECT: AutoNova - AI Automation Lab   AUTHOR: AHMMED MD KAIUM (ID 2025510423)
   FEATURES: 1 Phone menu   2 Accent colour switcher (remembered)
             3 "Effects on/off" switch (remembered; off by default for visitors who
               ask their device for reduced motion)
             4 Animated particle-network background (canvas)
             5 Scroll-reveal animation   6 3D card tilt   7 Toast messages   8 Footer year
   ========================================================================== */

// Strict mode.
"use strict";

// This whole file is wrapped in an IIFE (immediately invoked function expression)
// so its variables stay PRIVATE and cannot clash with names in other scripts on the same page.
(function () {

// The <html> element: we store the accent and effects settings on it as data-attributes that the CSS reads.
const root = document.documentElement;

/* ---------- 1. PHONE MENU ---------- */
const menuButton = document.querySelector(".menu-toggle");
const navList = document.querySelector(".main-nav ul");
if (menuButton && navList) {
  menuButton.addEventListener("click", () => {
    // toggle() adds/removes the class and returns true when it is now present.
    const open = navList.classList.toggle("open");
    // Tell assistive technology about the state.
    menuButton.setAttribute("aria-expanded", String(open));
    // Change the text so everyone sees what the next click does.
    menuButton.textContent = open ? "Close" : "Menu";
  });
}

/* ---------- 2. ACCENT SWITCHER ---------- */
// All three swatch buttons.
const swatches = document.querySelectorAll(".swatch");

/* applyAccent(name) sets the colour theme and marks the matching swatch as pressed. */
function applyAccent(name) {
  // "cyan" is the default palette defined in :root, so it needs no attribute.
  if (name === "cyan") root.removeAttribute("data-accent"); else root.setAttribute("data-accent", name);
  // Update every swatch's pressed state (aria-pressed is read by screen readers).
  for (const s of swatches) s.setAttribute("aria-pressed", String(s.dataset.accent === name));
  // The particle colours must follow the accent.
  readColours();
}
// Start with the saved accent or the default.
const savedAccent = storageGet("autonova.accent", "cyan");
// Click handlers: apply and remember.
for (const s of swatches) {
  s.addEventListener("click", () => { applyAccent(s.dataset.accent); storageSet("autonova.accent", s.dataset.accent); });
}

/* ---------- 3. PARTICLE NETWORK BACKGROUND ---------- */
// Create the canvas that shows the animated background.
const canvas = document.createElement("canvas");
canvas.id = "fx";
// aria-hidden: purely decorative, so screen readers ignore it.
canvas.setAttribute("aria-hidden", "true");
// Insert as the first element of the body so it sits behind everything.
document.body.prepend(canvas);
// 2D drawing context.
const ctx = canvas.getContext("2d");
// The list of moving dots, the colours, and the mouse position.
let dots = [];
let colourA = "#22d3ee";
let colourB = "#a78bfa";
const mouse = { x: -999, y: -999 };
// Animation frame id (so we can cancel the loop).
let frameId = null;

/* readColours() copies the current accent colours from the CSS variables. */
function readColours() {
  // getComputedStyle reads the final value of a CSS variable.
  const css = getComputedStyle(root);
  colourA = css.getPropertyValue("--accent").trim() || colourA;
  colourB = css.getPropertyValue("--accent2").trim() || colourB;
}

/* resize() fits the canvas to the window and creates a suitable number of dots. */
function resize() {
  // devicePixelRatio keeps the drawing sharp on high-density screens.
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  // Scale the drawing so we can use CSS pixel coordinates.
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Number of dots depends on the screen area (max 80, to stay fast on phones).
  const count = Math.min(80, Math.floor((window.innerWidth * window.innerHeight) / 20000));
  // Create dots with random positions and slow random velocities.
  dots = Array.from({ length: count }, () => ({
    x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4
  }));
}

/* draw() renders one frame: moves dots, draws lines between close dots, repels from the mouse. */
function draw() {
  // Clear the previous frame.
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    // Move.
    d.x += d.vx; d.y += d.vy;
    // Bounce at the screen edges.
    if (d.x < 0 || d.x > window.innerWidth) d.vx *= -1;
    if (d.y < 0 || d.y > window.innerHeight) d.vy *= -1;
    // Gentle push away from the mouse pointer.
    const dx = d.x - mouse.x, dy = d.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110 && dist > 0) { d.x += (dx / dist) * 1.2; d.y += (dy / dist) * 1.2; }
    // Draw the dot.
    ctx.fillStyle = colourA;
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2); ctx.fill();
    // Connect to every later dot that is close enough; closer = brighter line.
    for (let j = i + 1; j < dots.length; j++) {
      const e = dots[j];
      const gap = Math.hypot(d.x - e.x, d.y - e.y);
      if (gap < 120) {
        ctx.strokeStyle = colourB;
        ctx.globalAlpha = 0.35 * (1 - gap / 120);
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      }
    }
  }
  // Schedule the next frame.
  frameId = requestAnimationFrame(draw);
}

/* startFx() / stopFx() turn the animation on and off. */
function startFx() { if (frameId === null) { resize(); readColours(); frameId = requestAnimationFrame(draw); } }
function stopFx() { if (frameId !== null) { cancelAnimationFrame(frameId); frameId = null; } ctx.clearRect(0, 0, canvas.width, canvas.height); }
// Keep the canvas size right when the window changes.
window.addEventListener("resize", () => { if (frameId !== null) resize(); });
// Track the pointer for the repel effect.
window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
// Save battery: pause when the tab is hidden.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopFx(); else if (root.dataset.effects === "on") startFx();
});

/* ---------- 4. EFFECTS SWITCH ---------- */
const effectsButton = document.querySelector(".effects-toggle");
// Does the device ask for reduced motion?
const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* applyEffects(on) turns all animation on or off and updates the button. */
function applyEffects(on) {
  // The CSS reads this attribute to stop animations and transitions.
  root.dataset.effects = on ? "on" : "off";
  if (effectsButton) {
    effectsButton.setAttribute("aria-pressed", String(on));
    effectsButton.textContent = on ? "Effects: On" : "Effects: Off";
  }
  // Start or stop the canvas animation.
  if (on) startFx(); else stopFx();
}
// Default: on, unless the device asks for reduced motion. A saved choice wins.
const savedEffects = storageGet("autonova.effects", null);
if (effectsButton) {
  effectsButton.addEventListener("click", () => {
    const next = root.dataset.effects !== "on";
    applyEffects(next);
    storageSet("autonova.effects", next);
  });
}
// Apply the starting accent and effects state.
applyAccent(savedAccent);
applyEffects(savedEffects === null ? !prefersReduced : savedEffects === true);

/* ---------- 5. SCROLL REVEAL ---------- */
// Elements marked class="reveal-me" fade in when they enter the screen.
if ("IntersectionObserver" in window && root.dataset.effects === "on") {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add("in"); observer.unobserve(entry.target); }
    }
  }, { threshold: 0.12 });
  for (const el of document.querySelectorAll(".reveal-me")) { el.classList.add("reveal"); observer.observe(el); }
}

/* ---------- 6. 3D CARD TILT (mouse only) ---------- */
// Only on devices with a precise pointer (mouse), and only when effects are on.
if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
  document.addEventListener("pointermove", (e) => {
    if (root.dataset.effects !== "on") return;
    // closest() finds the card under the pointer, if any.
    const card = e.target.closest && e.target.closest(".card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    // Position of the pointer inside the card, from -0.5 to +0.5.
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    // Tilt up to 6 degrees.
    card.style.setProperty("--ry", (px * 6).toFixed(2) + "deg");
    card.style.setProperty("--rx", (-py * 6).toFixed(2) + "deg");
  });
  // Reset the tilt when the pointer leaves a card.
  document.addEventListener("pointerout", (e) => {
    const card = e.target.closest && e.target.closest(".card");
    if (card) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }
  });
}

/* ---------- 7. TOAST MESSAGES ---------- */
const toast = document.createElement("div");
toast.className = "toast";
// role="status" makes screen readers announce the text politely.
toast.setAttribute("role", "status");
document.body.appendChild(toast);
let toastTimer = null;
/* window.showToast(message) shows a short message for 3 seconds (used by many page scripts). */
window.showToast = function (message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
};

/* ---------- 8. FOOTER YEAR ---------- */
const yearSpot = document.querySelector("#year");
if (yearSpot) yearSpot.textContent = new Date().getFullYear();

/* window.motionDelay(ms) returns the delay to use for animations: 0 when effects are off. Other scripts use it. */
window.motionDelay = function (ms) { return root.dataset.effects === "on" ? ms : 0; };

})();
