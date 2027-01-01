# Design System Master — Second Look

Generated with `ui-ux-pro-max` (`--design-system --variance 5 --motion 4 --density 6`) and tuned to match the project docs (dark, warm, board-first chess review coach).

## Visual Direction
- **Palette identity**: Felt green + antique gold on warm dark charcoal (`"Felt green + gold on dark"` from `ui-ux-pro-max` product reasoning).
- **Board colors**: Classic tournament green (`#5f7d52`) and warm ivory (`#ede6d6`).
- **Typography**: `Fraunces` (subtle brand/headline serif), `Inter` (UI & coach body), `JetBrains Mono` (`tabular-nums` for evals, move numbers, clocks).
- **Iconography**: Single-family inline SVG outline icons (`src/components/Icons.tsx`, 1.75px stroke). Zero emoji/unicode icons.

## Color Tokens (`src/index.css`)
| Role | Token | Value | Notes |
|------|-------|-------|-------|
| Background | `--bg` | `#12110f` | Warm dark charcoal |
| Surface | `--surface` | `#1b1916` | Primary cards & panels |
| Surface Raised | `--surface-raised` | `#24211c` | Secondary controls & active pills |
| Border | `--border` | `#322e27` | Subtle hairline separation |
| Border Strong | `--border-strong` | `#464037` | Focused/elevated card borders |
| Text Primary | `--text` | `#f4efe6` | High contrast (>14:1 on `--bg`) |
| Text Muted | `--text-muted` | `#b8aea0` | Secondary body (>7:1 on `--surface`) |
| Text Faint | `--text-faint` | `#998f81` | Captions/clocks (>5:1 on `--surface`) |
| Primary (Felt) | `--felt` | `#2f855a` | Best-move / positive / focus accent |
| Accent (Gold) | `--accent` | `#d99b43` | Primary CTA & key active highlights |
| On Accent | `--on-accent` | `#16120c` | High-contrast dark ink on gold |
| Focus Ring | `--ring` | `#e7ad57` | Visible keyboard focus indicator |

## UX & Accessibility Guardrails
- Visible `focus-visible:ring-2` on every interactive control (`scroll-padding-top: 4.5rem`).
- Touch targets `>= 44px` on primary controls and playback buttons with `>= 8px` gaps.
- Explicit `<label>` elements on all form fields; `role="alert"` on errors; input preserved on failure.
- `prefers-reduced-motion: reduce` disables non-essential animation.
- Color is never the sole indicator — move ratings always pair color with symbol + text.
- Mobile-safe `min-h-dvh` and `text-base sm:text-sm` inputs (no iOS zoom).
