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
