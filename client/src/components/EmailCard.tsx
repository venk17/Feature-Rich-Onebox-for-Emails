import React from 'react';
import { Clock, Paperclip } from 'lucide-react';

interface Email {
  id: string;
  subject: string;
  from: string;
  body: string;
  date: string;
  aiCategory: string;
  confidence?: number;
  attachments?: any[];
  _highlights?: any;
}

interface EmailCardProps {
  email: Email;
  onClick: () => void;
}

export function EmailCard({ email, onClick }: EmailCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } else if (diffInHours < 24 * 7) {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  };

  const getCategoryBadge = (category: string, confidence?: number) => {
    const badgeClasses = {
      'Interested': 'badge-interested',
      'Meeting Booked': 'badge-meeting-booked', 
      'Not Interested': 'badge-not-interested',
      'Spam': 'badge-spam',
      'Out of Office': 'badge-out-of-office',
      'Uncategorized': 'badge-uncategorized'
    };

    return (
      <div className="flex items-center gap-2">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${badgeClasses[category as keyof typeof badgeClasses] || badgeClasses.Uncategorized}`}>
          {category}
        </span>
        {confidence && confidence > 0 && (
          <span className="text-xs text-gray-500">
            {Math.round(confidence * 100)}%
          </span>
        )}
      </div>
    );
  };

  const getHighlightedText = (text: string, highlights?: string[]) => {
    if (!highlights || highlights.length === 0) {
      return text;
    }
    
    // Use the first highlight fragment if available
    return highlights[0] || text;
  };

  const getBodyPreview = () => {
    const highlightedBody = email._highlights?.body?.[0];
    if (highlightedBody) {
      // Remove HTML tags from highlighted content but keep <em> for highlighting
      return highlightedBody.replace(/<(?!em|\/em)[^>]*>/g, '');
    }
    return email.body.length > 150 
      ? email.body.substring(0, 150) + '...' 
      : email.body;
  };

  return (
    <div
      onClick={onClick}
      className="p-4 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg cursor-pointer transition-colors animate-fade-in"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0 mr-4">
          <h3 className="font-medium text-gray-900 truncate">
            <span 
              dangerouslySetInnerHTML={{
                __html: getHighlightedText(email.subject, email._highlights?.subject)
              }}
            />
          </h3>
          <p className="text-sm text-gray-600 truncate">
            {email.from}
          </p>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {email.attachments && email.attachments.length > 0 && (
            <Paperclip className="w-4 h-4" />
          )}
          <Clock className="w-4 h-4" />
          <span>{formatDate(email.date)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p 
          className="text-sm text-gray-600 flex-1 mr-4"
          dangerouslySetInnerHTML={{
            __html: getBodyPreview()
          }}
        />
        
        {getCategoryBadge(email.aiCategory, email.confidence)}
      </div>
    </div>
  );
}