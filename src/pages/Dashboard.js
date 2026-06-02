import React from "react";

function Dashboard({ takenToday, missedToday, compliance, historyRecords, showPopup, dueMedicine, handleTaken, handleNotTaken }) {
  const recentEvents = historyRecords ? historyRecords.slice(0, 3) : [];

  return (
    <div className="dashboard-page">
      <h2>Dashboard</h2>
      
      {/* Stats */}
      <div className="stats">
        <div className="stat-item">
          <h3>Taken Today</h3>
          <p>{takenToday}</p>
        </div>
        <div className="stat-item">
          <h3>Missed Today</h3>
          <p>{missedToday}</p>
        </div>
        <div className="stat-item">
          <h3>Compliance</h3>
          <p>{compliance}%</p>
        </div>
      </div>

      <div className="recent-activity-card">
        <h3>Recent Medicine Events</h3>
        {recentEvents.length === 0 ? (
          <p className="empty-state">No recent medicine events found.</p>
        ) : (
          <ul className="recent-events-list">
            {recentEvents.map((record) => (
              <li key={record.id}>
                <span className="event-time">{record.date} {record.time}</span>
                <span className={`event-status ${record.status}`}>{record.status || "Unknown"}</span>
                <div className="event-name">{record.name || "Medicine"}</div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Popup */}
      {showPopup && dueMedicine && (
        <div className="popup-overlay">
          <div className="popup">
            <h3>Medicine Reminder</h3>
            <p>Time for: {dueMedicine.name} - {dueMedicine.dosage}</p>
            <button onClick={handleTaken}>Taken</button>
            <button onClick={handleNotTaken}>Not Taken</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;