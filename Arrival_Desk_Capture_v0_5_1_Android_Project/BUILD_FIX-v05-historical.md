# Android v0.5 unit-test hotfix
The GitHub build log confirmed successful debug Kotlin compilation and unit-test compilation. The test runner executed 19 tests, failing only:
- EngineTest.telemetryContainsNoPayload (line 52)
- QualityTest.boundedQualityExport (line 20)

Both assertions expected CSV prefix 0.4.0, but the v0.5.0 runtime writers correctly use 0.5.0. Changed exactly those two assertions to 0.5.0. All assertions, recognition code, transport code, app version, bundled PC files and workflow remain intact. No need to change production code or disable tests.

Fastest fix in existing repo: edit app/src/test/java/com/arrivaldesk/capture/EngineTest.kt line 52 and QualityTest.kt line 20, replacing only 0.4.0 with 0.5.0. Commit and rerun the build workflow on the new commit. Rerunning the failed run itself may use the old commit, so use the newly triggered run or manually dispatch on the updated branch.

Checked the exact failing lines and confirmed both expectations match the runtime writers and Gradle version. Full JUnit rerun/build requires GitHub Actions or Android Studio; the current environment lacks a Kotlin/Android toolchain. No claim that the corrected APK has been built.
