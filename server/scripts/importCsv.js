import { fileURLToPath } from 'url';
import path from 'path';
import { importCsvData } from '../src/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
    try {
        await importCsvData();
        console.log('CSV data import completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error importing CSV data:', error);
        process.exit(1);
    }
}

main();