import Imap from 'imap';
import { simpleParser, ParsedMail } from 'mailparser';
import { EventEmitter } from 'events';
import { EmailAccount, EmailDocument, EmailAttachment } from '@/types/email.js';
import { createChildLogger } from '@/utils/logger.js';
import { IMAP_CONFIG } from '@/config/imap.js';

export class ImapClient extends EventEmitter {
  private imap: Imap;
  private logger = createChildLogger('ImapClient');
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isConnected = false;
  private idleTimer?: NodeJS.Timeout;

  constructor(private account: EmailAccount) {
    super();
    
    this.imap = new Imap({
      user: account.username,
      password: account.password,
      host: account.host,
      port: account.port,
      tls: account.secure,
      keepalive: IMAP_CONFIG.keepalive,
      connTimeout: IMAP_CONFIG.connTimeout,
      authTimeout: IMAP_CONFIG.authTimeout,
      debug: IMAP_CONFIG.debug
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.imap.once('ready', () => {
      this.logger.info(`IMAP connection ready for ${this.account.email}`);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('ready');
    });

    this.imap.once('error', (err) => {
      this.logger.error(`IMAP connection error for ${this.account.email}:`, err);
      this.isConnected = false;
      this.emit('error', err);
      this.handleReconnect();
    });

    this.imap.once('end', () => {
      this.logger.info(`IMAP connection ended for ${this.account.email}`);
      this.isConnected = false;
      this.emit('end');
      this.handleReconnect();
    });

    this.imap.on('mail', (numNewMsgs) => {
      this.logger.info(`${numNewMsgs} new mail(s) received for ${this.account.email}`);
      this.emit('newMail', numNewMsgs);
    });

    this.imap.on('expunge', (seqno) => {
      this.logger.info(`Message ${seqno} deleted for ${this.account.email}`);
      this.emit('deleteMessage', seqno);
    });
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('IMAP connection timeout'));
      }, IMAP_CONFIG.connTimeout);

      this.imap.once('ready', () => {
        clearTimeout(timeout);
        resolve();
      });

      this.imap.once('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      this.imap.connect();
    });
  }

  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.logger.error(`Max reconnection attempts reached for ${this.account.email}`);
      return;
    }

    const backoffTime = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;

    this.logger.info(`Reconnecting to ${this.account.email} in ${backoffTime}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        this.logger.error(`Reconnection failed for ${this.account.email}:`, error);
      }
    }, backoffTime);
  }

  async openFolder(folderName: string = 'INBOX'): Promise<void> {
    return new Promise((resolve, reject) => {
      this.imap.openBox(folderName, false, (err, box) => {
        if (err) {
          reject(err);
          return;
        }
        this.logger.info(`Opened folder ${folderName} for ${this.account.email}`);
        resolve();
      });
    });
  }

  async fetchRecentEmails(days: number = 30): Promise<EmailDocument[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    return new Promise((resolve, reject) => {
      this.imap.search(['UNSEEN'], (err, results) => {
        if (err) {
          reject(err);
          return;
        }

        if (!results || results.length === 0) {
          resolve([]);
          return;
        }

        const fetch = this.imap.fetch(results, {
          bodies: '',
          struct: true,
          envelope: true
        });

        const emails: EmailDocument[] = [];

        fetch.on('message', (msg, seqno) => {
          msg.on('body', (stream) => {
            let buffer = '';
            stream.on('data', (chunk) => {
              buffer += chunk.toString('utf8');
            });
            stream.once('end', async () => {
              try {
                const parsed = await simpleParser(buffer);
                const email = this.parseEmailToDocument(parsed, seqno);
                emails.push(email);
              } catch (error) {
                this.logger.error('Error parsing email:', error);
              }
            });
          });

          msg.once('attributes', (attrs) => {
            // Store message attributes for later use
          });
        });

        fetch.once('error', (err) => {
          reject(err);
        });

        fetch.once('end', () => {
          resolve(emails);
        });
      });
    });
  }

  async startIdleMode(): Promise<void> {
    if (!this.isConnected) {
      throw new Error('IMAP connection not ready');
    }

    return new Promise((resolve, reject) => {
      this.imap.idle((err) => {
        if (err) {
          reject(err);
          return;
        }
        this.logger.info(`IDLE mode started for ${this.account.email}`);
        
        // Set up periodic NOOP to maintain connection
        this.setupIdleTimer();
        resolve();
      });
    });
  }

  private setupIdleTimer(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
    }

    this.idleTimer = setTimeout(() => {
      if (this.isConnected) {
        this.imap.idle(); // Restart IDLE
        this.setupIdleTimer(); // Reschedule
      }
    }, IMAP_CONFIG.keepalive.idleInterval);
  }

  private parseEmailToDocument(parsed: ParsedMail, uid: number): EmailDocument {
    const attachments: EmailAttachment[] = parsed.attachments.map(att => ({
      filename: att.filename || 'unknown',
      contentType: att.contentType,
      size: att.size,
      contentId: att.cid
    }));

    return {
      id: `${this.account.id}_${uid}_${Date.now()}`,
      messageId: parsed.messageId || `${uid}@${this.account.email}`,
      accountId: this.account.id,
      folder: 'INBOX', // Will be updated based on current folder
      subject: parsed.subject || 'No Subject',
      body: parsed.text || '',
      htmlBody: parsed.html || undefined,
      from: parsed.from?.text || '',
      to: parsed.to?.value.map(addr => addr.address) || [],
      cc: parsed.cc?.value.map(addr => addr.address) || [],
      bcc: parsed.bcc?.value.map(addr => addr.address) || [],
      date: parsed.date || new Date(),
      aiCategory: 'Uncategorized',
      attachments,
      indexedAt: new Date(),
      processed: false,
      uid,
      flags: []
    };
  }

  async disconnect(): Promise<void> {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
    }

    if (this.isConnected) {
      this.imap.end();
    }
  }
}