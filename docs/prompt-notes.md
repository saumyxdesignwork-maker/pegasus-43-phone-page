# Prompt notes

The prompts used to plan and build this page with Claude Code. The wording is unchanged; only spacing and line breaks were tidied. The link to the private answers doc is left out of the build prompt, and its answers are in section 2.

## 1. Planning prompt

Used to write the 375px phone page plan.

> So we are building a Phone first (375px) Product Detail page plan for Nike's upcoming Pegasus shoes and we have to write a 375px phone page plan from the Pegasus 43 size and stock list that i've added in the folder so to give you the full context for the page so currently the desktop size when squished to phone size the buttons are getting way to smaller and because of the layout shift which happends during page content is loading it is making the button getting shifted instead of being held to the same space set for those size and CTA buttons and customers are selecting the wrong size which leads to card abondnment or not placing the order and leaving the page itself. So now to solve this problem we have to take certain important decisions which i'll state to you.
>
> 1st - First they should see if the page loads slow specifically
> - Sizes with right accessible to their thumb size which is around 46px tap area
> - Price of the shoes
> - Set a fixed width and height for phones so that images load in that particular area without shifting or breaking the layout and page content and make sure that the size grid stays still
> - After that Tech copy so with a fixed area so that it doesnt conflict or move our sizes components
> - And then the customers reviews as it will be reserved as the last part of the page
> - So four of the 26 sizes are sold out which you can check from the Pegasus json file i've shared
> - So keep the unavailable sizes in their reserved usual page in ascending order and keep it disabled so that if a customer clicks on it nothing happens and the front end shows size unavailable
> - The button stays in its place at the same size, with a light grey fill, grey but still readable text, a diagonal strikethrough and no press effect, and it can't be selected; checked against the stock list, this applies to M 3.5 / W 5, M 10 / W 11.5, M 15.5 / W 17 and M 16 / W 17.5.
> - Also we have to make sure how it performs during a slow internet to test the edge cases
>
> Now also add this into the plan the tech stack that we will be using for it
> - Next.js to build the page
> - Tailwaind to style it
> - Github for saving and sharing the work
> - Vercel to put it online
> - Lighhouse to check speed and jumps
> - Lighthouse CI that checks every change
>
> So create the shared doc for phone page plan

## 2. Answers to the plan's open questions

| Question | Answer |
| --- | --- |
| Image box shape: 375 × 375px square, or 375 × 281px (4:3) so the first two rows of sizes show without scrolling? | Lets use 375x281 so the sizes are visible without scrolling |
| Should low-stock sizes (1–5 pairs) show an "Only a few left" note? | Yes but show it just below the image card as a small inline message without hampering the layout |
| Is stock read once when the page is built, or refreshed on every visit? | Not answered. The build reads stock from the JSON when the page is built. |
| Where do review data and tech copy come from? | Not answered. The build uses labeled placeholder reviews and copy. |

## 3. Build prompt

Used to turn the plan and the stock list into this page.

> Now we'll build a shoe page using the plan we built and i've answered few of the questions for that page here (see section 2) that fits nicely on a phone screen turn the page plan and the Pegasus 43 size and stock list into a working page and then we will create a new public repository inside Github so that we can share it with other people to see the code and run it in their devices
>
> **PHONE RULES (must follow)**
>
> **Width**
> - Design for 375px first: 16px side padding, 343px content width.
> - At 320px, keep 3 columns and let buttons shrink in width only. No sideways scrolling or pinching to zoom.
>
> **Tap size**
> - Size buttons are 109 x 52px, in 3 columns with 8px gaps.
> - No tap target, including Add to Bag, is ever under 46 x 46px
>
> **Sold-out sizes (stock_status = "sold_out")**
> - Currently M 3.5 / W 5, M 10 / W 11.5, M 15.5 / W 17, M 16 / W 17.5. Read this from the JSON; don't hardcode it.
> - Same slot and size as other buttons: #F5F5F5 fill, light grey border, #6B6B6B text, thin diagonal line, no press effect.
> - Can't be selected. A tap keeps any current selection and shows "[size] is unavailable" in the reserved message line.
>
> **Low-stock sizes (stock_status = "low_stock")**
> - Currently M 4, M 9, M 9.5, M 11, M 15. Buttons look and work like any available size.
> - When one is selected, show "Only a few left" in a 20px line directly below the image. Always reserve that line, even when empty.
>
> **Nothing moves**
> - Server-render the name, price, all 26 sizes in display_order, and Add to Bag in the first HTML.
> - Reserve before loading: image 375 x 281px, message line 20px, size grid 532px, and a fixed-height tech copy area.
> - Fix Add to Bag to the bottom of the screen, with 80px of page padding below the content.
> - Selecting a size must not change its dimensions. Draw the 2px border inside the button.
> - Load reviews last, at the bottom. Only reviews may grow.
> - Pass: the size grid moves 0px while loading on 3G, and CLS is under 0.05.
>
> When you're done, give me preview link to the working Pegasus 43 page that I can open in my phone's browser without logging in, plus the GitHub repo on which you will be saving the code and the changes

## 4. Performance trace prompt

Used to record the Slow 4G trace. Results are in [trace-findings.md](trace-findings.md).

> Use Chrome DevTools MCP to record a performance trace of the page we have built.
>
> Before recording, set:
> - Viewport: 375 x 812 CSS px, 3x pixel density, mobile and touch on
> - Network: Slow 4G (150 ms round trip, 1638.4 Kbps)
> - CPU: 4x slowdown
> - Cache: off
>
> Start the trace, reload the page, and record until it has fully loaded, including the main photo. Don't scroll or tap while recording. Don't use a desktop or unthrottled trace.
>
> Then report:
> 1. The settings actually used, so I can confirm they match.
> 2. LCP: the time, and which element it was. I expect [data-testid="main-photo"].
> 3. CLS: the score, and every layout shift with its time, the element that moved and the cause.
> 4. How many px the top of [data-testid="size-grid"] moved from first paint to fully loaded. It must be 0. Measure this on the page as well, not only from the CLS score.
> 5. Whether the price or its font arrived late.
> 6. The biggest cause of slow loading.
>
> Save the trace file and a screenshot of the loaded page, and tell me where they are

## 5. Main photo box prompt

> Take the main product photo hold its space before it loads.
> - Wrap it in a container with data-testid="main-photo" that is full width with aspect-ratio 375 / 281. That is 375 x 281px on a 375px phone, and it scales down at 320px.
> - Put the container and its size in the server-rendered HTML and CSS, not in JavaScript.
> - Give the container a plain light grey background as the placeholder.
> - Use the Next.js Image component with "fill", sizes="100vw" and object-fit: contain, so the photo fits the box without cropping the shoe or changing the box's size.
> - Load it early with high priority. Don't lazy-load it.
> - If the photo fails, show the fallback inside the same box.
>
> Test it twice at 375 x 812px on Slow 4G: once normally, and once with the photo blocked. In both runs the main-photo box must stay the same height from first paint, and [data-testid="size-grid"] must move 0px. Show me both measurements.

## 6. Price and size-button test IDs prompt

> In app/page.tsx, add data-testid="price" to the <p> that shows formatPrice(product.price).
> Keep these as they are, because they stop the price and font from moving the size grid:
> - The price stays server-rendered from lib/stock.ts. Don't fetch it in the browser or show it after a loading state.
> - The name and price section stays h-[76px], its row stays h-7, and the price keeps leading-7 and shrink-0.
> - The system font stack in app/globals.css stays. Don't add a web font.
> - In app/components/PurchasePanel.tsx, add a data-testid to each size's <label>: "size-button-sold-out" when stock_status is "sold_out", otherwise "size-button".
>
> Don't change any styles or heights. Then run the phone check and a Slow 4G trace at 375 x 812px. Confirm all five data-testid values are on the page, with 22 size-button and 4 size-button-sold-out, and that size-grid moved 0px.

## 7. Speed budget prompt

> I couldn't find speed-budget.json anywhere in the repo, so there are no three budget numbers that your trace and fixes get checked against. That matters because without a written budget there's no clear line that says the page passed or failed.
>
> Solution
> Add a speed-budget.json at the root of the repo with the three values you picked, such as a max CLS, a max LCP in ms, and a max size grid movement in px.
>
> Next steps
> I would look at docs/trace-findings.md and ask which three numbers would tell me straight away whether the page is still good on Slow 4G. Then I'd put those three numbers in speed-budget.json, for example CLS 0.05, LCP 2500 and size grid 0px, and add a line to the trace prompt asking Claude Code to compare the results to that file.

Decision: speed-budget.json uses the three keys the Web Platform Slow 4G mobile check profile requires: `performance_score_min` 90, `size_grid_shift_px_max` 0 and `size_button_min_px` 46. CLS 0.05 and LCP 2500ms stay enforced in `lighthouserc.mjs`.

## Reusable trace prompt

The trace prompt from section 4, with the budget comparison line added. Use this one for future traces.

> Use Chrome DevTools MCP to record a performance trace of the page we have built.
>
> Before recording, set:
> - Viewport: 375 x 812 CSS px, 3x pixel density, mobile and touch on
> - Network: Slow 4G (150 ms round trip, 1638.4 Kbps)
> - CPU: 4x slowdown
> - Cache: off
>
> Start the trace, reload the page, and record until it has fully loaded, including the main photo. Don't scroll or tap while recording. Don't use a desktop or unthrottled trace.
>
> Then report:
> 1. The settings actually used, so I can confirm they match.
> 2. LCP: the time, and which element it was. I expect the photo inside [data-testid="main-photo"].
> 3. CLS: the score, and every layout shift with its time, the element that moved and the cause.
> 4. How many px the top of [data-testid="size-grid"] moved from first paint to fully loaded. It must be 0. Measure this on the page as well, not only from the CLS score.
> 5. Whether the price or its font arrived late.
> 6. The biggest cause of slow loading.
> 7. Compare the results to speed-budget.json at the repo root and give PASS or FAIL for each of its three keys: performance_score_min (from a Lighthouse run with the same settings), size_grid_shift_px_max and size_button_min_px (the smaller side of every [data-testid="size-button"] and [data-testid="size-button-sold-out"]).
>
> Save the trace file and a screenshot of the loaded page, and tell me where they are

## 8. 8 December stock and live Lighthouse prompt

Summary of the request. The full prompt asked for these steps:

- Replace the contents of "Pegasus 43 size and stock list.json" with the 8 December 2026 stock snapshot and keep the file name.
- Nine sizes are now sold out: M 4.5 / W 6, M 6 / W 7.5, M 9 / W 10.5, M 10 / W 11.5, M 11.5 / W 13, M 14 / W 15.5, M 15 / W 16.5, M 15.5 / W 17 and M 16 / W 17.5. Use this list to check the result; the page must read sold-out status from stock_status, not from a typed-in list.
- Sold-out sizes keep the same size and place in the grid, never hidden or moved to the end. They have a light grey fill, grey text that's still easy to read, and a thin diagonal line, and look clearly different from the available size next to them.
- They can't be selected and show no press effect. Tapping one shows "M 9 / W 10.5 is unavailable" (with that size's name) in the message line, the size already picked stays picked, nothing moves, and screen readers announce them as unavailable.
- Update the tests to expect these nine sold-out sizes, and use M 8.5 instead of M 9 for the "tap before JavaScript loads" test. Change only what the new stock requires. Confirm 17 size-button and 9 size-button-sold-out.
- Before deploying, run lint, build, npm run lighthouse and npm run test:phone; if anything fails, stop, and don't loosen speed-budget.json, lighthouserc.mjs or any test. Ship through a pull request, wait for its checks, and ask before merging.
- After the merge, confirm the Vercel production deployment serves the latest commit on main, run Lighthouse 3 times on the live page with the lighthouserc.mjs settings, run the phone check on the live link, and report the scores against the budget.
- Put the live vercel.app URL on the README's first line, and commit the Lighthouse reports, a screenshot and notes.
