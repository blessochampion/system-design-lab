# System Design Lab engineering guide

## Project context

System Design Lab is a local-first educational platform that teaches system design from first principles. The learning path progresses from computer fundamentals to distributed systems. Explain the mechanism in beginner-friendly terms and give experienced readers a way to inspect the model, its assumptions and its limits. Prefer small, state-driven experiments that help learners understand, predict, experiment, explain and apply.

The curriculum exposes 20 chapters and 155 topics. Lessons 00.01 and 00.02 are ready. The capacity playground is a legacy preview with a one-second batch model. `src/engine/contracts.ts` describes the model and snapshot interfaces for the headless runtime. Public contribution and redistribution terms await owner approval. Follow [CONTRIBUTING.md](CONTRIBUTING.md) and use original explanations and assets with appropriate attribution.

## Repository map

| Path | Responsibility |
| --- | --- |
| `index.html`, `src/main.jsx`, `src/style.css` | Vite entry, React shell, curriculum navigation, preferences and presentation |
| `src/content/curriculum.mjs` | Canonical chapter and lesson registry, lookup and search |
| `CURRICULUM.md` | Human-readable curriculum outline |
| `src/content/preferences.mjs` | Local preference encoding and best-effort storage |
| `src/components/`, `src/lessons/` | Shared presentation and learner-facing experiment views |
| `src/simulation.mjs` | Pure model for the existing capacity preview |
| `src/engine/` | Framework-independent simulation runtime, model contracts and bank account test fixture |
| `vite.config.js`, `.github/workflows/deploy.yml` | Static build base and GitHub Pages deployment |

## Architecture and engineering standards

- Keep simulation time, ordering, random draws and state transitions in the engine or model. React owns playback controls and rendering. Browser timers may pace playback. The same scenario, seed and ordered learner inputs must produce the same simulation results at every playback speed.
- Keep lesson rules in model code. Treat inputs and prior state as immutable and keep browser APIs, wall-clock time, global randomness, network calls and storage outside model transitions. Document time units, ordering, invariants and failure behaviour at API boundaries.
- Derive visuals and metrics from model state. When diagramming a system, label its boundary, external inputs and outputs, and internal components. Distinguish queued work from committed transitions in both visual and textual feedback. Report invariants from committed state. Explain model assumptions, omitted factors and what each animation represents. Keep lesson-specific policy outside the shared scheduler.
- Preserve canonical lesson IDs, existing callers and saved preference compatibility. IDs are explicit. Keep existing IDs attached to their topics when inserting or reordering entries. Keep the outline consistent with the canonical registry. Mark a lesson ready only when its content and experiment satisfy the contribution standards. Register its renderer in `src/lessons/lesson-renderers.mjs` and provide objectives and references in the curriculum metadata.
- Follow the existing ESM conventions. Keep changes focused, readable and incremental. Prefer built-in APIs, direct data structures and existing components. Introduce dependencies or shared abstractions only when there is a demonstrated need. Keep TypeScript adoption incremental and verify how any new runtime files enter the Node test and Vite build paths.
- Use semantic controls, clear labels, visible focus, keyboard operation and textual equivalents for visual state. Respect reduced motion. Check narrow layouts and light, dark and system themes for affected views.

## Simulation engine

Follow the [simulation engine architecture](docs/architecture/simulation-engine.md). Keep virtual time as safe-integer ticks and preserve timestamp and insertion order with the sorted array. Use the versioned random stream from the transition context. Validate and commit each transition atomically. Keep engine boundaries isolated from mutable model values, and capture external inputs at their insertion step for replay. Measure representative scenarios before replacing the scheduler.

## Development workflow

1. Inspect the working tree and existing tests. Use a topic branch for implementation and preserve unrelated changes. Keep generated output, dependencies, secrets and personal configuration out of commits.
2. Use Node 24 to match CI. Run `npm ci` for a clean install from the tracked lockfile. Run `npm run dev` for local development or `./setup.sh` for prerequisite checks, dependency setup, tests and a local dev server.
3. Run `npm test` and `npm run build` before requesting review. Use `npm run preview` to smoke-test production UI changes at the configured `/system-design-lab/` base. Record the checks performed and any gaps.
4. Submit focused changes for review. Pull-request CI installs, tests and builds on Node 24. The Pages workflow runs on pushes to `main` and manual dispatch. It installs with `npm ci`, runs tests, builds `dist/` and deploys that artifact. Keep asset URLs compatible with the project subpath when changing the build.

## Testing requirements

- Use Node's built-in `node:test` and `node:assert/strict` for model, engine and content tests. Add focused tests for new behaviour and regressions. Exercise normal flows, boundaries, invalid inputs and relevant invariants.
- Use deterministic fixtures and explicit seeds for engine tests. Cover virtual time, equal-time ordering, events scheduled by a transition, replay equivalence, fixed random vectors, rollback of state and randomness, data isolation and bounded stepping. Drive time through the engine API in tests.
- For lesson and UI changes, smoke-test relevant navigation, persisted preferences, keyboard operation, playback controls and reduced motion. Verify that lessons provide learning objectives, sources, stated assumptions, a reproducible experiment, a failure scenario and a knowledge check.
- Keep tests and production builds passing independently. The current build does not run a TypeScript type check. Add an explicit verification path if a future change relies on TypeScript contracts.
