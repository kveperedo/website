# AGENTS.md — Kevin's Personal Website

## Commands

- **pnpm** (lockfile is `pnpm-lock.yaml`)
- `pnpm run dev` — `CLOUDFLARE_PREVIEW_BUILD=true cf dev`; port 3000 and `--host` live in `vite.config.ts` because `cf dev` forwards no extra arguments to Vite. That env var is what makes local dev take the `ctx.isPreview` config branch — without it `E2E_PASSWORD` is undeclared, `isE2EAvailable()` is false, and `/api/e2e` answers 404.
- `pnpm run db:local:up` — starts the local Postgres container and waits for health; run `pnpm run db:deploy` afterwards to apply migrations. `db:local:down` stops it.
- `pnpm run lint` — type-aware oxlint run: syntax + type-aware rules + TypeScript diagnostics. The only type check; there is no `tsc` step. Needs `.cloudflare/types` (`cf:generate`) and a generated Prisma client (`db:generate`); `pnpm run checks` generates the Worker types first, and pre-commit generates either tree only when it is missing
- `pnpm run db:generate` → `pnpm run db:deploy` — required before build if schema changed
- `pnpm run test` — Vitest unit tests
- `pnpm run build` — `cf build`, writes Build Output to `.cloudflare/output/v0/`
- `pnpm run deploy` — `cf deploy`, which builds first (production → `kevinperedo.com`)
- **Preview deploy**: `pnpm run preview:deploy` (= `cf previews deploy`) — creates or updates a Worker Preview named after the current git branch; override by passing the name (`pnpm run preview:deploy pr-123`)
- **Preview delete**: `pnpm run preview:delete pr-123-website` — `cf` has no `previews delete`, so this is `cf workers delete <worker-name>`, which prompts; pass `--force` to skip the prompt (CI does)
- `pnpm run preview:vite` — Vite's own preview server, unrelated to Worker Previews
- `pnpm run cf:generate` — regenerates `.cloudflare/types/index.d.ts` from `cloudflare.config.ts`

## Previews

- CI uses a single Preview name, `pr-<number>`. The `cleanup-preview` job in `pipeline.yml` is commented out because `cf` has no `previews delete`, so CI does **not** remove Previews on PR close — remove them via the Cloudflare dashboard until `cf previews delete` lands, then re-enable the job. Pushing to `main` deploys production only, and `deploy.outputs.url` is therefore empty on `push`.
- Preview settings live in the `ctx.isPreview` branch of `cloudflare.config.ts` — these are Worker Previews, not environments, so nothing is inherited. Every binding read from `env` must be redeclared there, and `cf migrate` copies the whole Worker block into both branches; `defineWebsiteWorker()` in that file is the shared part.
- The preview branch deliberately omits `domains` and `triggers`, so a Preview never claims `kevinperedo.com` and never receives `scheduled()` invocations. `cf migrate` puts them in both branches — that is a bug to keep from re-introducing.
- Secrets (`SESSION_SECRET`, `ADMIN_PASSWORD_HASH`) are declared with `bindings.secret()` in both branches; the values live on the account, not in the config file. Set one with `pnpm exec cf workers secrets update <KEY> --worker website --text <VALUE>`, or upload several at once with `cf deploy --secrets-file <PATH>`. Locally they come from `.env`/`.dev.vars`.
- `E2E_PASSWORD` is declared only in the `ctx.isPreview` branch. A declared secret must be set on the Worker or the deploy is refused, and E2E never runs against production, so declaring it there only broke `pnpm run deploy`. Bindings that exist in just one branch are typed as optional on `env`, which is why `src/lib/env.ts` strips optionality (`-?`) before filtering.
- A PR preview is public for as long as the PR is open, and it has `E2E_PASSWORD` on it, so `isE2EAvailable()` is true. `createRateLimitMiddleware()` skips entirely when `env.E2E_PASSWORD` is set — including `loginFn`'s 10-request limit — so rate limits do not run on Previews; production has no `E2E_PASSWORD`, so rate limits apply and the E2E routes 404. Protected endpoints use `authMiddleware`.
- A local `pnpm run preview:deploy` is not deleted for you, and the Preview carries its own secret values — run `pnpm run preview:delete` when you are done with the branch.
- `X-Robots-Tag: noindex` is applied by Cloudflare to `workers.dev` Preview URLs only — a Preview served on a custom domain needs Cloudflare Access instead.
- `cf previews deploy` prints its JSON result after the delegated Vite build log, so do not pipe it into `jq` expecting clean JSON. CI reconstructs the Preview URL as `<preview-name>-website.kevinperedo.workers.dev`.

## Architecture

- **TanStack Start** SSR app, file-based routing in `src/routes/`
- Route groups: `(public)/` (homepage, login, config/mac setup) and `(authed)/_auth` (protected)
- Server functions: `*.functions.ts` (only place `createServerFn` lives) call `*.service.server.ts` (business rules) which call `*.repository.server.ts` (Prisma). Use `authMiddleware` for protected endpoints. `serverFunctionLoggingMiddleware` is registered globally: log failures, successful mutations, and reads slower than 500 ms; never log request payloads or sensitive data. Do not log individual rate-limit rejections.
- Import alias: `@/*` → `src/*`
- Auth: session cookie sealed by **iron-session** (15-day TTL), env vars `SESSION_SECRET` (min 32 chars) + `ADMIN_PASSWORD_HASH`. Cookies are read/written through `getCookie`/`setCookie` in `src/app/auth/auth.session.server.ts`
- DB: PostgreSQL via **Prisma v7** + `@prisma/adapter-pg` through a Cloudflare Hyperdrive binding; TCP connections support Prisma transactions. Start transactions at coordinated workflow boundaries with `withTransaction` in `src/app/infra/database/client.server.ts` and pass the transaction client to repository write helpers. `DATABASE_URL` in `prisma.config.ts` is for Prisma CLI only
- Prisma client outputs to `src/generated/prisma` (gitignored)
- Validation: `zod` schema input validation on server functions (see `src/app/auth/auth.schema.ts`)
- **React Compiler** enabled via `@rolldown/plugin-babel`
- Prefer `date-fns` over native `Date` APIs for date manipulation and formatting

## Comments

- Comments answer **why**, never _what_. Don't restate the code.
- Short and clipped — fragments over sentences, grammar sacrificed for brevity.
- Skip the obvious. Keep comments for intent, constraints, and non-obvious workarounds.

## Naming

- Variables and functions must be descriptive enough that their purpose is obvious at the call site — no guessing. `goTo` is vague; `setActiveTransaction` says what it changes.
- Prefer names tied to the domain concept over generic helpers (`data`, `item`, `handler`, `flag`).

## Backend Modules

- `src/app/<domain>/` is organized by business domain; the full conventions live in `src/app/README.md`
- Layer suffixes: `*.functions.ts` (transport), `*.schema.ts` / `*.types.ts` (DTOs), `*.service.server.ts` (business rules), `*.repository.server.ts` (Prisma), `*.middleware.ts` (guards)
- `.server.` on a filename blocks client bundling; keep it on anything touching persistence, sessions, or server bindings
- `createServerFn` stays in `*.functions.ts`; services are plain async functions because cron, Vitest, and E2E call them directly
- Only repositories and `infra/` call `getDb`; auth uses `auth.session.server.ts` and e2e uses its service as documented exceptions
- Cross-domain imports go through `*.service.server.ts` or `*.schema.ts`; no barrels. Exception: `transactions.service -> scheduled.service -> transactions.repository` is one-way, because routing the repository through the service would cycle
- Use `.handler(serviceFn)` when no validator or argument mapping is needed

## Routing Conventions

- `-common/` directory at each route group level contains all non-route assets: `components/`, `sections/`, `icons/`, and `constants.ts` — `-` prefix prevents TanStack Router from treating them as routes
- `_auth.tsx` — layout-only route; children redirect to `/login` when unauthenticated
- `__root.tsx` — HTML shell, global providers; never edit `routeTree.gen.ts` (auto-generated)

## UI & Styling

- **Tailwind CSS 4** — theme tokens in `src/styles.css`; dark base with neon accents
- Numbers (finance amounts, day badges, chart ticks, progress values, application dates) use `font-mono`; other text uses the base `font-sans` alias
- `cn()` from `@/lib/utils` (clsx + tailwind-merge); `cva` from `class-variance-authority` for multi-variant components
- **react-aria-components** for interactive primitives: Button, Input, Separator, Accordion, Popover, Calendar. Import the styled wrapper from `src/components/ui/` when styling is needed; import the primitive directly from `react-aria-components` when an unstyled element is needed (e.g. `Button`)
- Lucide React for icons; shadcn/ui components in `src/components/ui/`
- `components.json` configures the shadcn registry
- `@tailwindcss/typography` plugin and `tw-animate-css` imported in styles

## Key Files

| File                                      | Purpose                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `src/app/infra/database/client.server.ts` | Prisma client factory + `withTransaction`                                |
| `src/app/auth/`                           | Session logic, server functions, and auth middleware                     |
| `src/app/finance/`                        | Transactions, analytics, scheduled entries, preferences                  |
| `src/app/infra/`                          | Database, cache, logging, and rate limiting                              |
| `src/app/e2e/`                            | E2E fixture seeding and server functions                                 |
| `src/app/README.md`                       | Backend module naming, layering, and dependency rules                    |
| `src/app/resume/`                         | Resume content schema, defaults, editor read/write, AI merge             |
| `prisma/schema.prisma`                    | Data model: applications, finance prefs, transactions, schedules, resume |
| `src/styles.css`                          | Tailwind v4 theme, fonts, keyframes, CSS variables                       |
| `src/components/ui/button.tsx`            | `Button`, `LinkButton` (RAC), `TanstackLinkButton` (typed internal nav)  |
| `src/components/ui/`                      | shadcn components (button, badge, input, field, etc.)                    |
| `src/lib/env.ts`                          | `requireEnv()` helper for env vars                                       |
| `cloudflare.config.ts`                    | Cloudflare Workers config (KV, routes, bindings)                         |
| `.cloudflare/types/`                      | Auto-generated Worker types (run `pnpm run cf:generate`)                 |
| `components.json`                         | shadcn registry config                                                   |

## Gotchas

- Build artifacts (`.output`, `.tanstack`, `.cloudflare`) are all gitignored
- `cf` (the Cloudflare CLI) replaced Wrangler for build, deploy, and previews. Wrangler is no longer installed and `wrangler.jsonc` is gone — secrets go through `cf workers secrets update <KEY> --worker website --text <VALUE>` and live logs through `cf o11y telemetry live-tail`
- `cloudflare.config.ts` must stay loadable by Node (Node >= 22.18, `"type": "module"` already set). It is imported by every `cf` command, including plain API commands
- Oxlint runs type-aware: `options.typeAware` + `options.typeCheck` in `.oxlintrc.json`, so every run needs `.cloudflare/types` and a generated Prisma client. The semantic backend is `tsrs` (`tsrs-lint`), not `oxlint-tsgolint`; oxlint auto-detects it at 1.92+, and `OXLINT_TSGOLINT_PATH=node_modules/.bin/tsrs-lint` is the manual override. Lint only type-checks files oxlint sends, which is every hand-written `.ts`/`.tsx` — generated code and `src/routeTree.gen.ts` are the only gaps
- Oxlint ignores `src/routeTree.gen.ts` and `src/generated/**`; oxfmt ignores `src/routeTree.gen.ts` plus `.agents/*`, `.claude/skills/*`, `CLAUDE.md`, and `.cloudflare/*`
- Skills in `.agents/skills/`; remotely-sourced skills mirrored in `skills-lock.json`
- The deployed Worker must use the `HYPERDRIVE` binding; `DATABASE_URL` is reserved for local development and Prisma CLI commands
- `.env.example` documents required env vars; use `tsx` to run TypeScript scripts locally
- `"use client"` directive needed in any file that uses browser APIs (e.g., `input.tsx`, `calendar.tsx`, `finance-container.tsx`)
- Navigation: use `TanstackLinkButton` from `@/components/ui/button` for internal routes (TanStack Router typed `to`/`search`/`params`), `LinkButton` from the same file for external `href` links
- Detailed styling/component patterns live in the `frontend-design` skill at `.agents/skills/frontend-design/SKILL.md`

## Testing

- **Vitest** for unit tests (`pnpm run test`): `environment: "node"`, runs in `checks` CI job
- **Playwright** for E2E tests: CI runs `pnpm run test:e2e:route-changed` against the deployed Worker Preview URL; the `e2e` CI job runs on pull requests only, not on `push`. `pnpm run test:e2e` runs the full suite locally.
- E2E tests live in `e2e/tests/`; Playwright config at `e2e/playwright.config.ts`. Named projects form a dependency chain; `auth.setup` logs in once and saves `e2e/.auth/user.json`, which authenticated projects reuse via `storageState`. Wire dependencies when adding a project.
- Auth helper at `e2e/helpers/auth.ts` navigates to `/login`, fills password from `E2E_PASSWORD` (sourced from `.env` locally or injected as a CI secret), and waits for redirect to `/`. `e2e/auth.setup.ts` uses it to write the saved session.
- Vitest SSR plugins (`devtools`, `cloudflare`, `tanstackStart`) are disabled when `VITEST=true` to avoid transform conflicts
- For local E2E: start `pnpm run dev`, then `pnpm run test:e2e`. `BASE_URL` and `E2E_PASSWORD` are loaded from `.env` (see `.env.example`); the standalone `e2e/.env.test` file no longer exists

### E2E selection

- `pnpm run test:e2e:route-changed` (`e2e/route-changed.ts`) diffs against `E2E_BASE_SHA` in CI, the remote default branch locally, or `--base=<ref>`; staged, unstaged, and untracked files count.
- Path prefixes map to Playwright projects; first match wins. New route/domain prefixes need a map entry for selective runs — unknown projects throw, unmapped ones fall back to the full suite.
- Shared paths (config, `src/components/`, `e2e/`, etc.), an empty CI diff, or no mapped project run the full suite; a local no-change run skips.
- Not Playwright's `--only-changed`: UI specs don't import routes, so it would select nothing.
