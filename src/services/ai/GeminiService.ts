import { GoogleGenerativeAI } from '@google/generative-ai';
import { EmailDocument, EmailCategory } from '@/types/email.js';
import { createChildLogger } from '@/utils/logger.js';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private embeddingModel: any;
  private logger = createChildLogger('GeminiService');

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ 
      model: process.env.GEMINI_MODEL || 'gemini-1.5-pro-latest'
    });
    this.embeddingModel = this.genAI.getGenerativeModel({
      model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004'
    });
  }

  async categorizeEmail(email: EmailDocument): Promise<{ category: EmailCategory; confidence: number }> {
    try {
      const systemInstruction = `You are an expert email classifier. Your task is to analyze the provided email text and categorize it into one of the following labels: Interested, Meeting Booked, Not Interested, Spam, or Out of Office.

Rules:
- "Interested": Email shows genuine interest in the product/service, asks questions, requests more information, or expresses positive sentiment
- "Meeting Booked": Email confirms a meeting, appointment, or call scheduling
- "Not Interested": Email explicitly declines, unsubscribes, or shows disinterest
- "Spam": Email is clearly promotional spam, phishing, or irrelevant content
- "Out of Office": Automated out-of-office reply or vacation message

Respond only with valid JSON in this exact format:
{"category": "one_of_the_five_categories", "confidence": 0.95}`;

      const emailText = `Subject: ${email.subject}\nFrom: ${email.from}\nBody: ${email.body}`;

      const result = await this.model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [{ text: systemInstruction + '\n\nEmail to classify:\n' + emailText }]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              category: {
                type: "STRING",
                enum: ["Interested", "Meeting Booked", "Not Interested", "Spam", "Out of Office"]
              },
              confidence: {
                type: "NUMBER"
              }
            },
            required: ["category", "confidence"]
          }
        }
      });

      const response = JSON.parse(result.response.text());
      
      this.logger.debug(`Email ${email.id} categorized as ${response.category} with confidence ${response.confidence}`);
      
      return {
        category: response.category as EmailCategory,
        confidence: response.confidence
      };

    } catch (error) {
      this.logger.error('Error categorizing email:', error);
      // Return default category on error
      return {
        category: 'Uncategorized' as EmailCategory,
        confidence: 0.0
      };
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const result = await this.embeddingModel.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      this.logger.error('Error generating embedding:', error);
      throw error;
    }
  }

  async generateSuggestedReply(
    originalEmail: EmailDocument, 
    relevantContexts: string[]
  ): Promise<string> {
    try {
      const systemInstruction = `You are a helpful AI assistant that writes professional, relevant email replies. You have access to context about products, services, and company information. Your task is to draft a professional and helpful reply based on the original email and the provided context.

Guidelines:
- Be professional and courteous
- Keep responses concise but informative
- Use the provided context to give accurate information
- If you don't have enough context, politely ask for clarification
- Include relevant links or information from the context when appropriate
- Match the tone of the original email appropriately`;

      const contextText = relevantContexts.join('\n\n');
      const originalEmailText = `Subject: ${originalEmail.subject}\nFrom: ${originalEmail.from}\nBody: ${originalEmail.body}`;

      const prompt = `${systemInstruction}

CONTEXT:
${contextText}

ORIGINAL EMAIL:
${originalEmailText}

Please draft a professional reply based ONLY on the context provided and the original email. Be concise and helpful.`;

      const result = await this.model.generateContent(prompt);
      const reply = result.response.text();

      this.logger.debug(`Generated reply for email ${originalEmail.id}`);
      
      return reply;

    } catch (error) {
      this.logger.error('Error generating suggested reply:', error);
      throw error;
    }
  }

  async batchCategorizeEmails(emails: EmailDocument[]): Promise<Array<{ id: string; category: EmailCategory; confidence: number }>> {
    const results = [];
    
    // Process in batches to avoid rate limits
    const batchSize = 5;
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      const batchPromises = batch.map(async (email) => {
        const result = await this.categorizeEmail(email);
        return { id: email.id, ...result };
      });

      const batchResults = await Promise.allSettled(batchPromises);
      
      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          this.logger.error('Error in batch categorization:', result.reason);
        }
      }

      // Add delay between batches to respect rate limits
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }
}