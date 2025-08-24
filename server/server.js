import ChatServer from './src/chatServer.js';
import dotenv from 'dotenv';

dotenv.config();

// TODO: Make Sure to Prepare the db
// TODO: Connect To Internet
// TODO: Make Sure Ollama Is Ruunning by going to http://localhost:11434/
try {
    const server = new ChatServer();
    server.initialize();  // Set up socket event handlers
    server.start();      // Start listening on the configured port
} catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
}