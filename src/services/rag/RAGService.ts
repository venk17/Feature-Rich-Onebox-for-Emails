import { EmailDocument, SuggestedReply } from '@/types/email.js';
import { RAGQuery, RAGResult } from '@/types/rag.js';
import { VectorService } from './VectorService.js';
import { GeminiService } from '@/services/ai/GeminiService.js';
import { createChildLogger } from '@/utils/logger.js';

export class RAGService {
  private vectorService: VectorService;
  private geminiService: GeminiService;
  private logger = createChildLogger('RAGService');

  constructor() {
    this.vectorService = new VectorService();
    this.geminiService = new GeminiService();
  }

  async generateSuggestedReply(email: EmailDocument, topK: number = 3): Promise<SuggestedReply> {
    try {
      // Step 1: Create search query from original email
      const searchQuery = `${email.subject} ${email.body}`.substring(0, 1000);
      
      // Step 2: Search for relevant contexts
      const similarContexts = await this.vectorService.searchSimilarContexts(searchQuery, topK);
      
      // Step 3: Extract context strings
      const contextStrings = similarContexts.map(ctx => 
        `${ctx.payload.title}: ${ctx.payload.content}`
      );
      
      const sources = similarContexts.map(ctx => ctx.payload.title);
      
      // Step 4: Generate reply using LLM with context
      const suggestedContent = await this.geminiService.generateSuggestedReply(
        email, 
        contextStrings
      );

      // Step 5: Calculate confidence based on similarity scores
      const avgScore = similarContexts.length > 0 
        ? similarContexts.reduce((sum, ctx) => sum + ctx.score, 0) / similarContexts.length 
        : 0;

      const suggestedReply: SuggestedReply = {
        originalEmailId: email.id,
        suggestedContent,
        confidence: avgScore,
        contextUsed: sources,
        generatedAt: new Date()
      };

      this.logger.info(`Generated suggested reply for email ${email.id}`);
      return suggestedReply;

    } catch (error) {
      this.logger.error('Error generating suggested reply:', error);
      throw error;
    }
  }

  async queryWithRAG(query: RAGQuery): Promise<RAGResult> {
    try {
      // Search for relevant contexts
      const similarContexts = await this.vectorService.searchSimilarContexts(
        query.query, 
        query.topK || 3
      );

      // Extract context strings
      const contextStrings = similarContexts.map(ctx => 
        `${ctx.payload.title}: ${ctx.payload.content}`
      );

      // Create a mock email object for the LLM generation
      const mockEmail: EmailDocument = {
        id: 'query',
        messageId: 'query',
        accountId: 'system',
        folder: 'QUERY',
        subject: 'Query',
        body: query.originalEmail || query.query,
        from: 'user@example.com',
        to: [],
        date: new Date(),
        aiCategory: 'Uncategorized',
        indexedAt: new Date(),
        processed: true,
        uid: 0,
        flags: []
      };

      // Generate response
      const suggestedReply = await this.geminiService.generateSuggestedReply(
        mockEmail,
        contextStrings
      );

      const avgScore = similarContexts.length > 0
        ? similarContexts.reduce((sum, ctx) => sum + ctx.score, 0) / similarContexts.length
        : 0;

      const result: RAGResult = {
        contexts: similarContexts.map(ctx => ctx.payload),
        suggestedReply,
        confidence: avgScore,
        sources: similarContexts.map(ctx => ctx.payload.title)
      };

      this.logger.debug('RAG query completed');
      return result;

    } catch (error) {
      this.logger.error('Error processing RAG query:', error);
      throw error;
    }
  }

  async initializeKnowledgeBase(): Promise<void> {
    try {
      await this.vectorService.initializeDefaultContexts();
      this.logger.info('Knowledge base initialized');
    } catch (error) {
      this.logger.error('Error initializing knowledge base:', error);
      throw error;
    }
  }
}