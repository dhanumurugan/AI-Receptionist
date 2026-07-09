const ValidationService = require('../validationService');
const SpeechService = require('../speechService');

class MockProvider {
    async handleInput(req) {
        return {
            text: req.body.message || '',
            sessionId: req.body.sessionId || 'default-session'
        };
    }

    async sendOutput(res, textResponse) {
        // Generate Audio if configured
        const audioUrl = await SpeechService.generateAudio(textResponse);

        return res.json({
            response: textResponse,
            audio: audioUrl,
            status: 'success'
        });
    }
}

module.exports = MockProvider;
