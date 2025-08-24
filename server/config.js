export const config = {
    server: {
        port: process.env.PORT || 3000,
        host: process.env.HOST || 'localhost',
        timeouts: {
            response: 120000, // 2 minutes
            socketInactivity: 1800000, // 30 minutes
            forcedShutdown: 5000 // 5 seconds
        },
        cleanup: {
            interval: 900000 // 15 minutes
        }
    },
    llm: {
        baseURL: process.env.LLM_BASE_URL || 'http://localhost:1234/v1',
        maxRetries: 3,
        retryDelay: 2000
    },
    security: {
        maxMessageSize: 4096, // 4KB
        rateLimit: {
            windowMs: 60000, // 1 minute
            maxRequests: 30 // requests per window
        },
        cors: {
            origin: process.env.NODE_ENV === 'production'
                ? process.env.ALLOWED_ORIGIN
                : "*"
        }
    }
};