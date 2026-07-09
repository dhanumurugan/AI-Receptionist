const ConfigService = require('./configService');
const SYSTEM_PROMPT = require('../prompts/receptionistPrompt');
const OpenAI = require('openai');

class LLMService {
    constructor() {
        this.apiKey = process.env.OPENAI_API_KEY;
        this.cache = new Map(); // Simple in-memory cache
        if (this.apiKey) {
            this.openai = new OpenAI({ apiKey: this.apiKey });
        }
    }

    // 1. INTENT DETECTION (Strict JSON)
    async analyze(text, context = {}) {
        if (!this.openai) {
            console.warn("OpenAI API Key missing. Falling back...");
            return null;
        }

        console.log(`[LLMService] Analyze(Real): "${text}"`);

        // Check cache
        if (this.cache.has(text)) {
            console.log(`[LLMService] Cache Hit for: "${text}"`);
            return this.cache.get(text);
        }

        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    { role: "user", content: text }
                ],
                response_format: { type: "json_object" }
            });
            const result = JSON.parse(response.choices[0].message.content);
            console.log(`[LLMService] Result: `, result);
            this.cache.set(text, result); // Cache the result
            return result;
        } catch (error) {
            console.error("[LLMService] Error:", error.message);
            return null;
        }
    }

    // 2. CONVERSATION GENERATION (Free Text)
    async generateText(systemPrompt, userPrompt) {
        if (!this.openai) return null;

        console.log(`[LLMService] GenerateText: "${userPrompt.substring(0, 50)}..."`);

        const cacheKey = `GEN:${userPrompt}`;
        if (this.cache.has(cacheKey)) {
            console.log(`[LLMService] Cache Hit (Gen)`);
            return this.cache.get(cacheKey);
        }
        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ]
            });
            const result = response.choices[0].message.content;
            console.log(`[LLMService] Gen Result: "${result.substring(0, 50)}..."`);
            this.cache.set(cacheKey, result);
            return result;
        } catch (error) {
            console.error("[LLMService] Gen Error:", error.message);
            return null;
        }
    }
}

module.exports = new LLMService();

