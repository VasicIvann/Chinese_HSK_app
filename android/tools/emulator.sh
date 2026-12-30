#!/usr/bin/env bash
# Opens the app on an emulator the way a learner does, and keeps pictures of it. Used by .github/workflows/android.yml.
#   android/tools/emulator.sh <folder for the pictures>
set -euo pipefail
out=${1:-shots}
mkdir -p "$out"
cd "$(dirname "$0")/.."
app=com.hsktrainer.app.debug
failed=
main=$app/com.hsktrainer.app.MainActivity

shot() { sleep "${2:-6}"; adb exec-out screencap -p > "$OLDPWD/$out/$1.png"; echo "picture: $1"; }
top() { adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | head -1; }

adb shell settings put system accelerometer_rotation 0
# "… isn't responding", from the emulator's own home screen.
adb shell settings put global hide_error_dialogs 1
adb root || true
adb wait-for-device
# The emulator says it is ready a little early: its home screen is still starting.
sleep 25
# Chrome: no welcome screens, and the link between the site and the app is taken for granted (the
# test build is not signed with the key named by the site).
adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run --disable-digital-asset-link-verification-for-url=https://www.hsktrainer.com" > /data/local/tmp/chrome-command-line'
# Read from either place, depending on the build of Chrome.
adb shell 'cp /data/local/tmp/chrome-command-line /data/local/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line /data/local/chrome-command-line; setenforce 0' || true
adb shell am set-debug-app --persistent com.android.chrome || true
adb shell am force-stop com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS || true
adb shell dumpsys package com.android.chrome | grep -m1 versionName || true

adb install -r app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n "$main"
shot 0-splash 1
shot 1-first-screen 15
top
if ! top | grep -q chrome; then
  echo "the site did not open in Chrome"
  failed=yes
  adb logcat -d | grep -iE "twa|hsktrainer|TrustedWeb|AndroidRuntime|ActivityTaskManager|chromium|cr_" | tail -120 || true
fi

# A link to the site, from another app.
adb shell am start -W -a android.intent.action.VIEW -d "https://www.hsktrainer.com/fr" "$app"
shot 2-link 14
# A shortcut of the icon.
adb shell am start -n "$app/com.google.androidbrowserhelper.trusted.ShortcutTrampolineActivity" -a android.intent.action.VIEW -d "https://www.hsktrainer.com/signup"
shot 3-shortcut 10
# Another site is never opened in the app.
adb shell am force-stop "$app"
adb shell am start -W -n "$main" -a android.intent.action.VIEW -d "https://example.com/"
shot 4-other-site 8
# Icon and shortcuts, in the list of apps.
adb shell input keyevent HOME
adb shell input swipe 500 1500 500 300 200
shot 5-launcher 3
# Without a connection.
adb shell am force-stop "$app"
adb shell am force-stop com.android.chrome
adb shell svc wifi disable; adb shell svc data disable
adb shell am start -W -n "$main"
shot 6-offline 20
adb shell svc wifi enable; adb shell svc data enable

# Widget, permissions.
# (Not with Gradle, which removes the app, and its pictures, at the end.)
adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w "$app.test/androidx.test.runner.AndroidJUnitRunner" | tee tests.txt
grep -q "^OK (" tests.txt || failed=yes
adb pull "/sdcard/Android/data/$app/files/widget" "$OLDPWD/$out/" || true

if adb logcat -d -b crash | grep -A20 "com.hsktrainer"; then
  echo "the app crashed"
  exit 1
fi
[ -z "$failed" ]
