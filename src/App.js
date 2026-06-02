import React, { useState, useEffect, useRef, useCallback } from "react";
import { db } from "./firebase";
import { ref, onValue, set, push } from "firebase/database";
import Dashboard from "./pages/Dashboard";
import Schedule from "./pages/Schedule";
import History from "./pages/History";
import Alerts from "./pages/Alerts";
import "./App.css";

const NAV = [
  { id: "dashboard", label: "Dashboard" },
  { id: "schedule", label: "Schedule" },
  { id: "history", label: "History" },
  { id: "alerts", label: "Alerts" },
];

function formatLocalDate(date) {
  const pad = (value) => value.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatLocalTime(date) {
  const pad = (value) => value.toString().padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function App() {
  const [page, setPage] = useState("dashboard");
  const [missedCount, setMissedCount] = useState(0);
  const [deviceOnline, setDeviceOnline] = useState(false);
  const [lastSync, setLastSync] = useState("Not synced");
  const [clock, setClock] = useState("");
  const [activeSchedules, setActiveSchedules] = useState([]);
  const [firebaseHistoryRecords, setFirebaseHistoryRecords] = useState([]);
  const [takenToday, setTakenToday] = useState(0);
  const [missedToday, setMissedToday] = useState(0);
  const [compliance, setCompliance] = useState(0);
  const [showPopup, setShowPopup] = useState(false);
  const [dueMedicine, setDueMedicine] = useState(null);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [alertPhone, setAlertPhone] = useState("");
  const popupTimeoutRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString("en-IN", { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const medicationsRef = ref(db, "medications");
    const unsub = onValue(
      medicationsRef,
      (snap) => {
        const records = [];
        const today = new Date().toISOString().slice(0, 10);
        let takenTodayCount = 0;
        let missedTodayCount = 0;

        snap.forEach((child) => {
          const v = child.val() || {};
          const timestamp = v.timestamp ? new Date(v.timestamp) : new Date();
          const date = v.date || timestamp.toISOString().slice(0, 10);
          const time = v.time || timestamp.toLocaleTimeString("en-IN", { hour12: false });
          const status = (v.status || "").toLowerCase();

          records.push({
            id: child.key,
            name: child.key || "Medicine",
            ...v,
            timestamp: timestamp.toISOString(),
            date,
            time,
            status,
          });

          if (status === "missed" && date === today) missedTodayCount++;
          if (status === "taken" && date === today) takenTodayCount++;
        });

        setFirebaseHistoryRecords(records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
        setMissedCount(missedTodayCount);
        setTakenToday(takenTodayCount);
        setMissedToday(missedTodayCount);
        setDeviceOnline(true);
        setLastSync("Synced " + new Date().toLocaleTimeString());
      },
      (error) => {
        console.error("Firebase medications permission error:", error);
        setDeviceOnline(false);
        setLastSync("Sync failed - " + error.message);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const alertsRef = ref(db, "config/esp32_001/alerts");
    const unsub = onValue(
      alertsRef,
      (snap) => {
        const cfg = snap.val() || {};
        setSmsEnabled(cfg.smsEnabled !== false);
        setAlertPhone(cfg.phone || "");
      },
      (error) => {
        console.error("Firebase alerts permission error:", error);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const scheduleRef = ref(db, "config/esp32_001/schedule");
    const unsub = onValue(
      scheduleRef,
      (snap) => {
        const schedules = [];
        snap.forEach((child) => {
          const value = child.val();
          schedules.push({
            id: child.key,
            name: value.name || "Medicine",
            time: value.time || "",
            date: value.date || "",
            dosage: value.dosage || "",
          });
        });
        setActiveSchedules(schedules);
      },
      (error) => {
        console.error("Firebase schedule permission error:", error);
      }
    );
    return () => unsub();
  }, []);

  const clearPopupTimer = useCallback(() => {
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
      popupTimeoutRef.current = null;
    }
  }, []);

  const sendSms = async (phone, message) => {
    try {
      const response = await fetch("http://localhost:5000/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: phone,
          body: message,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          console.log("SMS sent successfully", data);
          return true;
        }
      }
    } catch (err) {
      console.warn("SMS send failed:", err.message);
    }

    return false;
  };

  const markNotTaken = useCallback(async (medicine) => {
    if (!medicine) return;
    setMissedToday((prev) => prev + 1);
    setActiveSchedules((prev) => prev.filter((med) => med.id !== medicine.id));
    if (smsEnabled && alertPhone) {
      await sendSms(
        alertPhone,
        `⚠ ${medicine.name} missed at ${medicine.time || new Date().toLocaleTimeString()}`
      );
    }
    setShowPopup(false);
    setDueMedicine(null);
    clearPopupTimer();
  }, [smsEnabled, alertPhone, clearPopupTimer]);

  useEffect(() => {
    if (!showPopup || !dueMedicine) return;
    clearPopupTimer();
    popupTimeoutRef.current = setTimeout(() => {
      markNotTaken(dueMedicine);
    }, 60000);
    return clearPopupTimer;
  }, [showPopup, dueMedicine, markNotTaken, clearPopupTimer]);

  useEffect(() => {
    const checkDue = () => {
      if (showPopup) return;
      const now = new Date();
      const todayStr = formatLocalDate(now);
      const currentTime = formatLocalTime(now);
      const due = activeSchedules.find(
        (med) => med.date === todayStr && med.time && med.time <= currentTime
      );
      if (due) {
        setDueMedicine(due);
        setShowPopup(true);
      }
    };
    const interval = setInterval(checkDue, 1000);
    checkDue();
    return () => clearInterval(interval);
  }, [activeSchedules, showPopup]);

  useEffect(() => {
    const total = takenToday + missedToday;
    setCompliance(total > 0 ? Math.round((takenToday / total) * 100) : 0);
  }, [takenToday, missedToday]);

  const addToActiveSchedules = async (medicine) => {
    try {
      const scheduleRef = push(ref(db, "config/esp32_001/schedule"));
      await set(scheduleRef, {
        slot: medicine.slot,
        name: medicine.name,
        time: medicine.time,
        date: medicine.date,
        dosage: medicine.dosage,
      });
    } catch (error) {
      console.error("Firebase schedule save error:", error);
    }
  };

  const removeFromActiveSchedules = async (id) => {
    try {
      await set(ref(db, `config/esp32_001/schedule/${id}`), null);
    } catch (error) {
      console.error("Firebase schedule remove error:", error);
    }
  };

  const handleTaken = () => {
    if (!dueMedicine) return;
    setTakenToday((prev) => prev + 1);
    removeFromActiveSchedules(dueMedicine.id);
    setShowPopup(false);
    setDueMedicine(null);
    clearPopupTimer();
  };

  const handleNotTaken = () => {
    if (!dueMedicine) return;
    markNotTaken(dueMedicine);
  };

  // Compute weekly stats from historyRecords
  const computeWeeklyStats = (records) => {
    const taken = [0, 0, 0, 0, 0, 0, 0]; // Mon to Sun
    const missed = [0, 0, 0, 0, 0, 0, 0];
    records.forEach((record) => {
      const status = (record.status || "").toLowerCase();
      if (status === "taken" || status === "missed") {
        const dateStr = record.date || record.timestamp;
        if (!dateStr) return;
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return; // Invalid date
        const day = date.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
        const index = day === 0 ? 6 : day - 1; // Mon=0, Tue=1, ..., Sun=6
        if (status === "taken") taken[index]++;
        else if (status === "missed") missed[index]++;
      }
    });
    return { taken, missed };
  };

  const weeklyStats = computeWeeklyStats(firebaseHistoryRecords);

  const renderPage = () => {
    if (page === "dashboard") {
      return <Dashboard takenToday={takenToday} missedToday={missedToday} compliance={compliance} historyRecords={firebaseHistoryRecords} />;
    }
    if (page === "schedule") {
      return (
        <Schedule
          activeSchedules={activeSchedules}
          addToActiveSchedules={addToActiveSchedules}
          removeFromActiveSchedules={removeFromActiveSchedules}
        />
      );
    }
    if (page === "history") {
      return <History weeklyStats={weeklyStats} records={firebaseHistoryRecords} />;
    }
    if (page === "alerts") return <Alerts />;
    return null;
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-title">
            <span className="logo-dot" />
            MediGuard
          </div>
          <div className="logo-sub">Smart Medicine Reminder</div>
        </div>
        <nav className="sidebar-nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={"nav-item" + (page === item.id ? " active" : "")}
              onClick={() => setPage(item.id)}
            >
              {item.label}
              {item.id === "history" && missedCount > 0 && (
                <span className="nav-badge">{missedCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="device-status">
            <span className={deviceOnline ? "dot-online" : "dot-offline"} />
            <span>{deviceOnline ? "Device online" : "Device offline"}</span>
          </div>
          <div className="last-sync">{lastSync}</div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="page-title">{(NAV.find((n) => n.id === page) || {}).label}</div>
          <div className="topbar-right">
            <div className="clock-chip">{clock}</div>
            <div className="avatar">PG</div>
          </div>
        </header>
        <div className="content-area">{renderPage()}</div>
      </main>
      {showPopup && dueMedicine && (
        <div className="popup-overlay">
          <div className="popup">
            <h3>Medicine Reminder</h3>
            <p>Time for: {dueMedicine.name} - {dueMedicine.dosage}</p>
            <div className="popup-actions">
              <button className="btn-taken" onClick={handleTaken}>
                Taken
              </button>
              <button className="btn-not-taken" onClick={handleNotTaken}>
                Not Taken
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;