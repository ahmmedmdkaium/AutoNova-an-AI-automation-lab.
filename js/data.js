/* ==========================================================================
   FILE: js/data.js
   PROJECT: AutoNova - AI Automation Lab (futuristic website)
   AUTHOR: AHMMED MD KAIUM | Student ID 2025510423 | Software Engineering | Class 2551801
   PURPOSE: ONE shared data file: the automation templates, the workflow step
            catalogue, sample events, and the "smart" text-analysis helpers.
   IMPORTANT HONESTY NOTE: the "AI" in this site is a rule-based text analyser
            (keyword matching + scoring) that runs inside the browser. It is
            NOT a large language model and sends NO data to any server.
   ========================================================================== */

// Strict mode: JavaScript reports coding mistakes instead of hiding them.
"use strict";

/* ---------- WORKFLOW STEP CATALOGUE ----------
   Every step has: id, kind (trigger | condition | action), name (shown), ai (true for "AI" steps) */
const STEPS = [
  // ----- Triggers: what starts a workflow -----
  { id: "t-email",   kind: "trigger",   name: "New email arrives" },
  { id: "t-form",    kind: "trigger",   name: "New form submission" },
  { id: "t-daily",   kind: "trigger",   name: "Every weekday at 09:00" },
  { id: "t-file",    kind: "trigger",   name: "New file is uploaded" },
  { id: "t-payment", kind: "trigger",   name: "Payment is received" },
  // ----- Conditions: the flow continues only when the condition is true -----
  { id: "c-urgent",  kind: "condition", name: "Text contains the word “urgent”" },
  { id: "c-amount",  kind: "condition", name: "Amount is over ¥1,000" },
  { id: "c-vip",     kind: "condition", name: "Sender is a VIP customer" },
  // ----- Actions: what the workflow does -----
  { id: "a-email",     kind: "action", name: "Send an email reply" },
  { id: "a-task",      kind: "action", name: "Create a task for the team" },
  { id: "a-sheet",     kind: "action", name: "Add a row to the spreadsheet" },
  { id: "a-chat",      kind: "action", name: "Notify the team chat" },
  { id: "a-summarize", kind: "action", name: "AI: summarise the message", ai: true },
  { id: "a-classify",  kind: "action", name: "AI: classify the topic", ai: true },
  { id: "a-extract",   kind: "action", name: "AI: extract amount and date", ai: true },
  { id: "a-wait",      kind: "action", name: "Wait one day" }
];

/* ---------- SAMPLE EVENTS used by the workflow simulator ---------- */
const SAMPLES = [
  { id: "s1", label: "Supplier invoice email", sender: "billing@northwind.example", vip: false, amount: 2400,
    text: "Hello, please find attached invoice 3381 for ¥2,400 due on 15 January. Payment is urgent because the contract renews soon." },
  { id: "s2", label: "Customer question", sender: "anna@shopmail.example", vip: true, amount: 0,
    text: "Hi, my order has not arrived yet. Can you tell me where my delivery is? Thank you." },
  { id: "s3", label: "Job application", sender: "li.wei@mail.example", vip: false, amount: 0,
    text: "Dear team, I would like to apply for the designer position. My CV is attached and I can start next month." }
];

/* ---------- AUTOMATION TEMPLATES ----------
   id          - used in links (template.html?flow=invoice-chaser)
   name        - display name
   category    - Finance, Support, Sales, Operations, HR or Marketing
   level       - Easy, Medium or Advanced (difficulty of setup)
   savePct     - typical share of the manual time that the automation removes (0 to 1)
   setupHours  - typical hours to set it up
   tools       - example tools it connects (imagined)
   keywords    - words the smart analyser looks for in a visitor's description
   flow        - preset workflow: one trigger id + list of step ids (used by the builder)
   example     - example sentence the analyser page can use as a starting text   */
const AUTOMATIONS = [
  { id: "invoice-chaser", name: "Smart Invoice Chaser", category: "Finance", level: "Easy", savePct: 0.55, setupHours: 6,
    summary: "Reads incoming invoices, logs them and warns the team about big or late payments.",
    description: "Every invoice email is read automatically. Amount and due date are extracted, added to your spreadsheet, and anything over a limit is sent to the team chat.",
    tools: ["Email", "Spreadsheet", "Team chat"],
    keywords: ["invoice", "payment", "overdue", "reminder", "billing", "receipt", "unpaid", "accounting", "bills", "paid"],
    flow: { trigger: "t-email", steps: ["a-extract", "c-amount", "a-sheet", "a-chat"] },
    example: "We spend hours every week chasing unpaid invoices and typing payment reminders." },
  { id: "support-triage", name: "Support Inbox Triage", category: "Support", level: "Medium", savePct: 0.5, setupHours: 10,
    summary: "Sorts customer messages by topic, summarises them and drafts a first reply.",
    description: "Each message is classified, summarised for the agent, turned into a task, and the customer receives an instant acknowledgement.",
    tools: ["Email", "Helpdesk", "Team chat"],
    keywords: ["support", "customer", "ticket", "complaint", "question", "inbox", "reply", "helpdesk", "answer", "order"],
    flow: { trigger: "t-email", steps: ["a-classify", "a-summarize", "a-task", "a-email"] },
    example: "Our shared inbox is full of customer questions and we reply to each one by hand." },
  { id: "lead-qualifier", name: "Lead Qualifier", category: "Sales", level: "Medium", savePct: 0.45, setupHours: 12,
    summary: "Scores new enquiries and alerts sales when a promising lead arrives.",
    description: "New form submissions are scanned for budget and topic, classified, and promising leads are posted to the sales chat with a draft reply.",
    tools: ["Web form", "CRM", "Email"],
    keywords: ["lead", "leads", "sales", "prospect", "enquiry", "form", "quote", "crm", "follow", "customers"],
    flow: { trigger: "t-form", steps: ["a-extract", "a-classify", "c-amount", "a-chat", "a-email"] },
    example: "New sales enquiries arrive through our web form and we answer each lead manually." },
  { id: "report-builder", name: "Weekly Report Builder", category: "Operations", level: "Medium", savePct: 0.6, setupHours: 14,
    summary: "Collects numbers every morning and sends a readable summary to managers.",
    description: "On a schedule the workflow gathers spreadsheet data, writes a short summary of the key numbers and emails it to the team.",
    tools: ["Spreadsheet", "Email"],
    keywords: ["report", "weekly", "monthly", "dashboard", "summary", "spreadsheet", "excel", "numbers", "kpi", "statistics"],
    flow: { trigger: "t-daily", steps: ["a-sheet", "a-summarize", "a-email"] },
    example: "Every Friday I copy numbers into a spreadsheet and write the weekly report for my manager." },
  { id: "cv-screener", name: "CV Screener", category: "HR", level: "Advanced", savePct: 0.5, setupHours: 16,
    summary: "Extracts key facts from applications and creates a short candidate profile.",
    description: "Each application email is read, the key facts are extracted, a one-paragraph profile is written and a review task is created for HR.",
    tools: ["Email", "Task board"],
    keywords: ["cv", "resume", "candidate", "hiring", "applicants", "recruitment", "interview", "job", "application", "applying"],
    flow: { trigger: "t-email", steps: ["a-extract", "a-classify", "a-summarize", "a-task"] },
    example: "We receive many job applications by email and HR reads every CV one by one." },
  { id: "social-scheduler", name: "Social Content Scheduler", category: "Marketing", level: "Easy", savePct: 0.5, setupHours: 5,
    summary: "Drafts daily post ideas and reminds the team to publish.",
    description: "Every weekday a draft caption is prepared from your latest news and the team is reminded to review and publish it.",
    tools: ["Social media", "Team chat"],
    keywords: ["social", "post", "posts", "instagram", "facebook", "content", "schedule", "marketing", "caption", "campaign"],
    flow: { trigger: "t-daily", steps: ["a-summarize", "a-chat", "a-task"] },
    example: "I write and schedule social media posts for the shop every single day." },
  { id: "meeting-notes", name: "Meeting Notes Assistant", category: "Operations", level: "Easy", savePct: 0.65, setupHours: 4,
    summary: "Turns meeting notes into a summary and action tasks.",
    description: "When a notes file is uploaded the workflow summarises it, creates tasks for the action points and emails the summary to attendees.",
    tools: ["Files", "Task board", "Email"],
    keywords: ["meeting", "meetings", "notes", "minutes", "transcript", "action", "recording", "agenda", "attendees"],
    flow: { trigger: "t-file", steps: ["a-summarize", "a-task", "a-email"] },
    example: "After every meeting someone must write the minutes and send the action points." },
  { id: "data-entry-bot", name: "Data Entry Bot", category: "Operations", level: "Medium", savePct: 0.75, setupHours: 9,
    summary: "Reads forms and documents and fills your spreadsheet automatically.",
    description: "Uploaded documents are scanned for amounts and dates, rows are added to the spreadsheet, and the team is told when it is done.",
    tools: ["Files", "Spreadsheet", "Team chat"],
    keywords: ["data", "entry", "copy", "paste", "forms", "typing", "manual", "scan", "documents", "paperwork"],
    flow: { trigger: "t-file", steps: ["a-extract", "a-sheet", "a-chat"] },
    example: "My team copies data from paper forms and documents into a spreadsheet by typing." },
  { id: "onboarding-flow", name: "New Hire Onboarding", category: "HR", level: "Medium", savePct: 0.4, setupHours: 8,
    summary: "Sends welcome messages and creates the onboarding checklist.",
    description: "A new employee form triggers a welcome email, a checklist task for managers, a spreadsheet record and a follow-up one day later.",
    tools: ["Web form", "Email", "Task board"],
    keywords: ["onboarding", "newcomer", "welcome", "employee", "training", "checklist", "accounts", "orientation", "hire"],
    flow: { trigger: "t-form", steps: ["a-email", "a-task", "a-sheet", "a-wait", "a-email"] },
    example: "When a new employee joins we send many welcome emails and prepare accounts and checklists." },
  { id: "review-responder", name: "Review Responder", category: "Marketing", level: "Easy", savePct: 0.55, setupHours: 5,
    summary: "Classifies customer feedback and drafts a polite reply.",
    description: "Feedback forms are classified, summarised, urgent complaints are highlighted and a thank-you reply is prepared.",
    tools: ["Web form", "Email"],
    keywords: ["review", "reviews", "feedback", "rating", "reputation", "survey", "comments", "testimonial"],
    flow: { trigger: "t-form", steps: ["a-classify", "a-summarize", "c-urgent", "a-email"] },
    example: "We get customer reviews and survey feedback and answer every comment by hand." }
];

/* SETUP_RATE: assumed cost of one setup hour in yuan (used for payback calculations). */
const SETUP_RATE = 400;

/* ---------- HELPER FUNCTIONS (shared by many pages) ---------- */

/* findById(list, id) returns the item with that id, or null when nothing matches. */
function findById(list, id) {
  // Look at every item in turn.
  for (const item of list) {
    // Exact id match: return immediately.
    if (item.id === id) return item;
  }
  // No match (or id was null).
  return null;
}

/* formatYuan(n) prints a number as "¥12,345"; negative numbers become "-¥1,200". */
function formatYuan(n) {
  // Keep the sign separately so the symbol stays next to the digits.
  const sign = n < 0 ? "-" : "";
  // Round the absolute value and add thousands separators.
  return sign + "¥" + Math.round(Math.abs(n)).toLocaleString("en-US");
}

/* storageGet(key, fallback): read JSON from localStorage; return fallback if missing or blocked. */
function storageGet(key, fallback) {
  // Some browsers block storage, so use try/catch.
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

/* storageSet(key, value): save JSON; returns true on success, false when storage is unavailable. */
function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

/* tokenize(text) splits a sentence into lowercase words (letters and digits only). */
function tokenize(text) {
  // match() finds every run of letters/digits; if none, use an empty array.
  return (text.toLowerCase().match(/[a-z0-9]+/g) || []);
}

/* keywordMatches(tokens, keyword) is true when a word in the text equals the keyword
   or is a simple variation of it (for example "invoices" for "invoice"). */
function keywordMatches(tokens, keyword) {
  // Test every word of the visitor's text.
  return tokens.some((word) =>
    // Exact match, OR the word starts with the keyword (plural/verb forms),
    // OR the keyword starts with a word of at least 5 letters (shortened forms).
    word === keyword || (keyword.length >= 4 && word.startsWith(keyword)) || (word.length >= 5 && keyword.startsWith(word))
  );
}

/* scoreTemplates(text) is the "smart" engine. It compares the text with every template's
   keywords and returns the templates that matched, best first.
   Each result: { item, score (number of matched keywords), matched (list of words) } */
function scoreTemplates(text) {
  // Break the text into words once.
  const tokens = tokenize(text);
  // Build a result for every template.
  const results = AUTOMATIONS.map((item) => {
    // Keep only the keywords that appear in the text.
    const matched = item.keywords.filter((kw) => keywordMatches(tokens, kw));
    // Score = how many different keywords matched.
    return { item: item, score: matched.length, matched: matched };
  });
  // Remove templates with no match, then sort: highest score first (ties: alphabetical by name).
  return results.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
}

/* confidenceOf(score) turns a keyword count into a readable confidence percentage.
   Formula: 100 * score / (score + 1)  ->  1 word = 50%, 3 words = 75%, 9 words = 90%. */
function confidenceOf(score) {
  return Math.round(100 * score / (score + 1));
}
