# 🚀 Starting the Medicine Reminder System

## Option 1: Run Everything Together (Easiest)

```bash
npm start
```

This will automatically start:
- **Backend SMS Server** on `http://localhost:5000/api/send-sms`
- **React Frontend** on `http://localhost:3000`

> If you get a port already in use error, close other apps using those ports.

---

## Option 2: Start Backend and Frontend Separately

### Start Backend Server (in Terminal 1):
```bash
npm run server
```

Expected output:
```
🚀 SMS server running on http://localhost:5000
📱 SMS endpoint: POST http://localhost:5000/api/send-sms
```

### Start React App (in Terminal 2):
```bash
npm start
```

---

## Testing SMS Alerts

1. Go to the **Alerts** page
2. Enter your phone number in format: `+91XXXXXXXXXX` (e.g., `+919876543210`)
3. Click **Save** phone number
4. Click **📱 Send Test SMS** button

### What Happens:
- ✅ If backend is running → SMS sent via backend
- ✅ If backend is down → SMS sent directly via Textbelt API
- ❌ If both fail → Check internet connection

---

## Troubleshooting

### Error: "Backend server not running"
- Make sure to run `npm run server` first OR use `npm start`
- Check that port 5000 is not blocked/in use

### Error: "Unexpected token 'P', 'Proxy error'"
- Backend crashed. Check terminal for errors
- Try running `npm run server` in a separate terminal

### SMS not sending at all
- Check your phone number format: must be `+91XXXXXXXXXX`
- Check your internet connection
- Check browser console (F12) for error messages

---

## How SMS Works

**When Medicine is Marked as "Not Taken":**
1. App logs the missed dose
2. Sends SMS via Textbelt API (free, unmetered)
3. Caregiver phone receives: ⚠️ `[Medicine Name] missed at [Time]`

**When Medicine is Marked as "Taken":**
- No SMS sent ✅

---

## Firebase Real-time Database

SMS settings are stored in Firebase at:
```
config/esp32_001/alerts/
├── phone: "+91XXXXXXXXXX"
├── smsEnabled: true
└── delayMin: 15
```

Update these via the **Alerts** page UI.
