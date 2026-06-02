import React, { useEffect, useState } from "react";
import { ref, onValue, set } from "firebase/database";
import { db } from "../firebase";

function Alerts() {

  const [smsEnabled,  setSmsEnabled]  = useState(true);
  const [phone,       setPhone]       = useState("");
  const [savedPhone,  setSavedPhone]  = useState("");
  const [editing,     setEditing]     = useState(false);
  const [smsMode,     setSmsMode]     = useState("demo");
  const [delayMin,    setDelayMin]    = useState(15);
  const [toastMsg,    setToastMsg]    = useState("");
  const [toastType,   setToastType]   = useState("info");
  const [showToast,   setShowToast]   = useState(false);

  function notify(msg, type) {
    setToastMsg(msg);
    setToastType(type || "info");
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  }

  useEffect(() => {
    const u1 = onValue(
      ref(db, "config/esp32_001/alerts"),
      (snap) => {
        const d = snap.val();
        if (d) {
          setSmsEnabled(d.smsEnabled !== false);
          setSavedPhone(d.phone || "");
          setPhone(d.phone || "");
          setDelayMin(d.delayMin || 15);
        }
      },
      (error) => {
        console.error("Firebase alerts permission error:", error);
        notify("Unable to load alert settings. Check Firebase rules.", "error");
      }
    );
    return () => { u1(); };
  }, []);

  // Load SMS status from backend server
  useEffect(() => {
    fetch("http://localhost:5000/api/sms-status")
      .then((res) => res.json())
      .then((data) => {
        setSmsMode(data.mode || "demo");
      })
      .catch((err) => {
        console.warn("Could not load SMS status from server:", err.message);
        setSmsMode("demo");
      });
  }, []);

  async function toggleSms() {
    const next = !smsEnabled;
    setSmsEnabled(next);
    try {
      await set(ref(db, "config/esp32_001/alerts/smsEnabled"), next);
      notify("SMS alerts " + (next ? "enabled" : "disabled"), "info");
    } catch (error) {
      console.error("SMS toggle permission error:", error);
      notify("Unable to update SMS setting. Check Firebase rules.", "error");
      setSmsEnabled(!next);
    }
  }

  async function savePhone() {
    if (!phone.trim()) { notify("Enter a phone number.", "error"); return; }
    if (!phone.trim().startsWith("+")) { notify("Use format: +91XXXXXXXXXX", "error"); return; }
    try {
      await set(ref(db, "config/esp32_001/alerts/phone"), phone.trim());
      await set(ref(db, "config/esp32_001/alerts/delayMin"), Number(delayMin));
      setSavedPhone(phone.trim());
      setEditing(false);
      notify("Phone number saved!", "success");
    } catch (error) {
      console.error("Firebase save phone permission error:", error);
      notify(`Unable to save phone: ${error.message}. Check Firebase rules.`, "error");
    }
  }

  async function removePhone() {
    try {
      await set(ref(db, "config/esp32_001/alerts/phone"), "");
      setSavedPhone("");
      setPhone("");
      notify("Phone removed.", "info");
    } catch (error) {
      console.error("Firebase remove phone permission error:", error);
      notify("Unable to remove phone. Check Firebase rules.", "error");
    }
  }

  async function sendTestSms() {
    if (!savedPhone) {
      notify("Save a phone number first.", "error");
      return;
    }
    notify("Sending test SMS...", "info");
    try {
      const response = await fetch("http://localhost:5000/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: savedPhone,
          body: "Test SMS from MediGuard - SMS alerts working!",
        }),
      });

      const data = await response.json();
      console.log("Test SMS response:", data);

      if (response.ok && data.success) {
        if (data.mode === "demo") {
          notify("✅ Test SMS logged (demo mode). Check server console.", "success");
        } else {
          notify("✅ Test SMS sent successfully!", "success");
        }
      } else if (data.error) {
        notify(`SMS error: ${data.error}`, "error");
      } else {
        notify("SMS service error.", "error");
      }
    } catch (error) {
      console.error("Test SMS error:", error.message);
      notify(`Error: ${error.message}. Backend may not be running.`, "error");
    }
  }

  return (
    <div>
      {showToast && (
        <div
          className={"toast " + toastType}
          style={{ position: "fixed", bottom: 20, right: 24, zIndex: 999 }}
        >
          {toastMsg}
        </div>
      )}

      <div className="form-section">
        <div className="section-title" style={{ marginBottom: 14 }}>Notification Settings</div>
        <div className="alert-row">
          <div className="alert-info">
            <div className="alert-title">SMS Alert on Missed Dose</div>
            <div className="alert-desc">
              Send SMS via Twilio when dose is overdue by{" "}
              <strong style={{ color: "var(--warn)" }}>{delayMin} min</strong>
            </div>
          </div>
          <div
            className={"toggle " + (smsEnabled ? "on" : "")}
            onClick={toggleSms}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14 }}>
          <label className="form-label" style={{ margin: 0 }}>Alert Delay (min)</label>
          <input
            className="form-input" type="number" min={1} max={60}
            value={delayMin} onChange={(e) => setDelayMin(e.target.value)}
            style={{ width: 80 }}
          />
          <button className="btn btn-ghost btn-sm" onClick={async () => {
            await set(ref(db, "config/esp32_001/alerts/delayMin"), Number(delayMin));
            notify("Delay saved.", "success");
          }}>Save</button>
        </div>
      </div>

      <div className="form-section">
        <div className="section-title" style={{ marginBottom: 8 }}>Caregiver Phone Number</div>
        <div className="alert-desc" style={{ marginBottom: 14 }}>
          One number only. Format: <strong style={{ color: "var(--muted2)" }}>+91 98765 43210</strong>
        </div>

        {savedPhone && !editing ? (
          <div>
            <div className="phone-item">
              <span className="phone-dot" />
              {savedPhone}
              <button className="phone-remove" onClick={() => setEditing(true)}>✎ Edit</button>
              <button className="phone-remove" style={{ marginLeft: 8 }} onClick={removePhone}>✕ Remove</button>
            </div>
            <div className="info-box">
              Saved in Firebase. The app sends SMS to this number when a dose is missed.
            </div>
            <button className="btn btn-ghost" style={{ marginTop: 12 }} onClick={sendTestSms}>📱 Send Test SMS</button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Phone Number</label>
              <input
                className="form-input" placeholder="+91 9876543210"
                value={phone} onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <button className="btn btn-primary" onClick={savePhone}>Save</button>
              {savedPhone && (
                <button className="btn btn-ghost" onClick={() => { setPhone(savedPhone); setEditing(false); }}>Cancel</button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="form-section">
        <div className="section-title" style={{ marginBottom: 6 }}>SMS Service Status</div>
        <div className="info-box" style={{ marginTop: 8 }}>
          <strong style={{ color: "var(--accent)" }}>
            {smsMode === "production" ? "✅ SMS Ready" : "🔄 Demo Mode"}
          </strong>
          {smsMode === "demo" && (
            <p style={{ marginTop: 8 }}>
              Running in <strong>DEMO mode</strong> - SMS logs to server console only.
              <br />
              <br />
              To send <strong>real SMS</strong>:
              <ol style={{ marginTop: 8 }}>
                <li>Get free API key from <a href="https://www.fast2sms.com/" target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>fast2sms.com</a></li>
                <li>Update <code>.env</code> file: <code>FAST2SMS_API_KEY=your_key</code></li>
                <li>Restart backend: <code>npm run server</code></li>
              </ol>
              <br />
              For now, test SMS will be logged to the server console.
            </p>
          )}
          {smsMode === "production" && (
            <p style={{ marginTop: 8 }}>
              Fast2SMS API configured. SMS alerts will be sent to your phone when medicines are missed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Alerts;