---
name: ux-ui-skill-consolidada
description: Unified UX/UI design, engineering, and audit skill consolidating best practices from Anthropic, Vercel, UI/UX Pro Max, Bencium, Figma, Expo, Better Icons, and Anti-UI-Slop. Use when designing, building, refactoring, or auditing web or mobile interfaces, design systems, typography, icons, or Figma-to-code workflows.
---

# UX/UI Consolidada

Unified workflow for designing, implementing, and reviewing intentional, accessible, product-specific interfaces without generic AI defaults.

## Core Workflow

1. **Ground in the Product & Brief**
   - Read the existing UI, components, design tokens, and product brief before designing. Existing project conventions outrank generic rules.
   - Identify the subject matter, target audience, and primary user job.
   - Define a compact **Design Contract** before writing code:
     - **Palette:** 4–6 named hex tokens (background, surface, primary, accent, text, muted).
     - **Typography:** 1–2 deliberate typefaces with clear roles, scale, and line lengths (< 80ch for body).
     - **Layout:** Alignment strategy, hierarchy, and responsive breakpoints.
     - **Required States:** Empty, loading, error, and populated states.

2. **Avoid Generic AI Defaults ("Anti-Slop")**
   - Do not default to cliché templates (e.g., identical rounded SaaS cards with soft grey shadows, tracked-out ALL-CAPS eyebrows above every heading, `01 / 02 / 03` numbering on non-sequential content, or scattered fade-and-slide-up animations).
   - Spend boldness in **one** memorable place; keep surrounding chrome quiet and disciplined.
   - Use active, user-centric copy ("Save changes", not "Submit"; specific error recovery, not vague apologies).

3. **Build with System & Craft**
   - **Design System & Typography:** Load [references/design-system-and-tokens.md](references/design-system-and-tokens.md) for color, type scale, spacing, and visual hierarchy.
   - **React / Web / Expo Native:** Load [references/react-and-expo-patterns.md](references/react-and-expo-patterns.md) for component composition, motion, and mobile/web patterns.
   - **Figma & Icons:** Load [references/figma-and-icons.md](references/figma-and-icons.md) when translating Figma designs or searching/embedding icons via `better-icons`.

4. **Audit & Finish Gate**
   - Before finishing, run the checklist in [references/anti-slop-and-audit.md](references/anti-slop-and-audit.md):
     - Responsive down to mobile without clipping or overlap.
     - Visible keyboard focus, semantic HTML/ARIA, WCAG contrast, and `prefers-reduced-motion` respected.
     - All interactive controls wired (no inert buttons or dead links).
     - If the environment supports rendering/screenshots, inspect the live UI once and fix any visual breakage.
