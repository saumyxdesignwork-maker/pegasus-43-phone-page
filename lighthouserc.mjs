// Lighthouse CI config. The performance floor comes from speed-budget.json,
// and the settings match the Web Platform Slow 4G mobile check profile:
// 375 x 812 at 3x, Slow 4G, 4x CPU slowdown, simulated throttling.
import fs from "node:fs";

const budget = JSON.parse(fs.readFileSync(new URL("./speed-budget.json", import.meta.url), "utf8"));

const config = {
  ci: {
    collect: {
      startServerCommand: "npm run start -- -p 3000",
      startServerReadyPattern: "Ready",
      url: ["http://localhost:3000/"],
      numberOfRuns: 3,
      settings: {
        formFactor: "mobile",
        throttlingMethod: "simulate",
        throttling: {
          rttMs: 150,
          throughputKbps: 1638.4,
          requestLatencyMs: 562.5,
          downloadThroughputKbps: 1474.56,
          uploadThroughputKbps: 675,
          cpuSlowdownMultiplier: 4,
        },
        screenEmulation: {
          mobile: true,
          width: 375,
          height: 812,
          deviceScaleFactor: 3,
          disabled: false,
        },
      },
    },
    assert: {
      assertions: {
        // speed-budget.json: performance_score_min (0-100 -> 0-1)
        "categories:performance": ["error", { minScore: budget.performance_score_min / 100 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.05 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "target-size": "error",
      },
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};

export default config;
