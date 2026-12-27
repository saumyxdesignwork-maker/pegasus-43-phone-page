// Checks the sold-out sizes on a page: counts, order, screen reader name,
// no press effect, the "[size] is unavailable" message, selection kept and
// nothing moving. Usage: node tests/perf/sold-out.mjs <url> <screenshot.png>
import fs from "node:fs";
import { chromium } from "playwright";
const url = process.argv[2], shot = process.argv[3];
(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: "networkidle" });
  const counts = await p.evaluate(() => ({
    sizeButton: document.querySelectorAll('[data-testid="size-button"]').length,
    soldOut: document.querySelectorAll('[data-testid="size-button-sold-out"]').length,
    soldOutLabels: [...document.querySelectorAll('[data-testid="size-button-sold-out"] input')].map((i) => i.value),
    order: [...document.querySelectorAll('[data-testid="size-grid"] input')].map((i) => i.value).join(","),
  }));
  console.log("counts:", JSON.stringify({ sizeButton: counts.sizeButton, soldOut: counts.soldOut }));
  const s = JSON.parse(fs.readFileSync(new URL("../../Pegasus 43 size and stock list.json", import.meta.url), "utf8")).sort((a, b) => a.display_order - b.display_order);
  console.log("grid order = display_order, all 26 in place:", counts.order === s.map((x) => x.sku).join(","));
  console.log("sold-out from JSON stock_status:", JSON.stringify(counts.soldOutLabels) === JSON.stringify(s.filter((x) => x.stock_status === "sold_out").map((x) => x.sku)));

  // Screen reader: accessible name + disabled state.
  const sr = await p.getByRole("radio", { name: /M 9\b.*unavailable/ }).evaluate((el) => ({ disabled: el.disabled }));
  const snap = await p.locator('label[for="size-HV7521-001-090"]').ariaSnapshot();
  console.log("screen reader (M 9):", snap.replace(/\n/g, " "), "| disabled:", sr.disabled);

  // Pick M 8.5, then tap sold-out M 9.
  const geom = () => p.evaluate(() => [...document.querySelectorAll('[data-testid="size-grid"] label')].map((l) => { const r = l.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].join(","); }).join("|") + " grid@" + (document.querySelector('[data-testid="size-grid"]').getBoundingClientRect().top + scrollY));
  await p.locator('label[for="size-HV7521-001-085"]').tap();
  const before = await geom();
  const m9 = p.locator('label[for="size-HV7521-001-090"]');
  const style = () => m9.locator("span").first().evaluate((el) => { const c = getComputedStyle(el); return [c.backgroundColor, c.color, c.borderColor, c.boxShadow, c.transform].join(" "); });
  const idle = await style();
  // Press and hold (no release) to check for a press effect.
  const bb = await m9.boundingBox();
  await p.mouse.move(bb.x + 20, bb.y + 20); await p.mouse.down();
  const pressed = await style();
  await p.mouse.up();
  await p.waitForTimeout(150);
  const msg = await p.locator('p[role="status"]').innerText();
  const after = await geom();
  console.log("no press effect:", idle === pressed, "|", idle);
  console.log("message:", JSON.stringify(msg));
  console.log("M 8.5 still selected:", await p.locator("#size-HV7521-001-085").isChecked(), "| M 9 selected:", await p.locator("#size-HV7521-001-090").isChecked());
  console.log("nothing moved (all 26 buttons + grid):", before === after);
  // Contrast vs the available neighbour (M 8.5 is left of M 9; M 9.5 below-left).
  const look = (sku) => p.locator(`label[for="size-${sku}"] span`).first().evaluate((el) => { const c = getComputedStyle(el); return { bg: c.backgroundColor, text: c.color, border: c.borderColor, line: c.backgroundImage !== "none" }; });
  console.log("M 9 (sold out):", JSON.stringify(await look("HV7521-001-090")));
  console.log("M 9.5 (available):", JSON.stringify(await look("HV7521-001-095")));
  await p.locator('[data-testid="size-grid"]').scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollTo(0, document.querySelector('[data-testid="size-heading"], #size-heading').getBoundingClientRect().top + scrollY - 8));
  await p.screenshot({ path: shot });
  await b.close();
})();
