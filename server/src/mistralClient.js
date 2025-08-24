import axios from 'axios';
import { EventEmitter } from 'events';

class MistralClient extends EventEmitter {
    constructor(apiKey) {
        super();
        this.baseURL = 'https://api.mistral.ai/v1';
        this.apiKey = apiKey;
        this.model = 'mistral-large-latest';  // or 'mistral-small', 'mistral-large' depending on your needs
        this.maxRetries = 3;
        this.retryDelay = 2000; // 2 seconds
    }

    async generateResponse(prompt, context = []) {
        // Prepare messages with system prompt
        const messages = [
            {
                role: 'system',
                content: 'You are a focused legal assistant. Follow these rules strictly:\n1. Generate a relevant response for the user prompt by utilizing the provided context.Only answer from the provided context - do not add external information\n2. Use simple, clear English\n3. Keep responses concise and direct\n4. If the answer cannot be found in the context, say "I cannot find this information in our database"\n5. Do not make assumptions or hallucinate information\n6. Do not provide legal advice beyond explaining what is in the context'
            },
            {
                role: 'user',
                content: 'Here is the relevant context for your reference:\n' +
                    context.map((item, index) => {
                        const qNumber = index + 1;
                        return `Q${qNumber}: ${item.question}\nA: ${item.answer || ''}`;
                    }).join('\n\n')
            },
            { role: 'user', content: prompt }
        ];

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const response = await axios.post(
                    `${this.baseURL}/chat/completions`,
                    {
                        model: this.model,
                        messages: messages,
                        temperature: 0.3,
                        // max_tokens: 300
                        stream: false
                    },
                    {
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${this.apiKey}`
                        }
                    }
                );

                // Check if the response has the expected structure
                if (response.data.choices && response.data.choices[0] && response.data.choices[0].message) {
                    return response.data.choices[0].message.content;
                } else {
                    throw new Error('Unexpected response structure from Mistral API');
                }
            } catch (error) {
                console.error(`Mistral API request attempt ${attempt} failed:`, error.message);

                // Log more detailed error information
                if (error.response) {
                    console.error('Error response data:', error.response.data);
                    console.error('Error response status:', error.response.status);
                    console.error('Error response headers:', error.response.headers);
                }

                if (attempt === this.maxRetries) {
                    throw new Error(`Failed to connect to Mistral API after multiple attempts: ${error.message}`);
                }

                // Wait before retrying
                await new Promise(resolve => setTimeout(resolve, this.retryDelay));
            }
        }
    }
}

export default MistralClient;