import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import SemanticSearch from '../src/semanticSearch.js';
import { checkDuplicates } from '../src/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importNewData(csvFilePath) {
    const semanticSearch = new SemanticSearch();

    try {
        // Read and parse CSV
        const csvContent = fs.readFileSync(csvFilePath, 'utf8');
        const records = parse(csvContent, { columns: true });

        // Check for duplicates
        const questions = records.map(r => r.Question);
        const duplicates = await checkDuplicates(questions);

        if (duplicates.length > 0) {
            console.log('Found duplicates:', duplicates);
            console.log('Skipping duplicate entries...');
        }

        // Process non-duplicate records
        let added = 0;
        for (const record of records) {
            if (!duplicates.includes(record.Question)) {
                await semanticSearch.addNewDataWithEmbedding(record.Question, record.Answer);
                added++;
            }
        }

        console.log(`Successfully added ${added} new records with embeddings.`);
        console.log(`Skipped ${duplicates.length} duplicate records.`);
    } catch (error) {
        console.error('Error importing new data:', error);
        process.exit(1);
    }
}

// Get CSV path from command line argument
const csvPath = process.argv[2];
if (!csvPath) {
    console.error('Please provide a CSV file path');
    process.exit(1);
}

importNewData(path.resolve(csvPath));
