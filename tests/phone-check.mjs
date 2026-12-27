// Phone checks for the Pegasus 43 page: the size grid must move 0px while
// loading on 3G, CLS must stay under 0.05, and every tap rule must hold.
//
// Usage: node tests/phone-check.mjs [url] [screenshot dir]
//   url defaults to http://localhost:3000, screenshots go to ./test-results
//   PW_CHANNEL=chrome uses your installed Chrome instead of Playwright's Chromium.
import fs from "node:fs";
import { chromium } from "playwright";
const url = process.argv[2] || "http://localhost:3000";
const out = process.argv[3] || "test-results";
const budget = JSON.parse(fs.readFileSync(new URL("../speed-budget.json", import.meta.url), "utf8"));
console.log(`speed-budget.json: ${JSON.stringify(budget)}`);
fs.mkdirSync(out, { recursive: true });

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

async function newPage(browser, width, throttle) {
  const ctx = await browser.newContext({
    viewport: { width, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__cls = 0;
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) {
          window.__cls += e.value;
          window.__shifts.push({ value: e.value, t: Math.round(e.startTime) });
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
    // Record the grid's page position on every frame from the moment it exists.
    window.__gridPositions = new Set();
    window.__barPositions = new Set();
    const tick = () => {
      const g = document.querySelector('[data-testid="size-grid"]');
      if (g) {
        const r = g.getBoundingClientRect();
        window.__gridPositions.add(
          `${Math.round(r.left)},${Math.round(r.top + scrollY)},${Math.round(r.width)}x${Math.round(r.height)}`,
        );
      }
      const b = document.querySelector('button[type="submit"]');
      if (b) {
        const r = b.getBoundingClientRect();
        window.__barPositions.add(`${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      if (!window.__stopTick) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (throttle) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    // Chrome DevTools "3G": 300ms latency, 1.6 Mbps down, 750 Kbps up.
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 300,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });

  // 1. Loading on 3G at 375px: grid must not move, CLS < 0.05.
  {
    const { ctx, page } = await newPage(browser, 375, true);
    const t0 = Date.now();
    await page.goto(url, { waitUntil: "load" });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/375-first-screen.png` });
    const before = await page.evaluate(() => [...window.__gridPositions]);
    // Scroll to the bottom so the reviews load, then back up.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => document.querySelectorAll("#reviews-heading ~ ul li").length > 0, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/375-bottom.png` });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => {
      window.__stopTick = true;
      return { grid: [...window.__gridPositions], bar: [...window.__barPositions], cls: window.__cls, shifts: window.__shifts };
    });
    check("3G load: grid position recorded", before.length >= 1, `load took ${loadMs}ms`);
    check("3G load: size grid moved 0px (one position for the whole load, incl. reviews)", after.grid.length === 1, after.grid.join(" | "));
    const tops = after.grid.map((g) => Number(g.split(",")[1]));
    const shiftPx = Math.max(...tops) - Math.min(...tops);
    check(`Budget: size grid movement ${shiftPx}px <= size_grid_shift_px_max ${budget.size_grid_shift_px_max}px`, shiftPx <= budget.size_grid_shift_px_max);
    check("3G load: grid is 343 x 532 at x=16", after.grid[0]?.startsWith("16,") && after.grid[0]?.endsWith("343x532"), after.grid[0]);
    check("3G load: Add to Bag never moved", after.bar.length === 1, after.bar.join(" | "));
    check("3G load: CLS under 0.05", after.cls < 0.05, `CLS = ${after.cls.toFixed(4)}, shifts: ${JSON.stringify(after.shifts)}`);
    const pageH = await page.evaluate(() => document.documentElement.scrollHeight);
    console.log(`      page height ${pageH}px`);
    await ctx.close();
  }

  // 2. Interaction rules at 375px.
  {
    const { ctx, page } = await newPage(browser, 375, false);
    await page.goto(url, { waitUntil: "networkidle" });
    const msg = () => page.locator('p[role="status"]').innerText();
    const low = () => page.locator("form > p").first().innerText();
    const label = (sku) => page.locator(`label[for="size-${sku}"]`);
    const box = async (sku) => (await label(sku).locator("span").first().boundingBox());

    // Sold-out sizes come from the JSON.
    const disabled = await page.$$eval('input[name="size"]:disabled', (els) => els.map((e) => e.value));
    check("Sold-out radios disabled (from JSON)", JSON.stringify(disabled) === JSON.stringify(["HV7521-001-045", "HV7521-001-060", "HV7521-001-090", "HV7521-001-100", "HV7521-001-115", "HV7521-001-140", "HV7521-001-150", "HV7521-001-155", "HV7521-001-160"]), disabled.join(", "));

    // Add to Bag with no size.
    await page.locator('button[type="submit"]').tap();
    await page.waitForTimeout(1000); // let the smooth scroll to the grid finish
    check('Add to Bag without size shows "Select a size"', (await msg()) === "Select a size", await msg());

    // Select a low-stock size.
    const b1 = await box("HV7521-001-040");
    await label("HV7521-001-040").tap();
    await page.waitForTimeout(100);
    const b2 = await box("HV7521-001-040");
    check("Low-stock M 4 selectable", await page.locator("#size-HV7521-001-040").isChecked());
    check('"Only a few left" shown below image', (await low()) === "Only a few left", await low());
    check("Selecting does not change button size or position", JSON.stringify(b1) === JSON.stringify(b2), `${JSON.stringify(b1)} vs ${JSON.stringify(b2)}`);
    await page.screenshot({ path: `${out}/375-low-stock-selected.png` });

    // Tap a sold-out size: selection kept, message shown.
    await label("HV7521-001-100").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await label("HV7521-001-100").tap({ force: true });
    await page.waitForTimeout(100);
    check("Sold-out tap keeps current selection", await page.locator("#size-HV7521-001-040").isChecked());
    check('Sold-out tap shows "M 10 / W 11.5 is unavailable"', (await msg()) === "M 10 / W 11.5 is unavailable", await msg());
    const soldBox = await box("HV7521-001-100");
    check("Sold-out button same size as others (109 x 52)", Math.round(soldBox.width) === 109 && Math.round(soldBox.height) === 52, `${soldBox.width} x ${soldBox.height}`);
    const soldStyle = await label("HV7521-001-100").locator("span").first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, color: s.color, img: s.backgroundImage.slice(0, 40) };
    });
    check("Sold-out look: #F5F5F5 fill, #6B6B6B text, diagonal line", soldStyle.bg === "rgb(245, 245, 245)" && soldStyle.color === "rgb(107, 107, 107)" && soldStyle.img.includes("linear-gradient"), JSON.stringify(soldStyle));
    await page.screenshot({ path: `${out}/375-sold-out-tap.png` });

    // Select a regular size: low-stock line clears, still reserved.
    await label("HV7521-001-080").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await label("HV7521-001-080").tap();
    await page.waitForTimeout(100);
    const lowH = await page.locator("form > p").first().evaluate((el) => el.getBoundingClientRect().height);
    check("Low-stock line empty for in-stock size but still 20px", (await low()) === "" && lowH === 20, `height ${lowH}`);

    // Add to bag.
    await page.locator('button[type="submit"]').tap();
    await page.waitForTimeout(900);
    check("Add to Bag with size confirms", (await msg()).includes("added to bag"), await msg());

    // Tap targets.
    const targets = await page.$$eval('label[for^="size-"] > span:not(.sr-only), button[type="submit"]', (els) =>
      els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    const minW = Math.min(...targets.map((t) => t[0])), minH = Math.min(...targets.map((t) => t[1]));
    check("375px: every tap target at least 46 x 46", minW >= 46 && minH >= 46, `smallest ${minW} x ${minH}; Add to Bag ${targets.at(-1).join(" x ")}`);
    const sizeButtons = await page.$$eval('[data-testid="size-button"], [data-testid="size-button-sold-out"]', (els) =>
      els.map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    const minSide = Math.min(...sizeButtons);
    check(
      `Budget: smallest size-button side ${minSide}px >= size_button_min_px ${budget.size_button_min_px}px (${sizeButtons.length} buttons)`,
      sizeButtons.length === 26 && minSide >= budget.size_button_min_px,
    );
    await ctx.close();
  }

  // 3. Pre-hydration tap: select before JS runs, kept after.
  {
    const { ctx, page } = await newPage(browser, 375, false);
    let release;
    const gate = new Promise((r) => (release = r));
    await page.route("**/*.js", async (route) => { await gate; route.continue(); });
    await page.goto(url, { waitUntil: "commit" });
    await page.waitForSelector('label[for="size-HV7521-001-085"]');
    const hydratedEarly = await page.evaluate(() => Object.keys(document.querySelector("form")).some((k) => k.startsWith("__react")));
    console.log("      React running at tap time:", hydratedEarly);
    await page.locator('label[for="size-HV7521-001-085"]').tap();
    const before = await page.locator("#size-HV7521-001-085").isChecked();
    release();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    const after = await page.locator("#size-HV7521-001-085").isChecked();
    const low = await page.locator("form > p").first().innerText();
    check("Size tapped before JavaScript loads is selected and kept", before && after, `before JS: ${before}, after: ${after}`);
    check("…and the low-stock note picks it up after load (M 8.5 is low stock)", low === "Only a few left", low);
    await ctx.close();
  }

  // 4. 320px: 3 columns, width-only shrink, no sideways scroll.
  {
    const { ctx, page } = await newPage(browser, 320, false);
    await page.goto(url, { waitUntil: "networkidle" });
    const m = await page.evaluate(() => {
      const spans = [...document.querySelectorAll('label[for^="size-"] > span:not(.sr-only)')].map((e) => e.getBoundingClientRect());
      const tops = new Set(spans.slice(0, 3).map((r) => Math.round(r.top)));
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        w: Math.round(spans[0].width * 10) / 10,
        h: Math.round(spans[0].height),
        firstRowSame: tops.size === 1,
        btn: Math.round(document.querySelector('button[type="submit"]').getBoundingClientRect().width),
      };
    });
    check("320px: no sideways scrolling", m.scrollW <= m.clientW, `scrollWidth ${m.scrollW}, viewport ${m.clientW}`);
    check("320px: still 3 columns, buttons shrink in width only", m.firstRowSame && m.h === 52 && m.w >= 46, `button ${m.w} x ${m.h}`);
    check("320px: Add to Bag at least 46px", m.btn >= 46, `${m.btn}px wide`);
    const photoH = await page.locator('[data-testid="main-photo"]').evaluate((el) => el.getBoundingClientRect().height);
    check("320px: main-photo box scales down to 320 x 239.8 (375/281)", Math.abs(photoH - (320 * 281) / 375) < 0.5, `${photoH.toFixed(2)}px tall`);
    await page.screenshot({ path: `${out}/320-first-screen.png` });
    await ctx.close();
  }

  // 5. Reviews fail: page still holds together.
  {
    const { ctx, page } = await newPage(browser, 375, false);
    await page.route("**/reviews.json", (r) => r.abort());
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const txt = await page.locator("#reviews-heading").locator("..").innerText();
    const grid = await page.evaluate(() => [...window.__gridPositions]);
    check("Reviews blocked: shows unavailable note", txt.includes("Reviews are unavailable"));
    check("Reviews blocked: grid still never moved", grid.length === 1, grid.join(" | "));
    await ctx.close();
  }

  // 6. Image blocked: reserved box keeps layout.
  {
    const { ctx, page } = await newPage(browser, 375, false);
    await page.route("**/pegasus-43.svg", (r) => r.abort());
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const grid = await page.evaluate(() => [...window.__gridPositions]);
    const photo = await page.locator('[data-testid="main-photo"]').evaluate((el) => ({
      h: el.getBoundingClientRect().height,
      text: el.innerText.trim(),
    }));
    check("Image blocked: grid at the same place", grid.length === 1 && grid[0] === "16,481,343x532", grid.join(" | "));
    check("Image blocked: fallback shown inside the same 281px box", photo.text === "Photo unavailable" && photo.h === 281, `${photo.h}px, "${photo.text}"`);
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
