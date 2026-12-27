// Records a DevTools-format performance trace of a page reload under
// phone emulation, plus on-page measurements.
// Usage: node tests/perf/trace.mjs <url> <outdir> <gridSelector> <photoSelector>
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const [url, outDir, gridSel, photoSel] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

const SETTINGS = {
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36",
  network: {
    offline: false,
    latency: 150, // ms added per request
    downloadThroughput: (1638.4 * 1024) / 8, // bytes/s
    uploadThroughput: (750 * 1024) / 8, // bytes/s
  },
  cpuThrottlingRate: 4,
  cacheDisabled: true,
};

const CATEGORIES = [
  "-*",
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  "disabled-by-default-devtools.timeline.frame",
  "disabled-by-default-devtools.timeline.stack",
  "disabled-by-default-devtools.timeline.invalidationTracking",
  "disabled-by-default-devtools.screenshot",
  "disabled-by-default-v8.cpu_profiler",
  "disabled-by-default-layout_shift.debug",
  "v8.execute",
  "blink.user_timing",
  "blink.console",
  "loading",
  "latencyInfo",
  "toplevel",
  "netlog",
];

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  const ctx = await browser.newContext({
    viewport: SETTINGS.viewport,
    deviceScaleFactor: SETTINGS.deviceScaleFactor,
    isMobile: SETTINGS.isMobile,
    hasTouch: SETTINGS.hasTouch,
    userAgent: SETTINGS.userAgent,
  });
  const page = await ctx.newPage();

  // On-page measurements, installed before any page script runs.
  await page.addInitScript(
    ({ gridSel, photoSel }) => {
      const describe = (n) => {
        if (!n || n.nodeType !== 1) return n ? n.nodeName : null;
        let s = n.tagName.toLowerCase();
        if (n.dataset && n.dataset.testid) s += `[data-testid="${n.dataset.testid}"]`;
        if (n.id) s += `#${n.id}`;
        const src = n.getAttribute && n.getAttribute("src");
        if (src) s += ` src=${src}`;
        if (n.matches && n.matches(photoSel)) s += "  (matches photo selector)";
        if (n.matches && n.matches(gridSel)) s += "  (matches grid selector)";
        return s;
      };
      window.__m = { lcp: [], shifts: [], grid: [], paints: [], price: null, fonts: [] };
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          window.__m.lcp.push({ t: e.startTime, size: e.size, el: describe(e.element), url: e.url });
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          window.__m.shifts.push({
            t: e.startTime,
            value: e.value,
            hadRecentInput: e.hadRecentInput,
            sources: (e.sources || []).map((s) => ({
              node: describe(s.node),
              from: s.previousRect && [s.previousRect.y, s.previousRect.height],
              to: s.currentRect && [s.currentRect.y, s.currentRect.height],
            })),
          });
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__m.paints.push({ name: e.name, t: e.startTime });
      }).observe({ type: "paint", buffered: true });
      // Grid top and price on every frame, from the first frame they exist.
      const tick = () => {
        const g = document.querySelector(gridSel);
        if (g) {
          const r = g.getBoundingClientRect();
          const top = Math.round((r.top + scrollY) * 100) / 100;
          const last = window.__m.grid.at(-1);
          if (!last || last.top !== top) window.__m.grid.push({ t: performance.now(), top, height: r.height });
        }
        if (!window.__m.price) {
          const p = document.querySelector('[data-testid="price"]');
          if (p) {
            window.__m.price = {
              firstSeenAt: performance.now(),
              text: p.textContent.trim(),
              font: getComputedStyle(p).fontFamily,
            };
          }
        }
        if (!window.__stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { gridSel, photoSel },
  );

  // First visit outside the trace, so the reload is the recorded load.
  await page.goto(url, { waitUntil: "load" });

  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: SETTINGS.cacheDisabled });
  await cdp.send("Network.emulateNetworkConditions", SETTINGS.network);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: SETTINGS.cpuThrottlingRate });

  // Confirm what the page itself sees.
  const seen = await page.evaluate(() => ({
    innerWidth,
    innerHeight,
    devicePixelRatio,
    maxTouchPoints: navigator.maxTouchPoints,
    pointerCoarse: matchMedia("(pointer: coarse)").matches,
    userAgent: navigator.userAgent,
  }));

  const traceFile = path.join(outDir, "pegasus-43-slow4g-trace.json");
  await browser.startTracing(page, { path: traceFile, screenshots: true, categories: CATEGORIES });
  const t0 = Date.now();
  await page.reload({ waitUntil: "load" });
  // Wait until the main photo is decoded and the network is quiet.
  await page.waitForFunction(
    (sel) => {
      const img = document.querySelector(sel);
      return img && img.complete && img.naturalWidth > 0;
    },
    photoSel,
    { timeout: 60000 },
  );
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  const loadedMs = Date.now() - t0;
  await browser.stopTracing();

  const m = await page.evaluate(() => {
    window.__stop = true;
    const nav = performance.getEntriesByType("navigation")[0];
    const res = performance.getEntriesByType("resource").map((r) => ({
      name: r.name.replace(location.origin, ""),
      type: r.initiatorType,
      start: Math.round(r.startTime),
      end: Math.round(r.responseEnd),
      kb: Math.round((r.encodedBodySize || 0) / 102.4) / 10,
    }));
    return {
      ...window.__m,
      nav: {
        ttfb: Math.round(nav.responseStart),
        htmlDone: Math.round(nav.responseEnd),
        dcl: Math.round(nav.domContentLoadedEventEnd),
        load: Math.round(nav.loadEventEnd),
        htmlKb: Math.round(nav.encodedBodySize / 102.4) / 10,
      },
      res,
      webFonts: [...document.fonts].map((f) => `${f.family} ${f.status}`),
      testIds: Object.fromEntries(
        ["main-photo", "price", "size-grid", "size-button", "size-button-sold-out"].map((id) => [
          id,
          document.querySelectorAll(`[data-testid="${id}"]`).length,
        ]),
      ),
      soldOutLabels: [...document.querySelectorAll('[data-testid="size-button-sold-out"]')].map((l) => l.innerText.replace(/\n/g, " / ").replace(" / , unavailable", "")),
      sizeButtonSides: [...document.querySelectorAll('[data-testid="size-button"], [data-testid="size-button-sold-out"]')].map((e) => {
        const r = e.getBoundingClientRect();
        return Math.min(r.width, r.height);
      }),
      priceEl: (() => { const p = document.querySelector('[data-testid="price"]'); const r = p.getBoundingClientRect(); return { text: p.textContent, font: getComputedStyle(p).fontFamily, top: r.top, height: r.height }; })(),
    };
  });

  await page.screenshot({ path: path.join(outDir, "pegasus-43-loaded.png") });
  await browser.close();

  fs.writeFileSync(
    path.join(outDir, "measurements.json"),
    JSON.stringify({ settings: SETTINGS, seenByPage: seen, loadedMs, ...m }, null, 2),
  );
  console.log(JSON.stringify({ seen, loadedMs, ...m }, null, 2));

  // Compare with speed-budget.json at the repo root.
  const budget = JSON.parse(fs.readFileSync(new URL("../../speed-budget.json", import.meta.url), "utf8"));
  const tops = m.grid.map((g) => g.top);
  const gridShift = tops.length ? Math.max(...tops) - Math.min(...tops) : NaN;
  const minSide = Math.min(...m.sizeButtonSides);
  const rows = [
    ["size_grid_shift_px_max", `<= ${budget.size_grid_shift_px_max}px`, `${gridShift}px`, gridShift <= budget.size_grid_shift_px_max],
    ["size_button_min_px", `>= ${budget.size_button_min_px}px`, `${minSide}px (${m.sizeButtonSides.length} buttons)`, minSide >= budget.size_button_min_px],
  ];
  console.log("\nspeed-budget.json comparison");
  for (const [key, limit, value, ok] of rows) console.log(`${ok ? "PASS" : "FAIL"}  ${key}: ${value} (budget ${limit})`);
  console.log(`n/a   performance_score_min: ${budget.performance_score_min} is a Lighthouse score; check it with npm run lighthouse`);
  fs.writeFileSync(
    path.join(outDir, "budget-comparison.json"),
    JSON.stringify({ budget, results: rows.map(([key, limit, value, ok]) => ({ key, limit, value, pass: ok })) }, null, 2),
  );
})();
