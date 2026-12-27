# Live Lighthouse and phone check: 8 December stock

The live page passes every limit in `speed-budget.json` with the 8 December 2026 stock. The median mobile performance score was 100, the size grid moved 0px, and the smallest size-button side was 52px. Tested on 27 Dec 2026 against https://pegasus-43-phone-page.vercel.app.

## What was tested

| Item | Value |
| --- | --- |
| Live URL | https://pegasus-43-phone-page.vercel.app |
| Commit served | `2a658bc` (merge of PR #1, "Update stock to the 8 December 2026 snapshot"), the latest commit on `main` at test time |
| Vercel deployment | `dpl_GwfiR5kMuC8fX88CdvjfcEbp2wyo`, production, READY. The Vercel status on commit `2a658bc` points to this deployment, and `pegasus-43-phone-page.vercel.app` is one of its aliases. |
| Lighthouse | 13.9.0, 3 runs, using `collect.settings` from `lighthouserc.mjs`: mobile, 375 × 812 at 3x, simulated Slow 4G (150ms RTT, 1638.4 Kbps), 4x CPU slowdown |

## Lighthouse results (live page)

| Run | Performance | Accessibility | CLS | LCP |
| --- | --- | --- | --- | --- |
| 1 | 100 | 100 | 0 | 1.15s |
| 2 | 100 | 100 | 0 | 0.91s |
| 3 | 100 | 100 | 0 | 0.93s |
| **Median** | **100** | **100** | **0** | **0.93s** |

All three runs finished with no runtime errors and no warnings.

## Against the limits

| Limit | Required | Result | Source |
| --- | --- | --- | --- |
| `performance_score_min` | 90 or higher | 100 (median of 3) | Lighthouse |
| `size_grid_shift_px_max` | 0px | 0px | Phone check on the live URL (3G load) |
| `size_button_min_px` | 46px or more | 52px (26 buttons) | Phone check on the live URL |
| CLS | Under 0.05 | 0 | Lighthouse (all 3 runs); 0.0000 in the phone check |
| LCP | Under 2.5s | 0.93s median, 1.15s worst | Lighthouse |
| Accessibility | 95 or higher | 100 | Lighthouse |

The phone check on the live URL passed 29/29.

## Sold-out sizes (live page)

- 17 `size-button` and 9 `size-button-sold-out`, with all 26 in `display_order`. The sold-out set comes from `stock_status` and matches the expected nine: M 4.5, 6, 9, 10, 11.5, 14, 15, 15.5 and 16.
- Tapping M 9 shows "M 9 / W 10.5 is unavailable". M 8.5 stays selected, the button looks the same while pressed, and no button or the grid moved.
- Screen reader name: `radio "M 9 W 10.5 , unavailable" [disabled]`.
- M 9 (sold out) has a #F5F5F5 fill, #6B6B6B text and a diagonal line. The available M 9.5 beside it has a white fill and #111 text.

## Files

In [`docs/perf/live-2026-12-27/`](perf/live-2026-12-27/):

- `live-run-1.report.html` … `live-run-3.report.html` (open in a browser) and the matching `.report.json` files
- `lighthouse-summary.json`: scores per run
- `phone-check-live.txt`: phone check output on the live URL
- `sold-out-check-live.txt`: sold-out check output on the live URL
- `live-first-screen-375.png`: first screen at 375px (the phone check's 375 × 667 view)
- `live-sold-out-m9-tap.png`: the size grid after tapping M 9 (375 × 812 at 3x)

## Re-running

```bash
# Lighthouse with the lighthouserc.mjs settings against the live URL:
# put collect.settings from lighthouserc.mjs in a Lighthouse config, then
npx lighthouse https://pegasus-43-phone-page.vercel.app --config-path=<config> --output=json --output=html

PW_CHANNEL=chrome npm run test:phone -- https://pegasus-43-phone-page.vercel.app
PW_CHANNEL=chrome node tests/perf/sold-out.mjs https://pegasus-43-phone-page.vercel.app sold-out.png
```
