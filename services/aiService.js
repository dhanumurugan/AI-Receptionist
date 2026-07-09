const LLMService = require('./llmService');

class AIService {
    /**
     * Detects user intent based on AI Provider (LLM or Regex).
     * @param {string} text - User input text.
     * @returns {string} - Detected intent.
     */
    static async detectIntent(text) {
        if (!text) return 'UNKNOWN';
        const lowerText = text.toLowerCase();

        // 1. Try LLM if enabled
        if (process.env.AI_PROVIDER === 'openai') {
            const llmResult = await LLMService.analyze(text);
            if (llmResult) return llmResult; // Return full object { intent, response_text }
        }

        // 2. Fallback to Regex (Tanglish)
        const patterns = {
            BOOK_APPOINTMENT: /(book|venum|kidaikuma|date fix|reserve|schedule|appointment|fever|pain|headache|checkup|ill|cold|flu|feaver|sick)/i,
            CANCEL_APPOINTMENT: /(cancel|vendaam|mudiyathu|remove|delete|stop)/i,
            CHECK_AVAILABILITY: /(irukka|open|free|available|slot|time|epothu|slots|today|inaiku|inniku)/i
        };

        for (const [intent, regex] of Object.entries(patterns)) {
            if (regex.test(lowerText)) return intent;
        }

        return 'UNKNOWN';
    }

    /**
     * Checks if text is an affirmation.
     */
    static isAffirmative(text) {
        if (!text) return false;
        const regex = /(yes|ok|sari|aama|amam|confirm|pannalam|kandippa|correct|right|yes|pannalame)/i;
        return regex.test(text);
    }

    /**
     * Checks if text is a negation.
     */
    static isNegative(text) {
        if (!text) return false;
        const regex = /(no|vendaam|vendam|illai|maatten|stop|cancel|wait|don't|no)/i;
        return regex.test(text);
    }

    /**
     * Extracts entities like Date from Tanglish text.
     * @param {string} text 
     */
    static extractEntities(text) {
        const lowerText = text.toLowerCase();
        let date = null;

        if (lowerText.includes('inaiku') || lowerText.includes('today') || lowerText.includes('inniku')) {
            date = 'Today';
        } else if (lowerText.includes('naalaiku') || lowerText.includes('tomorrow') || lowerText.includes('nalaiku')) {
            date = 'Tomorrow';
        }

        return { date };
    }

    /**
     * Generates a dynamic response for a specific flow step using LLM.
     * @param {string} step - Current session step (e.g., ASK_NAME)
     * @param {object} data - Session data (e.g., { patientName: 'Arun' })
     */
    static async generateNextStepResponse(step, data) {
        if (process.env.AI_PROVIDER === 'openai') {
            const systemPrompt = `You are Shiva, a polite receptionist at AI Health Clinic. Speak in Tanglish/Tamil. Be brief.`;
            const userPrompt = `
                Context Data: ${JSON.stringify(data)}
                
                Current Goal:
                ${step === 'ASK_NAME' ? "Ask the user for the Patient's Name." : ""}
                ${step === 'ASK_DOCTOR' ? `User name is ${data.patientName}. Ask which Doctor/Specialization they prefer.` : ""}
                ${step === 'ASK_DATE' ? "Ask for the preferred appointment Date." : ""}
                ${step === 'ASK_TIME' ? `Date is ${data.date}. Ask for the preferred Time (e.g., 10:00 AM).` : ""}
                ${step === 'CONFIRM_BOOKING' ? `Confirm the details: Dr. ${data.doctorName} on ${data.date} at ${data.time}. Ask 'Okay-va?'` : ""}

                Instruction: Generate the spoken question now.
            `;

            // Call the text-only generator
            const result = await LLMService.generateText(systemPrompt, userPrompt);
            if (result) return result;
        }

        // Fallback Scripts
        // Fallback Scripts (Arrays for Dynamic Feel)
        const fallbacks = {
            ASK_NAME: [
                "I see, I can help with that. Sari, Unga peyer enna?",
                "Oh, mannikavum. Sari, May I know your name please?",
                "Unga name sollunga, reservation pannidalam."
            ],
            ASK_DOCTOR: [
                `Nandri ${data.patientName || ''}. Endha doctor venum? (Ramesh / Priya / Kumar / Kavita / Balan)`,
                `Thanks ${data.patientName || ''}. We have Ramesh (General), Priya (Heart), Kumar (Dental), Kavita (ENT), Balan (Ortho).`,
                `Ok. Doctor Preference irukka? (Ramesh / Priya / Kumar / Kavita / Balan)`
            ],
            ASK_DATE: [
                "Eppo vara poringa? (Date)",
                "Which date would you prefer?",
                "Date sollunga (e.g., Tomorrow, Monday)."
            ],
            ASK_TIME: [
                "Enna time venum?",
                "What time would you like?",
                "Time sollunga (e.g., 10:00 AM)."
            ],
            CONFIRM_BOOKING: [
                "Appointment confirm pannalama?",
                "Shall I confirm this booking?",
                "Ok-va? Confirm pannidalaama?"
            ]
        };

        const options = fallbacks[step] || [""];
        return options[Math.floor(Math.random() * options.length)];
    }

    /**
     * Generates a response based on the intent and current state.
     */
    static generateResponse(intent) {
        switch (intent) {
            case 'BOOK_APPOINTMENT':
                return "Sure, I can help you book. What is the Patient Name?";
            case 'CANCEL_APPOINTMENT':
                return "Okay, I can help you cancel. Please provide your Booking ID.";
            case 'CHECK_AVAILABILITY':
                return "Which doctor or specialization are you looking for?";
            default:
                return "Mannikavum (Sorry), I didn't get that. Try saying 'Appointment venum' or 'Cancel'.";
        }
    }
}

module.exports = AIService;
