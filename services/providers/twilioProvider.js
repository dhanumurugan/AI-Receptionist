class TwilioProvider {
    async handleInput(req) {
        // In reality, Twilio sends 'SpeechResult' or 'Digits' in body
        const speechResult = req.body.SpeechResult;
        const callSid = req.body.CallSid; // Unique Call ID

        return {
            text: speechResult || '',
            sessionId: callSid
        };
    }

    async sendOutput(res, textResponse) {
        // Return TwiML (Voice XML) for Twilio
        const twiml = `
            <Response>
                <Say voice="alice">${textResponse}</Say>
                <Gather input="speech" action="/voice" method="POST"></Gather>
            </Response>
        `;

        res.type('text/xml');
        return res.send(twiml);
    }
}

module.exports = TwilioProvider;
