# Anti-Slop & UI Finish Gate

Consolidated from `github/awesome-copilot` (`anti-ui-slop`), `vercel-labs/agent-skills` (`web-design-guidelines`), and `bencium/bencium-marketplace` (`design-audit`, `design-qe`).

## 1. Anti-Slop Checklist (What to Avoid)
- **Templated Chrome:** Tracked-out ALL-CAPS eyebrows above every heading, `A · B · C` middle-dot meta strings everywhere, `WORD — fragment` labels, or `→` appended to every button/link.
- **Card Soup:** Wrapping every piece of content in identical rounded cards with `rgba(0,0,0,0.1)` shadows and decorative gradient washes.
- **Fake Sequences:** Numbered markers (`01 / 02 / 03`) on content that is not an actual step-by-step sequence.
- **Vague Copy:** Generic CTAs ("Submit", "Click here"), apologetic or vague errors ("Something went wrong"), or placeholder jargon.

## 2. Required States
Every data-driven view or form must handle:
- **Populated:** Clear hierarchy, scannable data, primary action obvious.
- **Empty:** Explains why it's empty and provides a direct action to populate it.
- **Loading:** Non-jarring skeleton or spinner that preserves layout stability (no layout shift).
- **Error:** Explains what failed and how to recover, in plain language.

## 3. Accessibility & Finish Gate
Before marking any UI task complete, verify:
- [ ] **Keyboard Navigation:** All interactive elements are reachable via `Tab`, operable via `Enter`/`Space`, and have visible `:focus-visible` rings.
- [ ] **Semantics:** Native `<button>`, `<a>`, `<label>`, and heading hierarchy (`h1` → `h2` → `h3`) used properly; ARIA attributes only where native semantics fall short.
- [ ] **Contrast & Readability:** Text and interactive controls meet WCAG AA contrast; font sizes are legible on mobile.
- [ ] **Responsiveness:** No horizontal overflow, clipped text, or overlapping elements at mobile (375px), tablet (768px), and desktop (1280px+) widths.
- [ ] **Interactive Integrity:** Every button, tab, filter, and form submission is wired and functional.
