# Kevin's website design system

The site uses a dark theme with cool black surfaces, purple actions, and mint details. Use spacing, typography, and thin borders to establish hierarchy. Keep motion tied to user interaction.

## Where to start

- Open `/design-system` in the running app for copyable colors, type samples, spacing, radii, and interactive examples. The page lives in [design-system.tsx](<./src/routes/(public)/design-system.tsx>).
- [src/styles.css](./src/styles.css) defines the palette, semantic roles, Tailwind aliases, and public page background. The root document applies `.dark` so overlays rendered through portals share the theme.
- [src/components/ui](./src/components/ui/) contains the shared components. Check their variants before adding custom styles. Update this guide and the live reference when changing shared conventions.

## Color and elevation

Use semantic utilities in components. Reserve primitive values for token definitions and palette documentation.

| Role                             | Utility                                      | Primitive  |
| -------------------------------- | -------------------------------------------- | ---------- |
| Modal backdrop                   | `bg-overlay/65`                              | Black 1000 |
| Page                             | `bg-background`                              | Black 950  |
| Card, sidebar                    | `bg-card`, `bg-sidebar`                      | Black 900  |
| Menu, popover, dialog            | `bg-popover`                                 | Black 850  |
| Input, secondary action          | `bg-input`, `bg-secondary`                   | Black 800  |
| Hover, highlighted row           | `bg-muted`, `bg-accent`                      | Black 750  |
| Dividers, card edges             | `border-border`                              | Black 700  |
| Control edges, elevated outlines | `border-border-strong`, `ring-border-strong` | Black 600  |
| Captions, metadata               | `text-muted-foreground`                      | Black 400  |
| Body copy                        | `text-body`, `text-card-foreground`          | Black 200  |
| Headings, emphasis               | `text-foreground`                            | Black 50   |

- **Purple** (`#A78BFA`): `bg-primary text-primary-foreground` for the main action, `text-primary` for links and selection, `ring-ring` for keyboard focus.
- **Mint** (`#6EE7B7`): `text-mint` for small labels, icons, and positive feedback.
- **Amber** (`#FBBF24`) and **rose** (`#FB7185`): `text-warning` and `text-destructive`. Pair status colors with meaningful text or icons.
- Use `--chart-1` through `--chart-5` for chart series. Include labels and readable values.

## Typography and layout

- Use Onest (`font-sans`) for text and Geist Mono (`font-mono`) for numbers, dates, amounts, and code.
- Public page titles use `text-5xl font-semibold tracking-tighter sm:text-7xl`. The homepage centers its larger, balanced name. Keep section headings left-aligned with `text-3xl font-medium tracking-tight` or `text-2xl` for reference sections.
- Use `text-base leading-relaxed` for prose, `text-sm` for compact content, and `text-xs` for metadata. Reserve uppercase tracking for short labels.
- Work on a 4px spacing scale. Use `gap-2` for related controls, `gap-4` between cards, and `p-4 sm:p-6` inside panels. Give major public sections more room with `py-10 sm:py-14` or `py-16`.
- The root layout renders [Background](./src/components/background.tsx) once. It uses `bg-ambient` at full opacity on public routes and 40% elsewhere. Keep decorative layers behind the content and out of individual pages.
- Authenticated pages use `AppContainer` and `PageHeader`. Use a fixed-width icon sidebar with tooltips on desktop. Below `md`, use `MobileBar` with 48px targets and safe-area spacing.
- Use `mx-auto max-w-6xl px-6 sm:px-10` for wide pages and narrower widths for forms or reading.
- Stack content on small screens. Use Tailwind for responsive layout and `useMediaQuery` for conditional rendering. Keep wide code and table scrolling inside their containers.

## Grouped cards

Use `CardGroup` from [card.tsx](./src/components/ui/card.tsx) for connected sections such as filters, a list, and totals. Place `Card variant="flat"` elements directly inside the group. Each section keeps its 6px corners. The group supplies the outer border and 1px seams. Use subtle straight dividers between rows within a section.

For side-by-side panels, nest one `CardGroup` per column. Make the flat `CardHeader` and body card siblings so the rounded seams continue horizontally. Inset list empty states with `p-4 sm:p-8`.

Keep Home consistent with other inactive navigation icons. Use neutral selected surfaces for finance categories and retain each category’s color on its marker.

## Corner radius

| Utility        | Radius | Use                                       |
| -------------- | ------ | ----------------------------------------- |
| `rounded-none` | 0px    | Tables, edge-to-edge panels, dividers     |
| `rounded-xs`   | 2px    | Badges, checkboxes, small indicators      |
| `rounded-sm`   | 4px    | Buttons, inputs, select triggers, toggles |
| `rounded-md`   | 6px    | Cards, menus, dialogs, alerts, toasts     |
| `rounded-full` | Circle | Radio buttons and status dots             |

Cap corners at 6px, including popovers, tooltips, and code blocks. Reserve `rounded-full` for circles. Round only the outer corners of connected controls. Keep nested corners smaller than the enclosing surface.

## Components and interaction

- Use the styled React Aria wrappers in `src/components/ui/`. Compose classes with `cn()` and define reusable variants with `cva`.
- Use `Button` for actions, `TanstackLinkButton` for internal navigation, and `LinkButton` for external links. Use `secondary` for supporting actions, `outline` for bordered controls, `ghost` for quiet actions, and `destructive` for risky actions. Give icon-only controls accessible names.
- Compose `Card` with `CardHeader`, `CardTitle`, `CardContent`, and optional `CardFooter`. Use `variant="flat"` for compact panels. Give interactive cards equivalent hover and focus feedback.
- Compose forms with `FieldGroup`, `Field`, `FieldLabel`, the control, and `FieldError`. Associate labels and errors with their controls. Preserve visible focus, validation, loading, and disabled states.
- Use `Badge` and `Alert` variants for success, warning, and destructive feedback. Keep the meaning clear without color.

## Motion

Keep the page still on load and scroll. [pressFeedback](./src/lib/motion.ts) uses Motion with React Aria press events. Buttons and link buttons scale to 98% over 90ms and return over 180ms with ease-out. Selects, date pickers, and toggles stay at their original size.

Reserve directional arrow movement for the homepage’s View resume button. Hover or keyboard focus moves its arrow 1px up and right over 180ms with ease-out. Respect `prefers-reduced-motion` for both effects.

## Public portfolio

Visitors should quickly see who Kevin is, what he builds and how to reach him. Pair the primary resume action with a quieter contact action. Keep social links accessible by name. On phones, allow the name to wrap naturally and preserve room for both actions and the header links.

Use generous space and thin rules between left-aligned sections. Keep projects easy to scan with a title, short description and clear link affordance.

## Authenticated applications

Prioritize repeated tasks and comparable values. Leave space for the mobile navigation so it never obscures the final row or submit action.

### Finance dashboard

- Keep the active period and filters near the totals they affect. Label chart series and provide readable values.
- Align comparable amounts and use [formatCurrency](./src/lib/currency.ts) for peso values and signs. Distinguish income, spending and scheduled entries with words or signs alongside color.
- Keep transaction identity and amount visible on narrow screens. Let secondary details wrap or move into the detail view. Confine horizontal scrolling to wide tables.

## Accessibility

Keep field labels visible, explain invalid input beside the field and preserve edits after a failed save. Return focus to the trigger after closing a dialog. Ensure keyboard users can reach all actions and read chart values.

## Verification

For finance, use synthetic examples covering long amounts, zero, empty filters and failed requests. Keep private data out of screenshots and reports.

Check desktop and narrow mobile layouts, keyboard navigation, focus visibility, reduced motion, and relevant error and disabled states. Run `pnpm run lint` and the affected Playwright tests. Include representative consumers when changing shared controls.
