const ConfigService = require('./configService');

class SessionManager {
    constructor() {
        this.store = new Map(); // Default: In-Memory
        this.isRedis = process.env.SESSION_STORE === 'redis';

        if (this.isRedis) {
            console.log('[SessionManager] Initializing Redis Connection (Mock)...');
            // this.redis = require('redis').createClient(...)
        }
    }

    /**
     * Retrieve session data by ID.
     */
    async get(sessionId) {
        if (this.isRedis) {
            // return await this.redis.get(sessionId);
            return null;
        }
        return this.store.get(sessionId) || null;
    }

    /**
     * Create or Update session data.
     */
    async save(sessionId, data) {
        if (this.isRedis) {
            // await this.redis.set(sessionId, JSON.stringify(data));
            return;
        }
        this.store.set(sessionId, data);
    }

    /**
     * Initialize a new session if one doesn't exist.
     */
    async init(sessionId) {
        const existing = await this.get(sessionId);
        if (existing) return existing;

        const newSession = { step: 'START', data: {}, timestamp: Date.now() };
        await this.save(sessionId, newSession);
        return newSession;
    }

    /**
     * Delete a session (optional, e.g. after call ends)
     */
    async delete(sessionId) {
        this.store.delete(sessionId);
    }
}

module.exports = new SessionManager();
