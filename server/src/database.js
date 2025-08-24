import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.resolve(__dirname, '../database');
const DB_PATH = path.join(DB_DIR, 'legal_qa.db');

async function initDatabase() {
    if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
    }

    const db = await open({
        filename: DB_PATH,
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS legal_qa (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            embedding TEXT
        )
    `);

    console.log('Database initialized successfully.');
    await db.close();
}

async function importCsvData() {
    const db = await open({
        filename: DB_PATH,
        driver: sqlite3.Database
    });

    const csvPath = path.resolve(__dirname, '../data/initial_data.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf8');

    // Modified parsing options to handle quotes better
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,  // Allow quotes in fields
        escape: '\\',        // Use backslash as escape character
        relaxColumnCount: true,  // Allow varying column counts
        trim: true          // Trim whitespace from fields
    });

    const insertStmt = await db.prepare('INSERT INTO legal_qa (question, answer) VALUES (?, ?)');

    try {
        for (const record of records) {
            // Clean the data before insertion
            const question = record.Question?.trim() || '';
            const answer = record.Answer?.trim() || '';

            if (question && answer) {
                await insertStmt.run(question, answer);
            } else {
                console.warn('Skipping invalid record:', record);
            }
        }
    } catch (error) {
        console.error('Error inserting record:', error);
        throw error;
    } finally {
        await insertStmt.finalize();
        await db.close();
    }

    console.log(`Imported ${records.length} records successfully.`);
}

async function checkDuplicates(questions) {
    const db = await open({
        filename: DB_PATH,
        driver: sqlite3.Database
    });

    const duplicates = [];
    for (const question of questions) {
        const existing = await db.get('SELECT question FROM legal_qa WHERE question = ?', [question]);
        if (existing) {
            duplicates.push(question);
        }
    }

    await db.close();
    return duplicates;
}

export { initDatabase, importCsvData, checkDuplicates };