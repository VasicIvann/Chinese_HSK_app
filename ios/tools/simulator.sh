#!/usr/bin/env bash
# Tests the app, then opens it on a simulated iPhone and keeps pictures. Used by .github/workflows/ios.yml.
#   ios/tools/simulator.sh <folder for the pictures>
set -euo pipefail
out=$(mkdir -p "${1:-shots}" && cd "${1:-shots}" && pwd)
cd "$(dirname "$0")/.."
app=com.hsktrainer.app

phone=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
phones = [d for runtime, ds in sorted(json.load(sys.stdin)["devices"].items()) if "iOS" in runtime for d in ds if d["name"].startswith("iPhone")]
print(phones[-1]["udid"])')
xcrun simctl boot "$phone" || true
xcrun simctl bootstatus "$phone" -b
xcrun simctl list devices | grep "$phone"

xcodebuild test -project HSKTrainer.xcodeproj -scheme HSKTrainer -destination "id=$phone" -derivedDataPath build CODE_SIGNING_ALLOWED=NO \
  -quiet 2>&1 | grep -vE "^(note|ld): " | tail -80
cp /tmp/hsk-widget/*.png "$out"/ || echo "no widget pictures"

shot() { sleep "${2:-6}"; xcrun simctl io "$phone" screenshot "$out/$1.png" > /dev/null; echo "picture: $1"; }
xcrun simctl install "$phone" build/Build/Products/Debug-iphonesimulator/HSKTrainer.app
xcrun simctl status_bar "$phone" override --time 9:41 --batteryState charged --batteryLevel 100
start() { xcrun simctl terminate "$phone" $app 2> /dev/null || true; xcrun simctl launch "$phone" $app -AppleLanguages "(fr)" -AppleLocale fr_FR "$@"; }
said() { xcrun simctl spawn "$phone" log show --last 8m --info --debug --predicate 'subsystem == "com.hsktrainer.app"' --style compact 2> /dev/null | grep -v "^Timestamp" || true; }

start
shot 0-splash 1
# The very first page of a new simulator can take a minute.
for _ in $(seq 24); do said | grep -q " shown" && break; sleep 5; done
said
said | grep -q " shown" || { echo "the site was not shown"; failed=yes; }
shot 1-first-screen 5
start -page signup
shot 2-signup 12
xcrun simctl ui "$phone" appearance dark
shot 3-dark 4
xcrun simctl ui "$phone" appearance light
start -page fr
shot 4-home-page 12
start -offline yes
shot 5-offline 4
xcrun simctl terminate "$phone" $app
shot 6-icon 3
if find ~/Library/Logs/DiagnosticReports -name "HSKTrainer*" -newer HSKTrainer.xcodeproj 2>/dev/null | grep .; then
  find ~/Library/Logs/DiagnosticReports -name "HSKTrainer*" -exec head -c 6000 {} \;
  echo "the app crashed"
  exit 1
fi
[ -z "${failed:-}" ]
