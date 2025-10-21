import React, { useState, useEffect } from 'react';
import { ArrowLeft, Reply, Bot, Loader, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react';
import { useEmails } from '../context/EmailContext';

interface EmailViewProps {
  emailId: string;
}

interface SuggestedReply {
  suggestedContent: string;
  confidence: number;
  contextUsed: string[];
}

export function EmailView({ emailId }: EmailViewProps) {
  const { getEmailById } = useEmails();
  const [email, setEmail] = useState<any>(null);
  const [suggestedReply, setSuggestedReply] = useState<SuggestedReply | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingReply, setLoadingReply] = useState(false);
  const [showReply, setShowReply] = useState(false);

  useEffect(() => {
    loadEmail();
  }, [emailId]);

  const loadEmail = async () => {
    try {
      setLoading(true);
      const emailData = await getEmailById(emailId);
      setEmail(emailData);
    } catch (error) {
      console.error('Error loading email:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateSuggestedReply = async () => {
    if (!email) return;
    
    try {
      setLoadingReply(true);
      const response = await fetch(`/api/emails/${emailId}/suggest-reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const replyData = await response.json();
        setSuggestedReply(replyData);
        setShowReply(true);
      }
    } catch (error) {
      console.error('Error generating suggested reply:', error);
    } finally {
      setLoadingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="card h-full flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-600" />
          <p className="text-gray-500">Loading email...</p>
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="card h-full flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-4 text-red-500" />
          <p className="text-gray-500">Email not found</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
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
        <span className={`px-3 py-1 text-sm font-medium rounded-full ${badgeClasses[category as keyof typeof badgeClasses] || badgeClasses.Uncategorized}`}>
          {category}
        </span>
        {confidence && confidence > 0 && (
          <span className="text-sm text-gray-500">
            Confidence: {Math.round(confidence * 100)}%
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="card h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 pb-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 flex-1 mr-4">
            {email.subject}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={generateSuggestedReply}
              disabled={loadingReply}
              className="btn-primary flex items-center gap-2"
            >
              {loadingReply ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              {loadingReply ? 'Generating...' : 'AI Reply'}
            </button>
            <button className="btn-secondary flex items-center gap-2">
              <Reply className="w-4 h-4" />
              Reply
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900">{email.from}</p>
            <p className="text-sm text-gray-500">
              To: {Array.isArray(email.to) ? email.to.join(', ') : email.to}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              {formatDate(email.date)}
            </p>
          </div>
          
          {getCategoryBadge(email.aiCategory, email.confidence)}
        </div>
      </div>

      {/* Email Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="prose max-w-none">
          {email.htmlBody ? (
            <div 
              dangerouslySetInnerHTML={{ __html: email.htmlBody }}
              className="email-content"
            />
          ) : (
            <div className="whitespace-pre-wrap text-gray-800">
              {email.body}
            </div>
          )}
        </div>

        {/* Attachments */}
        {email.attachments && email.attachments.length > 0 && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">
              Attachments ({email.attachments.length})
            </h4>
            <div className="space-y-2">
              {email.attachments.map((attachment: any, index: number) => (
                <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="font-medium">{attachment.filename}</span>
                  <span>({attachment.size} bytes)</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* AI Suggested Reply */}
      {showReply && suggestedReply && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Bot className="w-5 h-5 text-blue-600" />
            <h4 className="font-medium text-blue-900">AI Suggested Reply</h4>
            <span className="text-sm text-blue-700">
              Confidence: {Math.round(suggestedReply.confidence * 100)}%
            </span>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-blue-200">
            <div className="whitespace-pre-wrap text-gray-800 text-sm">
              {suggestedReply.suggestedContent}
            </div>
          </div>

          {suggestedReply.contextUsed.length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-blue-700 mb-1">Context used:</p>
              <div className="flex flex-wrap gap-1">
                {suggestedReply.contextUsed.map((context, index) => (
                  <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                    {context}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <button className="btn-primary text-sm">Use Reply</button>
            <button className="btn-secondary text-sm">Edit & Send</button>
            <button 
              onClick={() => setShowReply(false)}
              className="btn-secondary text-sm"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}