import React, { useState } from "react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function History({ weeklyStats, records }) {
  const [showTaken, setShowTaken] = useState(true);
  const [showMissed, setShowMissed] = useState(true);

  const { taken, missed } = weeklyStats || { taken: [0,0,0,0,0,0,0], missed: [0,0,0,0,0,0,0] };
  const recentRecords = records ? records.slice(0, 10) : [];
  const maxValue = Math.max(...taken, ...missed, 1);

  return (
    <div className="history-page">
      <h2>History</h2>

      <div className="history-grid">
        <div className="history-chart-card">
          <h3>Medicine Taken vs Missed</h3>

          <div className="chart-grid">
            {DAYS.map((day, index) => (
              <div key={day} className="chart-column">
                <div className="chart-column-label">{day}</div>
                <div className="chart-bars">
                  {showTaken && (
                    <div
                      className="chart-bar chart-bar-taken"
                      style={{ height: `${(taken[index] / maxValue) * 100}%` }}
                      title={`Taken ${taken[index]}`}
                    />
                  )}
                  {showMissed && (
                    <div
                      className="chart-bar chart-bar-missed"
                      style={{ height: `${(missed[index] / maxValue) * 100}%` }}
                      title={`Missed ${missed[index]}`}
                    />
                  )}
                </div>
                <div className="chart-counts">
                  {showTaken && <span>{taken[index]}</span>}
                  {showTaken && showMissed && <span className="chart-count-divider"> / </span>}
                  {showMissed && <span>{missed[index]}</span>}
                </div>
              </div>
            ))}
          </div>

          <div className="chart-legend">
            <span className="legend-item">
              <span className="legend-dot taken" />
              Taken
            </span>
            <span className="legend-item">
              <span className="legend-dot missed" />
              Missed
            </span>
          </div>
        </div>

        <div className="history-controls-card">
          <h3>Weekly Summary</h3>

          <div className="status-box taken-box">
            <span>Taken</span>
            <strong>{taken.reduce((sum, value) => sum + value, 0)}</strong>
          </div>

          <div className="status-box missed-box">
            <span>Not Taken</span>
            <strong>{missed.reduce((sum, value) => sum + value, 0)}</strong>
          </div>

          <div className="history-toggle">
            <button
              type="button"
              className={`toggle-btn ${showTaken ? "active" : ""}`}
              onClick={() => setShowTaken((prev) => !prev)}
            >
              {showTaken ? "Hide Taken" : "Show Taken"}
            </button>
            <button
              type="button"
              className={`toggle-btn ${showMissed ? "active" : ""}`}
              onClick={() => setShowMissed((prev) => !prev)}
            >
              {showMissed ? "Hide Not Taken" : "Show Not Taken"}
            </button>
          </div>
        </div>
      </div>

      <div className="history-records-card">
        <h3>Recent Medicine Events</h3>
        {recentRecords.length === 0 ? (
          <p className="empty-state">No recent records available from Firebase.</p>
        ) : (
          <div className="records-table">
            <div className="records-row records-header">
              <span>Date</span>
              <span>Time</span>
              <span>Medicine</span>
              <span>Status</span>
            </div>
            {recentRecords.map((record) => (
              <div className="records-row" key={record.id}>
                <span>{record.date}</span>
                <span>{record.time}</span>
                <span>{record.name || "Medicine"}</span>
                <span className={`record-status ${record.status}`}>{record.status || "Unknown"}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default History;