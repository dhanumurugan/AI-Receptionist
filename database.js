const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to SQLite database
const dbPath = path.resolve(__dirname, 'clinic.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database ' + dbPath + ': ' + err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Create Tables
db.serialize(() => {
  // Doctors Table
  db.run(`CREATE TABLE IF NOT EXISTS doctors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    specialization TEXT,
    working_hours TEXT
  )`);

  // Patients Table
  db.run(`CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT UNIQUE NOT NULL,
    name TEXT
  )`);

  // Appointments Table
  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_id INTEGER,
    patient_id INTEGER,
    booking_date TEXT,
    time_slot TEXT NOT NULL,
    status TEXT DEFAULT 'booked',
    FOREIGN KEY(doctor_id) REFERENCES doctors(id),
    FOREIGN KEY(patient_id) REFERENCES patients(id)
  )`);

  // Logs Table (for debugging/audit)
  db.run(`CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    call_id TEXT,
    transcript TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Seed some data for testing if table is empty
  db.get("SELECT count(*) as count FROM doctors", (err, row) => {
    if (row.count === 0) {
      console.log("Seeding doctor data...");
      const stmt = db.prepare("INSERT INTO doctors (name, specialization, working_hours) VALUES (?, ?, ?)");
      stmt.run('Dr. Ramesh', 'General Physician', '10:00-18:00');
      stmt.run('Dr. Priya', 'Cardiologist', '10:00-18:00');
      stmt.run('Dr. Kumar', 'Dentist', '10:00-18:00');
      stmt.run('Dr. Kavita', 'ENT Specialist', '10:00-18:00');
      stmt.run('Dr. Balan', 'Orthopedic', '10:00-18:00');
      stmt.finalize();
    }
  });
});

module.exports = db;
