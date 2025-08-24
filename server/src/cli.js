import inquirer from 'inquirer';
import chalk from 'chalk';
import SemanticSearch from './semanticSearch.js';
import MistralClient from './mistralClient.js';
import dotenv from 'dotenv';

dotenv.config();

class PakistaniLawAssistant {
    constructor() {
        this.semanticSearch = new SemanticSearch();
        this.llmClient = new MistralClient(process.env.MISTRAL_API_KEY);
    }


    async streamText(text, delay = 150) {
        const words = text.split(' ');
        for (let word of words) {
            process.stdout.write(chalk.white(word + ' '));
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        console.log('\n'); // New line after streaming
    }

    async start() {
        console.log(chalk.green('🏛️  Pakistani Law Assistant 🏛️'));

        while (true) {
            // Ask the user for their legal question
            const { query } = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'query',
                    message: 'Enter your legal question (or type "exit" to quit):',
                }
            ]);

            if (query.toLowerCase() === 'exit') break; // Exit if the user types "exit"

            try {
                console.log(chalk.blue('🔍 Searching the database...'));
                const similarQuestions = await this.semanticSearch.searchQuestions(query);

                console.log(chalk.yellow('📚 Generating a comprehensive response...'));

                // Display similar questions found with their answers
                console.log(chalk.cyan('\nSimilar questions found:'));
                similarQuestions.forEach((q, index) => {
                    console.log(chalk.cyan(`${index + 1}. Question: ${q.question}`));
                    console.log(chalk.cyan(`   Answer: ${q.answer || 'No answer available'}`));
                });

                // Fetch response without streaming
                const response = await this.llmClient.generateResponse(query, similarQuestions);

                // Display the response with streaming effect
                console.log(chalk.green('\n📜 Response:'));
                await this.streamText(response);
            } catch (error) {
                console.error(chalk.red(`Error: ${error.message}`));
                console.log(chalk.yellow('You can try again or type "exit" to quit.'));
            }
        }

        console.log(chalk.green('Exiting Pakistani Law Assistant. 👋'));
    }
}

const assistant = new PakistaniLawAssistant();
assistant.start();
