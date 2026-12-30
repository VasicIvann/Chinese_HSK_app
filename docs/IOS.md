# iPhone and iPad app

The app in `ios/` shows https://www.hsktrainer.com in a web view, so a change of the site is in the app at once. Apple refuses apps
that are only a repackaged site (guideline 4.2): what makes this one an app is written in Swift around it.

- **Daily reminder kept by the phone**: no server, works offline and in every country, China included. Each day's notification
  shows the word of that day; the day's one is dropped once the learner has practised. Two weeks are written ahead.
- **Widgets**: word of the day on the home screen (small, medium, with a "next" button from iOS 17) and on the lock screen.
- **Without a connection**: cards to review, in SwiftUI.
- Vibrations when a chest opens, shortcuts on a long press, pull to refresh, swipe to go back, files through the share sheet,
  colours of the status bar that follow the page.

## Where things are

| | |
| --- | --- |
| `ios/project.yml` | The Xcode project, made with [XcodeGen](https://github.com/yonaskolb/XcodeGen): `cd ios && xcodegen generate` |
| `ios/App/SiteModel.swift` | The web view: pages, downloads, microphone, questions of the page |
| `ios/App/Bridge.swift` | What the site can ask the app; its other half is `frontend/lib/native.ts` |
| `ios/App/Reminders.swift`, `OfflineView.swift` | Reminder, offline cards |
| `ios/Shared/`, `ios/Widget/` | Words, widgets |
| `ios/Tests/` | Tests, which also draw the widgets |
| `ios/tools/simulator.sh` | Opens the app on a simulated iPhone; its pictures are printed small in the log |
| `.github/workflows/ios.yml` | Tests on each change; sends a version to TestFlight on demand |

No Mac is needed: GitHub's machines build, test and send the app (free for a public repository).

## Differences with the site

- "Sign in with Google" is hidden: Google refuses it in web views, and Apple would then ask for "Sign in with Apple" too
  (guideline 4.8). People who signed up with Google add a password once with "Forgot your password?"; the sign-in page says so.
- Links in e-mails open in Safari. To open them in the app: add the *Associated Domains* capability (`applinks:hsktrainer.com`) and
  publish `frontend/public/.well-known/apple-app-site-association` with the team identifier.

## Sending a version

Step by step, in French: [PUBLICATION.md](PUBLICATION.md). In short: four secrets, then **Actions → iOS app → Run workflow** with
"Send this version to TestFlight". The build number is the number of the run; change `MARKETING_VERSION` in `project.yml` by hand.
