/* ============================================================
   HAVEN — firebase-config.js
   
   HOW TO SET UP (once, takes 5 minutes):
   
   1. Go to https://console.firebase.google.com
   2. Click "Create a project" → name it "haven-realestate"
   3. Disable Google Analytics → "Create project"
   4. Click "Realtime Database" → "Create database"
   5. Choose region Europe-west1 → "Start in LOCKED mode" → "Enable"
   6. Set up security rules (see SECURITY.md)
   7. Click gear ⚙ → "Project settings"
   8. Scroll down → "Your apps" → click </> (Web)
   9. Name it "haven-web" → Register app
  10. Copy firebaseConfig values and paste below
   
   ⚠  IMPORTANT: Never commit real API keys to a public repo.
      Use environment variables or a gitignored local config instead.
   ============================================================ */

var FIREBASE_CONFIG = {
  apiKey:            "YOUR_API_KEY_HERE",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  databaseURL:       "https://YOUR_PROJECT-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

/* After pasting your values — save the file.
   The site will automatically start working with the real database.
   
   For local development, create a file firebase-config.local.js
   with your real values and add it to .gitignore. */
