# SupportAI Portal - Enterprise Setup & Authentication Guide

This guide outlines the steps required to configure **Google OAuth & Firebase Authentication** for both local development and production deployments (such as Render).

---

## 📋 Google Cloud Console Setup Instructions

To enable "Continue with Google" sign-in, you must configure your Google Cloud Project to trust your deployment domains.

### 1. Configure OAuth Consent Screen
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Navigate to **APIs & Services** > **OAuth consent screen**.
3. Set the User Type to **External** and fill in your app details (App name, support email).
4. Save and continue.

### 2. Configure Credentials (Authorized Origins & Redirect URIs)
1. Go to **APIs & Services** > **Credentials**.
2. Locate or create your **OAuth 2.0 Client ID** under the Web Application type.
3. Edit the Web Client ID and configure the following fields:

#### 🌐 Authorized JavaScript Origins
Add both your localhost development URLs and your production Render host domains (do NOT add trailing slashes):
* `http://localhost:3000`
* `https://your-app-name.onrender.com` (Replace with your actual Render deployment URL)

#### 🔄 Authorized Redirect URIs
Add the exact Firebase callback URLs. Firebase Auth proxies the Google login, so Google needs to redirect back to Firebase's auth domain:
* `https://inspired-bastion-hn50x.firebaseapp.com/__/auth/handler` (Replace `inspired-bastion-hn50x` with your actual Firebase Project ID if changed)

---

## 🔒 Firebase Console Authorized Domains Setup

To prevent the `auth/unauthorized-domain` error during Sign-In:
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project: **inspired-bastion-hn50x** (or your current active project).
3. Navigate to **Build** > **Authentication** > **Settings** tab.
4. Under **Authorized domains**, click **Add domain**.
5. Add your production Render deployment hostname:
   * `your-app-name.onrender.com` (Do not include `https://` or trailing slashes)
6. Add any preview/iframe domains if you are viewing inside AI Studio:
   * `*.aistudio.google`
   * `*.google.com`

---

## 🚀 Render Deployment Step-by-Step Checklist

Use this checklist to verify that everything works seamlessly after deploying to production:

- [ ] **Database Synced**: Ensure your PostgreSQL database is online and its connection string is configured in your Render environment variables.
- [ ] **Config Files Checked**: Verify `/firebase-applet-config.json` is correctly checked into your repository so that both server and client can initialize Firebase.
- [ ] **Environment Variables Declared**:
  - `GEMINI_API_KEY`: Server-side Gemini intelligence key.
- [ ] **Authorized Domains Updated**: Both the Google Cloud Console Redirect URIs and the Firebase Console Authorized Domains include your custom Render address.
- [ ] **Error Logging Audited**: In case of failures, open the browser inspect panel (F12) to view full debug details printed by our robust client logger.
