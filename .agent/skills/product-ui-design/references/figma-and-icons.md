# Figma-to-Code & Iconography

Consolidated from `figma/mcp-server-guide` and `better-auth/better-icons`.

## 1. Figma-to-Code Workflow
- **Inspect before coding:** Extract exact tokens (colors, typography, spacing, radii) from the Figma frame/spec rather than guessing values.
- **Map to existing components:** Prefer the project's existing design system components (Code Connect) over creating one-off primitives.
- **Preserve intent, not just pixels:** Translate fixed Figma frames into fluid, responsive layouts (flex/grid) that adapt cleanly to real content lengths and screen sizes.
- **Motion & States:** Check if the Figma spec includes hover, active, disabled, or transition states; implement them consistently.

## 2. Iconography (`better-icons`)
Use `better-icons` (Iconify CLI/MCP) to search 200+ icon libraries instead of hand-coding or guessing SVG paths:
- **Search icons:** `better-icons search <query> [--prefix lucide] [--limit 10]`
- **Get SVG:** `better-icons get lucide:home [--color '#333'] [--size 24]`
- **Batch download:** `better-icons search arrow -d ./icons`
- **Popular consistent sets:** `lucide`, `heroicons`, `tabler`, `ph` (Phosphor), `ri` (Remix), `mdi`.
- **Rule:** Stick to **one** icon family per project for consistent stroke weight, corner radius, and optical sizing.
