# Kevin's website

Read the [design system](./design-system.md) for component behavior, sizing and color roles. Compare the relevant screen with `/design-system`. The [theme](./src/styles.css) and [shared components](./src/components/ui/) define the implementation.

## Shared identity

Use cool black surfaces, thin borders and a clear purple primary action. Reserve mint for small accents and positive feedback. Use Onest for prose and Geist Mono for dates, amounts and other numbers. Keep the ambient background in the root layout. Keep pages still on load and scroll; use shared press feedback for actions.

Apply semantic Tailwind utilities to components. Check existing shadcn-style variants and styled React Aria wrappers before composing new controls. Preserve keyboard focus, labels and dismissal behavior. Use `TanstackLinkButton` for internal navigation and `LinkButton` for external destinations.

## Public portfolio

Visitors should quickly see who Kevin is, what he builds and how to reach him. Keep the centered name and short introduction prominent. Pair the primary resume action with a quieter contact action. Keep social links accessible by name.

Use generous space and thin rules between left-aligned sections. Keep projects easy to scan with a title, short description and clear link affordance. On phones, allow the name to wrap naturally and preserve room for both actions and the header links.

## Authenticated tools and finance

Use `AppContainer` and `PageHeader` for orientation. Keep navigation in the desktop sidebar and leave room for the safe-area-aware `MobileBar` below `md`. Give repeated tasks and comparable values priority over decorative content.

- Keep the active period and filters near the totals they affect. Label chart series and provide readable values using the shared chart roles.
- Align comparable amounts and use [formatCurrency](./src/lib/currency.ts) for peso values and signs. Distinguish income, spending and scheduled entries with words or signs alongside color.
- Keep transaction identity and amount visible on narrow screens. Let secondary details wrap or move into the detail view. Confine horizontal scrolling to wide tables.
- Keep field labels visible, explain invalid input beside the field and preserve edits after a failed save. Return focus to the trigger after closing a dialog.

## Verify

Check the affected flow at phone and desktop widths and with keyboard navigation. For finance, use synthetic examples covering long amounts, zero, empty filters and failed requests. Keep private data out of screenshots and reports.
