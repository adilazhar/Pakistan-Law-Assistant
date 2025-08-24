import axios from 'axios';
import { EventEmitter } from 'events';

class LLMClient extends EventEmitter {
    constructor(baseURL = 'http://localhost:1234/v1') {
        super();
        this.baseURL = baseURL;
        this.model = 'mistral-7b-instruct-v0.3';
        this.maxRetries = 3;
        this.retryDelay = 2000; // 2 seconds
    }

    // *Alternate Constructor For Using the llm on the Gaming Pc*
    // constructor(baseURL = 'http://192.168.1.125:1234/v1') {
    //     super();
    //     this.baseURL = baseURL;
    //     this.model = 'mistral-7b-instruct-v0.3';
    //     this.maxRetries = 3;
    //     this.retryDelay = 2000; // 2 seconds
    // }

    // Validate and sanitize message roles
    sanitizeMessages(messages) {
        return messages.map(msg => ({
            role: msg.role === 'system' ? 'user' : msg.role,
            content: msg.content
        }));
    }

    async generateResponse(prompt, context = []) {
        // Prepare messages with validated roles
        const messages = [
            {
                role: 'user',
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

        // Sanitize messages
        const sanitizedMessages = this.sanitizeMessages(messages);

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const response = await axios.post(
                    `${this.baseURL}/chat/completions`,
                    {
                        model: this.model,
                        messages: sanitizedMessages,
                        temperature: 0.3,
                        max_tokens: 300,
                        stream: false
                    },
                    {
                        headers: { 'Content-Type': 'application/json' }
                    }
                );

                // Check if the response has the expected structure
                if (response.data.choices && response.data.choices[0] && response.data.choices[0].message) {
                    return response.data.choices[0].message.content;
                } else {
                    throw new Error('Unexpected response structure from LLM');
                }
            } catch (error) {
                console.error(`LLM request attempt ${attempt} failed:`, error.message);

                // Log more detailed error information
                if (error.response) {
                    console.error('Error response data:', error.response.data);
                    console.error('Error response status:', error.response.status);
                    console.error('Error response headers:', error.response.headers);
                }

                if (attempt === this.maxRetries) {
                    throw new Error(`Failed to connect to LLM after multiple attempts: ${error.message}`);
                }

                // Wait before retrying
                await new Promise(resolve => setTimeout(resolve, this.retryDelay));
            }
        }
    }
}

export default LLMClient;
