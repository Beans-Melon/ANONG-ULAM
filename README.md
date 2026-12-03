# ANONG-ULAM
Android app development for ANONG ULAM.

## App updates

Settings → Check for updates opens the [latest GitHub release](https://github.com/Beans-Melon/ANONG-ULAM/releases/latest) in the browser. This repository is private, so users need to sign in to GitHub with an account that has repository access. Attach the signed APK to each published release.

The v0.9 APK supplies the app interface for this change. To produce an unsigned candidate, run:

```sh
python3 tools/prepare_app_updates.py APK/ANONG-ULAM-v0.9.apk ANONG-ULAM-unsigned.apk
```

The candidate retains the original Android package and version metadata. Before publishing a new version, set a higher Android version code, align the APK, and sign it with the original Anong Ulam signing key. Verify the certificate matches the existing v0.9 APK so Android can install the release over the existing app.
