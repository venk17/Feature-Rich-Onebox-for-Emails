import { EmailAccount } from '@/types/email.js';

export function getEmailAccounts(): EmailAccount[] {
  const accounts: EmailAccount[] = [];

  // Account 1
  if (process.env.IMAP_HOST_1 && process.env.IMAP_USER_1) {
    accounts.push({
      id: 'account_1',
      email: process.env.IMAP_USER_1,
      host: process.env.IMAP_HOST_1,
      port: parseInt(process.env.IMAP_PORT_1 || '993'),
      secure: process.env.IMAP_TLS_1 === 'true',
      username: process.env.IMAP_USER_1,
      password: process.env.IMAP_PASSWORD_1 || '',
      active: true,
      folders: ['INBOX', 'SENT', 'DRAFTS', 'SPAM', 'TRASH']
    });
  }

  // Account 2
  if (process.env.IMAP_HOST_2 && process.env.IMAP_USER_2) {
    accounts.push({
      id: 'account_2',
      email: process.env.IMAP_USER_2,
      host: process.env.IMAP_HOST_2,
      port: parseInt(process.env.IMAP_PORT_2 || '993'),
      secure: process.env.IMAP_TLS_2 === 'true',
      username: process.env.IMAP_USER_2,
      password: process.env.IMAP_PASSWORD_2 || '',
      active: true,
      folders: ['INBOX', 'SENT', 'DRAFTS', 'JUNK', 'TRASH']
    });
  }

  return accounts;
}

export const IMAP_CONFIG = {
  keepalive: {
    interval: 10000,
    idleInterval: 300000, // 5 minutes
    forceNoop: true
  },
  connTimeout: 60000,
  authTimeout: 30000,
  debug: process.env.NODE_ENV === 'development' ? console.log : undefined
};