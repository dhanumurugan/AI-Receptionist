const express = require('express');
const bodyParser = require('body-parser');
const db = require('./database'); // Ensures DB is initialized
const TelephonyController = require('./controllers/telephonyController');
const DashboardController = require('./controllers/dashboardController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files for the simulation UI
app.use(express.static('public'));

// System Status Endpoint
app.get('/api/status', (req, res) => {
    res.json({
        ai: process.env.AI_PROVIDER || 'regex',
        telephony: process.env.TELEPHONY_PROVIDER || 'mock',
        notification: process.env.NOTIFICATION_PROVIDER || 'mock'
    });
});

// Chat Simulation Endpoint
app.post('/chat', TelephonyController.handleChat);

// Dashboard API Endpoint
app.get('/api/appointments', DashboardController.getAppointments);

// Basic Health Check
app.get('/health', (req, res) => {
    res.send({ status: 'active', message: 'AI Receptionist Backend is Running' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
