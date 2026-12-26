# Arrival Desk Capture 0.5.1 — Panama decoder assets
Existing recognition engines, camera UI and local profile transport retained. Changes: bundle PC decoder v0.3 with Panama QR/PDF417 adapters, serve /panama.js, update app/telemetry/test version stamps together. The previous Engine/Quality test version fixes remain in place. Debug application ID com.arrivaldesk.capture.lab05; versionCode 6.

## Build
Extract this Android-only ZIP directly to the repo root, including hidden .github/workflows/build-apk.yml (retain a backup of the prior source). Commit changes and run Build Android scanner lab APK. The artifact is Arrival-Desk-Capture-v0.5.1-lab-APK, containing Arrival_Desk_Capture_v0_5_1_lab.apk. Alternatively open this project in Android Studio with JDK 17, Gradle 8.9 and Android SDK 35; run :app:testDebugUnitTest :app:assembleDebug. APK and Android JUnit execution were not verified here.

## Test
Open Connect PC, approved private network, pair from desktop browser. Scan a synthetic Panama cédula with QR, then matching TD1 if available. The profile review must show personal cédula separately from serial. MRZ-only must not supply the personal cédula. PDF417 of a synthetic driver's license should supply given names/surnames, cédula, provisional license number and dates. Any mismatch or damaged label is manually reviewed. Existing photo, camera, ACK, session queue behavior unchanged (see README-v05-historical.md).
No real identity documents, no production use: HTTP still unencrypted.
