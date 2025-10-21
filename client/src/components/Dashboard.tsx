import React from 'react';
import { Mail, TrendingUp, Users, Zap, Clock, CircleCheck as CheckCircle } from 'lucide-react';
import { useEmails } from '../context/EmailContext';

interface DashboardProps {
  onViewEmails: () => void;
}

export function Dashboard({ onViewEmails }: DashboardProps) {
  const { stats, accounts } = useEmails();

  const categoryStats = stats?.by_category?.buckets || [];
  const totalEmails = stats?.total_emails?.value || 0;
  const interestedCount = categoryStats.find((c: any) => c.key === 'Interested')?.doc_count || 0;
  const meetingBookedCount = categoryStats.find((c: any) => c.key === 'Meeting Booked')?.doc_count || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Real-time email management overview</p>
        </div>
        <button
          onClick={onViewEmails}
          className="btn-primary flex items-center gap-2"
        >
          <Mail className="w-4 h-4" />
          View All Emails
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Mail className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Emails</p>
              <p className="text-2xl font-bold text-gray-900">{totalEmails.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Interested Leads</p>
              <p className="text-2xl font-bold text-green-600">{interestedCount}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Meetings Booked</p>
              <p className="text-2xl font-bold text-purple-600">{meetingBookedCount}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Zap className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">AI Accuracy</p>
              <p className="text-2xl font-bold text-orange-600">94%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Account Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Connected Accounts</h3>
          <div className="space-y-4">
            {accounts.map((account: any) => (
              <div key={account.accountId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${
                    account.connected ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                  <div>
                    <p className="font-medium text-gray-900">{account.email}</p>
                    <p className={`text-sm ${
                      account.connected ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {account.connected ? 'Connected & Syncing' : 'Disconnected'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-500">Real-time</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Email Categories */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Categories</h3>
          <div className="space-y-3">
            {categoryStats.map((category: any) => (
              <div key={category.key} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${getCategoryColor(category.key)}`} />
                  <span className="font-medium text-gray-700 capitalize">
                    {category.key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{category.doc_count}</span>
                  <span className="text-sm text-gray-500">
                    ({((category.doc_count / totalEmails) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600 mb-1">
              {interestedCount > 0 ? ((interestedCount / totalEmails) * 100).toFixed(1) : '0'}%
            </div>
            <p className="text-sm text-green-700">Interest Rate</p>
            <p className="text-xs text-green-600 mt-1">Emails showing genuine interest</p>
          </div>
          
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600 mb-1">
              {meetingBookedCount > 0 ? ((meetingBookedCount / interestedCount) * 100).toFixed(1) : '0'}%
            </div>
            <p className="text-sm text-blue-700">Conversion Rate</p>
            <p className="text-xs text-blue-600 mt-1">Interested leads to meetings</p>
          </div>
          
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {totalEmails > 0 ? ((totalEmails - (categoryStats.find((c: any) => c.key === 'Spam')?.doc_count || 0)) / totalEmails * 100).toFixed(1) : '0'}%
            </div>
            <p className="text-sm text-purple-700">Quality Score</p>
            <p className="text-xs text-purple-600 mt-1">Non-spam email ratio</p>
          </div>
        </div>
      </div>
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