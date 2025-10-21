import { EmailDocument } from '@/types/email.js';
import { createChildLogger } from '@/utils/logger.js';

export class WebhookService {
  private logger = createChildLogger('WebhookService');

  async triggerSlackNotification(email: EmailDocument): Promise<void> {
    const slackUrl = process.env.SLACK_WEBHOOK_URL;
    
    if (!slackUrl) {
      this.logger.warn('Slack webhook URL not configured');
      return;
    }

    try {
      const payload = {
        text: "🎯 New Interested Lead!",
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: "🎯 New Interested Lead Detected!"
            }
          },
          {
            type: "section",
            fields: [
              {
                type: "mrkdwn",
                text: `*Subject:* ${email.subject}`
              },
              {
                type: "mrkdwn",
                text: `*From:* ${email.from}`
              },
              {
                type: "mrkdwn",
                text: `*Account:* ${email.accountId}`
              },
              {
                type: "mrkdwn",
                text: `*Date:* ${email.date.toLocaleString()}`
              }
            ]
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*Email Preview:*\n\`\`\`${email.body.substring(0, 200)}${email.body.length > 200 ? '...' : ''}\`\`\``
            }
          },
          {
            type: "actions",
            elements: [
              {
                type: "button",
                text: {
                  type: "plain_text",
                  text: "View in ReachInbox"
                },
                url: `${process.env.CLIENT_URL}/emails/${email.id}`,
                style: "primary"
              }
            ]
          }
        ]
      };

      const response = await fetch(slackUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Slack webhook failed: ${response.statusText}`);
      }

      this.logger.info(`Slack notification sent for email ${email.id}`);

    } catch (error) {
      this.logger.error('Error sending Slack notification:', error);
      throw error;
    }
  }

  async triggerGenericWebhook(email: EmailDocument): Promise<void> {
    const webhookUrl = process.env.WEBHOOK_SITE_URL;
    
    if (!webhookUrl) {
      this.logger.warn('Generic webhook URL not configured');
      return;
    }

    try {
      const payload = {
        event: 'InterestedLead',
        timestamp: new Date().toISOString(),
        data: {
          emailId: email.id,
          messageId: email.messageId,
          accountId: email.accountId,
          subject: email.subject,
          from: email.from,
          to: email.to,
          date: email.date,
          category: email.aiCategory,
          confidence: email.confidence,
          preview: email.body.substring(0, 500)
        }
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ReachInbox-Onebox/1.0'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Generic webhook failed: ${response.statusText}`);
      }

      this.logger.info(`Generic webhook triggered for email ${email.id}`);

    } catch (error) {
      this.logger.error('Error triggering generic webhook:', error);
      throw error;
    }
  }

  async processInterestedLead(email: EmailDocument): Promise<void> {
    try {
      // Execute both webhooks in parallel
      await Promise.allSettled([
        this.triggerSlackNotification(email),
        this.triggerGenericWebhook(email)
      ]);

      this.logger.info(`Processed interested lead for email ${email.id}`);

    } catch (error) {
      this.logger.error('Error processing interested lead:', error);
      throw error;
    }
  }
}