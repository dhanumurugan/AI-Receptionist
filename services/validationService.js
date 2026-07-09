const ConfigService = require('./configService');

class ValidationService {
    /**
     * Validates if the requested date is valid (not past, within booking window).
     * @param {string} dateStr - Date string (e.g. 'Today', 'Tomorrow', '2025-10-10')
     * @returns {object} { valid: boolean, message: string, normalizedDate: string }
     */
    static validateDate(dateStr) {
        // Simple mock validation for Simulation
        return { valid: true, normalizedDate: dateStr };
    }

    /**
     * Checks if a time slot is within working hours.
     * @param {string} slot - Time slot (e.g. '10:00')
     */
    static isValidTimeSlot(slot) {
        const hour = parseInt(slot.split(':')[0]);
        const { start, end } = ConfigService.workingHours;
        return hour >= start && hour < end;
    }

    /**
     * Normalizes time input (e.g., '10', '10am', '2pm') to 'HH:mm' format.
     * @param {string} timeStr 
     */
    static normalizeTime(timeStr) {
        if (!timeStr) return null;
        let clean = timeStr.toLowerCase().replace(/\s+/g, '');

        // Match HH:mm or HH
        const match = clean.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
        if (!match) return null;

        let [_, hours, minutes, meridiem] = match;
        hours = parseInt(hours);
        minutes = minutes ? parseInt(minutes) : 0;

        if (meridiem === 'pm' && hours < 12) hours += 12;
        if (meridiem === 'am' && hours === 12) hours = 0;

        // Auto-convert single digits < 8 to PM if no meridiem (e.g., "2" -> "14:00")
        if (!meridiem && hours < 8) hours += 12;

        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }

    /**
     * Sanitize user input to prevent injection or errors.
     * @param {string} input 
     */
    static sanitizeInput(input) {
        if (!input) return '';
        return input.replace(/[<>]/g, '').trim(); // Basic XSS prevention
    }
}

module.exports = ValidationService;
