const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const {
  AnongUlamUpdater,
  compareSemver,
  extractExpectedSha256,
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

  // 2. Updater semver & SHA-256 tests
  assert.strictEqual(compareSemver("v0.10.6", "v0.10.5"), 1);
  assert.strictEqual(compareSemver("v0.10.5", "v0.10.5"), 0);
  assert.strictEqual(compareSemver("v1.0.0", "v1.0.0-beta.1"), 1);

  const payload = Buffer.from("anong-ulam-release-binary");
  const expectedHash = crypto.createHash("sha256").update(payload).digest("hex");
  assert.strictEqual(extractExpectedSha256({ digest: `sha256:${expectedHash}` }), expectedHash);

  global.fetch = async (url) => {
    if (url.includes("/releases/latest")) {
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          tag_name: "v0.11.0",
          name: "Anong Ulam v0.11.0",
          assets: [
            {
              name: "ANONG-ULAM-v0.11.0-signed.apk",
              size: payload.length,
              digest: `sha256:${expectedHash}`,
              browser_download_url: "https://example.test/ANONG-ULAM-v0.11.0-signed.apk",
            },
          ],
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => String(payload.length) },
      body: {
        getReader: () => {
          let sent = false;
          return {
            read: async () => {
              if (sent) return { done: true };
              sent = true;
              return { done: false, value: new Uint8Array(payload) };
            },
          };
        },
      },
    };
  };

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
