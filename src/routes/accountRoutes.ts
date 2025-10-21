import { Router, Request, Response } from 'express';
import { getEmailAccounts } from '@/config/imap.js';
import { createChildLogger } from '@/utils/logger.js';

const router = Router();
const logger = createChildLogger('AccountRoutes');

// Get all configured accounts
router.get('/', (req: Request, res: Response) => {
  try {
    const accounts = getEmailAccounts();
    
    // Return sanitized account info (without passwords)
    const sanitizedAccounts = accounts.map(account => ({
      id: account.id,
      email: account.email,
      host: account.host,
      port: account.port,
      active: account.active,
      folders: account.folders,
      lastSyncAt: account.lastSyncAt
    }));

    res.json(sanitizedAccounts);
  } catch (error) {
    logger.error('Error getting accounts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;