/**
 * Bill Upload Component
 * Handles file selection, preview, and initiates OCR processing
 */

import React, { useCallback, useState } from 'react';
import './BillUploadComponent.css';

function BillUploadComponent({ onFileUpload, processingStatus }) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Handle drag and drop
   */
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  /**
   * Handle drop event
   */
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  }, []);

  /**
   * Handle file selection
   */
  const handleFileInput = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  /**
   * Process selected file
   */
  const handleFile = (file) => {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      alert('Invalid file type. Please upload JPEG, PNG, or PDF.');
      return;
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      alert('File too large. Maximum size is 50MB.');
      return;
    }

    setSelectedFile(file);

    // Generate preview
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
      setPreview('📄 PDF Document');
    }
  };

  /**
   * Handle upload submission
   */
  const handleSubmit = async () => {
    if (!selectedFile) {
      alert('Please select a file first');
      return;
    }

    setIsLoading(true);
    try {
      await onFileUpload(selectedFile);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Clear selection
   */
  const handleClear = () => {
    setSelectedFile(null);
    setPreview(null);
  };

  return (
    <div className="upload-container">
      <div className="upload-section">
        <h2>📤 Upload Invoice</h2>
        <p className="upload-subtitle">Upload an image or PDF of your purchase invoice for AI processing</p>

        {/* Drop Zone */}
        <div
          className={`dropzone ${dragActive ? 'active' : ''} ${selectedFile ? 'has-file' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {selectedFile ? (
            <div className="file-selected">
              <div className="file-icon">✅</div>
              <p className="file-name">{selectedFile.name}</p>
              <p className="file-size">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              <button 
                className="btn-clear"
                onClick={handleClear}
              >
                Clear
              </button>
            </div>
          ) : (
            <div className="dropzone-content">
              <div className="upload-icon">📷</div>
              <h3>Drag & drop your invoice here</h3>
              <p>or</p>
              <label className="file-input-label">
                Click to browse
                <input 
                  type="file"
                  onChange={handleFileInput}
                  accept=".jpg,.jpeg,.png,.pdf"
                  disabled={isLoading}
                />
              </label>
              <p className="file-types">Supported: JPEG, PNG, PDF (Max 50MB)</p>
            </div>
          )}
        </div>

        {/* Preview */}
        {preview && typeof preview === 'string' && preview !== '📄 PDF Document' && (
          <div className="preview-section">
            <h3>Preview</h3>
            <img src={preview} alt="Invoice preview" className="preview-image" />
          </div>
        )}

        {/* Upload Button */}
        <div className="upload-actions">
          <button 
            className={`btn-upload ${isLoading ? 'loading' : ''}`}
            onClick={handleSubmit}
            disabled={!selectedFile || isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span> Processing...
              </>
            ) : (
              '🚀 Extract Data'
            )}
          </button>
        </div>

        {/* Processing Status */}
        {isLoading && (
          <div className="processing-status">
            <div className="progress-bar">
              <div className="progress-fill"></div>
            </div>
            <p>🤖 AI is reading your document...</p>
            <p className="status-hint">Estimated time: 30-45 seconds</p>
          </div>
        )}
      </div>

      {/* Information Section */}
      <div className="info-section">
        <h3>ℹ️ What gets extracted?</h3>
        <ul>
          <li>✓ Vendor details (Name, GST, Address)</li>
          <li>✓ Invoice number and date</li>
          <li>✓ Part names, quantities, prices</li>
          <li>✓ HSN codes and GST amounts</li>
          <li>✓ Total amount and payment details</li>
        </ul>

        <h3>🔒 Security</h3>
        <ul>
          <li>✓ Encrypted upload and storage</li>
          <li>✓ Automatic virus scanning</li>
          <li>✓ No data sharing with third parties</li>
          <li>✓ Audit trail for all changes</li>
        </ul>

        <h3>⚡ Processing Flow</h3>
        <ol>
          <li>Upload → Validation → AI Extraction</li>
          <li>Data Review → Manual Edits</li>
          <li>Final Verification → Database Storage</li>
        </ol>
      </div>
    </div>
  );
}

export default BillUploadComponent;
