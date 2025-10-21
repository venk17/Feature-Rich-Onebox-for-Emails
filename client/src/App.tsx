import React, { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { EmailList } from './components/EmailList';
import { EmailView } from './components/EmailView';
import { Dashboard } from './components/Dashboard';
import { EmailProvider } from './context/EmailContext';

type View = 'dashboard' | 'emails';

function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

  return (
    <EmailProvider>
      <div className="min-h-screen bg-gray-50">
        <Header />
        
        <div className="flex">
          <Sidebar 
            currentView={currentView} 
            onViewChange={setCurrentView}
            onEmailSelect={setSelectedEmailId}
          />
          
          <main className="flex-1 p-6">
            {currentView === 'dashboard' && (
              <Dashboard onViewEmails={() => setCurrentView('emails')} />
            )}
            
            {currentView === 'emails' && (
              <div className="flex gap-6 h-full">
                <div className="w-1/2">
                  <EmailList onEmailSelect={setSelectedEmailId} />
                </div>
                <div className="w-1/2">
                  {selectedEmailId ? (
                    <EmailView emailId={selectedEmailId} />
                  ) : (
                    <div className="card h-full flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <p className="text-lg font-medium">Select an email</p>
                        <p className="text-sm">Choose an email from the list to view details</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </EmailProvider>
  );
}

export default App;