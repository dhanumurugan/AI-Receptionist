const fs = require('fs');
const AIService = require('../services/aiService');
const ValidationService = require('../services/validationService');
const AppointmentService = require('../services/appointmentService');
const NotificationService = require('../services/notificationService');
const TelephonyAdapter = require('../services/telephonyAdapter');
const ConfigService = require('../services/configService');
const SessionManager = require('../services/sessionManager');

class TelephonyController {
    static async handleChat(req, res) {
        // 1. Adapter Normalization
        const { text: message, sessionId } = await TelephonyAdapter.handleInput(req);

        // 2. Session Management (Persistent)
        let session = await SessionManager.get(sessionId);
        if (!session) {
            session = await SessionManager.init(sessionId);
        }

        let responseText = "";

        console.log(`[${sessionId}] Step: ${session.step}, Input: "${message}"`);
        let startTime = Date.now();

        try {
            // State Machine
            switch (session.step) {
                case 'START':
                    responseText = "Vanakkam! This is the AI Receptionist. How can I help you? (Appointment, Cancel, Availability)";
                    session.step = 'AWAIT_INTENT';

                    // If the first message is already an appointment request (not just hello), 
                    // we can immediately process it in the NEXT step by NOT breaking if we want, 
                    // but the cleanest way for telephony is Greeting -> User Input.
                    break;

                case 'AWAIT_INTENT':
                    // Detect Intent (Async)
                    const aiResult = await AIService.detectIntent(message);

                    let intent = 'UNKNOWN';
                    let aiResponseText = null;

                    if (typeof aiResult === 'object') {
                        intent = aiResult.intent;
                        aiResponseText = aiResult.response_text;
                    } else {
                        intent = aiResult; // Legacy Regex return
                    }

                    console.log(`[${sessionId}] Intent: ${intent}`);

                    switch (intent) {
                        case 'BOOK_APPOINTMENT':
                            session.data = {};
                            const docs = await AppointmentService.getAllDoctors();
                            const mentionedDoc = docs.find(d =>
                                message.toLowerCase().includes(d.name.toLowerCase().split(' ')[1].toLowerCase())
                            );

                            if (mentionedDoc) {
                                session.data.doctorId = mentionedDoc.id;
                                session.data.doctorName = mentionedDoc.name;
                                responseText = (aiResponseText || "Sure!") + " " + (await AIService.generateNextStepResponse('ASK_DATE', session.data) || "Which date would you prefer?");
                                session.step = 'ASK_DATE';
                            } else {
                                responseText = aiResponseText || "Sure, I can help you book. What is the Patient Name?";
                                session.step = 'ASK_NAME';
                            }
                            break;

                        case 'CANCEL_APPOINTMENT':
                            responseText = aiResponseText || "Okay, I can help you cancel. Please provide your Booking ID.";
                            session.step = 'ASK_BOOKING_ID_CANCEL';
                            break;

                        case 'CHECK_AVAILABILITY':
                            responseText = aiResponseText || "Which doctor or specialization are you looking for?";
                            session.step = 'ASK_DOCTOR_AVAILABILITY';
                            break;

                        default:
                            responseText = aiResponseText || "Mannikavum (Sorry), I didn't get that. Try 'Book Appointment' or 'Cancel'.";
                    }
                    break;

                // --- Booking Flow ---
                case 'ASK_NAME':
                    session.data.patientName = message;
                    // responseText = `Thanks ${message}. Which doctor or specialization do you prefer?`;
                    responseText = await AIService.generateNextStepResponse('ASK_DOCTOR', session.data);
                    session.step = 'ASK_DOCTOR';
                    break;

                case 'ASK_DOCTOR':
                    const doctors = await AppointmentService.getAllDoctors();
                    let selectedDoctor = doctors.find(d => message.toLowerCase().includes(d.name.toLowerCase().split(' ')[1].toLowerCase()));

                    // If not found by name, try by symptom
                    if (!selectedDoctor) {
                        selectedDoctor = await AppointmentService.findDoctorBySymptom(message);
                    }

                    if (selectedDoctor) {
                        session.data.doctorId = selectedDoctor.id;
                        session.data.doctorName = selectedDoctor.name;

                        // Inform about selection if it was via symptom
                        const mention = message.toLowerCase().includes(selectedDoctor.name.toLowerCase().split(' ')[1].toLowerCase())
                            ? "" : `I suggest ${selectedDoctor.name} for that. `;

                        responseText = mention + (await AIService.generateNextStepResponse('ASK_DATE', session.data) ||
                            "Sari. Ennaikku appointment venum? (Today/Tomorrow)");
                        session.step = 'ASK_DATE';
                    } else {
                        responseText = "Mannikavum, endha doctor venum? (Ramesh / Priya) or describe your problem.";
                        session.step = 'ASK_DOCTOR';
                    }
                    break;

                case 'ASK_DATE':
                    const dateValidation = ValidationService.validateDate(message);
                    if (!dateValidation.valid) {
                        responseText = "Mannikavum, that date is invalid. Please try another.";
                    } else {
                        session.data.date = dateValidation.normalizedDate;

                        // Now ask for time
                        responseText = await AIService.generateNextStepResponse('ASK_TIME', session.data) ||
                            "Sari. Enna time venum? (e.g., 10:00 AM)";
                        session.step = 'ASK_TIME';
                    }
                    break;

                case 'ASK_TIME':
                    // If user asks for slots again instead of picking one
                    const timeIntent = await AIService.detectIntent(message);
                    const availableSlots = await AppointmentService.checkAvailability(session.data.doctorId, session.data.date);

                    if (timeIntent === 'CHECK_AVAILABILITY') {
                        const docNameDisplay = session.data.doctorName.startsWith('Dr.') ? session.data.doctorName : `Dr. ${session.data.doctorName}`;
                        responseText = `Sure! Today's slots for ${docNameDisplay} are: ${availableSlots.join(', ')}. Which one works?`;
                        session.step = 'ASK_TIME';
                        break;
                    }

                    const normalizedTime = ValidationService.normalizeTime(message);

                    if (!normalizedTime) {
                        responseText = "Mannikavum, please enter a valid time (e.g., 10:00 or 10am) or choose from: " + availableSlots.join(', ');
                        session.step = 'ASK_TIME';
                        break;
                    }

                    // After-Hours Intelligence
                    const hour = parseInt(normalizedTime.split(':')[0]);
                    const { start, end } = ConfigService.workingHours;

                    if (hour < start || hour >= end) {
                        responseText = `Mannikavum, clinic ${end > 12 ? (end - 12) + ' PM' : end + ' AM'} ku close aayiduchu. Tomorrow morning ${start} AM ku book pannalama?`;
                        session.data.date = 'Tomorrow'; // Pivot to tomorrow
                        session.step = 'CONFIRM_AFTER_HOURS';
                        break;
                    }

                    session.data.time = normalizedTime;
                    const isAvailable = availableSlots.includes(normalizedTime);

                    if (isAvailable) {
                        responseText = await AIService.generateNextStepResponse('CONFIRM_BOOKING', session.data);
                        session.step = 'CONFIRM';
                    } else {
                        responseText = `Sorry, that slot is not available. Available slots are: ${availableSlots.join(', ')}. Please pick one.`;
                        session.step = 'ASK_TIME';
                    }
                    break;

                case 'CONFIRM':
                    if (AIService.isAffirmative(message)) {
                        const patientDetails = {
                            name: session.data.patientName,
                            phone: sessionId
                        };

                        try {
                            const booking = await AppointmentService.bookSlot(
                                patientDetails,
                                session.data.doctorId,
                                session.data.date,
                                session.data.time
                            );

                            await NotificationService.sendBookingConfirmation(
                                session.data.patientName,
                                sessionId,
                                { id: booking.bookingId, doctorName: session.data.doctorName }
                            );

                            responseText = `Super! Appointment confirm aayiduchu. (Confirmed). Your booking ID is ${booking.bookingId}. SMS anuppiyullen.`;
                            session.step = 'START';
                        } catch (error) {
                            if (error.message === 'SLOT_TAKEN') {
                                responseText = "Mannikavum, just now someone booked that slot. Please pick another time.";
                                session.step = 'ASK_TIME';
                            } else {
                                throw error;
                            }
                        }
                    } else if (AIService.isNegative(message)) {
                        responseText = "Okay, booking vendaam. Vera date venuma? or type 'Cancel' to stop.";
                        session.step = 'ASK_DATE';
                    } else {
                        responseText = "Puriyala (Didn't get that). Confirm pannalama? (Yes / No)";
                        session.step = 'CONFIRM'; // Keep waiting for clear answer
                    }
                    break;


                // --- Cancellation Flow ---
                case 'ASK_BOOKING_ID_CANCEL':
                    const result = await AppointmentService.cancelAppointment(message);
                    if (result.changes > 0) {
                        responseText = `Appointment ${message} has been cancelled successfully.`;
                        session.step = 'START';
                        await NotificationService.sendSMS(sessionId, `Appointment ${message} has been cancelled.`);
                    } else {
                        responseText = `Could not find appointment with ID ${message}. Please check and try again.`;
                        session.step = 'START';
                    }
                    break;

                // --- Availability Flow ---
                case 'ASK_DOC_PREF_AVAIL':
                    const docs = await AppointmentService.getAllDoctors();
                    const targetDoc = docs.find(d =>
                        d.name.toLowerCase().includes(message.toLowerCase()) ||
                        d.specialization.toLowerCase().includes(message.toLowerCase())
                    );
                    if (targetDoc) {
                        const availSlots = await AppointmentService.checkAvailability(targetDoc.id, 'today'); // Defaulting to today
                        responseText = `Dr. ${targetDoc.name} has slots: ${availSlots.join(', ')}. Do you want to book?`;
                        session.step = 'AWAIT_INTENT'; // Could bridge this to booking
                    } else {
                        responseText = "Doctor not found.";
                        session.step = 'START';
                    }
                    break;

                case 'CONFIRM_AFTER_HOURS':
                    if (AIService.isAffirmative(message)) {
                        session.data.time = `${ConfigService.workingHours.start}:00`; // Default to opening hour
                        responseText = await AIService.generateNextStepResponse('CONFIRM_BOOKING', session.data) || "Appointment confirm pannalama?";
                        session.step = 'CONFIRM';
                    } else {
                        responseText = "Sari, eppo venum? (Enter another time)";
                        session.step = 'ASK_TIME';
                    }
                    break;

                default:
                    responseText = "System Error. Resetting conversation.";
                    session.step = 'START';
            }
        } catch (error) {
            console.error(error);
            fs.writeFileSync('error_log.txt', `ERROR: ${new Date().toISOString()} - ${error.stack || error}\n`, { flag: 'a' });
            responseText = "An error occurred. Please try again.";
            session.step = 'START';
        }

        // Save State (Persistent)
        await SessionManager.save(sessionId, session);

        if (!responseText) {
            console.warn(`[${sessionId}] Warning: responseText is empty! Using generic fallback.`);
            responseText = "Sari, puriyala. Can you repeat?";
        }

        console.log(`[${sessionId}] Sending Response: "${responseText}" (took ${Date.now() - startTime}ms)`);

        // Send Response via Adapter
        await TelephonyAdapter.sendOutput(res, responseText);
    }
}

module.exports = TelephonyController;

