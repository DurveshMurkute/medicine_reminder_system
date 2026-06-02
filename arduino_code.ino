// Medicine Reminder System Arduino Code
// This code should be uploaded to your Arduino board

#include <RTClib.h>
#include <Wire.h>

// Pin definitions
#define BUZZER_PIN 8
#define LED1_PIN 9   // For Medication 1
#define LED2_PIN 10  // For Medication 2
#define LED3_PIN 11  // For Medication 3

// RTC module (if you have one)
RTC_DS3231 rtc;

// Schedule storage
struct Schedule {
  String id;
  String slot;
  String date;
  String time;
  String dosage;
  String name;
};

Schedule schedules[10]; // Store up to 10 schedules
int scheduleCount = 0;

// Time variables
DateTime currentTime;

void setup() {
  Serial.begin(9600);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED1_PIN, OUTPUT);
  pinMode(LED2_PIN, OUTPUT);
  pinMode(LED3_PIN, OUTPUT);

  // Initialize all LEDs and buzzer to OFF
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED1_PIN, LOW);
  digitalWrite(LED2_PIN, LOW);
  digitalWrite(LED3_PIN, LOW);

  // Initialize RTC if available
  if (!rtc.begin()) {
    Serial.println("RTC not found");
  } else {
    // Set RTC time if needed (uncomment and set correct time)
    // rtc.adjust(DateTime(2024, 4, 12, 12, 0, 0)); // Year, Month, Day, Hour, Minute, Second
  }

  Serial.println("Arduino ready");
}

void loop() {
  // Check for serial commands
  if (Serial.available()) {
    String command = Serial.readStringUntil('\n');
    command.trim();
    processCommand(command);
  }

  // Check schedules every minute
  static unsigned long lastCheck = 0;
  if (millis() - lastCheck >= 60000) { // Check every 60 seconds
    checkSchedules();
    lastCheck = millis();
  }

  delay(100);
}

void processCommand(String command) {
  Serial.println("Received: " + command);

  if (command.startsWith("TIME|")) {
    // Time sync command: TIME|2024-04-12 14:30:00
    String timeStr = command.substring(5);
    // Parse and set time (you may need to adjust based on your RTC)
    // For now, just acknowledge
    Serial.println("Time synced: " + timeStr);

  } else if (command.startsWith("SCHEDULE|")) {
    // Schedule command: SCHEDULE|id|slot|date|time|dosage|name
    parseSchedule(command);

  } else if (command.startsWith("BUZZ|")) {
    // Buzz command: BUZZ|Medication 1
    String slot = command.substring(5);
    buzzAndBlink(slot);
  }
}

void parseSchedule(String command) {
  // Remove "SCHEDULE|" prefix
  command = command.substring(9);

  // Split by |
  int parts[6];
  int partIndex = 0;
  int startIndex = 0;

  for (int i = 0; i < command.length(); i++) {
    if (command.charAt(i) == '|') {
      parts[partIndex++] = i;
      if (partIndex >= 6) break;
    }
  }

  if (partIndex >= 5) {
    String id = command.substring(0, parts[0]);
    String slot = command.substring(parts[0] + 1, parts[1]);
    String date = command.substring(parts[1] + 1, parts[2]);
    String time = command.substring(parts[2] + 1, parts[3]);
    String dosage = command.substring(parts[3] + 1, parts[4]);
    String name = command.substring(parts[4] + 1);

    // Store schedule
    if (scheduleCount < 10) {
      schedules[scheduleCount].id = id;
      schedules[scheduleCount].slot = slot;
      schedules[scheduleCount].date = date;
      schedules[scheduleCount].time = time;
      schedules[scheduleCount].dosage = dosage;
      schedules[scheduleCount].name = name;
      scheduleCount++;
    }

    Serial.println("Schedule added: " + slot + " at " + time);
  }
}

void checkSchedules() {
  // Get current time
  DateTime now;
  if (rtc.begin()) {
    now = rtc.now();
  } else {
    // Use Arduino time (less accurate)
    now = DateTime(2024, 4, 12, hour(), minute(), second()); // You'll need to set the date properly
  }

  String currentDate = String(now.year()) + "-" +
                      (now.month() < 10 ? "0" : "") + String(now.month()) + "-" +
                      (now.day() < 10 ? "0" : "") + String(now.day());

  String currentTime = (now.hour() < 10 ? "0" : "") + String(now.hour()) + ":" +
                      (now.minute() < 10 ? "0" : "") + String(now.minute());

  // Check each schedule
  for (int i = 0; i < scheduleCount; i++) {
    if (schedules[i].date == currentDate && schedules[i].time == currentTime) {
      buzzAndBlink(schedules[i].slot);
      // Remove this schedule after buzzing
      removeSchedule(i);
      break;
    }
  }
}

void buzzAndBlink(String slot) {
  int ledPin;
  String medicineName;

  if (slot == "Medication 1") {
    ledPin = LED1_PIN;
    medicineName = "Medicine1";
  } else if (slot == "Medication 2") {
    ledPin = LED2_PIN;
    medicineName = "Medicine2";
  } else if (slot == "Medication 3") {
    ledPin = LED3_PIN;
    medicineName = "Medicine3";
  } else {
    return; // Unknown medication
  }

  // Buzz and blink for 10 seconds
  for (int i = 0; i < 20; i++) { // 20 cycles of 500ms on/off = 10 seconds
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(ledPin, HIGH);
    delay(250);
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(ledPin, LOW);
    delay(250);
  }

  // Send status back to app
  Serial.println(medicineName + " taken"); // Or "missed" based on user input
}

void removeSchedule(int index) {
  // Shift remaining schedules
  for (int i = index; i < scheduleCount - 1; i++) {
    schedules[i] = schedules[i + 1];
  }
  scheduleCount--;
}