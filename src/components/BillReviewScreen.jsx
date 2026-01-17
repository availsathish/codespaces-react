/**
 * Bill Review Screen Component
 * Displays extracted data side-by-side with original image for verification and editing
 */

import React, { useState } from 'react';
import './BillReviewScreen.css';

function BillReviewScreen({ billId, extractedData, onVerify, onCancel }) {
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    vendorDetails: { ...extractedData.vendorDetails },
    invoiceMeta: { ...extractedData.invoiceMeta },
    lineItems: [...extractedData.lineItems],
    financials: { ...extractedData.financials }
  });
  const [activeTab, setActiveTab] = useState('vendor');

  /**
   * Handle field edits
   */
  const handleFieldChange = (section, field, value) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  /**
   * Handle line item edits
   */
  const handleLineItemChange = (index, field, value) => {
    const newItems = [...formData.lineItems];
    newItems[index] = {
      ...newItems[index],
      [field]: field === 'quantity' || field === 'unitPrice' ? parseFloat(value) : value
    };
    setFormData(prev => ({
      ...prev,
      lineItems: newItems
    }));
  };

  /**
   * Handle save
   */
  const handleSave = () => {
    onVerify(formData);
    setEditMode(false);
  };

  const confidence = extractedData.confidence || 0;
  const confidenceColor = confidence >= 90 ? 'high' : confidence >= 70 ? 'medium' : 'low';

  return (
    <div className="review-screen">
      {/* Header */}
      <div className="review-header">
        <h2>✅ Review Extracted Data</h2>
        <div className="confidence-indicator">
          <span className={`confidence-badge ${confidenceColor}`}>
            📊 Confidence: {confidence}%
          </span>
          <button 
            className={`btn-edit ${editMode ? 'active' : ''}`}
            onClick={() => setEditMode(!editMode)}
          >
            {editMode ? '🔒 Lock' : '✏️ Edit'}
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="review-tabs">
        <button 
          className={`tab ${activeTab === 'vendor' ? 'active' : ''}`}
          onClick={() => setActiveTab('vendor')}
        >
          👤 Vendor
        </button>
        <button 
          className={`tab ${activeTab === 'items' ? 'active' : ''}`}
          onClick={() => setActiveTab('items')}
        >
          📦 Line Items
        </button>
        <button 
          className={`tab ${activeTab === 'financials' ? 'active' : ''}`}
          onClick={() => setActiveTab('financials')}
        >
          💰 Financials
        </button>
      </div>

      {/* Content */}
      <div className="review-content">
        {/* Vendor Details Tab */}
        {activeTab === 'vendor' && (
          <div className="tab-content">
            <h3>Business Information</h3>
            <div className="form-group">
              <label>Business Name</label>
              <input 
                type="text"
                value={formData.vendorDetails.name || ''}
                onChange={(e) => handleFieldChange('vendorDetails', 'name', e.target.value)}
                disabled={!editMode}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>GST Number</label>
              <input 
                type="text"
                value={formData.vendorDetails.gstNumber || ''}
                onChange={(e) => handleFieldChange('vendorDetails', 'gstNumber', e.target.value)}
                disabled={!editMode}
                className="form-input"
              />
              {extractedData.vendorDetails.gstValidation && (
                <span className={`validation-status ${extractedData.vendorDetails.gstValidation.isValid ? 'valid' : 'invalid'}`}>
                  {extractedData.vendorDetails.gstValidation.isValid ? '✓ Valid' : '✗ Invalid format'}
                </span>
              )}
            </div>

            <div className="form-group">
              <label>Address</label>
              <textarea 
                value={formData.vendorDetails.address || ''}
                onChange={(e) => handleFieldChange('vendorDetails', 'address', e.target.value)}
                disabled={!editMode}
                className="form-input"
                rows="3"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Invoice Number</label>
                <input 
                  type="text"
                  value={formData.invoiceMeta.number || ''}
                  onChange={(e) => handleFieldChange('invoiceMeta', 'number', e.target.value)}
                  disabled={!editMode}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>Invoice Date (DD-MM-YYYY)</label>
                <input 
                  type="text"
                  value={formData.invoiceMeta.date || ''}
                  onChange={(e) => handleFieldChange('invoiceMeta', 'date', e.target.value)}
                  disabled={!editMode}
                  className="form-input"
                  placeholder="17-01-2026"
                />
              </div>
            </div>
          </div>
        )}

        {/* Line Items Tab */}
        {activeTab === 'items' && (
          <div className="tab-content">
            <h3>Spare Parts</h3>
            <div className="table-wrapper">
              <table className="items-table">
                <thead>
                  <tr>
                    <th>Part Name</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>HSN Code</th>
                    <th>Total</th>
                    <th>Brand Match</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.lineItems.map((item, idx) => (
                    <tr key={idx} className={`item-row ${editMode ? 'editable' : ''}`}>
                      <td>
                        <input 
                          type="text"
                          value={item.partName || ''}
                          onChange={(e) => handleLineItemChange(idx, 'partName', e.target.value)}
                          disabled={!editMode}
                          className="table-input"
                        />
                        {item.inventoryMatch && (
                          <div className="match-info">
                            <small>🎯 {item.inventoryMatch.matchType}</small>
                          </div>
                        )}
                      </td>
                      <td>
                        <input 
                          type="number"
                          value={item.quantity || 0}
                          onChange={(e) => handleLineItemChange(idx, 'quantity', e.target.value)}
                          disabled={!editMode}
                          className="table-input"
                        />
                      </td>
                      <td>
                        <input 
                          type="number"
                          value={item.unitPrice || 0}
                          onChange={(e) => handleLineItemChange(idx, 'unitPrice', e.target.value)}
                          disabled={!editMode}
                          className="table-input"
                          step="0.01"
                        />
                      </td>
                      <td>
                        <input 
                          type="text"
                          value={item.hsnCode || ''}
                          onChange={(e) => handleLineItemChange(idx, 'hsnCode', e.target.value)}
                          disabled={!editMode}
                          className="table-input"
                        />
                      </td>
                      <td>₹{(item.quantity * item.unitPrice).toFixed(2)}</td>
                      <td>
                        {item.brand && (
                          <span className="brand-badge">
                            {item.brand.brand || 'Unknown'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Financials Tab */}
        {activeTab === 'financials' && (
          <div className="tab-content">
            <h3>Financial Summary</h3>
            <div className="financials-grid">
              <div className="financial-item">
                <label>Subtotal</label>
                <input 
                  type="number"
                  value={formData.financials.subtotal || 0}
                  onChange={(e) => handleFieldChange('financials', 'subtotal', parseFloat(e.target.value))}
                  disabled={!editMode}
                  className="form-input"
                  step="0.01"
                />
              </div>

              <div className="financial-item">
                <label>CGST ({formData.financials.cgst?.percentage || 0}%)</label>
                <input 
                  type="number"
                  value={formData.financials.cgst?.amount || 0}
                  disabled={true}
                  className="form-input readonly"
                  step="0.01"
                />
              </div>

              <div className="financial-item">
                <label>SGST ({formData.financials.sgst?.percentage || 0}%)</label>
                <input 
                  type="number"
                  value={formData.financials.sgst?.amount || 0}
                  disabled={true}
                  className="form-input readonly"
                  step="0.01"
                />
              </div>

              <div className="financial-item">
                <label>IGST ({formData.financials.igst?.percentage || 0}%)</label>
                <input 
                  type="number"
                  value={formData.financials.igst?.amount || 0}
                  disabled={true}
                  className="form-input readonly"
                  step="0.01"
                />
              </div>

              <div className="financial-item total">
                <label>Grand Total</label>
                <div className="total-display">
                  ₹{formData.financials.grandTotal?.toFixed(2) || '0.00'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="review-actions">
        <button 
          className="btn-cancel"
          onClick={onCancel}
        >
          ← Cancel
        </button>
        {editMode ? (
          <button 
            className="btn-save"
            onClick={handleSave}
          >
            💾 Save Changes
          </button>
        ) : (
          <button 
            className="btn-verify"
            onClick={() => onVerify(formData)}
          >
            ✅ Verify & Save
          </button>
        )}
      </div>
    </div>
  );
}

export default BillReviewScreen;
