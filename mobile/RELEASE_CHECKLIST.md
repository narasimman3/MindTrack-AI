# MindTrack AI — Android Production Release & Google Play Kit

## 1. Before Building (Required User Inputs)
1. Deploy `backend/` over **HTTPS** (see `../backend/PRODUCTION_DEPLOYMENT.md`).
2. Replace `https://REPLACE_WITH_YOUR_DEPLOYED_BACKEND_URL/api` inside `eas.json` (`preview` and `production` profiles) with your real deployed HTTPS backend URL.
3. Log in to Expo / EAS:
   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
   *(Do not commit development keys or localhost URLs. Production builds strictly reject HTTP and localhost fallbacks.)*

## 2. Build Preview APK (Direct Android Installation)
```powershell
cd D:\MindTrack-AI\mobile
npx eas-cli@latest build --platform android --profile preview
```
- Produces an installable **`.apk`** file (configured via `"buildType": "apk"`).
- Download the `.apk` from the EAS build link, open on an Android device, allow "Install unknown apps" if prompted, and install.

## 3. Build Production AAB (Google Play Store)
```powershell
cd D:\MindTrack-AI\mobile
npx eas-cli@latest build --platform android --profile production
```
- Produces a signed **`.aab`** (Android App Bundle) via `"buildType": "app-bundle"` with `"autoIncrement": true`.
- EAS manages your Android upload keystore securely (back up your keystore credentials safely!).

## 4. Google Play Store Preparation

### Listing Copy
- **App Name**: `MindTrack AI`
- **Tagline**: `Understand Your Day. Understand Yourself.`
- **Package ID**: `com.mindtrackai.app`
- **Version**: `1.0.0` (`versionCode: 1`)
- **Suggested Category**: Health & Fitness (or Lifestyle)
- **Short Description** (≤ 80–120 chars — verify Play Console 80-char limit):
  `AI personal journal to track moods, spot patterns, and reflect on growth.`
- **Full Description**:
  > MindTrack AI is a calm, thoughtfully designed personal diary and mood-tracking companion built to help you understand your day and understand yourself.
  >
  > **Key Features**
  > - **Private Daily Journaling**: Write, search, edit, and revisit daily entries in a serene, distraction-free interface.
  > - **Effortless Mood Tracking**: Record how you feel each day (Happy, Calm, Neutral, Sad, Anxious, Excited) with optional notes and full mood history.
  > - **Calendar & Activity Reports**: Explore your month with clear mood and journal indicators, weekly activity trends, and monthly progress summaries.
  > - **Consent-First Gemini AI Reflections**: Optionally analyse entries or generate weekly/monthly reports, recurring topic insights, and gentle suggestions powered by Google Gemini AI. Your journal text is sent only after explicit consent.
  > - **Custom Reminders**: Schedule daily or selected-weekday local reminders for journaling and mood check-ins — notifications never reveal private journal text.
  >
  > *MindTrack AI is a wellness and self-reflection tool. AI-generated reflections are supportive and non-clinical and do not diagnose conditions or replace professional medical or psychological advice.*

### Required Store Assets Checklist
- [ ] **App Icon**: `512 × 512` PNG (32-bit, no transparency) uploaded in Play Console.
- [ ] **Feature Graphic**: `1024 × 500` PNG/JPEG.
- [ ] **Phone Screenshots**: Minimum 2 (recommended 6–8), 16:9 or 9:16, showing Welcome, Home Dashboard, Journal, Create/Edit, Calendar, Reports, AI Insights, and Notification Settings.
- [ ] **Privacy Policy URL**: Publicly hosted HTTPS URL explaining:
  - What data is collected (name, email, hashed password, journal entries, mood logs, reminder preferences).
  - External AI processing disclosure (Google Gemini AI receives entry title, content, and mood only after user consent).
  - Account/data deletion process and contact email.
  - Non-clinical disclaimer.

### Google Play Data Safety Checklist
- [ ] **Account info** (Name, Email) — Collected, required for account creation, encrypted in transit (HTTPS).
- [ ] **User-generated content** (Journal entries, mood notes) — Collected, encrypted in transit, sent to Google Gemini AI only on explicit user action & consent.
- [ ] **Authentication credentials** — Password hashed with bcryptjs on server; JWT stored in Android `expo-secure-store`.
- [ ] **Data deletion**: Provide a way for users to request account & data deletion (note: in-app account deletion can be added post-Phase 10 before public Play Store submission).
- [ ] **No third-party ads or cross-app tracking SDKs**.

### Notice on Play Store Approval
Completing this checklist prepares MindTrack AI for submission. Google Play review and approval depend on your final hosted HTTPS backend, privacy policy URL, Data Safety answers, signing keystore, and real-device QA.
