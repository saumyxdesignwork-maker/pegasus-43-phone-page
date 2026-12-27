// Two Slow 4G runs at 375 x 812 (3x, mobile, touch): photo normal, photo blocked.
// Tracks the main-photo box and the size grid on every frame from first paint.
// Usage: node tests/perf/photo-box.mjs <url> <outdir>
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const [url, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

async function run(browser, blockPhoto) {
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__m = { box: [], grid: [], paint: null, shifts: [], frames: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === "first-paint") window.__m.paint = e.startTime;
    }).observe({ type: "paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__m.shifts.push({ t: e.startTime, value: e.value });
    }).observe({ type: "layout-shift", buffered: true });
    const push = (arr, v) => {
      const last = arr.at(-1);
      if (!last || last.v !== v) arr.push({ t: Math.round(performance.now()), v });
    };
    const tick = () => {
      const box = document.querySelector('[data-testid="main-photo"]');
      const grid = document.querySelector('[data-testid="size-grid"]');
      if (box) {
        window.__m.frames++;
        const r = box.getBoundingClientRect();
        push(window.__m.box, `${r.width} x ${Math.round(r.height * 100) / 100} at top ${Math.round(r.top + scrollY)}`);
      }
      if (grid) push(window.__m.grid, Math.round((grid.getBoundingClientRect().top + scrollY) * 100) / 100);
      if (!window.__stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1638.4 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  let photoRequests = 0;
  if (blockPhoto) {
    await page.route("**/pegasus-43.svg", (r) => {
      photoRequests++;
      return r.abort("failed");
    });
  }

  await page.goto(url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);

  const result = await page.evaluate(() => {
    window.__stop = true;
    const box = document.querySelector('[data-testid="main-photo"]');
    const img = box.querySelector("img");
    const cs = getComputedStyle(box);
    return {
      ...window.__m,
      finalPhoto: img
        ? { loaded: img.complete && img.naturalWidth > 0, fit: getComputedStyle(img).objectFit, loading: img.loading, fetchPriority: img.getAttribute("fetchpriority") }
        : null,
      fallbackText: box.innerText.trim(),
      boxCss: { aspectRatio: cs.aspectRatio, background: cs.backgroundColor, width: cs.width },
    };
  });
  const name = blockPhoto ? "photo-blocked" : "normal";
  await page.screenshot({ path: path.join(outDir, `photo-box-${name}.png`) });
  await ctx.close();
  return { name, photoRequestsBlocked: photoRequests, ...result };
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  const runs = [await run(browser, false), await run(browser, true)];
  await browser.close();
  fs.writeFileSync(path.join(outDir, "photo-box-measurements.json"), JSON.stringify(runs, null, 2));
  for (const r of runs) {
    const heights = new Set(r.box.map((b) => b.v));
    const grids = new Set(r.grid.map((g) => g.v));
    console.log(`\n=== ${r.name} ===`);
    console.log(`first paint ${Math.round(r.paint)}ms, frames sampled ${r.frames}`);
    console.log(`main-photo box: ${JSON.stringify(r.box)}  -> ${heights.size === 1 ? "PASS same size every frame" : "FAIL size changed"}`);
    console.log(`size-grid top:  ${JSON.stringify(r.grid)}  -> ${grids.size === 1 ? "PASS moved 0px" : "FAIL moved"}`);
    console.log(`layout shifts: ${JSON.stringify(r.shifts)}`);
    console.log(`box CSS: ${JSON.stringify(r.boxCss)}`);
    console.log(`photo at end: ${JSON.stringify(r.finalPhoto)}  fallback text: ${JSON.stringify(r.fallbackText)}  blocked requests: ${r.photoRequestsBlocked}`);
  }
})();
