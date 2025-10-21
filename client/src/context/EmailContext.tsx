import React, { createContext, useContext, useState, useEffect } from 'react';

interface EmailContextType {
  emails: any[];
  loading: boolean;
  stats: any;
  accounts: any[];
  searchParams: any;
  updateSearchParams: (params: any) => void;
  refreshEmails: () => void;
  getEmailById: (id: string) => Promise<any>;
}

const EmailContext = createContext<EmailContextType | undefined>(undefined);

export function EmailProvider({ children }: { children: React.ReactNode }) {
  const [emails, setEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [searchParams, setSearchParams] = useState({
    query: '',
    accountId: '',
    folder: '',
    category: '',
    page: 1,
    limit: 20,
    sortBy: 'date',
    sortOrder: 'desc'
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadEmails();
  }, [searchParams]);

  const loadInitialData = async () => {
    try {
      // Load accounts
      const accountsResponse = await fetch('/api/accounts');
      if (accountsResponse.ok) {
        const accountsData = await accountsResponse.json();
        setAccounts(accountsData);
      }

      // Load stats
      const statsResponse = await fetch('/api/emails/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
        setAccounts(statsData.accounts || []);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const loadEmails = async () => {
    try {
      setLoading(true);
      
      const queryParams = new URLSearchParams();
      Object.entries(searchParams).forEach(([key, value]) => {
        if (value !== '' && value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });

      const response = await fetch(`/api/emails?${queryParams}`);
      if (response.ok) {
        const data = await response.json();
        setEmails(data.emails || []);
      }
    } catch (error) {
      console.error('Error loading emails:', error);
      setEmails([]);
    } finally {
      setLoading(false);
    }
  };

  const updateSearchParams = (params: any) => {
    setSearchParams(prev => ({ ...prev, ...params }));
  };

  const refreshEmails = () => {
    loadEmails();
    loadInitialData();
  };

  const getEmailById = async (id: string) => {
    try {
      const response = await fetch(`/api/emails/${id}`);
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Email not found');
    } catch (error) {
      console.error('Error getting email by ID:', error);
      throw error;
    }
  };

  const value = {
    emails,
    loading,
    stats,
    accounts,
    searchParams,
    updateSearchParams,
    refreshEmails,
    getEmailById
  };

  return (
    <EmailContext.Provider value={value}>
      {children}
    </EmailContext.Provider>
  );
}

export function useEmails() {
  const context = useContext(EmailContext);
  if (context === undefined) {
    throw new Error('useEmails must be used within an EmailProvider');
  }
  return context;
}