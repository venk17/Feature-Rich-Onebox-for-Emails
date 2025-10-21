import { Request, Response } from 'express';
import { SearchService } from '@/services/search/SearchService.js';
import { EmailProcessingService } from '@/services/EmailProcessingService.js';
import { RAGService } from '@/services/rag/RAGService.js';
import { ImapSyncService } from '@/services/imap/ImapSyncService.js';
import { createChildLogger } from '@/utils/logger.js';

export class EmailController {
  private searchService: SearchService;
  private emailProcessingService: EmailProcessingService;
  private ragService: RAGService;
  private imapSyncService: ImapSyncService;
  private logger = createChildLogger('EmailController');

  constructor(imapSyncService: ImapSyncService) {
    this.searchService = new SearchService();
    this.emailProcessingService = new EmailProcessingService();
    this.ragService = new RAGService();
    this.imapSyncService = imapSyncService;
  }

  getEmails = async (req: Request, res: Response): Promise<void> => {
    try {
      const searchParams = {
        query: req.query.q as string,
        accountId: req.query.account as string,
        folder: req.query.folder as string,
        category: req.query.category as any,
        from: req.query.from as string,
        to: req.query.to as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: (req.query.sortBy as string) || 'date',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
      };

      const result = await this.searchService.searchEmails(searchParams);
      res.json(result);

    } catch (error) {
      this.logger.error('Error getting emails:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  getEmailById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const email = await this.searchService.getEmailById(id);
      
      if (!email) {
        res.status(404).json({ error: 'Email not found' });
        return;
      }

      res.json(email);

    } catch (error) {
      this.logger.error('Error getting email by ID:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  searchEmails = async (req: Request, res: Response): Promise<void> => {
    try {
      const searchParams = {
        ...req.query,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20
      };

      const result = await this.searchService.searchEmails(searchParams as any);
      res.json(result);

    } catch (error) {
      this.logger.error('Error searching emails:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  suggestReply = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const email = await this.searchService.getEmailById(id);
      
      if (!email) {
        res.status(404).json({ error: 'Email not found' });
        return;
      }

      const suggestedReply = await this.ragService.generateSuggestedReply(email);
      res.json(suggestedReply);

    } catch (error) {
      this.logger.error('Error generating suggested reply:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  getStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = await this.searchService.getStats();
      const accountStatus = this.imapSyncService.getAccountStatus();
      
      res.json({
        ...stats,
        accounts: accountStatus
      });

    } catch (error) {
      this.logger.error('Error getting stats:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  reprocessEmail = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      await this.emailProcessingService.reprocessEmail(id);
      
      res.json({ message: 'Email reprocessed successfully' });

    } catch (error) {
      this.logger.error('Error reprocessing email:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}