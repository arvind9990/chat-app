# Arvi Chat Store Release Checklist

## Required before upload

1. Deploy the backend to HTTPS and update `frontend/.env` with `VITE_BACKEND_URL`.
2. Replace support/contact text in `frontend/public/privacy.html` and `frontend/public/terms.html` with a real support email.
3. Add production app icons (512x512 or better) and screenshots.
4. Create and securely store a Play Store upload keystore.
5. Android Studio or Android SDK must be installed to produce signed AAB/APK files.
6. Apple Developer account and macOS/Xcode are required for App Store signing and upload.

## Android / Google Play

- Package ID: `com.chat.app`
- App name: `Arvi Chat`
- Build command: `npm run android:aab`
- Output: `frontend/android/app/build/outputs/bundle/release/app-release.aab`
- Required in Play Console: privacy policy URL, support email, data safety answers, screenshots, app category, content rating, and store listing.
- Permissions declared: Internet, Camera, Microphone, Audio Settings, Notifications.

## iOS / App Store

- Bundle ID: `com.chat.app`
- Open project: `frontend/ios/App/App.xcodeproj`
- Configure Signing & Capabilities with the Apple Developer team.
- Privacy keys are present for camera, microphone, and photo access.
- Provide privacy policy URL and App Privacy answers.

## Windows

- Build command: `npm run windows:build`
- Output: `frontend/release/ArviChat-Setup-1.0.0.exe`
- Before public distribution, obtain code-signing certificate and update publisher metadata.

## Backend production

The backend must use HTTPS and a reliable hosted MongoDB database. Do not commit secrets or database passwords to source control.
