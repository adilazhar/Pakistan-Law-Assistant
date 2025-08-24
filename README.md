# Pakistan Law Assistant

## Overview

A full-stack conversational AI platform that provides users with real-time, context-aware answers to questions about Pakistani law. The application uses a sophisticated backend that combines semantic search over a local SQLite knowledge base with an LLM (Mistral API) to generate accurate and relevant responses.

## Features

- **Conversational AI**: Ask legal questions in natural language and receive AI-generated answers.
- **Semantic Search**: Finds the most relevant legal documents from a local knowledge base to provide context to the AI.
- **Real-time Communication**: Utilizes WebSockets for a responsive, real-time chat experience.
- **Streaming Responses**: Displays AI-generated answers with a typewriter effect for an enhanced user experience.
- **Cross-Platform**: Built with Flutter to run seamlessly on mobile, web, and desktop from a single codebase.

## Tech Stack

- **Frontend**: Flutter, Dart, Riverpod
- **Backend**: Node.js, Socket.IO
- **Database**: SQLite (for vector embeddings)
- **AI**: Mistral API, Semantic Search
