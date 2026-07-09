const NotificationAdapter = require('./notificationAdapter');

class NotificationService {
    /**
     * Sends a booking confirmation SMS.
     * @param {string} patientName 
     * @param {string} phoneNumber 
     * @param {object} bookingDetails 
     */
    static async sendBookingConfirmation(patientName, phoneNumber, bookingDetails) {
        const message = `Booking Confirmed! ID: ${bookingDetails.id} with Dr. ${bookingDetails.doctorName}.`;

        // Use Adapter to send real or mock SMS
        await NotificationAdapter.sendSMS(phoneNumber, message, message);

        return message; // Return for UI display if needed
    }

    static async sendCancellation(phoneNumber, bookingId) {
        const message = `Appointment ${bookingId} has been cancelled successfully.`;
        await NotificationAdapter.sendSMS(phoneNumber, message, message);
        return message;
    }
}

module.exports = NotificationService;
