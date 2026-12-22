# Instructions for coding agents

## Start here

This project keeps its implementation rules in [`CLAUDE.md`](CLAUDE.md). Read it before changing
anything. It defines the invariants and the focused test that pins each one.

For a task, read these first:

- [`CONTEXT.md`](CONTEXT.md): the required domain vocabulary; use it in code, tests, comments, UI
  copy and documentation.
- [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md): verification steps, change locations and
  review expectations.
- [`docs/architecture.md`](docs/architecture.md): the workspace and request-flow map.
- [`docs/design-system.md`](docs/design-system.md): required for client/UI work.
- [`docs/adr/`](docs/adr/): read the decisions for the area you are changing. Add or update an ADR
  for a hard-to-reverse decision.

Before editing, state an implementation hypothesis and identify the nearest real seam and test.
Prefer the existing owner abstraction: shared schemas/types, route, store/service, or page/component.
Make a small test-first or narrowly scoped edit, then run the narrowest check that can falsify it.
Do not broaden a change between a first edit and its focused validation.

## Project boundaries

- `shared/src/` is the source of truth for Set, request, response, view-model and scoring shapes.
- `server/src/routes/` owns HTTP behavior; persistence belongs behind `server/src/db/stores/`.
- `server/src/services/` owns scoring, generation, reasoning and durable-job behavior.
- `client/src/pages/` and `client/src/components/` own run surfaces; shared primitives belong under
  `client/src/ui/` and color/size tokens belong in `client/src/index.css`.
- Database changes require a new final entry in `MIGRATIONS` and the matching
  `server/src/db/schema.sql` shape.
- A setting requires `server/src/lib/config.ts`, `.env.example` and
  `server/test/helpers/hermeticEnv.ts` coverage.
- Published Sets are immutable except the single Explanation correction documented in `CLAUDE.md`.
  New domain terms belong in `CONTEXT.md`.

## Provider routing

- DeepSeek owns text reasoning, text Judges and scene vision; Qwen owns Ears, the Speaking audio
  Judge, TTS and scene image generation. Claude/Codex CLIs are optional reasoning fallbacks when a
  DeepSeek route is not configured or fails; there is no direct Anthropic HTTP client.
- Before changing provider routing, credentials, Compose injection or Judge labels, read
  [ADR 0019](docs/adr/0019-deepseek-and-qwen-provider-split.md) and the scoring/provider invariants
  in `CLAUDE.md`. Preserve historical Gemini/OpenAI reports and database labels; new Judge Reports
  use DeepSeek/Qwen labels.

## Change discipline

- Use existing patterns and the smallest owning module; do not add abstractions for one use.
- Preserve invariants in `CLAUDE.md`. Changing a rule means changing its test and, when recorded,
  its ADR.
- Tests must cross a real seam: a composed route, a real SQLite store, or the real page/component.
  Do not add hand-written store fakes.
- UI changes use existing design-system primitives and tokens. Check desktop and phone layouts; use
  the real browser for microphone, speaker, drag-and-drop or timing behavior.
- Keep provider names out of score-bearing state unless `CLAUDE.md` explicitly permits it.
- Never read or print `.env` or commit secrets. The agent may run paid scripts only when the user
  explicitly requests the exact script or operation.
- Do not run destructive git operations or commit unless explicitly requested.

## Verification

Done means all four repository checks pass:

```sh
npm test && npm run typecheck && npm run build -w client && npm run lint -w client
```

Use narrower checks during implementation:

- One server test: `npx vitest run test/<file>.test.ts` from `server/`.
- One client test: `npx vitest run test/<file>.test.ts` from `client/`.
- A whitespace check for config/docs edits: `git diff --check`.

Both suites are hermetic and need no API key. Server tests must not reach paid APIs or write to
`data/`; see `.github/CONTRIBUTING.md` for the full local and browser limitations.

## Docker and reverse-proxy changes

- Keep the server bound to loopback and the published Compose port loopback-only.
- Preserve the named data volume and do not expose `/app/data` through the build context or image.
- `APP_PUBLIC_ORIGIN` is an exact HTTPS origin allow-list, not authentication. Reverse-proxy access
  control must protect the whole site and `/api/*`.
- Docker, Compose and ACR changes need matching updates to `Dockerfile`, `compose.yaml`,
  `.env.example`, `.dockerignore`, deployment docs and relevant tests.
- Run the full verification loop after code changes. Docker/Compose cannot be fully validated unless
  Docker or Podman is available on the machine.
