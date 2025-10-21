import React, { useState } from 'react';
import { Search, ListFilter as Filter, RefreshCw, ChevronDown } from 'lucide-react';
import { useEmails } from '../context/EmailContext';
import { EmailCard } from './EmailCard';

interface EmailListProps {
  onEmailSelect: (emailId: string) => void;
}

export function EmailList({ onEmailSelect }: EmailListProps) {
  const { 
    emails, 
    loading, 
    searchParams, 
    updateSearchParams, 
    refreshEmails,
    accounts 
  } = useEmails();
  
  const [showFilters, setShowFilters] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleFilterChange = (field: string, value: string) => {
    updateSearchParams({
      [field]: value === '' ? undefined : value,
      page: 1 // Reset to first page when filtering
    });
  };

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'Interested', label: 'Interested' },
    { value: 'Meeting Booked', label: 'Meeting Booked' },
    { value: 'Not Interested', label: 'Not Interested' },
    { value: 'Spam', label: 'Spam' },
    { value: 'Out of Office', label: 'Out of Office' },
    { value: 'Uncategorized', label: 'Uncategorized' }
  ];

  const folders = [
    { value: '', label: 'All Folders' },
    { value: 'INBOX', label: 'Inbox' },
    { value: 'SENT', label: 'Sent' },
    { value: 'DRAFTS', label: 'Drafts' },
    { value: 'SPAM', label: 'Spam' },
    { value: 'JUNK', label: 'Junk' },
    { value: 'TRASH', label: 'Trash' }
  ];

  return (
    <div className="card h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Emails ({emails.length})
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 ${showFilters ? 'bg-gray-300' : ''}`}
          >
            <Filter className="w-4 h-4" />
            Filters
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={refreshEmails}
            disabled={loading}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search emails..."
            value={searchParams.query || ''}
            onChange={(e) => updateSearchParams({ query: e.target.value, page: 1 })}
            className="input pl-10"
          />
        </div>
      </form>

      {/* Filters */}
      {showFilters && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg animate-fade-in">
          <select
            value={searchParams.accountId || ''}
            onChange={(e) => handleFilterChange('accountId', e.target.value)}
            className="select"
          >
            <option value="">All Accounts</option>
            {accounts.map((account: any) => (
              <option key={account.accountId} value={account.accountId}>
                {account.email}
              </option>
            ))}
          </select>

          <select
            value={searchParams.folder || ''}
            onChange={(e) => handleFilterChange('folder', e.target.value)}
            className="select"
          >
            {folders.map((folder) => (
              <option key={folder.value} value={folder.value}>
                {folder.label}
              </option>
            ))}
          </select>

          <select
            value={searchParams.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="select"
          >
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Email List */}
      <div className="flex-1 overflow-y-auto">
        {loading && emails.length === 0 ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : emails.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-lg font-medium text-gray-900 mb-2">No emails found</p>
            <p className="text-sm text-gray-500">
              {searchParams.query || searchParams.accountId || searchParams.category
                ? 'Try adjusting your search or filters'
                : 'Your emails will appear here once synced'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {emails.map((email) => (
              <EmailCard
                key={email.id}
                email={email}
                onClick={() => onEmailSelect(email.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}