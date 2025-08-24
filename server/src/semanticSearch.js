import axios from 'axios';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SemanticSearch {
    constructor(dbPath = path.resolve(__dirname, '../database/legal_qa.db')) {
        this.dbPath = dbPath;
        this.embeddingEndpoint = 'http://localhost:11434/v1/embeddings';
        this.embeddingModel = 'nomic-embed-text';
    }

    async embedQuery(query) {
        try {
            const response = await axios.post(this.embeddingEndpoint, {
                model: this.embeddingModel,
                input: query
            });

            return response.data.data[0].embedding;
        } catch (error) {
            console.error('Embedding generation error:', error.message);
            throw error;
        }
    }

    async searchQuestions(query, threshold = 0.7, limit = 10) {
        const db = await open({
            filename: this.dbPath,
            driver: sqlite3.Database
        });

        try {
            const queryEmbedding = await this.embedQuery(query);

            // Retrieve all questions with existing embeddings
            const rows = await db.all('SELECT id, question, answer, embedding FROM legal_qa WHERE embedding IS NOT NULL');

            // Compute similarities and filter
            const similarityScores = rows.map(row => ({
                ...row,
                similarity: this.cosineSimilarity(
                    queryEmbedding,
                    JSON.parse(row.embedding)
                )
            })).filter(r => r.similarity >= threshold)
                .sort((a, b) => b.similarity - a.similarity)
                .slice(0, limit);

            return similarityScores;
        } catch (error) {
            console.error('Semantic search error:', error);
            return [];
        } finally {
            await db.close();
        }
    }

    cosineSimilarity(a, b) {
        const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
        const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
        const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));

        return dotProduct / (magnitudeA * magnitudeB);
    }

    // New method to generate and store embeddings for all questions
    async generateAndStoreEmbeddings() {
        const db = await open({
            filename: this.dbPath,
            driver: sqlite3.Database
        });

        try {
            // Fetch all questions without embeddings
            const rows = await db.all('SELECT id, question FROM legal_qa WHERE embedding IS NULL');

            for (const row of rows) {
                const embedding = await this.embedQuery(row.question);

                // Store the embedding as a JSON string
                await db.run(
                    'UPDATE legal_qa SET embedding = ? WHERE id = ?',
                    [JSON.stringify(embedding), row.id]
                );
            }

            console.log(`Generated embeddings for ${rows.length} questions.`);
        } catch (error) {
            console.error('Embedding generation error:', error);
        } finally {
            await db.close();
        }
    }

    async addNewDataWithEmbedding(question, answer) {
        const db = await open({
            filename: this.dbPath,
            driver: sqlite3.Database
        });

        try {
            const embedding = await this.embedQuery(question);
            await db.run(
                'INSERT INTO legal_qa (question, answer, embedding) VALUES (?, ?, ?)',
                [question, answer, JSON.stringify(embedding)]
            );
            return true;
        } catch (error) {
            console.error('Error adding new data:', error);
            return false;
        } finally {
            await db.close();
        }
    }
}

export default SemanticSearch;