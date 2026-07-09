const AppointmentService = require('../services/appointmentService');

class DashboardController {
    static async getAppointments(req, res) {
        try {
            const { doctorId } = req.query;
            if (!doctorId) {
                return res.status(400).json({ error: 'Missing doctorId query parameter' });
            }

            const appointments = await AppointmentService.getAppointmentsForDoctor(doctorId);
            res.json({ appointments });
        } catch (error) {
            console.error("Dashboard Error:", error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
}

module.exports = DashboardController;
