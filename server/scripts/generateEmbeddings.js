import { fileURLToPath } from 'url';
import path from 'path';
import SemanticSearch from '../src/semanticSearch.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
    const semanticSearch = new SemanticSearch();

    try {
        await semanticSearch.generateAndStoreEmbeddings();
        console.log('Embeddings generation completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error generating embeddings:', error);
        process.exit(1);
    }
}

main();