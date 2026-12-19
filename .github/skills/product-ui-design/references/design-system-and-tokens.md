# Design System, Typography & Visual Hierarchy

Consolidated from `anthropics/skills` (`frontend-design`, `brand-guidelines`), `nextlevelbuilder/ui-ux-pro-max-skill`, and `bencium/bencium-marketplace` (`typography`, `design-audit`).

## 1. Color & Surface Tokens
- Reuse the product's existing palette and semantic tokens. If tokens are missing, define
  their roles before choosing values; do not replace an established palette or introduce
  arbitrary hex values in components.
- Keep the semantic palette small and intentional (for example):
  - `bg` (canvas background) & `surface` (elevated containers/cards)
  - `text-primary` & `text-muted` (high-contrast readable hierarchy)
  - `accent` (primary action/focus) & `border` (subtle structural separation)
- Ensure WCAG AA contrast (≥ 4.5:1 for normal text, ≥ 3:1 for large text/UI and components).
- Use color to encode meaning (status, primary action, selection), not as random decoration.

## 2. Typography
- Use **1 or 2** distinct typefaces maximum (e.g., a characterful display/heading face + a highly legible body face, or a single versatile family with intentional weight/size contrast).
- Set a clear type scale with deliberate weights, line-heights, and letter-spacing:
  - Body line length: **< 80 characters** (45–75ch ideal).
  - Serif body text needs slightly more `line-height` than sans-serif.
- **Avoid AI typography tells:**
  - Highlighting a single word in a headline with italic/bold/accent color by default.
  - Using ALL-CAPS for every label or eyebrow.
  - Adding unnecessary eyebrow labels above every heading.

## 3. Layout, Spacing & Structure
- Visual structure is information: borders, dividers, and numbering (`01`, `02`) should only appear when they clarify relationships or actual sequences.
- Use a consistent spacing scale (e.g., 4px/8px base unit) so related items group tightly and distinct sections breathe.
- Establish one clear focal point per view; avoid chopping everything into identical rounded cards with identical drop shadows.

## 4. Motion & Micro-interactions
- Reserve non-user-triggered motion for a single orchestrated moment (e.g., one page-load reveal) rather than animating every section/card.
- Use responsive motion for user actions (expanding, confirming, transitioning) to show what changed.
- Always respect `prefers-reduced-motion: reduce`.
