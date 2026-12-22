#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DESKTOP_APP_DIR="$PROJECT_ROOT/dist/Resonance.app"
CONTENTS_DIR="$DESKTOP_APP_DIR/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RESOURCES_DIR="$CONTENTS_DIR/Resources"
APP_FILES_DIR="$RESOURCES_DIR/app"
ICON_PNG="$PROJECT_ROOT/dist/Resonance.png"

rm -rf "$DESKTOP_APP_DIR"
mkdir -p "$MACOS_DIR" "$APP_FILES_DIR"
cp "$PROJECT_ROOT/app.js" "$PROJECT_ROOT/index.html" "$PROJECT_ROOT/styles.css" \
  "$PROJECT_ROOT/instrument-renderer.js" \
  "$PROJECT_ROOT/server.mjs" "$PROJECT_ROOT/favicon.svg" "$PROJECT_ROOT/resonance-mark.svg" \
  "$PROJECT_ROOT/LICENSE" \
  "$APP_FILES_DIR/"
mkdir -p "$APP_FILES_DIR/public/samples"
cp -R "$PROJECT_ROOT/public/samples/." "$APP_FILES_DIR/public/samples/"
cp "$PROJECT_ROOT/desktop-app/launch-resonance.sh" "$RESOURCES_DIR/launch-resonance.sh"
chmod +x "$RESOURCES_DIR/launch-resonance.sh"

clang -fno-modules -framework Cocoa "$PROJECT_ROOT/desktop-app/main.m" -o "$MACOS_DIR/Resonance"

cat > "$CONTENTS_DIR/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleName</key><string>Resonance</string>
  <key>CFBundleDisplayName</key><string>Resonance</string>
  <key>CFBundleIdentifier</key><string>com.resonance.gesturesynth</string>
  <key>CFBundleExecutable</key><string>Resonance</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleSignature</key><string>RSNC</string>
  <key>CFBundleIconFile</key><string>Resonance.icns</string>
  <key>CFBundleVersion</key><string>1.0</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
</dict>
</plist>
PLIST

node "$PROJECT_ROOT/desktop-app/make-icon.mjs" "$ICON_PNG" "$RESOURCES_DIR/Resonance.icns"
rm -f "$ICON_PNG"
codesign --force --deep --sign - "$DESKTOP_APP_DIR"
