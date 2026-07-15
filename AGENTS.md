# AGENTS.md

## Runtime

Bun is required — the plugin uses `bun:sqlite` (zero-dependency SQLite). Node.js will not work.
This project is an OpenCode plugin and currently targets a single-user local system.

## Commands

- `bun install` — install deps
- `bun run dashboard` — start dashboard server on localhost:3333 (`--watch` auto-restarts on file changes)
- Port `3333` is also used by OpenCode itself; for local testing/dev, prefer a different port (for example: `PORT=3334 bun run dashboard`).
- For agent-driven testing, run dashboard commands in the background to avoid blocking the shell (for example: `PORT=3334 bun run dashboard &`).
- `bun test tests/unit` — run unit tests
- `bun test tests/e2e` or `bun run test:e2e` — run Playwright end-to-end tests

No linter or CI is configured.

## Architecture

Main files in `src/`:

- **`plugin.ts`** — OpenCode event plugin entrypoint; wires dependencies and hook handlers.
- **`context/session-context.ts`** — shared per-session context (agent/model/project tracking).
- **`handlers/`** — focused hook handlers (`chat-params`, `tool-execute`, `event`) and hook/event types.
- **`config.ts`** — configuration loader; reads `~/.config/opencode/usage-stats.json[c]` with env-var fallback.
- **`dashboard.ts`** — standalone HTTP server serving a browser dashboard with auto-refresh.

The dashboard can auto-start with the plugin when `dashboardEnabled` is `true` (the default). Port and enablement are controlled via config file or environment variables (see README).

Data lives at `~/.config/opencode/usage-stats.db` (not in repo). Four tables: `sessions`, `messages`, `tool_calls`, `daily_usage`.

## Coding Standards

- Keep plugin logic SOLID and small: single-purpose modules, explicit boundaries, and no unnecessary abstractions.
- Prefer interfaces/types at OpenCode boundaries (hook inputs, event envelopes, context contracts) instead of `any`.
- Keep `plugin.ts` as composition root only; business logic belongs in `handlers/` and shared state in `context/`.
- Use dependency injection for external I/O boundaries (for example repository creation) to keep logic testable.
- Preserve telemetry-fault tolerance: hook handlers must not throw on persistence errors.
- Follow existing style: TypeScript, async handlers, explicit null handling, minimal comments.

### Code Style

- Language and files:
  - Use TypeScript (`.ts`) for source and tests.
  - Keep files ASCII unless an existing file already uses Unicode for a justified reason.
- Naming:
  - Use `camelCase` for variables/functions, `PascalCase` for classes/types/interfaces, and `UPPER_SNAKE_CASE` for module constants.
  - Prefer descriptive names over abbreviations (`sessionId` instead of `sid`).
- Functions and classes:
  - Keep functions small and single-purpose.
  - Prefer early returns over deep nesting.
  - Keep constructors limited to dependency wiring and statement preparation.
- Null and data handling:
  - Use explicit `null` handling at boundaries (`?? null`) instead of implicit falsy behavior.
  - Keep repository method inputs/outputs typed; avoid `any` in production code.
- Imports and module boundaries:
  - Import types with `import type` where possible.
  - Depend on repository contracts (`repos.ts` and per-repo interfaces), not SQLite implementation classes, outside `src/db/sqlite-repository.ts`.
- SQL and persistence:
  - Use prepared statements for writes and repeated queries.
  - Keep SQL localized inside SQLite repository classes.
  - Keep migrations additive and backward-compatible; never mutate historical migration steps.
- Comments and docs:
  - Keep comments minimal and only for non-obvious intent.
  - For architectural changes in `src/db/`, update `src/db/README.md`.
- Tests:
  - Test names should describe behavior (`"swallows repository write errors"`).
  - Handler tests should use doubles/stubs; repository behavior should be tested with real temp SQLite DB files.

## Test Requirements

- Every new behavior requires unit tests; all branches in new handler/context logic must be covered.
- For plugin/hook work, add focused unit tests for:
  - `SessionContext` read/write and fallback behavior
  - each handler (`chat.params`, `tool.execute.after`, `event`) including no-op and error-swallowing paths
  - event type guards in `src/handlers/types.ts`
- Keep tests deterministic and local (prefer doubles/stubs for repository interactions in handler tests).
- Run `bun test tests/unit` after changes and before handing off.
- When relevant UI/server behavior changes, also run Playwright tests.

## Installation

There are three supported registration methods. The `opencode.json` `plugin` array is the source of truth in all cases.

### 1. npm package (default for end users)

```json
{ "plugin": ["@sleipi/opencode-usage-stats"] }
```

### 2. Local source via `file://` URL (recommended for fork development)

Points the plugin loader at a local checkout so source edits take effect on the next opencode restart:

```json
{ "plugin": ["file:///abs/path/to/opencode-usage-stats-plugin/src/plugin.ts"] }
```

The plugin entry (`src/plugin.ts`) must `export default { id, server }`. The `id` field is **required** by opencode's runtime plugin validation (since opencode 1.17.x); a module exporting only `server` fails to load with `must export id`.

### 3. Auto-discovered plugins (caveat)

opencode scans `~/.config/opencode/plugins/*.ts` and `.opencode/plugins/*.ts` and injects them into the plugin array. **Do not symlink `dashboard.ts` there** — it is a CLI shim, not a Plugin module (no `default` export), and loading it as a plugin aborts the whole plugin chain. Only `plugin.ts` is a valid plugin entry.

## Git Workflow

- Never commit directly to `main`. Always create a feature branch for changes.
- If the current branch is `main`, create the feature branch from `main` and open the PR targeting `main`.
- If the current branch is not `main`, create the feature branch from that branch and open the PR targeting that originating branch.

## Roadmap

`ROADMAP.md` tracks planned and completed work. Rules:

- All entries must be written in English.
- New items go to the bottom of **Planned**.
- When an item is done, move it to the top of **Completed** (newest first) and change `[ ]` to `[x]`.
