const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const {
  AnongUlamUpdater,
  compareSemver,

} = require("../docs/updater.js");

const {
  isPorkFreeDish,
  extractMinutes,
  rankByPantry,
  buildWeeklyPlan,
  formatWeeklyShareText,
} = require("../docs/enhancements.js");

(async () => {
  // 1. Validate PWA manifest JSON
  const manifestPath = path.join(__dirname, "..", "docs", "manifest.webmanifest");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.strictEqual(manifest.short_name, "Anong Ulam");
  assert.strictEqual(manifest.display, "standalone");

  // 2. Updater web version tests
  assert.strictEqual(compareSemver("v0.10.6", "v0.10.5"), 1);
  assert.strictEqual(compareSemver("v0.10.5", "v0.10.5"), 0);
  assert.strictEqual(compareSemver("v1.0.0", "v1.0.0-beta.1"), 1);

  global.fetch = async () => ({ok:true,json:async()=>({version:"v0.11.0"})});
  const updater = new AnongUlamUpdater({ currentVersion: "v0.10.5" });
  const check = await updater.checkForUpdates();
  assert.strictEqual(check.status, "available");
  const applied = await updater.downloadAndApplyUpdate();
  assert.strictEqual(applied.status, "installing");

  // 3. UX Enhancements tests
  assert.strictEqual(isPorkFreeDish("Chicken Adobo"), true);
  assert.strictEqual(isPorkFreeDish("Pork Sinigang"), false);
  assert.strictEqual(isPorkFreeDish("Sizzling Sisig"), false);
  assert.strictEqual(extractMinutes("Ready in 25 mins"), 25);

  const ranked = rankByPantry(
    [
      { name: "Chicken Adobo", text: "chicken garlic soy sauce vinegar" },
      { name: "Beef Nilaga", text: "beef potato cabbage" },
    ],
    ["chicken", "garlic", "vinegar"]
  );
  assert.strictEqual(ranked.length, 1);
  assert.strictEqual(ranked[0].name, "Chicken Adobo");
  assert.strictEqual(ranked[0].matchCount, 3);

  const plan = buildWeeklyPlan(["Chicken Adobo", "Pork Sinigang", "Chicken Tinola"], {
    porkFree: true,
  });
  assert.strictEqual(Object.keys(plan).length, 7);
  const shareText = formatWeeklyShareText(plan);
  assert.ok(shareText.includes("ANONG ULAM"));
  assert.ok(!shareText.includes("Pork Sinigang"));

  console.log("ALL VERIFICATION TESTS PASSED");
})();
