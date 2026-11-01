# Polaris Aegis

A React and TypeScript public website with a working local practice-operations demonstration. Aegis uses an off-white product showcase and a light, readable workspace. All demonstration records are synthetic.

## Run and verify

Requires Node.js 22.12 or newer; Node.js 24 is recommended.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview
```

Open http://127.0.0.1:4196/products/aegis/ for the public website and http://127.0.0.1:4196/aegis/ for the workspace. Set `PORT` to change the preview port. `npm run dev` runs Vite for interactive development; the production preview is the route-verification target.

## Source and output

- `src/site.tsx`: the seven public routes and interactive product evidence.
- `src/content.ts`: structured navigation, product descriptions, FAQs and proposed plans.
- `src/workspace.tsx`: Contracts, Revenue, Enrollment, Risk, history and backup interfaces.
- `src/domain/`: the preserved monetary calculations, review rules, strict backup validation and persistence adapter.
- `src/styles.css`: self-hosted typography, monochrome tokens, responsive surfaces and motion.
- `scripts/prerender.mjs`: pre-renders the same React components used for hydration.
- `tests/*.test.mjs`: workflow guards, calculations, migration, import/export validation and persistence failure checks.

The production build writes seven public pages under `dist/` and the workspace under `dist/workspace/`. The master repository publishes `dist/` to `/products/aegis/` and copies `dist/workspace/index.html` to `/aegis/index.html`. Assets are rooted at `/products/aegis/`. The product builds independently; its server agreement middleware is supplied by the master deployment. This local preview issues no acceptance cookie and does not enforce the deployment's agreement gate.

## Demonstration data

Existing `polaris.aegis.v2` browser data and backups are validated before loading. Earlier `polaris.revenue-lab.v1` records migrate without deleting their original key. Unreadable current data is protected against silent replacement, and stale writes from another tab are rejected. Explicit restore and reset require confirmation. If storage is unavailable, the workspace remains usable for the session and displays a warning; exports remain available.

Money is represented in integer cents. Payment differences are separate from confirmed cash. Outcome resolution requires evidence and human confirmation; corrections preserve the original outcome record. Enrollment submission and approval are separate states. Vendor checklists are records of review, not compliance certification.

No real patient or customer data, registration, checkout, shared accounts, remote persistence, payer submissions or production integrations are implemented. Published prices are proposed, and planned capabilities are labeled. Native print, JSON backups and case CSV export are functional.

## Design references

Read `AGENTS.md` and `design.md` before changes. The master repository's verified reference collection informs product hierarchy and composition; this product does not include paid gallery components. Self-hosted Manrope is distributed with its OFL license in `public/fonts/`.

## Verification boundary

TypeScript, production rendering and domain/storage tests are required before release. Browser checks at 390, 768 and 1440 pixels, keyboard interactions and the integrated server entrance are separate release checks. Passing unit tests alone is not visual approval.

## Standalone Vercel hosting
`vercel.json` packages the website, workspace, existing legal pages and signed agreement entrance into `.deploy`. Root redirects to `/products/aegis/`; existing paths remain compatible. Configure a server-only POLARIS_ENTRY_SECRET. `hosting/` is a versioned snapshot of master entrance/legal support; refresh it from the master when policies or shared entrance source change. The standalone origin has separate browser demo storage from Initiative; export/import backups to transfer synthetic work.
