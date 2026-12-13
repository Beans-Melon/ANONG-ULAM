(() => {
  const DEFAULT_CONFIG = {
    currentVersion: "v0.11.0",
    checkIntervalMs: 6 * 60 * 60 * 1000, // 6 hours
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
      return formatTag(this.config.currentVersion);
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

      const url = "https://beans-melon.github.io/ANONG-ULAM/version.json";
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),12000);
      try {
        const response = await fetch(url,{cache:"no-store",signal:controller.signal});
        if (!response.ok) throw new Error("Unable to check the web version.");
        const release = await response.json();
        if (!/^v\d+\.\d+\.\d+$/.test(release.version)) throw new Error("Invalid web version.");
        const remoteTag=release.version;
        const currentVersion = this.getLocalVersion();
        const asset = null;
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
              ? "Network error while checking the web version. Check your connection and retry."
              : err instanceof Error
              ? err.message
              : "Could not check for updates.";
          this.setState({ status: "error", error: message });
        } else {
          this.setState({ status: previousStatus });
        }
      } finally { clearTimeout(timeout); }

      return this.getState();
    }

    async downloadAndApplyUpdate() {
      if(this.state.status!=="available") return this.getState();
      if(typeof window!=="undefined" && window.location.hostname==="appassets.androidplatform.net"){
        this.setState({status:"error",error:"This preview uses bundled recipes. Update the Android package separately."});
        return this.getState();
      }
      this.setState({status:"installing",progress:100});
      if(typeof window!=="undefined") {
        const url=new URL(window.location.href);
        url.searchParams.set("updated",this.state.latestVersion);
        window.location.replace(url.toString());
      }
      return this.getState();
    }
  }

  const api = {
    AnongUlamUpdater,
    parseSemver,
    compareSemver,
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
