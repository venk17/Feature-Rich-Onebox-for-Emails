import { Router } from 'express';
import { EmailController } from '@/controllers/EmailController.js';
import { ImapSyncService } from '@/services/imap/ImapSyncService.js';

export function createEmailRoutes(imapSyncService: ImapSyncService): Router {
  const router = Router();
  const emailController = new EmailController(imapSyncService);

  // Email routes
  router.get('/', emailController.getEmails);
  router.get('/search', emailController.searchEmails);
  router.get('/stats', emailController.getStats);
  router.get('/:id', emailController.getEmailById);
  router.post('/:id/suggest-reply', emailController.suggestReply);
  router.post('/:id/reprocess', emailController.reprocessEmail);

  return router;
}