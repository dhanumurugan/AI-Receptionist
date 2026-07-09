const ConfigService = require('./configService');
const MockProvider = require('./providers/mockProvider');
const TwilioProvider = require('./providers/twilioProvider');

class TelephonyAdapter {
    constructor() {
        // Decide provider based on Config
        // In a real .env, you'd set PROVIDER='twilio'
        // Defaulting to 'mock' for now as per project state
        const providerType = process.env.TELEPHONY_PROVIDER || 'mock';

        console.log(`[TelephonyAdapter] Initializing Provider: ${providerType}`);

        if (providerType === 'twilio') {
            this.provider = new TwilioProvider();
        } else {
            this.provider = new MockProvider();
        }
    }

    /**
     * Standardizes incoming request to a common format: { text, sessionId, ... }
     * @param {object} req - Express Request object
     */
    async handleInput(req) {
        return await this.provider.handleInput(req);
    }

    /**
     * Formats the response back to the specific channel (JSON for Web, TwiML for Twilio)
     * @param {object} res - Express Response object
     * @param {string} textResponse - The text the bot wants to say
     */
    async sendOutput(res, textResponse) {
        return await this.provider.sendOutput(res, textResponse);
    }
}

module.exports = new TelephonyAdapter();
