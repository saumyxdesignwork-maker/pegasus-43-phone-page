Live: https://pegasus-43-phone-page.vercel.app

# Pegasus 43 phone product page (prototype)

A phone-first (375px) product page for the Pegasus 43, built so the size grid and the Add to Bag button never move while the page loads, even on a slow 3G connection.

> Design prototype. Not a real store, not affiliated with or endorsed by Nike. The shoe image is a simple illustration, and the reviews and product copy are placeholders. Add to Bag doesn't place an order.

## What the page does

- **Everything important comes in the first HTML.** The server renders the name, the price, all 26 sizes in `display_order`, and the Add to Bag button.
- **Every block reserves its space up front.** The main photo box is full width at a 375/281 aspect ratio (375 × 281px on a 375px phone, smaller at 320px) with a grey placeholder and a fallback if the photo fails. The low-stock line is 20px, the size message line 20px, the size grid 532px and the tech copy 184px. Reviews load last, at the bottom, and are the only part that can grow.
- **Size buttons are 109 × 52px**, in 3 columns with 8px gaps. At 320px they shrink in width only (to about 91px), and the page never scrolls sideways.
- **Sold-out sizes come from the JSON** (`stock_status: "sold_out"`). They keep their slot, are drawn grey with a diagonal line, and can't be selected. Tapping one shows "[size] is unavailable" and keeps the current selection.
- **Low-stock sizes** (`stock_status: "low_stock"`) work like any other size. Selecting one shows "Only a few left" in a reserved line below the image.
- **Sizes work before JavaScript loads.** The grid is a native radio group, so a size tapped early is kept once the page becomes interactive.
- **Add to Bag stays fixed** to the bottom of the screen, with 80px of page padding below the content.

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

To open it on your phone, connect the phone to the same Wi-Fi and visit the "Network" address that `npm run dev` prints.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run build` | Production build and type check |
| `npm run test:phone` | Needs the app running first (`npm run build && npm start`). It loads the page on throttled 3G at 375px, checks that the size grid moves 0px and CLS stays under 0.05, then checks the sold-out, low-stock, pre-JavaScript tap and 320px rules. Screenshots go to `test-results/`. |
| `npm run lighthouse` | Lighthouse CI at 375px: fails if CLS ≥ 0.05, LCP > 2.5s, performance < 90 or accessibility < 95 |

`npm run test:phone` uses Playwright's Chromium (`npx playwright install chromium` once), or your installed Chrome with `PW_CHANNEL=chrome npm run test:phone`. To check another address, pass it: `npm run test:phone -- https://your-preview-url`.

GitHub Actions (`.github/workflows/checks.yml`) runs lint, build, Lighthouse CI and the phone check on every pull request and every push to `main`.

## Speed budget

[`speed-budget.json`](speed-budget.json) holds the three pass/fail limits for the page on Slow 4G: a Lighthouse performance score of at least 90, 0px of size grid movement, and size buttons at least 46px on their smaller side. Lighthouse CI and the phone check read their limits from this file, so changing a number changes what fails.

## Live results

Lighthouse on the live page (3 runs, 8 December stock): performance 100 (median), accessibility 100, CLS 0, LCP 0.93s (median). The phone check passes 29/29. See [docs/live-lighthouse.md](docs/live-lighthouse.md).

## Performance trace

The Slow 4G phone trace (375 × 812, 3x density, 4x CPU slowdown) and its findings are in [docs/trace-findings.md](docs/trace-findings.md). The trace files are in `docs/perf/`, and the scripts that produced them are in `tests/perf/`. The prompts used to build the page are in [docs/prompt-notes.md](docs/prompt-notes.md).

## Where things live

- `Pegasus 43 size and stock list.json`: the stock list, the single source for sizes and stock states
- `lib/stock.ts`: reads and sorts the stock list and pulls out the product fields
- `app/page.tsx`: page layout and the fixed-height blocks
- `app/components/PurchasePanel.tsx`: low-stock line, size grid, message line and the Add to Bag bar
- `app/components/Reviews.tsx`: reviews, loaded when the shopper scrolls near them
- `public/reviews.json`: placeholder reviews
