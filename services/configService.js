require('dotenv').config();

class ConfigService {
    static get port() {
        return process.env.PORT || 3000;
    }

    static get env() {
        return process.env.NODE_ENV || 'development';
    }

    static get dbPath() {
        return process.env.DB_PATH || './clinic.db';
    }

    static get clinicName() {
        return process.env.CLINIC_NAME || 'AI Health Clinic';
    }

    static get workingHours() {
        return {
            start: parseInt(process.env.WORK_START_HOUR || '9'),
            end: parseInt(process.env.WORK_END_HOUR || '17')
        };
    }

    static get smsEnabled() {
        return process.env.ENABLE_SMS === 'true';
    }
}

module.exports = ConfigService;
