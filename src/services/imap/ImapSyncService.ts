import { EventEmitter } from 'events';
import { EmailAccount, EmailDocument } from '@/types/email.js';
import { ImapClient } from './ImapClient.js';
import { createChildLogger } from '@/utils/logger.js';
import { getEmailAccounts } from '@/config/imap.js';

export class ImapSyncService extends EventEmitter {
  private clients: Map<string, ImapClient> = new Map();
  private logger = createChildLogger('ImapSyncService');
  private isRunning = false;

  constructor() {
    super();
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('IMAP sync service already running');
      return;
    }

    this.isRunning = true;
    this.logger.info('Starting IMAP sync service');

    const accounts = getEmailAccounts();
    
    if (accounts.length === 0) {
      this.logger.warn('No email accounts configured');
      return;
    }

    for (const account of accounts) {
      if (account.active) {
        await this.initializeAccount(account);
      }
    }
  }

  private async initializeAccount(account: EmailAccount): Promise<void> {
    try {
      this.logger.info(`Initializing account: ${account.email}`);
      
      const client = new ImapClient(account);
      this.clients.set(account.id, client);

      // Set up event handlers
      client.on('ready', async () => {
        await this.performInitialSync(client, account);
        await this.startRealTimeSync(client, account);
      });

      client.on('newMail', async () => {
        await this.handleNewMail(client, account);
      });

      client.on('deleteMessage', (seqno) => {
        this.emit('emailDeleted', { accountId: account.id, seqno });
      });

      client.on('error', (error) => {
        this.logger.error(`IMAP error for ${account.email}:`, error);
        this.emit('error', { accountId: account.id, error });
      });

      // Connect to the account
      await client.connect();

    } catch (error) {
      this.logger.error(`Failed to initialize account ${account.email}:`, error);
      this.emit('error', { accountId: account.id, error });
    }
  }

  private async performInitialSync(client: ImapClient, account: EmailAccount): Promise<void> {
    this.logger.info(`Starting initial sync for ${account.email}`);

    try {
      for (const folder of account.folders) {
        try {
          await client.openFolder(folder);
          const emails = await client.fetchRecentEmails(30); // Last 30 days
          
          for (const email of emails) {
            email.folder = folder;
            this.emit('newEmail', email);
          }

          this.logger.info(`Synced ${emails.length} emails from ${folder} for ${account.email}`);
        } catch (folderError) {
          this.logger.warn(`Could not sync folder ${folder} for ${account.email}:`, folderError);
        }
      }

      this.logger.info(`Initial sync completed for ${account.email}`);
    } catch (error) {
      this.logger.error(`Initial sync failed for ${account.email}:`, error);
      throw error;
    }
  }

  private async startRealTimeSync(client: ImapClient, account: EmailAccount): Promise<void> {
    try {
      // Open INBOX for real-time monitoring
      await client.openFolder('INBOX');
      await client.startIdleMode();
      
      this.logger.info(`Real-time sync started for ${account.email}`);
    } catch (error) {
      this.logger.error(`Failed to start real-time sync for ${account.email}:`, error);
      throw error;
    }
  }

  private async handleNewMail(client: ImapClient, account: EmailAccount): Promise<void> {
    try {
      // Fetch new emails
      const newEmails = await client.fetchRecentEmails(1); // Just today's emails
      
      for (const email of newEmails) {
        if (!email.processed) {
          this.emit('newEmail', email);
        }
      }
    } catch (error) {
      this.logger.error(`Error handling new mail for ${account.email}:`, error);
    }
  }

  getAccountStatus(): { accountId: string; email: string; connected: boolean }[] {
    const accounts = getEmailAccounts();
    return accounts.map(account => ({
      accountId: account.id,
      email: account.email,
      connected: this.clients.has(account.id)
    }));
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping IMAP sync service');
    this.isRunning = false;

    for (const [accountId, client] of this.clients) {
      try {
        await client.disconnect();
        this.logger.info(`Disconnected from account: ${accountId}`);
      } catch (error) {
        this.logger.error(`Error disconnecting from account ${accountId}:`, error);
      }
    }

    this.clients.clear();
    this.logger.info('IMAP sync service stopped');
  }
}