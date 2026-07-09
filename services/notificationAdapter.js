const ConfigService = require('./configService');

class NotificationAdapter {
    constructor() {
        this.providerType = process.env.NOTIFICATION_PROVIDER || 'mock'; // 'twilio', 'mock'
        console.log(`[NotificationAdapter] Initializing Provider: ${this.providerType}`);
    }

    async sendSMS(to, validMessage, fullMessage) {
        if (this.providerType === 'twilio') {
            // Placeholder: Twilio Logic
            // await client.messages.create({ body: fullMessage, from: ..., to: to });
            console.log(`[Twilio SMS] Sending to ${to}: ${fullMessage}`);
            return true;
        }

        // Mock Default
        console.log(`[Mock SMS] Sending to ${to}: ${fullMessage}`);
        return true;
    }

    async sendWhatsApp(to, message) {
        if (this.providerType === 'twilio') {
            console.log(`[Twilio WhatsApp] Sending to ${to}: ${message}`);
            return true;
        }
        console.log(`[Mock WhatsApp] Sending to ${to}: ${message}`);
        return true;
    }
}

module.exports = new NotificationAdapter();
