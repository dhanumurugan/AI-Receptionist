const db = require('../database');

class AppointmentService {

    static async findDoctorBySymptom(symptom) {
        if (!symptom) return null;
        const lowSymptom = symptom.toLowerCase();
        const doctors = await this.getAllDoctors();

        // Simple mapping
        const symptomMap = {
            'ramesh': ['fever', 'cold', 'flu', 'headache', 'body pain', 'feaver'],
            'priya': ['heart', 'chest', 'cardio', 'bp', 'palpitation', 'cardio'],
            'kumar': ['tooth', 'teeth', 'gums', 'dental', 'dentist'],
            'kavita': ['ear', 'nose', 'throat', 'ent', 'sinus', 'hearing'],
            'balan': ['bone', 'joint', 'fracture', 'ortho', 'aurtho', 'muscle', 'leg pain']
        };

        for (const [name, keywords] of Object.entries(symptomMap)) {
            if (keywords.some(k => lowSymptom.includes(k))) {
                return doctors.find(d => d.name.toLowerCase().includes(name));
            }
        }
        return null;
    }

    static getAllDoctors() {
        return new Promise((resolve, reject) => {
            db.all("SELECT * FROM doctors", [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    static checkAvailability(doctorId, date) {
        return new Promise((resolve, reject) => {
            // Get already booked slots for specific doctor and date
            db.all(
                "SELECT time_slot FROM appointments WHERE doctor_id = ? AND booking_date = ? AND status = 'booked'",
                [doctorId, date],
                (err, rows) => {
                    if (err) reject(err);
                    else {
                        const bookedSlots = rows.map(r => r.time_slot);
                        // Standard business hours slots
                        const allSlots = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
                        const availableSlots = allSlots.filter(s => !bookedSlots.includes(s));
                        resolve(availableSlots);
                    }
                }
            );
        });
    }

    static bookSlot(patientDetails, doctorId, date, timeSlot) {
        return new Promise((resolve, reject) => {
            // 1. Double check availability before booking (Conflict Prevention)
            db.get(
                "SELECT id FROM appointments WHERE doctor_id = ? AND booking_date = ? AND time_slot = ? AND status = 'booked'",
                [doctorId, date, timeSlot],
                (err, existingBooking) => {
                    if (err) return reject(err);
                    if (existingBooking) {
                        return reject(new Error("SLOT_TAKEN"));
                    }

                    // 2. Create/Find Patient
                    db.get("SELECT id FROM patients WHERE phone_number = ?", [patientDetails.phone], (err, row) => {
                        if (err) return reject(err);

                        const proceedToBook = (pId) => {
                            // 3. Book Appointment
                            const stmt = db.prepare("INSERT INTO appointments (doctor_id, patient_id, booking_date, time_slot) VALUES (?, ?, ?, ?)");
                            stmt.run(doctorId, pId, date, timeSlot, function (err) {
                                if (err) reject(err);
                                else resolve({ bookingId: this.lastID, status: 'confirmed' });
                            });
                            stmt.finalize();
                        };

                        if (!row) {
                            // Insert new patient
                            const stmt = db.prepare("INSERT INTO patients (name, phone_number) VALUES (?, ?)");
                            stmt.run(patientDetails.name, patientDetails.phone, function (err) {
                                if (err) return reject(err);
                                proceedToBook(this.lastID);
                            });
                            stmt.finalize();
                        } else {
                            proceedToBook(row.id);
                        }
                    });
                }
            );
        });
    }

    static cancelAppointment(bookingId) {
        return new Promise((resolve, reject) => {
            db.run("UPDATE appointments SET status = 'cancelled' WHERE id = ?", [bookingId], function (err) {
                if (err) reject(err);
                else resolve({ changes: this.changes });
            });
        });
    }

    static getAppointmentsForDoctor(doctorId) {
        return new Promise((resolve, reject) => {
            db.all(
                `SELECT a.id, a.time_slot, a.status, p.name as patient_name, p.phone_number 
                 FROM appointments a 
                 JOIN patients p ON a.patient_id = p.id 
                 WHERE a.doctor_id = ? 
                 ORDER BY a.time_slot ASC`,
                [doctorId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }
}

module.exports = AppointmentService;
