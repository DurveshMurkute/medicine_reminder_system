# Firebase Realtime Database Rules

Your database is currently **PUBLIC** (anyone can read/write/delete). Update the rules immediately.

## ⚠️ Current Risk
The warning shows: "Your security rules are defined as public, so anyone can steal, modify or delete data in your database"

## ✅ Recommended Rules

Go to **Firebase Console → Realtime Database → Rules** and replace them with:

```json
{
  "rules": {
    "medications": {
      ".read": true,
      ".write": "auth != null"
    },
    "config": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "logs": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    ".default": {
      ".read": false,
      ".write": false
    }
  }
}
```

## What this does
- **medications**: Anyone can read (for dashboard/history display), only authenticated users can write
- **config** & **logs**: Only authenticated users can read/write
- **Default**: Everything else is blocked

## Enable Anonymous Auth
Go to **Firebase Console → Authentication → Sign-in method** and enable `Anonymous` authentication.

The app is already set up to sign in anonymously in `src/firebase.js`.
