# ScamShield for Android

This folder turns the ScamShield website into an Android app that works **fully offline**.
The Flask app and all detectors run on the phone itself (via [Chaquopy](https://chaquo.com/chaquopy/)),
and the app shows the site in a full-screen WebView. Nothing a user checks leaves the phone.

```
android/
├── app/build.gradle.kts           build config + Python packages
├── app/src/main/java/.../MainActivity.kt   WebView, splash, file picker
├── app/src/main/python/android_server.py   starts Flask on 127.0.0.1:<free port>
└── app/src/main/res/              icon, theme, network config
```

The website code is **not duplicated**: at build time Gradle copies `../app` (templates,
static files, detectors) into the APK. Any change to the website is picked up on the next build.

## The app's interface

On the phone, ScamShield shows an app-style interface (app bar, bottom tabs, result screens,
history of checks) instead of the website's look. It lives in
`app/src/main/python/mobile_ui/` (`templates/mobile/app.html`, `static/app.css`, `static/app.js`)
and is served at `/m/`. It calls the same `/analyze-*` endpoints as the website, so changes to the
detectors in `../app` apply to both. The website's own pages are unchanged.

Preview it on a PC from the repo root, then open <http://localhost:5001/m/> in a phone-sized
browser window:

```powershell
python android/app/src/main/python/android_server.py 5001
```

Other apps can send text to ScamShield too: **Share → Check with ScamShield** from SMS, WhatsApp
or a browser fills in the Message or Link screen.

## Automatic SMS checks

Off by default; the **Auto-check SMS** switch on the Home tab turns it on and asks for the SMS,
contacts and notification permissions. `SmsReceiver.kt` gets each incoming SMS; if the sender is a
phone number that isn't in the contacts (business IDs like `VM-HDFCBK` and short codes are skipped),
`python/sms_scanner.py` checks it with the message detector and `ScanNotifier.kt` shows a
notification for every result. Tapping it opens the result; results also go into Recent checks.
Messages are only read on the phone. They are never sent anywhere, changed or blocked.

If Android greys out the SMS permission for this sideloaded app, open
**Settings → Apps → ScamShield → ⋮ → Allow restricted settings**, then allow SMS.

## Automatic WhatsApp checks

Off by default; the **Auto-check WhatsApp** switch turns it on. Android then asks the user to allow
ScamShield under **Notification access**. `WhatsAppListener.kt` reads WhatsApp's message notifications
and checks those from numbers that aren't saved; saved contacts, groups and every other app's
notifications are ignored. It cannot read chats themselves, so muted chats and messages that arrive
while the chat is open are not checked. If the access switch is greyed out, allow restricted settings
for ScamShield first (see above).

## One-time setup

1. **Android Studio**: install the latest version from <https://developer.android.com/studio>.
   It includes the Android SDK and Java that the build needs.
2. **Python 3.11**: Chaquopy needs the *same* Python version on the build machine as the one in the
   app. Install Python 3.11 from <https://www.python.org/downloads/> (tick "Add python.exe to PATH" or
   use the `py` launcher). Check it with:

   ```powershell
   py -3.11 --version
   ```

   Your other Python versions can stay installed; Chaquopy finds 3.11 through `py -3.11`.
   If your 3.11 isn't registered with `py` (for example one installed by `uv python install 3.11`),
   add its path to `android/local.properties`:

   ```properties
   python.build=C:/path/to/python3.11/python.exe
   ```

## Build from the command line (no Android Studio)

This is how the first APK was built on the team PC. The tools live in `C:\Users\DELL\android-build-tools`
(JDK 17, Android SDK) and Python 3.11 comes from `uv`. `android/local.properties` points at both and is
not committed. On another PC, create it with your own paths:

```properties
sdk.dir=C:/Users/<you>/android-build-tools/sdk
python.build=C:/path/to/python3.11/python.exe
```

Then, from the `android` folder in PowerShell:

```powershell
$env:JAVA_HOME = "C:\Users\DELL\android-build-tools\jdk17"; .\gradlew.bat assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`. Later builds take about a minute.

## Build the APK in Android Studio

1. In Android Studio choose **File → Open** and select this `android` folder (not the repo root).
2. Wait for **Gradle sync** to finish. The first sync downloads Gradle, the Android plugin and the
   Python packages, which takes a few minutes.
3. Choose **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
4. When it finishes, click **locate** in the pop-up. The file is at:

   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

   For a smaller, faster build use **Build → Generate Signed App Bundle / APK** or run the `assembleRelease`
   Gradle task. Output: `app/build/outputs/apk/release/app-release.apk`.

## Install on a phone

- **USB:** turn on *Developer options → USB debugging* on the phone, plug it in, and press **Run ▶** in
  Android Studio.
- **Share the file:** copy the `.apk` to the phone (WhatsApp, Drive, USB) and open it. Android will ask
  you to allow installs from that app once.

The first launch takes a few seconds longer, because the app unpacks its Python files. After that it
starts quickly.

## Good to know

- **Size:** expect roughly 60–80 MB, mostly the Python runtime plus `cryptography` and `lxml`.
- **Phones supported:** Android 7.0+ on 64-bit phones (`arm64-v8a`), plus the `x86_64` emulator.
  To support old 32-bit phones, add `"armeabi-v7a"` to `abiFilters` in `app/build.gradle.kts`
  (this makes the APK bigger).
- **Signing:** the release build is signed with Android Studio's debug key so it installs straight away.
  Before publishing on the Play Store, create your own keystore (**Build → Generate Signed App Bundle**).
- **Fonts:** Google Fonts can't load without internet, so the app falls back to the phone's system fonts
  when offline.
- **Website team photos and other static files** are bundled automatically from `app/static`.

## If the build fails

| Error mentions | Fix |
| --- | --- |
| `Couldn't find Python 3.11` / `buildPython` | Install Python 3.11 (see setup), then **File → Sync Project with Gradle Files**. |
| `No matching distribution` for `cryptography` or `lxml` | Chaquopy only ships certain versions of native packages. Pin one it has, e.g. `install("cryptography==42.0.8")`. The list is at <https://chaquo.com/pypi-13.1/>. |
| `Plugin ... com.chaquo.python ... not found` or an AGP version warning | Android Studio may want newer versions. Accept its upgrade prompt, or update the versions in `android/build.gradle.kts` (check the Chaquopy docs for which Android Gradle Plugin versions it supports). |
| `JAVA_HOME is not set` (command line) | Set it to a JDK 17 folder first, as in the command-line section. |

To see what the Python side is doing on a running phone, open **Logcat** in Android Studio and filter
by `python.stderr` or `ScamShield`.
