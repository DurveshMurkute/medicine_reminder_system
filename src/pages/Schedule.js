import React, { useState } from "react";

function Schedule({ activeSchedules, addToActiveSchedules, removeFromActiveSchedules }) {
  const [medicineName, setMedicineName] = useState("");
  const [selectedMedication, setSelectedMedication] = useState("Medication 1");
  const [time, setTime] = useState("");
  const [dosage, setDosage] = useState("");
  const [date, setDate] = useState(""); // New date state

  const addMedicine = () => {
    const medicine = medicineName.trim() || selectedMedication;
    if (medicine && time && dosage && date) {
      const newMedicine = {
        slot: selectedMedication,
        name: medicine,
        time: time,
        dosage: dosage,
        date: date, // Include date
      };
      addToActiveSchedules(newMedicine);
      // Reset form
      setMedicineName("");
      setSelectedMedication("Medication 1");
      setTime("");
      setDosage("");
      setDate("");
    }
  };

  return (
    <div className="schedule-page">
      <h2>Schedule Medicines</h2>
      
      {/* Add Medicine Form */}
      <div className="add-medicine-form">
        <select
          value={selectedMedication}
          onChange={(e) => {
            setSelectedMedication(e.target.value);
            setMedicineName(e.target.value);
          }}
        >
          <option value="Medication 1">Medication 1</option>
          <option value="Medication 2">Medication 2</option>
          <option value="Medication 3">Medication 3</option>
        </select>
        <input
          type="text"
          placeholder="Medicine Name (optional custom override)"
          value={medicineName}
          onChange={(e) => setMedicineName(e.target.value)}
        />
        <input
          type="date" // Date input
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          type="text"
          placeholder="HH:MM"
          pattern="^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <input
          type="text"
          placeholder="Dosage (e.g., 1 tablet)"
          value={dosage}
          onChange={(e) => setDosage(e.target.value)}
        />
        <button onClick={addMedicine}>Add to Active Schedules</button>
      </div>

      {/* Active Schedules Display */}
      <div className="active-schedules">
        <h3>Active Schedules</h3>
        {activeSchedules.length === 0 ? (
          <p>No active schedules yet.</p>
        ) : (
          <ul>
            {activeSchedules.map((med) => (
              <li key={med.id}>
                <span>{med.name} - {med.date} - {med.time} - {med.dosage}</span>
                <button onClick={() => removeFromActiveSchedules(med.id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default Schedule;