import { createServer } from 'http';
import { Server } from 'socket.io';
import SemanticSearch from './semanticSearch.js';
import { config } from '../config.js';
import logger from '../utils/logger.js';
import metrics from '../utils/metrics.js';
import MistralClient from './mistralClient.js';

class ChatServer {
    constructor() {
        this.semanticSearch = new SemanticSearch();
        // TODO: Setup the Mistral Client Instead of the local one
        this.llmClient = new MistralClient(process.env.MISTRAL_API_KEY);
        this.activeConnections = new Map();
        this.rateLimits = new Map();
        this.setupServer();
        this.setupShutdownHandlers();
    }

    setupServer() {
        this.httpServer = createServer();
        this.io = new Server(this.httpServer, {
            cors: config.security.cors,
            maxHttpBufferSize: config.security.maxMessageSize
        });
    }

    validateMessage(message) {
        if (!message || typeof message !== 'string') {
            throw new Error('Invalid message format');
        }
        if (message.length > config.security.maxMessageSize) {
            throw new Error('Message exceeds size limit');
        }
        return message.trim();
    }

    checkRateLimit(socketId) {
        const now = Date.now();
        const userLimit = this.rateLimits.get(socketId) || {
            count: 0,
            windowStart: now
        };

        if (now - userLimit.windowStart > config.security.rateLimit.windowMs) {
            userLimit.count = 0;
            userLimit.windowStart = now;
        }

        userLimit.count++;
        this.rateLimits.set(socketId, userLimit);

        if (userLimit.count > config.security.rateLimit.maxRequests) {
            throw new Error('Rate limit exceeded');
        }
    }

    async handleChatMessage(socket, message) {
        const startTime = Date.now();
        try {
            // Validate and rate limit
            this.checkRateLimit(socket.id);
            const validatedMessage = this.validateMessage(message);

            // Update connection activity
            this.activeConnections.get(socket.id).lastActive = new Date();

            // Process message with timeout handling
            socket.emit('status', { type: 'searching' });
            const similarQuestions = await Promise.race([
                this.semanticSearch.searchQuestions(validatedMessage),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Search timeout')), config.server.timeouts.response)
                )
            ]);

            socket.emit('status', { type: 'generating' });
            const response = await Promise.race([
                this.llmClient.generateResponse(validatedMessage, similarQuestions),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Generation timeout')), config.server.timeouts.response)
                )
            ]);

            socket.emit('response', { message: response });

            // Update metrics
            metrics.updateResponseTime(Date.now() - startTime);

        } catch (error) {
            metrics.incrementErrors();
            logger.error('Message handling error', {
                socketId: socket.id,
                error: error.message,
                stack: error.stack
            });

            socket.emit('error', {
                type: error.name,
                message: error.message,
                code: error.code || 'UNKNOWN_ERROR'
            });
        }
    }

    async cleanupInactiveConnections() {
        const now = new Date();
        let cleaned = 0;

        for (const [socketId, connection] of this.activeConnections) {
            if (now - connection.lastActive > config.server.timeouts.socketInactivity) {
                const socket = this.io.sockets.sockets.get(socketId);
                if (socket) {
                    socket.disconnect(true);
                }
                this.activeConnections.delete(socketId);
                this.rateLimits.delete(socketId);
                cleaned++;
            }
        }

        if (cleaned > 0) {
            logger.info(`Cleaned up ${cleaned} inactive connections`);
        }
    }

    setupShutdownHandlers() {
        const shutdown = async (signal) => {
            logger.info(`Received ${signal}. Starting graceful shutdown...`);

            // Stop accepting new connections
            this.httpServer.close(() => {
                logger.info('HTTP server closed');
            });

            // Disconnect all clients
            for (const [socketId, socket] of this.io.sockets.sockets) {
                socket.disconnect(true);
            }

            // Force shutdown after timeout
            setTimeout(() => {
                logger.error('Forced shutdown after timeout');
                process.exit(1);
            }, config.server.timeouts.forcedShutdown);

            // Cleanup and exit
            try {
                // Add any cleanup tasks here (e.g., closing database connections)
                logger.info('Cleanup completed');
                process.exit(0);
            } catch (error) {
                logger.error('Error during cleanup', error);
                process.exit(1);
            }
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }

    initialize() {
        this.io.on('connection', (socket) => {
            logger.info('Client connected', { socketId: socket.id });

            // Initialize connection tracking
            this.activeConnections.set(socket.id, {
                connectedAt: new Date(),
                lastActive: new Date()
            });
            metrics.updateActiveConnections(this.activeConnections.size);

            // Set up event handlers
            socket.on('message', async (message) => {
                await this.handleChatMessage(socket, message);
            });

            socket.on('ping', () => {
                socket.emit('pong', { timestamp: Date.now() });
            });

            socket.on('disconnect', () => {
                logger.info('Client disconnected', { socketId: socket.id });
                this.activeConnections.delete(socket.id);
                this.rateLimits.delete(socket.id);
                metrics.updateActiveConnections(this.activeConnections.size);
            });
        });

        // Start cleanup interval
        setInterval(() => this.cleanupInactiveConnections(), config.server.cleanup.interval);
    }

    start() {
        const port = config.server.port;
        this.httpServer.listen(port, () => {
            logger.info(`Server running on port ${port}`);
        });
    }
}

export default ChatServer;