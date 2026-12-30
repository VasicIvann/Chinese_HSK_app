# Android app

The app in `android/` opens https://www.hsktrainer.com full screen, in the browser engine of the phone (a
[Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity)). So there is one product to maintain:
a change of the site is in the app at once, without a new version. The microphone, "Sign in with Google", sounds and speech
recognition work as in Chrome; they would not in a plain web view.

What the app adds to the site:

- icon (round, square, single colour), splash screen, colours of the system bars in light and dark;
- links to hsktrainer.com (e-mails, messages) open in the app;
- shortcuts on a long press: Vocabulary, Speaking, Handwriting, Chests;
- the daily reminder comes with the name and icon of the app;
- a "Word of the day" widget, which works without a connection or an account.

It asks for one permission, notifications, and only when the reminder is turned on.

## Where things are

| | |
| --- | --- |
| `android/app/src/main/AndroidManifest.xml` | Pages, colours, links, notifications, widget |
| `android/app/src/main/kotlin/…` | `MainActivity` (opens the site), `WordWidget`, `Words`, `Links` |
| `android/tools/words.py` | Words of the widget and of the offline page, from `frontend/content/vocabulary.json` |
| `android/tools/icons.py` | Every icon, from the character 学 |
| `android/tools/store.py`, `android/store/` | Pictures and texts of the Google Play page |
| `android/tools/emulator.sh` | Opens the app on an emulator; its pictures are printed small in the log (`pictures_to_log.py`) |
| `.github/workflows/android.yml` | Tests, lint, build, emulator, `.aab` file for Google Play |

The site's side: `frontend/public/sw.js` (offline page, kept files, notifications), `frontend/lib/pwa.ts`,
`frontend/lib/reminders.ts`, `backend/app/services/reminder_service.py` and `push_service.py`.

## Builds

Each change under `android/` runs the workflow. In its page on GitHub, under "Artifacts":

- `hsk-trainer-test`: an APK to install on a phone (it asks to allow unknown sources). It installs next to the real app,
  and shows the address bar, since the site does not name its key.
- `hsk-trainer-release`: the `.aab` file for Google Play, once the signing key is in the secrets. The version code is the
  number of the run, so each upload is higher than the last; change `versionName` by hand.

## Signing and the address bar

The site must name the key of the app, or Chrome shows an address bar. `frontend/public/.well-known/assetlinks.json` lists the
SHA-256 fingerprints: that of the upload key (`android/tools/make_key.py`), and that of the key Google signs with (Play Console →
Test and release → App integrity → App signing). **The second one is what phones check** for an app installed from Google Play.

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.hsktrainer.app",
    "sha256_cert_fingerprints": ["AA:BB:…", "CC:DD:…"]
  }
}]
```

Once the app is public, put its address in `PLAY_URL` (`frontend/lib/pwa.ts`): Settings then offers it to Android visitors.

## Reminders

- The API sends them itself (Web Push): no account elsewhere, no key to create; the key pair comes from `JWT_SECRET_KEY`.
- One a day at most, never after a practice of the same day, one a week after a week away, none after a month.
- The times are kept in memory: the database is only woken when a reminder is due. This relies on a single API process that
  the keep-warm cron keeps awake.
- Google's push service is blocked in mainland China: Settings then offers the same reminder as a calendar event.

## What the owner does

Step by step, in French: [PUBLICATION.md](PUBLICATION.md).
