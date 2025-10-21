import React from 'react';
import { Hop as Home, Mail, ChartBar as BarChart3, Settings, Users, Zap } from 'lucide-react';
import { useEmails } from '../context/EmailContext';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: 'dashboard' | 'emails') => void;
  onEmailSelect: (emailId: string | null) => void;
}

export function Sidebar({ currentView, onViewChange, onEmailSelect }: SidebarProps) {
  const { stats, accounts } = useEmails();
  
  const handleViewChange = (view: 'dashboard' | 'emails') => {
    onViewChange(view);
    if (view !== 'emails') {
      onEmailSelect(null);
    }
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen overflow-y-auto">
      <nav className="p-6">
        {/* Navigation */}
        <div className="mb-8">
          <div className="space-y-1">
            <button
              onClick={() => handleViewChange('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                currentView === 'dashboard' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Home className="w-5 h-5" />
              Dashboard
            </button>
            
            <button
              onClick={() => handleViewChange('emails')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                currentView === 'emails' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Mail className="w-5 h-5" />
              Emails
              {stats && (
                <span className="ml-auto bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                  {stats.total_emails?.value || 0}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mb-8">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Stats</h3>
          <div className="space-y-3">
            {stats?.by_category?.buckets?.map((category: any) => (
              <div key={category.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${getCategoryColor(category.key)}`} />
                  <span className="text-sm text-gray-600 capitalize">
                    {category.key.replace('_', ' ')}
                  </span>
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {category.doc_count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Connected Accounts */}
        <div className="mb-8">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Accounts</h3>
          <div className="space-y-2">
            {accounts.map((account: any) => (
              <div key={account.accountId} className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${
                  account.connected ? 'bg-green-500' : 'bg-red-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-900 truncate">
                    {account.email}
                  </div>
                  <div className={`text-xs ${
                    account.connected ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {account.connected ? 'Connected' : 'Disconnected'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Features */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-900">AI Features</span>
          </div>
          <div className="text-xs text-gray-600">
            Smart categorization and suggested replies powered by AI
          </div>
        </div>
      </nav>
    </div>
  );
}

function getCategoryColor(category: string): string {
  const colors: { [key: string]: string } = {
    'Interested': 'bg-green-500',
    'Meeting Booked': 'bg-blue-500',
    'Not Interested': 'bg-red-500',
    'Spam': 'bg-orange-500',
    'Out of Office': 'bg-purple-500',
    'Uncategorized': 'bg-gray-400'
  };
  return colors[category] || 'bg-gray-400';
}