# System Design Lab · v0.2

An open-source-oriented, local-first learning workspace for understanding how systems work, fail and evolve. The project is not yet published or licensed for public redistribution; license choices are pending owner approval.

## Start locally

Use Node 20.19+ or 22.12+ (supported LTS recommended) and npm. From the project folder run `./setup.sh`. This checks prerequisites, installs missing project dependencies, runs tests and starts Vite. No global installations are performed. Alternatively, run `npm install`, `npm test`, `npm run dev`. Open the URL Vite prints. Stop with Ctrl+C.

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

In the authoring environment npm registry DNS was unavailable; the browser and production build have not been verified. No package-lock was generated. Generate and commit one when installing on a connected machine. The next milestone is the shared simulation runtime and the first complete lesson.
