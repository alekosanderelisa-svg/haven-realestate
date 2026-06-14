# HAVEN — Security Guide

## Firebase Realtime Database Rules

**Never use test mode in production.** Replace the default rules with these:

```json
{
  "rules": {
    "properties": {
      ".read": true,
      ".write": "auth !== null",
      "$propertyId": {
        ".validate": "newData.hasChildren(['name', 'location', 'type', 'deal', 'priceNum'])"
      }
    }
  }
}
```

This allows:
- **Anyone** to read property listings (public site)
- **Only authenticated users** to write/edit/delete properties
- Basic schema validation on property data

### How to apply

1. Open [Firebase Console](https://console.firebase.google.com)
2. Select your project → **Realtime Database** → **Rules** tab
3. Paste the rules above → **Publish**

## Authentication

The current admin login is client-side only — anyone can bypass it by
inspecting the page source. **Recommended migration path:**

1. Enable **Firebase Authentication** in the console
2. Add Email/Password sign-in method
3. Create an admin user
4. Replace the client-side `tryLogin()` with `firebase.auth().signInWithEmailAndPassword()`
5. Remove the hardcoded `LOGIN` / `PASS` variables

## API Keys

Firebase client-side API keys are designed to be public and are scoped by
security rules, but they should still not be committed to version control
if the repo is public. Use a gitignored local config file instead:

1. Copy `firebase-config.js` → `firebase-config.local.js`
2. Fill in your real project values
3. In your HTML, load `firebase-config.local.js` (falls back to the
   placeholder `firebase-config.js` in CI/build)

## Content Security

All user-supplied data rendered on the site should be escaped before
insertion into the DOM to prevent Cross-Site Scripting (XSS). Use
`textContent` instead of `innerHTML` wherever possible, or use the
`escHTML()` helper function provided in the admin panel.
