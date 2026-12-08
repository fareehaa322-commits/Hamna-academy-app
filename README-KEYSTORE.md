# Release Keystore — DEMO ONLY

This keystore signs the demo release APK. It is NOT a production keystore.
For a production release, generate a new keystore and keep it (and its
passwords) in a secure secret manager — never commit passwords to git.

- Keystore file: android/hamna-release.keystore
- Key alias: hamna
- Store password: VTuDP--0O9vKEwM05QUVccII
- Key password: VTuDP--0O9vKEwM05QUVccII
- Validity: 10000 days from 2026-12-08
- Key properties file: android/key.properties (referenced by build.gradle.kts)
- The same password is used for both store and key.
