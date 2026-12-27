# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev`: dev server at http://localhost:3000
- `npm run build`, then `npm start`: production build and server. Run `build` before `tsc`, because the `LayoutProps` types are generated during the build.
- `npm run lint`: ESLint
- `npm run test:phone [-- <url>]`: Playwright phone checks against a running server (default http://localhost:3000). Set `PW_CHANNEL=chrome` to use the installed Chrome. There is no single-test filter: the script runs every check in order.
- `npm run lighthouse`: Lighthouse CI using `lighthouserc.mjs` (375 × 812 at 3x, simulated Slow 4G, 4x CPU). Locally, add `--upload.target=filesystem --upload.outputDir=<dir>` to keep reports off public storage.

CI (`.github/workflows/checks.yml`) runs lint, build, Lighthouse CI and the phone check on every PR and every push to `main`.

`tests/phone-check.mjs` hardcodes expected values: the nine sold-out SKUs (8 December stock) and the grid's page position `16,481,343x532`. If you change the stock JSON or any block height above the grid, update those expectations too. Two more test details: Playwright refuses to tap a label whose radio is disabled, so sold-out taps use `{ force: true }`. A size under the fixed Add to Bag bar must be scrolled to the center before tapping, or the tap lands on the bar.

`speed-budget.json` holds the pass/fail limits: `performance_score_min`, `size_grid_shift_px_max` and `size_button_min_px`. `lighthouserc.mjs`, `tests/phone-check.mjs` and `tests/perf/trace.mjs` read it. Keep exactly these three keys: the Web Platform Slow 4G mobile check profile fails the file on missing or extra keys, or on values looser than 90 / 0 / 44. `lighthouserc.mjs` uses that profile's settings: 375 × 812 at 3x, simulated Slow 4G, 4x CPU.

`tests/perf/trace.mjs` and `tests/perf/photo-box.mjs` record the Slow 4G trace and the main-photo box runs (usage is in each file's header). Their saved output and findings are in `docs/perf/` and `docs/trace-findings.md`.

## Deployment

The Vercel project `pegasus-43-phone-page` is connected to the GitHub repo `saumyxdesignwork-maker/pegasus-43-phone-page`. A push to `main` deploys to https://pegasus-43-phone-page.vercel.app, which is public. Per-deployment and PR preview URLs sit behind Vercel Authentication, so they redirect to a login page.

`next.config.ts` enables `cacheComponents`. It also pins `turbopack.root`, because a stray `package-lock.json` in the home folder otherwise confuses root detection.

## Architecture

The page is a single static route (`app/page.tsx`) built from `Pegasus 43 size and stock list.json`. The filename has spaces, so quote it in shell commands. `lib/stock.ts` imports the file at build time, sorts it by `display_order` and pulls out the product-level fields, which repeat on every row. Stock changes need a rebuild.

The core rule is that nothing above the reviews may move while loading or on interaction (CLS < 0.05, size grid moves 0px on 3G). Keep these when editing:

- Every block above the reviews has a fixed height: header 56px, name/price 76px, main-photo box (`aspect-ratio: 375/281`, so 281px tall at 375px wide), low-stock line 20px, size heading 28px + message line 20px, grid 532px, tech copy 184px. Messages go into the reserved lines. Never insert new elements above the grid.
- `PurchasePanel` is a client component, but it is server-rendered. The grid is a native radio group with uncontrolled inputs, so it works before hydration. A `useEffect` picks up any selection made before JavaScript loaded. Don't make the radios controlled, or an early tap is lost.
- Sold-out state comes only from `stock_status === "sold_out"`, which renders a `disabled` radio. A tap is caught by the label's `onClick`, which shows the message and keeps the current selection.
- The selected border is a 1px border plus a 1px inset shadow, so a button's box never changes size.
- The Add to Bag bar is `position: fixed`. `main` has 80px bottom padding, and size labels have `scroll-mb-[88px]` so focused sizes clear the bar. Don't use `scroll-padding` on `html`: it broke the fixed bar under mobile emulation.
- `Reviews` fetches `public/reviews.json` when it comes within 400px of the viewport. It is the last block and the only one allowed to grow.
- The `[data-testid="main-photo"]` box is a server-rendered div with its aspect ratio and grey placeholder in CSS. `MainPhotoImage` (client) fills it with `next/image` `fill` + `object-contain`, preloaded at high priority (Next sends this as an HTTP `Link` header). If the photo fails, it swaps in a "Photo unavailable" fallback inside the same box. The `useEffect` covers failures that happen before hydration.
- Fonts are the system stack, so there's no web font to swap in and cause a shift.

## Requirements source

`docs/prompt-notes.md` holds the original planning and build prompts and the answers to the plan's open questions. The "PHONE RULES" in the build prompt are the acceptance criteria. Check changes against them, and treat them as the authority if they conflict with anything here.

The page is labeled as a prototype (header badge, placeholder copy, sample reviews, illustrated shoe). Keep it from passing as a real Nike store page.
