# OM DEVELOPED — Android & Hosting Setup Guide

This project is an Android-ready Progressive Web App (PWA) with a full-stack Express + TypeScript backend and a real Python 3 CSPRNG game engine (`/python_backend/`).

## 1. Environment Variables (Required for Production)
Configure these in your host's environment / Secrets panel (never commit secrets):

- `ADMIN_PASSWORD`: Strong admin password for the `/admin` console (overrides first-run claim setup).
- `SESSION_SECRET`: Random 32+ byte secret for signing tokens (optional; generates an in-memory key if omitted).
- `RED_GREEN_HMAC_SECRET`: Random secret for Python HMAC-SHA256 game verification hashes.
- `GOOGLE_OAUTH_CLIENT_ID`: Optional Google Identity Services Client ID for live Google Sign-In.
- `SMS_PROVIDER_KEY`: Optional SMS OTP provider key (e.g., MSG91 / Twilio). When unset, OTP codes are shown in a preview notice so login can be tested safely.
- `APP_URL`: Public HTTPS URL where the app is hosted.

## 2. Running Locally
```bash
npm install
npm run dev
```
The Express server mounts Vite in development and automatically calls `/python_backend/red_green_engine.py` using `python3` to generate Red Ball / Green Ball results securely on the server.

### Running the Standalone Python Service (Optional)
```bash
cd python_backend
export RED_GREEN_HMAC_SECRET="change-me"
export PORT=5001
python3 app.py
```

## 3. Building an Android APK / Play Store Package
This environment builds and serves the web/PWA app; **no APK file is compiled in this workspace**. To package as an Android APK or AAB on your machine:

### Option A: Capacitor (Recommended)
```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "OM DEVELOPED" "com.omdeveloped.app" --web-dir=dist
npx cap add android
npx cap sync android
npx cap open android
```
Then build the APK/AAB inside Android Studio (`Build → Build Bundle(s) / APK(s)`).

### Option B: Trusted Web Activity (TWA / Bubblewrap)
Host the built app over HTTPS, then run:
```bash
npx @bubblewrap/cli init --manifest https://YOUR_DOMAIN/manifest.webmanifest
npx @bubblewrap/cli build
```

## 4. Policy & Safety Notes
- **Red Ball / Green Ball & Elemental Clash**: Virtual, non-redeemable game points only. No real-money betting, cash winnings, or withdrawals.
- **Agent Buy / Sell**: Only lawful, authorized, opt-in business contact listings. Never sell scraped private personal contact data.
- **Gmail Productivity**: Setup guides, inbox organization, and signature templates only. Never buy/sell accounts or collect Gmail passwords/OTPs/recovery codes.
- **Admin Console**: Accessible directly at `/admin` (never shown on the Home Screen or normal user menus).
