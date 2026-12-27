# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev`: dev server at http://localhost:3000
- `npm run build`, then `npm start`: production build and server. Run `build` before `tsc`, because the `LayoutProps` types are generated during the build.
- `npm run lint`: ESLint
- `npm run test:phone [-- <url>]`: Playwright phone checks against a running server (default http://localhost:3000). Set `PW_CHANNEL=chrome` to use the installed Chrome. There is no single-test filter: the script runs every check in order.
- `npm run lighthouse`: Lighthouse CI using `lighthouserc.json` (375 × 667 mobile). Locally, add `--upload.target=filesystem --upload.outputDir=<dir>` to keep reports off public storage.

CI (`.github/workflows/checks.yml`) runs lint, build, Lighthouse CI and the phone check on every PR and every push to `main`.

## Architecture

The page is a single static route (`app/page.tsx`) built from `Pegasus 43 size and stock list.json`. The filename has spaces, so quote it in shell commands. `lib/stock.ts` imports the file at build time, sorts it by `display_order` and pulls out the product-level fields, which repeat on every row. Stock changes need a rebuild.

The core rule is that nothing above the reviews may move while loading or on interaction (CLS < 0.05, size grid moves 0px on 3G). Keep these when editing:

- Every block above the reviews has a fixed height: header 56px, name/price 76px, image 375 × 281px, low-stock line 20px, size heading 28px + message line 20px, grid 532px, tech copy 184px. Messages go into the reserved lines. Never insert new elements above the grid.
- `PurchasePanel` is a client component, but it is server-rendered. The grid is a native radio group with uncontrolled inputs, so it works before hydration. A `useEffect` picks up any selection made before JavaScript loaded. Don't make the radios controlled, or an early tap is lost.
- Sold-out state comes only from `stock_status === "sold_out"`, which renders a `disabled` radio. A tap is caught by the label's `onClick`, which shows the message and keeps the current selection.
- The selected border is a 1px border plus a 1px inset shadow, so a button's box never changes size.
- The Add to Bag bar is `position: fixed`. `main` has 80px bottom padding, and size labels have `scroll-mb-[88px]` so focused sizes clear the bar. Don't use `scroll-padding` on `html`: it broke the fixed bar under mobile emulation.
- `Reviews` fetches `public/reviews.json` when it comes within 400px of the viewport. It is the last block and the only one allowed to grow.
- Fonts are the system stack, so there's no web font to swap in and cause a shift.

The page is labeled as a prototype (header badge, placeholder copy, sample reviews, illustrated shoe). Keep it from passing as a real Nike store page.
