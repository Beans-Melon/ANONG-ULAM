"""Build the unsigned v0.9 APK candidate with a Settings link to GitHub Releases."""

import argparse
from pathlib import Path
from zipfile import ZipFile


RELEASE_URL = "https://github.com/Beans-Melon/ANONG-ULAM/releases/latest"

THEME_CONTROL = 'className:"theme-control",children:['
SETTINGS_MENU = (
    '(0,dt.jsxs)("details",{className:"app-settings",children:['
    '(0,dt.jsx)("summary",{children:"Settings"}),'
    '(0,dt.jsx)("a",{href:"' + RELEASE_URL + '",children:"Check for updates"})'
    ']}),'
)
SETTINGS_STYLE = """
.theme-control { gap: 8px; }
.app-settings { position: relative; }
.app-settings summary { cursor: pointer; padding: 8px 4px; }
.app-settings a {
  position: absolute;
  z-index: 10;
  inset-inline-end: 0;
  min-width: max-content;
  padding: 10px 14px;
  border: 1px solid GrayText;
  border-radius: 8px;
  background: Canvas;
  color: CanvasText;
  color-scheme: light;
}
[data-theme="dark"] .app-settings a { color-scheme: dark; }
"""


def prepare_apk(source: Path, output: Path) -> None:
    with ZipFile(source) as original:
        script = original.read("assets/app.js").decode("utf-8")
        if script.count(THEME_CONTROL) != 1 or RELEASE_URL in script:
            raise ValueError("Expected the unmodified Anong Ulam v0.9 app bundle")
        replacements = {
            "assets/app.js": script.replace(
                THEME_CONTROL, THEME_CONTROL + SETTINGS_MENU, 1
            ).encode("utf-8"),
            "assets/app.css": original.read("assets/app.css") + SETTINGS_STYLE.encode("utf-8"),
        }
        with output.open("xb") as file, ZipFile(file, "w") as candidate:
            for entry in original.infolist():
                if entry.filename.startswith("META-INF/"):
                    continue
                data = replacements.get(entry.filename)
                candidate.writestr(entry, original.read(entry) if data is None else data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="original Anong Ulam v0.9 APK")
    parser.add_argument("output", type=Path, help="path for the unsigned APK")
    args = parser.parse_args()
    prepare_apk(args.source, args.output)
