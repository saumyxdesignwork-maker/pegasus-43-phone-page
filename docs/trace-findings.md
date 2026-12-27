# Slow 4G trace findings

On the live page under Slow 4G phone settings, the size grid moved 0px from first paint to fully loaded, and CLS was 0. Recorded on 27 Dec 2026 against https://pegasus-43-phone-page.vercel.app.

## Speed budget

The page passes all three limits in [`speed-budget.json`](../speed-budget.json). These are the pass/fail lines for the page on Slow 4G.

| Budget key | Limit | Result | How it's checked |
| --- | --- | --- | --- |
| `performance_score_min` | 90 or higher | **100** in 3 of 3 Lighthouse runs (375 × 812 at 3x, simulated Slow 4G, 4x CPU) | Lighthouse CI (`lighthouserc.mjs` reads the limit) on every push |
| `size_grid_shift_px_max` | 0px or less | **0px** | `tests/phone-check.mjs` and `tests/perf/trace.mjs` |
| `size_button_min_px` | 46px or more | **52px**, the smallest side of all 26 size buttons | `tests/phone-check.mjs` and `tests/perf/trace.mjs` |

The keys and minimum values follow the Web Platform Slow 4G mobile check profile, which requires exactly these three keys. `size_button_min_px` is set to 46, stricter than the profile's 44, to match the page's 46px tap rule. CLS < 0.05 and LCP < 2500ms are still enforced separately by Lighthouse CI. In the same Lighthouse runs, CLS was 0 and LCP was about 0.9s.

## Settings

| Setting | Value |
| --- | --- |
| Viewport | 375 × 812 CSS px |
| Pixel density | 3x (screenshots are 1125 × 2436) |
| Mobile and touch | On (the page reported 1 touch point and a coarse pointer) |
| Network | Slow 4G: 150ms added to each request, 1638.4 Kbps down, 750 Kbps up |
| CPU | 4x slowdown |
| Cache | Off |
| User agent | Android Chrome (Pixel 8) |
| Recording | Traced a reload with filmstrip screenshots, no scrolling or tapping, stopped after the photo had loaded and the network was quiet |

The traces were recorded with Playwright driving Chrome through the Chrome DevTools Protocol, which is the same tracing Chrome DevTools MCP uses. The network delay is added per request in the browser. The "Web Platform Slow 4G Mobile Check Profile" asks for 562.5ms per request and 1474.56 Kbps down for this kind of trace; these runs used 150ms and 1638.4 Kbps, as requested.

## Results

| Measure | Result |
| --- | --- |
| LCP | 480ms: the photo inside `[data-testid="main-photo"]` (375 × 281px) |
| CLS | 0. The trace has no layout-shift events, and the page recorded none. |
| `[data-testid="size-grid"]` movement | **0px**. Its top was at 481px on every frame, from 466ms (before first paint at 480ms) to fully loaded. |
| Price | "$140" is in the first HTML and was on screen in the first frame. It uses the system font, and the page requested no web fonts. |
| Test IDs on the page | `main-photo` 1, `price` 1, `size-grid` 1, `size-button` 22, `size-button-sold-out` 4 |
| Biggest cause of slow loading | The render-blocking stylesheet (4.1 KB) shares the connection with about 145 KB of JavaScript requested at the same moment. It arrives at about 470ms and holds first paint until then. The largest scripts finish at about 1.1s. |

## Main photo box: normal and photo blocked

The photo sits in a server-rendered box with `aspect-ratio: 375 / 281` and a grey placeholder. Both runs used the settings above and checked the box and grid on every frame from first paint.

| | Normal | Photo blocked |
| --- | --- | --- |
| First paint | 1012ms (first visit after a deploy) | 556ms |
| Frames checked | 165 | 173 |
| `main-photo` box, every frame | 375 × 281px, top at 132px | 375 × 281px, top at 132px |
| `size-grid` top, every frame | 481px | 481px |
| Grid movement | **0px** | **0px** |
| Layout shifts | 0 | 0 |
| End state | Photo loaded: contain, eager, high priority | "Photo unavailable" fallback shown inside the box |

## Files

All in [`docs/perf/`](perf/):

- [`pegasus-43-slow4g-trace.json`](perf/pegasus-43-slow4g-trace.json): the trace. To view it, open Chrome DevTools, go to Performance and use "Load profile".
- [`pegasus-43-loaded.png`](perf/pegasus-43-loaded.png): the loaded page at 375 × 812, 3x
- [`trace-measurements.json`](perf/trace-measurements.json): on-page measurements from the trace run
- [`budget-comparison.json`](perf/budget-comparison.json): the trace run compared with `speed-budget.json`
- [`photo-box-normal.png`](perf/photo-box-normal.png), [`photo-box-photo-blocked.png`](perf/photo-box-photo-blocked.png) and [`photo-box-measurements.json`](perf/photo-box-measurements.json): the two photo-box runs

## Re-running

```bash
# Trace and on-page measurements
PW_CHANNEL=chrome node tests/perf/trace.mjs https://pegasus-43-phone-page.vercel.app perf-traces '[data-testid="size-grid"]' '[data-testid="main-photo"] img'

# Lighthouse with the budget's performance floor (starts the app itself)
npm run build && npm run lighthouse

# Photo box, normal and photo blocked
PW_CHANNEL=chrome node tests/perf/photo-box.mjs https://pegasus-43-phone-page.vercel.app perf-traces
```

Leave out `PW_CHANNEL=chrome` to use Playwright's Chromium instead (`npx playwright install chromium` once). The trace script ends with a pass/fail comparison against `speed-budget.json` and saves it as `budget-comparison.json`. `perf-traces/` is ignored by git, so copy any results worth keeping into `docs/perf/`.
