import { EmailDocument } from '@/types/email.js';
import { SearchService } from './search/SearchService.js';
import { GeminiService } from './ai/GeminiService.js';
import { WebhookService } from './webhook/WebhookService.js';
import { createChildLogger } from '@/utils/logger.js';

export class EmailProcessingService {
  private searchService: SearchService;
  private geminiService: GeminiService;
  private webhookService: WebhookService;
  private logger = createChildLogger('EmailProcessingService');

  constructor() {
    this.searchService = new SearchService();
    this.geminiService = new GeminiService();
    this.webhookService = new WebhookService();
  }

  async processNewEmail(email: EmailDocument): Promise<void> {
    try {
      this.logger.info(`Processing new email: ${email.id}`);

      // Step 1: Index email in Elasticsearch
      await this.searchService.indexEmail(email);
      
      // Step 2: AI Categorization
      const { category, confidence } = await this.geminiService.categorizeEmail(email);
      
      // Step 3: Update email with AI category
      await this.searchService.updateEmail(email.id, {
        aiCategory: category,
        confidence,
        processed: true
      });

      this.logger.info(`Email ${email.id} categorized as ${category} with confidence ${confidence}`);

      // Step 4: Handle "Interested" emails
      if (category === 'Interested') {
        await this.webhookService.processInterestedLead({
          ...email,
          aiCategory: category,
          confidence
        });
      }

      this.logger.info(`Successfully processed email: ${email.id}`);

    } catch (error) {
      this.logger.error(`Error processing email ${email.id}:`, error);
      
      // Mark email as processed even if there was an error to avoid reprocessing
      try {
        await this.searchService.updateEmail(email.id, {
          processed: true,
          aiCategory: 'Uncategorized'
        });
      } catch (updateError) {
        this.logger.error('Error updating email after processing failure:', updateError);
      }
      
      throw error;
    }
  }

  async batchProcessEmails(emails: EmailDocument[]): Promise<void> {
    this.logger.info(`Batch processing ${emails.length} emails`);

    // Process in smaller batches to manage memory and API rate limits
    const batchSize = 10;
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      
      const promises = batch.map(email => 
        this.processNewEmail(email).catch(error => {
          this.logger.error(`Failed to process email ${email.id}:`, error);
          return null;
        })
      );

      await Promise.allSettled(promises);
      
      // Add delay between batches
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    this.logger.info(`Completed batch processing of ${emails.length} emails`);
  }

  async reprocessEmail(emailId: string): Promise<void> {
    try {
      const email = await this.searchService.getEmailById(emailId);
      if (!email) {
        throw new Error(`Email not found: ${emailId}`);
      }

      // Reset processing status
      email.processed = false;
      email.aiCategory = 'Uncategorized';
      delete email.confidence;

      await this.processNewEmail(email);

    } catch (error) {
      this.logger.error(`Error reprocessing email ${emailId}:`, error);
      throw error;
    }
  }
}