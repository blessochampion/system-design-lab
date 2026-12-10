# System Design Lab

An open-source-oriented, local-first learning workspace for understanding how systems work, fail and evolve. Public redistribution terms and licensing await owner approval.

## Start locally

Use Node 20.19+ or 22.12+ (supported LTS recommended) and npm. From the project folder run `./setup.sh`. This checks prerequisites, installs missing project dependencies, runs tests and starts Vite. No global installations are performed. Alternatively, run `npm ci`, `npm test`, `npm run dev`. Open the URL Vite prints. Stop with Ctrl+C.

The application version comes from `package.json`.

## Current milestone

- Canonical curriculum: 20 chapters and 155 topics, with stable IDs and search.
- Light, dark and system themes; selected lesson and theme saved locally.
- Responsive shell, sequential lesson navigation, keyboard focus and reduced-motion CSS.
- Lesson 00.01, “What is a system?”, includes an interactive bank account experiment and knowledge checks. Lesson 00.02, “Abstraction and decomposition”, explores one payment run at three levels of detail. The other 153 lessons are planned.
- Legacy capacity and banking playback previews are available through the sidebar.
- Shared experiment frame and a headless deterministic simulation runtime with a bank account reference fixture.

## Layout

`src/content/` holds the curriculum and preferences; `src/components/` contains reusable UI; `src/lessons/` holds lessons and experiment views; `src/engine/` holds the headless runtime and model contracts. The existing pure capacity model and its tests remain in `src/simulation.mjs` and `src/simulation.test.mjs`.

See the [simulation engine architecture](docs/architecture/simulation-engine.md) for the API and a runnable replay example.

## Checks

`npm test` uses Node's built-in test runner. `npm run build` builds the frontend after installing dependencies. The model contracts can be checked with `tsc --noEmit --strict src/engine/contracts.ts` if TypeScript is already installed. Frontend remains JSX for this milestone; migration to TypeScript is incremental.

Use the tracked `package-lock.json` with `npm ci` for reproducible installs. The pull-request workflow runs the install, tests and production build on Node 24.

## Deployment

The GitHub Pages workflow builds and deploys `dist/` on pushes to `main` and manual dispatch. The Vite base is `/system-design-lab/`. Run `npm run preview` after building to inspect the production site locally at that path.
