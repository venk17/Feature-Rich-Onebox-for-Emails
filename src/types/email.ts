export interface EmailDocument {
  id: string;
  messageId: string;
  accountId: string;
  folder: string;
  subject: string;
  body: string;
  htmlBody?: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  date: Date;
  aiCategory: EmailCategory;
  confidence?: number;
  attachments?: EmailAttachment[];
  indexedAt: Date;
  processed: boolean;
  uid: number;
  flags: string[];
}

export type EmailCategory = 
  | 'Interested' 
  | 'Meeting Booked' 
  | 'Not Interested' 
  | 'Spam' 
  | 'Out of Office' 
  | 'Uncategorized';

export interface EmailAttachment {
  filename: string;
  contentType: string;
  size: number;
  contentId?: string;
}

export interface EmailAccount {
  id: string;
  email: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  active: boolean;
  lastSyncAt?: Date;
  folders: string[];
}

export interface SearchParams {
  query?: string;
  accountId?: string;
  folder?: string;
  category?: EmailCategory;
  from?: string;
  to?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
  sortBy?: 'date' | 'subject' | 'from';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchResult {
  emails: EmailDocument[];
  total: number;
  page: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface SuggestedReply {
  originalEmailId: string;
  suggestedContent: string;
  confidence: number;
  contextUsed: string[];
  generatedAt: Date;
}