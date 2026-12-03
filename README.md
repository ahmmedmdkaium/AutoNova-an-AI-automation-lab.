# AutoNova: AI Automation Lab

A futuristic website for an imagined AI automation lab. Visitors describe a repetitive task, get smart automation suggestions with estimated savings, build and simulate a workflow, save results to a dashboard, and book a demo with their analysis attached.

> **Course project:** Web Programming, Class 15 (Planning a Complete Website)
> **Author:** AHMMED MD KAIUM · Student ID 2025510423 · Software Engineering · Class 2551801
> All companies, templates and numbers are **imagined sample data**.

## About the "AI"

The smart features are a **rule-based text analyser**: it splits your text into words, matches them with template keywords, scores each template and calculates savings with transparent formulas. It is **not** a large language model and **no data leaves the browser**. The site says this openly, and the Nova assistant explains it when asked.

In a real product, the same interface could call an AI service instead.

## How to open the site

No installation and no server are needed. Extract the ZIP and open `index.html` in a modern browser.

## Pages (7)

| Page | File | Purpose |
|------|------|---------|
| Home | `index.html` | Hero with typewriter headline, the four tools, popular templates |
| Library | `pages/library.html` | Live search and filter of ten automation templates |
| Template | `pages/template.html` | Steps, tools and keywords of one template (reads `?flow=`) |
| AI Analyzer | `pages/analyzer.html` | Task description → ranked automations, savings, payback |
| Builder | `pages/builder.html` | Visual workflow builder with a live terminal simulation |
| Dashboard | `pages/dashboard.html` | Saved analyses and flows, SVG chart, CSV export |
| Book a demo | `pages/contact.html` | Booking form with the analysis attached |

## Main features

### Feature 1: Live automation library (`js/library.js`)
- Search, department chips, difficulty menu and sort menu
- Status message, empty state and Clear button
- Filter saved in the address bar (`?q=&cat=&level=&sort=`) and restored on load

### Feature 2: AI Analyzer (`js/analyzer.js`)
- Inputs: task description, team size, hours per week, hourly cost (validated, with specific errors)
- Animated "thinking" sequence, then ranked recommendations with confidence bars
- Result: hours saved, money saved, payback time, 12-month net benefit
- Save to the dashboard

Formulas:
```
confidence      = 100 × matched words / (matched words + 1)
hours saved     = people × hours per week × 4.33 × weighted saving
money saved     = hours saved × hourly cost
payback         = setup cost / money saved per month
```

### Connected service
```
library.html
  → template.html?flow=<id>
    → builder.html?flow=<id>   or   analyzer.html?flow=<id>
      → contact.html?analysis=<id>&flow=<id>&saving=<n>&payback=<n>
dashboard.html → builder.html?saved=<id>
```
Fragment links (`#how`, `#simulator`, `#steps`) jump to sections highlighted with the CSS `:target` rule. Unknown ids show a fallback.

### Advanced design
- Dark control-room theme built from CSS variables; three accent colours (cyan, violet, lime)
- Glass panels, glowing borders, gradient text, animated orb, 3D perspective grid
- Canvas particle network that reacts to the mouse, 3D card tilt, scroll reveal
- Terminal-style simulation log
- **Effects switch** turns all motion off (off by default if the device asks for reduced motion)

### More professional features
- Nova assistant: rule-based chat widget on every page
- Workflow builder with SVG diagram, keyboard-friendly reordering, saved flows, JSON export
- Dashboard with SVG bar chart, CSV export, delete controls
- Booking form with validation, character counter, date limit, reference number and downloadable request file
- Toast messages, breadcrumbs, skip link, Open Graph tags, JSON-LD

### Accessibility and responsiveness
- Semantic landmarks, labelled fields, `aria-live` status messages, `aria-invalid` and focus on the first invalid field
- Visible focus rings, keyboard-operable controls, text alternatives for drawings
- Cards become one column below 31rem; the menu collapses behind a button below 52rem

## Project structure

```
AutoNova/
├── index.html
├── Project_Report.docx
├── README.md
├── pages/   library, template, analyzer, builder, dashboard, contact (.html)
├── css/
│   └── style.css      # one shared stylesheet
├── js/
│   ├── data.js        # ALL data: templates, steps, samples, scoring helpers
│   ├── main.js        # menu, accent, effects, particles, reveal, tilt, toast
│   ├── assistant.js   # Nova chat widget
│   ├── home.js        # typewriter + counters
│   ├── library.js     # Feature 1
│   ├── template.js    # template page
│   ├── analyzer.js    # Feature 2
│   ├── builder.js     # workflow builder + simulator
│   ├── dashboard.js   # dashboard + chart + CSV
│   └── contact.js     # booking form
└── images/            # logo.svg, favicon.svg
```

Script order on every page: `data.js` → `main.js` → `assistant.js` → page script.

## How to change the content

| I want to… | Edit |
|------------|------|
| Add or change an automation template | `AUTOMATIONS` in `js/data.js` |
| Add a workflow step | `STEPS` in `js/data.js` (and a case in `runStep()` in `js/builder.js`) |
| Change the confidence formula | `confidenceOf()` in `js/data.js` |
| Change the savings and payback maths | `analyse()` in `js/analyzer.js` |
| Change the assistant's answers | `reply()` in `js/assistant.js` |
| Change colours | Variables at the top of `css/style.css` |

## Code comments

Every HTML, CSS and JavaScript file has detailed line-by-line comments that explain what each part does.

## Credits

All HTML, CSS, JavaScript and the logo were written for this project. No external libraries, fonts or images are used.
