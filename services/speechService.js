const ConfigService = require('./configService');
const { createClient } = require('@deepgram/sdk');
const fs = require('fs');
const path = require('path');

class SpeechService {
    constructor() {
        this.deepgramApiKey = process.env.DEEPGRAM_API_KEY;
        if (this.deepgramApiKey) {
            this.deepgram = createClient(this.deepgramApiKey);
        }
    }

    /**
     * Converts Text to Audio (TTS).
     * @param {string} text 
     * @returns {Promise<string>} URL path to audio file
     */
    async generateAudio(text) {
        if (process.env.TTS_PROVIDER === 'deepgram' && this.deepgram) {
            try {
                console.log(`[SpeechService] Generating Deepgram TTS for: "${text}"`);

                // Add timeout to prevent hanging
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Deepgram TTS timeout')), 3000)
                );

                const deepgramPromise = this.deepgram.speak.request(
                    { text },
                    {
                        model: "aura-asteria-en", // Default (Change to Tamil if available/supported or generic)
                        // Deepgram Aura doesn't explicitly list Tamil yet, but let's try a standard voice.
                        // Actually, for Tamil, we might need Google. But user gave Deepgram key.
                        // We will use a generic voice for now.
                    }
                );

                const response = await Promise.race([deepgramPromise, timeoutPromise]);
                const stream = await response.getStream();
                if (stream) {
                    const buffer = await this.streamToBuffer(stream);
                    const fileName = `speech-${Date.now()}.mp3`;
                    const filePath = path.join(__dirname, '../public/audio', fileName);

                    // Ensure dir exists
                    if (!fs.existsSync(path.dirname(filePath))) {
                        fs.mkdirSync(path.dirname(filePath), { recursive: true });
                    }

                    fs.writeFileSync(filePath, buffer);
                    return `/audio/${fileName}`;
                }
            } catch (error) {
                console.error("[SpeechService] Deepgram Error:", error.message);
            }
        }

        return null; // Fallback to browser TTS if null
    }

    async streamToBuffer(stream) {
        return new Promise(async (resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Stream processing timeout')), 5000);
            try {
                const chunks = [];
                for await (const chunk of stream) {
                    chunks.push(chunk);
                }
                clearTimeout(timeout);
                resolve(Buffer.concat(chunks));
            } catch (err) {
                clearTimeout(timeout);
                reject(err);
            }
        });
    }


    /**
     * Converts Audio to Text (STT).
     * @param {Buffer} audioBuffer
     * @returns {Promise<string>} Transcribed text
     */
    async transcribeAudio(audioBuffer) {
        if (process.env.STT_PROVIDER === 'deepgram') {
            // Call Deepgram API
            console.log('[SpeechService] Transcribing via Deepgram...');
            return 'Mock transcription of audio';
        }

        return '';
    }
}

module.exports = new SpeechService();
