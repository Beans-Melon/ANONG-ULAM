(() => {
  const DEFAULT_CONFIG = {
    owner: "Beans-Melon",
    repo: "ANONG-ULAM",
    currentVersion: "v0.10.5",
    apiBase: "https://api.github.com",
    checkIntervalMs: 6 * 60 * 60 * 1000, // 6 hours
    tokenStorageKey: "anong-ulam-github-token",
    versionStorageKey: "anong-ulam-app-version",
    cacheName: "anong-ulam-update-cache-v1",
  };

  function parseSemver(raw) {
    if (!raw || typeof raw !== "string") return null;
    const cleaned = raw.trim().replace(/^v/i, "");
    const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
    if (!match) return null;
    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3]),
      prerelease: match[4] || "",
    };
  }

  function compareSemver(aRaw, bRaw) {
    const a = parseSemver(aRaw);
    const b = parseSemver(bRaw);
    if (!a || !b) return 0;
    if (a.major !== b.major) return a.major > b.major ? 1 : -1;
    if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
    if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
    if (a.prerelease === b.prerelease) return 0;
    if (!a.prerelease) return 1;
    if (!b.prerelease) return -1;
    return a.prerelease.localeCompare(b.prerelease, undefined, { numeric: true });
  }

  function formatTag(tag) {
    if (!tag) return "";
    return tag.startsWith("v") ? tag : `v${tag}`;
  }

  function toHex(buffer) {
    const bytes = new Uint8Array(buffer);
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += bytes[i].toString(16).padStart(2, "0");
    }
    return out;
  }

  async function computeSha256(arrayBuffer) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
      return toHex(digest);
    }
    return null;
  }

  function selectReleaseAsset(assets) {
    if (!Array.isArray(assets) || assets.length === 0) return null;
    const isAndroid =
      typeof navigator !== "undefined" &&
      (/Android/i.test(navigator.userAgent) ||
        (typeof location !== "undefined" &&
          location.hostname === "appassets.androidplatform.net"));
    const preferredOrder = isAndroid
      ? [/\.apk$/i, /\.zip$/i, /\.exe$/i, /\.msi$/i]
      : [/\.zip$/i, /\.apk$/i, /\.exe$/i, /\.msi$/i];

    for (const pattern of preferredOrder) {
      const found = assets.find((asset) => asset && pattern.test(asset.name || ""));
      if (found) return found;
    }
    return assets[0];
  }

  function extractExpectedSha256(asset) {
    if (!asset || typeof asset.digest !== "string") return null;
    const match = asset.digest.match(/^sha256:([a-f0-9]{64})$/i);
    return match ? match[1].toLowerCase() : null;
  }

  class AnongUlamUpdater {
    constructor(overrides = {}) {
      this.config = { ...DEFAULT_CONFIG, ...overrides };
      this.listeners = new Set();
      this.timerId = null;
      this.abortController = null;
      this.state = {
        status: "idle", // idle | checking | available | downloading | verifying | installing | up-to-date | error
        currentVersion: this.getLocalVersion(),
        latestVersion: null,
        releaseName: null,
        asset: null,
        progress: 0,
        error: null,
        lastCheckedAt: null,
      };
    }

    getLocalVersion() {
      try {
        const stored = localStorage.getItem(this.config.versionStorageKey);
        if (stored && parseSemver(stored)) return formatTag(stored);
      } catch {}
      if (typeof window !== "undefined" && window.ANONG_ULAM_VERSION) {
        return formatTag(window.ANONG_ULAM_VERSION);
      }
      return formatTag(this.config.currentVersion);
    }

    getAuthToken() {
      try {
        return localStorage.getItem(this.config.tokenStorageKey) || "";
      } catch {
        return "";
      }
    }

    getHeaders(extra = {}) {
      const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...extra,
      };
      const token = this.getAuthToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      return headers;
    }

    subscribe(listener) {
      this.listeners.add(listener);
      listener(this.getState());
      return () => this.listeners.delete(listener);
    }

    getState() {
      return { ...this.state };
    }

    setState(patch) {
      this.state = { ...this.state, ...patch };
      const snapshot = this.getState();
      this.listeners.forEach((fn) => {
        try {
          fn(snapshot);
        } catch {}
      });
    }

    startBackgroundChecks() {
      if (this.timerId) return;
      // Silent initial check shortly after load
      setTimeout(() => {
        if (this.state.status === "idle") {
          this.checkForUpdates({ silent: true });
        }
      }, 2500);

      this.timerId = setInterval(() => {
        if (this.state.status === "idle" || this.state.status === "up-to-date") {
          this.checkForUpdates({ silent: true });
        }
      }, this.config.checkIntervalMs);
    }

    stopBackgroundChecks() {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    async checkForUpdates({ silent = false } = {}) {
      if (
        this.state.status === "checking" ||
        this.state.status === "downloading" ||
        this.state.status === "verifying" ||
        this.state.status === "installing"
      ) {
        return this.getState();
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (!silent) {
          this.setState({
            status: "error",
            error: "You appear to be offline. Connect to the internet and retry.",
          });
        }
        return this.getState();
      }

      const previousStatus = this.state.status;
      if (!silent) {
        this.setState({ status: "checking", error: null, progress: 0 });
      }

      const url = `${this.config.apiBase}/repos/${this.config.owner}/${this.config.repo}/releases/latest`;

      try {
        const response = await fetch(url, {
          method: "GET",
          headers: this.getHeaders(),
          cache: "no-store",
        });

        if (response.status === 403 || response.status === 429) {
          const resetHeader = response.headers.get("X-RateLimit-Reset");
          let waitHint = "";
          if (resetHeader) {
            const resetSec = Number(resetHeader);
            const mins = Math.max(1, Math.ceil((resetSec * 1000 - Date.now()) / 60000));
            waitHint = ` Try again in ~${mins} min.`;
          }
          if (!silent) {
            this.setState({
              status: "error",
              error: `GitHub API rate limit reached (HTTP ${response.status}).${waitHint}`,
            });
          } else {
            this.setState({ status: previousStatus });
          }
          return this.getState();
        }

        if (response.status === 404) {
          if (!silent) {
            this.setState({
              status: "error",
              error: "No published release found or repository requires an access token.",
            });
          } else {
            this.setState({ status: previousStatus });
          }
          return this.getState();
        }

        if (!response.ok) {
          throw new Error(`GitHub API error (HTTP ${response.status})`);
        }

        const release = await response.json();
        const remoteTag = formatTag(release.tag_name || "");
        const currentVersion = this.getLocalVersion();
        const asset = selectReleaseAsset(release.assets);
        const cmp = compareSemver(remoteTag, currentVersion);

        if (cmp > 0) {
          this.setState({
            status: "available",
            currentVersion,
            latestVersion: remoteTag,
            releaseName: release.name || remoteTag,
            asset,
            error: null,
            progress: 0,
            lastCheckedAt: Date.now(),
          });
        } else {
          this.setState({
            status: "up-to-date",
            currentVersion,
            latestVersion: remoteTag || currentVersion,
            releaseName: release.name || remoteTag || currentVersion,
            asset,
            error: null,
            progress: 0,
            lastCheckedAt: Date.now(),
          });
        }
      } catch (err) {
        if (!silent) {
          const message =
            err && err.name === "TypeError"
              ? "Network error while contacting GitHub. Check your connection and retry."
              : err instanceof Error
              ? err.message
              : "Could not check for updates.";
          this.setState({ status: "error", error: message });
        } else {
          this.setState({ status: previousStatus });
        }
      }

      return this.getState();
    }

    async downloadAndApplyUpdate() {
      if (this.state.status === "downloading" || this.state.status === "installing") {
        return this.getState();
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        this.setState({
          status: "error",
          error: "You are offline. Reconnect and retry the update.",
        });
        return this.getState();
      }

      const { asset, latestVersion } = this.state;
      if (!asset) {
        // Asset-less web-only update: refresh cached web assets in-place
        return this.applyWebReloadUpdate(latestVersion);
      }

      // Prefer GitHub API asset endpoint when using a token, otherwise browser_download_url
      const token = this.getAuthToken();
      const downloadUrl =
        token && asset.url ? asset.url : asset.browser_download_url || asset.url;

      if (!downloadUrl) {
        this.setState({
          status: "error",
          error: "Release asset has no downloadable URL.",
        });
        return this.getState();
      }

      this.abortController = new AbortController();
      this.setState({ status: "downloading", progress: 0, error: null });

      try {
        const response = await fetch(downloadUrl, {
          method: "GET",
          headers: token
            ? this.getHeaders({ Accept: "application/octet-stream" })
            : { Accept: "application/octet-stream" },
          signal: this.abortController.signal,
          cache: "no-store",
        });

        if (response.status === 403 || response.status === 429) {
          throw new Error(`Download rate-limited by GitHub (HTTP ${response.status}).`);
        }
        if (!response.ok) {
          throw new Error(`Failed to download update (HTTP ${response.status}).`);
        }

        const totalBytes =
          Number(response.headers.get("Content-Length")) || Number(asset.size) || 0;
        const chunks = [];
        let receivedBytes = 0;

        if (response.body && typeof response.body.getReader === "function") {
          const reader = response.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              receivedBytes += value.byteLength;
              if (totalBytes > 0) {
                const pct = Math.min(99, Math.round((receivedBytes / totalBytes) * 100));
                this.setState({ progress: pct });
              }
            }
          }
        } else {
          const buf = new Uint8Array(await response.arrayBuffer());
          chunks.push(buf);
          receivedBytes = buf.byteLength;
        }

        // Combine chunks into a single ArrayBuffer
        const combined = new Uint8Array(receivedBytes);
        let offset = 0;
        for (const chunk of chunks) {
          combined.set(chunk, offset);
          offset += chunk.byteLength;
        }

        this.setState({ status: "verifying", progress: 100 });

        // 1. Verify file size if known
        if (asset.size && combined.byteLength !== Number(asset.size)) {
          throw new Error(
            `Corrupt download: expected ${asset.size} bytes, got ${combined.byteLength} bytes.`
          );
        }

        // 2. Verify SHA-256 checksum if provided in release asset metadata
        const expectedSha256 = extractExpectedSha256(asset);
        if (expectedSha256) {
          const actualSha256 = await computeSha256(combined.buffer);
          if (actualSha256 && actualSha256 !== expectedSha256) {
            throw new Error("Checksum mismatch (SHA-256 verification failed).");
          }
        }

        this.setState({ status: "installing", progress: 100 });

        // 3. Apply natively via platform bridge if available (Android WebView / Desktop)
        if (
          typeof window !== "undefined" &&
          window.AnongUlamNativeUpdater &&
          typeof window.AnongUlamNativeUpdater.installUpdate === "function"
        ) {
          await window.AnongUlamNativeUpdater.installUpdate({
            version: latestVersion,
            fileName: asset.name,
            bytes: combined,
          });
          return this.getState();
        }

        // 4. Web / asset-driven build: persist verified bundle in Cache Storage and hot-reload
        // while preserving all user localStorage config, meal plans, and preferences.
        if (typeof caches !== "undefined") {
          const cache = await caches.open(this.config.cacheName);
          await cache.put(
            `/__anong_ulam_update__/${encodeURIComponent(asset.name)}`,
            new Response(combined.buffer, {
              headers: {
                "Content-Type": asset.content_type || "application/octet-stream",
                "X-Anong-Ulam-Version": latestVersion || "",
              },
            })
          );
        }

        return this.applyWebReloadUpdate(latestVersion);
      } catch (err) {
        const message =
          err && err.name === "TypeError"
            ? "Download interrupted or blocked by network. Retry when ready."
            : err instanceof Error
            ? err.message
            : "Update failed. Please retry.";
        this.setState({ status: "error", error: message, progress: 0 });
        return this.getState();
      } finally {
        this.abortController = null;
      }
    }

    async applyWebReloadUpdate(latestVersion) {
      this.setState({ status: "installing", progress: 100 });
      try {
        if (latestVersion) {
          localStorage.setItem(this.config.versionStorageKey, latestVersion);
        }
      } catch {}

      if (typeof window !== "undefined" && window.location) {
        setTimeout(() => {
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("updated", latestVersion || String(Date.now()));
            window.location.replace(url.toString());
          } catch {
            window.location.reload();
          }
        }, 600);
      }
      return this.getState();
    }
  }

  const api = {
    AnongUlamUpdater,
    parseSemver,
    compareSemver,
    selectReleaseAsset,
    extractExpectedSha256,
    computeSha256,
  };

  if (typeof window !== "undefined") {
    window.AnongUlamUpdaterLib = api;
    window.anongUlamUpdater = new AnongUlamUpdater();
    window.anongUlamUpdater.startBackgroundChecks();
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
