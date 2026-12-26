# AGENTS.md — Kevin's Personal Website

Read the relevant code and follow existing patterns before making changes. Keep this file focused on conventions and constraints that are not obvious from the code.

## Development and verification

- Always create changes in a worktree. Create it with the OpenCode `worktree_create` tool or `wt switch --create` so worktrunk's post-start hook copies ignored files such as `.env`; never use `git worktree add`, which skips the hook.
- When generating a commit or commit message, always follow the `commit-message` skill.
- Use pnpm. Common commands: `pnpm run dev`, `pnpm run checks`, `pnpm run test`, and `pnpm run build`; see `package.json` for the rest.
- Report the port Vite prints. If port 3000 is busy, startup fails; use an explicit port such as `pnpm run dev --port 3001` for additional servers.
- `pnpm run lint` is the project's type check as well as its linter. It requires generated Cloudflare types and Prisma client; use `pnpm run cf:generate` and `pnpm run db:generate` when missing. `checks` generates Cloudflare types but not the Prisma client.
- For local database work, run `pnpm run db:local:up` and then `pnpm run db:deploy`. After schema changes, generate the Prisma client and apply migrations as appropriate.
- Do not edit generated files such as `src/routeTree.gen.ts` or `src/generated/prisma/`.
- Use `cf`, not Wrangler, for Cloudflare operations. `cloudflare.config.ts` must remain loadable by Node.

## Pull requests

- Pull requests are opt-in: open one only when the user explicitly asks. Otherwise leave changes uncommitted in the worktree.
- Use the branch's worktree, follow the `commit-message` skill after the required checks pass, push only that branch, and open a manual-review PR against `main` without auto-merge.
- After the PR exists, load the `pr-review-loop` skill and register its automation from the original primary session. The loop validates Pullfrog feedback, fixes safe issues up to three rounds, never merges, and notifies when ready, blocked, timed out, or out of rounds.

## Code conventions

- Use descriptive, domain-specific variable names that make intent clear at the call site. Follow the [React Spectrum API design guidelines](https://github.com/adobe/react-spectrum/blob/main/specs/api/Guidelines.md) for naming and component APIs.
- Group related statements into logical blocks separated by blank lines. In components and hooks, visually separate distinct concerns such as form context, server calls and mutations, watched values, local state and refs, and effects; keep dependent statements together.
- Extract complex conditions into descriptively named variables when that clarifies their intent; keep simple conditions inline.
- Never add unnecessary comments. Explain why, not what; keep comments short and concise, sacrificing grammar for brevity.
- Prefer `date-fns` over native `Date` APIs for date manipulation and formatting.
- Do not add `"use client"` directives; this is a TanStack Start application, not Next.js.

## Backend

- Follow the layering and dependency rules in `src/app/README.md`; use the `create-backend-module` skill when adding or extending backend modules.
- Keep `createServerFn` in `*.functions.ts`, business logic in plain `*.service.server.ts` functions, and Prisma access in repositories. Use `.server.` for persistence, sessions, and server-only bindings.
- Protect endpoints with `authMiddleware` where appropriate. Never log request payloads or sensitive data, and do not log individual rate-limit rejections.
- Start coordinated database transactions at workflow boundaries with `withTransaction` and pass the transaction client to repository writes.
- The deployed Worker uses `HYPERDRIVE`; `DATABASE_URL` is for local development and Prisma CLI commands.

## Routes and UI

- Put route-group assets in `-common/`; never edit the generated route tree.
- Prefer component composition to deeply nested prop drilling.
- For route-specific components, read route loader data with the route API rather than passing it through props. Keep props for reusable components that need to work independently of a specific route.
- Keep a component's prop type close to its component definition.
- Define component props as a separate named type rather than inline in the parameter.
- Co-locate components with where they are used; move them to a shared location only when used by multiple components.
- Read [design-system.md](./design-system.md) before UI work. Follow its styling and interaction guidelines and reuse the existing tokens and components.
- Always apply component styles directly to the element's `className` using Tailwind utilities. Reserve global CSS for site-wide styles and theme tokens.
- Use `useMediaQuery` from `src/lib/use-media-query.ts` when a breakpoint determines what React renders. Use responsive Tailwind classes for layout and visibility, including before hydration.
- Use `font-mono` for numbers and `font-sans` for other text.
- Use styled wrappers from `src/components/ui/` for interactive React Aria components when styling is needed; use React Aria primitives directly when unstyled.
- Use `TanstackLinkButton` for internal navigation and `LinkButton` for external links. Use `cn()` for class composition and `cva` for multi-variant components.

## Cloudflare previews and security

- Preview bindings are not inherited from production: declare needed bindings in the `ctx.isPreview` branch of `cloudflare.config.ts`. Keep domains and scheduled triggers out of that branch.
- Declare `E2E_PASSWORD` only for previews. Its presence enables E2E endpoints and bypasses rate limits, so never add it to production. Public previews have those protections disabled; protected endpoints still require authentication.
- Local dev uses the preview config so E2E routes are available. Locally deployed previews persist until explicitly deleted.
- `workers.dev` previews receive `X-Robots-Tag: noindex`; use Cloudflare Access for previews on custom domains.

## Testing

- Use Vitest for unit tests and Playwright for E2E. For local E2E, start `pnpm run dev`, then run `pnpm run test:e2e` in another terminal. If you use `pnpm run dev --port 3001`, override `.env` with `BASE_URL=http://localhost:3001 pnpm run test:e2e` to target that server.
- Playwright projects have dependencies, including shared authentication setup; preserve that chain when adding projects.
- `pnpm run test:e2e:route-changed` selects projects by changed paths, not Playwright's `--only-changed`. Add mappings in `e2e/route-changed.ts` for new route or domain prefixes; shared or unmapped changes fall back to the full suite.

## OpenCode agent workflow

- The shared OpenCode agents and the `commit-message` and `pr-review-loop` skills are installed globally on the machine; their definitions live outside this repository. Project-specific checks and protected areas live here for those agents to follow.
- Bug fixes use `fixer`; features, refactors, and risky changes use `orchestrator` with `implementer`, `fallback-implementer`, and `reviewer` or `advanced-reviewer`.
- This repository has no local subagent definitions. Use the shared read-only `reviewer` for ordinary review and `advanced-reviewer` for complex changes or protected areas, or run the same review directly with read-only tools when the active primary agent cannot delegate.
- Review passes must cover code quality and project conventions, design-system and accessibility rules, security and Cloudflare preview safeguards, and E2E coverage with the current Playwright conventions and checks in Testing.
- Verification for the integration owner:
    - Code changes → `pnpm run checks`; run `pnpm run build` when the build is affected.
    - Browser flows → `pnpm run test:e2e`, or `pnpm run test:e2e:route-changed` when selecting by changed paths.
    - Documentation or skill-only changes → `pnpm run format:check` and verify affected links.
- Protected areas for risk flags and `advanced-reviewer`: authentication and authorization, private user data, database transactions and concurrency, and Cloudflare preview and security bindings.
