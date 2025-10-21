import { qdrantClient } from '@/config/database.js';
import { ProductContext, VectorSearchResult } from '@/types/rag.js';
import { GeminiService } from '@/services/ai/GeminiService.js';
import { createChildLogger } from '@/utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

export class VectorService {
  private logger = createChildLogger('VectorService');
  private geminiService: GeminiService;
  private collectionName = 'product_context';

  constructor() {
    this.geminiService = new GeminiService();
  }

  async addProductContext(context: Omit<ProductContext, 'id' | 'embedding' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const id = uuidv4();
      const embedding = await this.geminiService.generateEmbedding(
        `${context.title}\n${context.content}\n${context.tags.join(' ')}`
      );

      const productContext: ProductContext = {
        ...context,
        id,
        embedding,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await qdrantClient.upsert(this.collectionName, {
        wait: true,
        points: [
          {
            id,
            vector: embedding,
            payload: {
              title: context.title,
              content: context.content,
              category: context.category,
              tags: context.tags,
              createdAt: productContext.createdAt.toISOString(),
              updatedAt: productContext.updatedAt.toISOString()
            }
          }
        ]
      });

      this.logger.info(`Added product context: ${context.title}`);
      return id;

    } catch (error) {
      this.logger.error('Error adding product context:', error);
      throw error;
    }
  }

  async searchSimilarContexts(query: string, topK: number = 3): Promise<VectorSearchResult[]> {
    try {
      const queryEmbedding = await this.geminiService.generateEmbedding(query);

      const searchResult = await qdrantClient.search(this.collectionName, {
        vector: queryEmbedding,
        limit: topK,
        with_payload: true
      });

      const results: VectorSearchResult[] = searchResult.map((result: any) => ({
        id: result.id,
        score: result.score,
        payload: {
          id: result.id,
          title: result.payload.title,
          content: result.payload.content,
          category: result.payload.category,
          tags: result.payload.tags,
          createdAt: new Date(result.payload.createdAt),
          updatedAt: new Date(result.payload.updatedAt)
        }
      }));

      this.logger.debug(`Found ${results.length} similar contexts for query`);
      return results;

    } catch (error) {
      this.logger.error('Error searching similar contexts:', error);
      throw error;
    }
  }

  async updateProductContext(id: string, updates: Partial<ProductContext>): Promise<void> {
    try {
      const existing = await this.getProductContext(id);
      if (!existing) {
        throw new Error(`Product context not found: ${id}`);
      }

      const updated = { ...existing, ...updates, updatedAt: new Date() };
      
      // Generate new embedding if content changed
      let embedding = existing.embedding;
      if (updates.title || updates.content || updates.tags) {
        embedding = await this.geminiService.generateEmbedding(
          `${updated.title}\n${updated.content}\n${updated.tags.join(' ')}`
        );
      }

      await qdrantClient.upsert(this.collectionName, {
        wait: true,
        points: [
          {
            id,
            vector: embedding,
            payload: {
              title: updated.title,
              content: updated.content,
              category: updated.category,
              tags: updated.tags,
              createdAt: updated.createdAt.toISOString(),
              updatedAt: updated.updatedAt.toISOString()
            }
          }
        ]
      });

      this.logger.info(`Updated product context: ${id}`);

    } catch (error) {
      this.logger.error('Error updating product context:', error);
      throw error;
    }
  }

  async deleteProductContext(id: string): Promise<void> {
    try {
      await qdrantClient.delete(this.collectionName, {
        wait: true,
        points: [id]
      });

      this.logger.info(`Deleted product context: ${id}`);

    } catch (error) {
      this.logger.error('Error deleting product context:', error);
      throw error;
    }
  }

  async getProductContext(id: string): Promise<ProductContext | null> {
    try {
      const result = await qdrantClient.retrieve(this.collectionName, {
        ids: [id],
        with_payload: true
      });

      if (!result || result.length === 0) {
        return null;
      }

      const point = result[0];
      return {
        id: point.id as string,
        title: point.payload?.title as string,
        content: point.payload?.content as string,
        category: point.payload?.category as string,
        tags: point.payload?.tags as string[],
        createdAt: new Date(point.payload?.createdAt as string),
        updatedAt: new Date(point.payload?.updatedAt as string)
      };

    } catch (error) {
      this.logger.error('Error getting product context:', error);
      throw error;
    }
  }

  async getAllProductContexts(): Promise<ProductContext[]> {
    try {
      const result = await qdrantClient.scroll(this.collectionName, {
        limit: 1000,
        with_payload: true
      });

      return result.points.map((point: any) => ({
        id: point.id,
        title: point.payload.title,
        content: point.payload.content,
        category: point.payload.category,
        tags: point.payload.tags,
        createdAt: new Date(point.payload.createdAt),
        updatedAt: new Date(point.payload.updatedAt)
      }));

    } catch (error) {
      this.logger.error('Error getting all product contexts:', error);
      throw error;
    }
  }

  async initializeDefaultContexts(): Promise<void> {
    try {
      const defaultContexts = [
        {
          title: "Meeting Booking",
          content: "You can book a meeting with our sales team using this link: https://calendly.com/reachinbox-demo. We offer 30-minute demo sessions where we'll show you how ReachInbox can transform your email outreach campaigns.",
          category: "meeting" as const,
          tags: ["meeting", "demo", "sales", "booking"]
        },
        {
          title: "Product Features",
          content: "ReachInbox offers advanced email automation, AI-powered personalization, real-time analytics, and seamless integrations with popular CRM platforms. Our platform helps increase email open rates by up to 40% and response rates by 25%.",
          category: "product" as const,
          tags: ["features", "automation", "AI", "analytics"]
        },
        {
          title: "Pricing Information",
          content: "Our pricing starts at $29/month for the Starter plan (up to 1,000 emails), $79/month for Professional (up to 5,000 emails), and $199/month for Enterprise (unlimited emails with priority support). All plans include a 14-day free trial.",
          category: "pricing" as const,
          tags: ["pricing", "plans", "trial", "cost"]
        },
        {
          title: "Integration Support",
          content: "ReachInbox integrates seamlessly with Salesforce, HubSpot, Pipedrive, Gmail, Outlook, and 50+ other platforms. Our API documentation and support team can help you set up custom integrations within 24 hours.",
          category: "product" as const,
          tags: ["integrations", "API", "CRM", "platforms"]
        },
        {
          title: "Support and Onboarding",
          content: "We provide comprehensive onboarding with dedicated success managers, video tutorials, live chat support, and weekly group training sessions. Our support team responds within 2 hours during business hours.",
          category: "general" as const,
          tags: ["support", "onboarding", "training", "help"]
        }
      ];

      for (const context of defaultContexts) {
        await this.addProductContext(context);
      }

      this.logger.info('Default product contexts initialized');

    } catch (error) {
      this.logger.error('Error initializing default contexts:', error);
      throw error;
    }
  }
}