# System Design Lab · v0.2

An open-source-oriented, local-first learning workspace for understanding how systems work, fail and evolve. The project is not yet published or licensed for public redistribution; license choices are pending owner approval.

## Start locally

Use Node 20.19+ or 22.12+ (supported LTS recommended) and npm. From the project folder run `./setup.sh`. This checks prerequisites, installs missing project dependencies, runs tests and starts Vite. No global installations are performed. Alternatively, run `npm ci`, `npm test`, `npm run dev`. Open the URL Vite prints. Stop with Ctrl+C.

## Current milestone

- Canonical curriculum: 20 chapters and 155 planned topics, with stable IDs and search.
- Light, dark and system themes; selected lesson and theme saved locally.
- Responsive shell, sequential lesson navigation, keyboard focus and reduced-motion CSS.
- Legacy capacity experiment preserved as an optional preview; no canonical lessons marked complete.
- Shared experiment frame and initial TypeScript model contracts (not a runtime).

## Layout

`src/content/` holds the curriculum and preferences; `src/components/` contains reusable UI; `src/lessons/` holds experiment views; `src/engine/` holds proposed simulation interfaces. The existing pure capacity model and its tests remain in `src/simulation.mjs` and `src/simulation.test.mjs`.

## Checks

`npm test` uses Node's built-in test runner. `npm run build` builds the frontend after installing dependencies. The initial contracts can be checked with `tsc --noEmit --strict src/engine/contracts.ts` if TypeScript is already installed. Frontend remains JSX for this milestone; migration to TypeScript is incremental.

Use the tracked `package-lock.json` with `npm ci` for reproducible installs. The pull-request workflow runs the install, tests and production build on Node 24.

## Deployment

The GitHub Pages workflow builds and deploys `dist/` on pushes to `main` and manual dispatch. The Vite base is `/system-design-lab/`. Run `npm run preview` after building to inspect the production site locally at that path.
