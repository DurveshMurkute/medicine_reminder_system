import time
import json
import serial
import firebase_admin
from firebase_admin import db, credentials
from datetime import datetime

# Load Firebase credentials
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred, {
    'databaseURL': 'https://medicine-reminder-system-e92e2-default-rtdb.firebaseio.com/'
})

# Connect to Arduino Serial (adjust COM port!)
ser = serial.Serial('COM7', 9600, timeout=1)  # Change COM7 if needed
schedule_ref = db.reference("/config/esp32_001/schedule")
last_schedule_json = ""
last_poll_time = 0
last_check_time = 0
last_time_sync = 0
buzzed_schedules = set()  # Track schedules that have already been buzzed


def format_schedule_line(schedule_id, item):
    slot = item.get("slot", item.get("name", "Medication"))
    name = item.get("name", "")
    date = item.get("date", "")
    time_str = item.get("time", "")
    dosage = item.get("dosage", "")
    return f"SCHEDULE|{schedule_id}|{slot}|{date}|{time_str}|{dosage}|{name}"


def sync_time_to_arduino():
    """Send current time to Arduino for synchronization"""
    now = datetime.now()
    time_str = now.strftime("%Y-%m-%d %H:%M:%S")
    time_command = f"TIME|{time_str}"
    ser.write((time_command + "\n").encode("utf-8"))
    print(f"Sent time sync to Arduino: {time_command}")


def check_and_buzz_due_schedules():
    global buzzed_schedules
    schedules = schedule_ref.get() or {}
    now = datetime.now()
    current_date = now.strftime("%Y-%m-%d")
    current_time = now.strftime("%H:%M")

    # Clear buzzed schedules from previous days
    buzzed_schedules = {sid for sid in buzzed_schedules if schedules.get(sid, {}).get("date") == current_date}

    for schedule_id, item in schedules.items():
        if schedule_id in buzzed_schedules:
            continue
        sched_date = item.get("date", "")
        sched_time = item.get("time", "")
        if sched_date == current_date and sched_time:
            # Check if time matches current time (within 1 minute)
            try:
                sched_hour, sched_min = map(int, sched_time.split(":"))
                now_hour, now_min = now.hour, now.minute
                if sched_hour == now_hour and abs(sched_min - now_min) <= 1:
                    slot = item.get("slot", "Medication")
                    buzz_command = f"BUZZ|{slot}"
                    ser.write((buzz_command + "\n").encode("utf-8"))
                    print(f"Sent buzz command to Arduino: {buzz_command}")
                    buzzed_schedules.add(schedule_id)
            except ValueError:
                pass  # Invalid time format


def sync_schedules_to_arduino():
    global last_schedule_json
    schedules = schedule_ref.get() or {}
    current_json = json.dumps(schedules, sort_keys=True)
    if current_json != last_schedule_json:
        last_schedule_json = current_json
        # Clear buzzed for removed schedules
        current_ids = set(schedules.keys())
        buzzed_schedules.intersection_update(current_ids)
        for schedule_id, item in schedules.items():
            line = format_schedule_line(schedule_id, item)
            ser.write((line + "\n").encode("utf-8"))
            print("Sent schedule to Arduino:", line)


while True:
    try:
        line = ser.readline().decode().strip()
    except Exception as e:
        print("Serial read error:", e)
        line = ""

    if line:
        print("Arduino says:", line)
        status = line.split()[-1]
        if "Medicine1" in line:
            ref = db.reference("/medications/Medicine1")
            ref.update({"status": status})
        elif "Medicine2" in line:
            ref = db.reference("/medications/Medicine2")
            ref.update({"status": status})
        elif "Medicine3" in line:
            ref = db.reference("/medications/Medicine3")
            ref.update({"status": status})

    now = time.time()
    if now - last_poll_time >= 5:
        sync_schedules_to_arduino()
        last_poll_time = now
    if now - last_check_time >= 1:
        check_and_buzz_due_schedules()
        last_check_time = now
    if now - last_time_sync >= 30:  # Sync time every 30 seconds
        sync_time_to_arduino()
        last_time_sync = now

    time.sleep(0.1)
