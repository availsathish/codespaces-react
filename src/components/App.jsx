/**
 * Smart Bill Manager - Main App Component
 * Coordinates the upload, processing, and review workflow
 */

import React, { useState, useCallback } from 'react';
import axios from 'axios';
import './App.css';
import BillUploadComponent from './components/BillUploadComponent';
import BillReviewScreen from './components/BillReviewScreen';
import BillHistoryView from './components/BillHistoryView';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function App() {
  const [currentView, setCurrentView] = useState('upload'); // 'upload' | 'review' | 'history'
  const [currentBillId, setCurrentBillId] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [processingStatus, setProcessingStatus] = useState(null);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  /**
   * Handle file upload
   */
  const handleFileUpload = useCallback(async (file) => {
    try {
      setError(null);
      const formData = new FormData();
      formData.append('document', file);

      const response = await axios.post(`${API_BASE_URL}/bills/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const { billId, status } = response.data;
      setCurrentBillId(billId);
      setProcessingStatus(status);

      // Poll for completion
      await pollForExtraction(billId);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    }
  }, []);

  /**
   * Poll for OCR extraction completion
   */
  const pollForExtraction = async (billId) => {
    const maxAttempts = 120; // 2 minutes with 1-second intervals
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/bills/${billId}/status`);
        const { status, extractedData, errorMessage } = response.data;

        setProcessingStatus(status);

        if (status === 'review_pending') {
          setExtractedData(extractedData);
          setCurrentView('review');
          return true;
        } else if (status === 'failed') {
          setError(errorMessage || 'Processing failed');
          return true;
        } else if (attempts < maxAttempts) {
          attempts++;
          setTimeout(poll, 1000);
        } else {
          setError('Processing timeout');
          return true;
        }
      } catch (err) {
        setError('Failed to check status');
      }
    };

    await poll();
  };

  /**
   * Handle bill verification
   */
  const handleBillVerify = useCallback(async (manualEdits) => {
    try {
      setError(null);
      await axios.post(`${API_BASE_URL}/bills/${currentBillId}/verify`, {
        manualEdits
      });

      alert('Bill verified and saved successfully!');
      setCurrentView('history');
      setCurrentBillId(null);
      setExtractedData(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    }
  }, [currentBillId]);

  return (
    <div className={`app ${darkMode ? 'dark-theme' : 'light-theme'}`}>
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1>💼 Smart Bill Manager</h1>
          <p className="subtitle">RKM LOOM SPARES - AI-Powered Invoice Processing</p>
        </div>
        <button 
          className="theme-toggle"
          onClick={() => setDarkMode(!darkMode)}
          title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </header>

      {/* Navigation */}
      <nav className="app-nav">
        <button 
          className={`nav-btn ${currentView === 'upload' ? 'active' : ''}`}
          onClick={() => setCurrentView('upload')}
        >
          📤 Upload Bill
        </button>
        <button 
          className={`nav-btn ${currentView === 'review' ? 'active' : ''}`}
          onClick={() => currentBillId && setCurrentView('review')}
          disabled={!currentBillId}
        >
          ✅ Review
        </button>
        <button 
          className={`nav-btn ${currentView === 'history' ? 'active' : ''}`}
          onClick={() => setCurrentView('history')}
        >
          📊 History
        </button>
      </nav>

      {/* Error Display */}
      {error && (
        <div className="error-banner">
          <span>❌ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Content Area */}
      <main className="app-content">
        {currentView === 'upload' && (
          <BillUploadComponent 
            onFileUpload={handleFileUpload}
            processingStatus={processingStatus}
          />
        )}
        {currentView === 'review' && extractedData && (
          <BillReviewScreen 
            billId={currentBillId}
            extractedData={extractedData}
            onVerify={handleBillVerify}
            onCancel={() => {
              setCurrentView('upload');
              setCurrentBillId(null);
              setExtractedData(null);
            }}
          />
        )}
        {currentView === 'history' && (
          <BillHistoryView onSelectBill={(billId) => {
            setCurrentBillId(billId);
            setCurrentView('review');
          }} />
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>&copy; 2026 RKM LOOM SPARES | Smart Bill Manager v1.0</p>
      </footer>
    </div>
  );
}

export default App;
