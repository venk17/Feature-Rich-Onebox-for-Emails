import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { logger } from '@/utils/logger.js';
import { initializeDatabases, closeDatabases } from '@/config/database.js';
import { ImapSyncService } from '@/services/imap/ImapSyncService.js';
import { EmailProcessingService } from '@/services/EmailProcessingService.js';
import { RAGService } from '@/services/rag/RAGService.js';
import { createEmailRoutes } from '@/routes/emailRoutes.js';
import accountRoutes from '@/routes/accountRoutes.js';
import { errorHandler, notFoundHandler } from '@/middleware/errorHandler.js';

// Load environment variables
dotenv.config();

class Server {
  private app: express.Application;
  private imapSyncService: ImapSyncService;
  private emailProcessingService: EmailProcessingService;
  private ragService: RAGService;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000');
    this.imapSyncService = new ImapSyncService();
    this.emailProcessingService = new EmailProcessingService();
    this.ragService = new RAGService();
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupEventHandlers();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet());
    
    // CORS configuration
    this.app.use(cors({
      origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:5173'],
      credentials: true
    }));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      next();
    });
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0'
      });
    });

    // API routes
    this.app.use('/api/emails', createEmailRoutes(this.imapSyncService));
    this.app.use('/api/accounts', accountRoutes);

    // Serve static files in production
    if (process.env.NODE_ENV === 'production') {
      this.app.use(express.static('dist/client'));
      
      this.app.get('*', (req, res) => {
        res.sendFile(path.resolve('dist/client/index.html'));
      });
    }
  }

  private setupEventHandlers(): void {
    // Handle new emails from IMAP sync
    this.imapSyncService.on('newEmail', async (email) => {
      try {
        await this.emailProcessingService.processNewEmail(email);
        logger.info(`Successfully processed new email: ${email.id}`);
      } catch (error) {
        logger.error('Error processing new email:', error);
      }
    });

    // Handle email deletions
    this.imapSyncService.on('emailDeleted', (data) => {
      logger.info(`Email deleted: ${data.accountId}:${data.seqno}`);
    });

    // Handle IMAP errors
    this.imapSyncService.on('error', (data) => {
      logger.error(`IMAP error for account ${data.accountId}:`, data.error);
    });
  }

  private setupErrorHandling(): void {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }

  private async gracefulShutdown(signal: string): Promise<void> {
    logger.info(`Received ${signal}, starting graceful shutdown...`);

    try {
      // Stop IMAP sync service
      await this.imapSyncService.stop();
      
      // Close database connections
      await closeDatabases();
      
      // Close HTTP server
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  }

  async start(): Promise<void> {
    try {
      // Initialize databases
      logger.info('Initializing databases...');
      await initializeDatabases();

      // Initialize RAG knowledge base
      logger.info('Initializing RAG knowledge base...');
      await this.ragService.initializeKnowledgeBase();

      // Start IMAP sync service
      logger.info('Starting IMAP sync service...');
      await this.imapSyncService.start();

      // Start HTTP server
      this.app.listen(this.port, () => {
        logger.info(`🚀 Server running on port ${this.port}`);
        logger.info(`🔗 API available at http://localhost:${this.port}/api`);
        logger.info(`📧 Email sync service active`);
      });

      // Setup graceful shutdown
      process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
      process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));

    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }
}

// Start server
const server = new Server();
server.start().catch((error) => {
  logger.error('Server startup failed:', error);
  process.exit(1);
});