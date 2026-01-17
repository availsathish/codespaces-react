/**
 * Bill History View Component
 * Displays list of processed bills with filtering and search
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './BillHistoryView.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function BillHistoryView({ onSelectBill }) {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });

  /**
   * Fetch bills from backend
   */
  useEffect(() => {
    fetchBills();
  }, [filters, pagination.page]);

  const fetchBills = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      params.append('page', pagination.page);
      params.append('limit', pagination.limit);

      if (filters.status !== 'all') {
        params.append('status', filters.status);
      }

      if (filters.dateFrom) {
        params.append('dateFrom', filters.dateFrom);
      }

      if (filters.dateTo) {
        params.append('dateTo', filters.dateTo);
      }

      const response = await axios.get(`${API_BASE_URL}/bills?${params}`);
      const { bills, total, pages } = response.data;

      // Filter by search term on client side
      let filtered = bills;
      if (filters.search) {
        const search = filters.search.toLowerCase();
        filtered = bills.filter(bill =>
          bill.vendor_name?.toLowerCase().includes(search) ||
          bill.invoice_number?.toLowerCase().includes(search)
        );
      }

      setBills(filtered);
      setPagination(prev => ({
        ...prev,
        total,
        pages
      }));
    } catch (err) {
      setError(err.message || 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Get status badge color
   */
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'verified': return 'badge-success';
      case 'review_pending': return 'badge-warning';
      case 'processing': return 'badge-info';
      case 'failed': return 'badge-danger';
      default: return 'badge-secondary';
    }
  };

  /**
   * Format date
   */
  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="history-view">
      <h2>📊 Bill History</h2>

      {/* Filters */}
      <div className="filters-panel">
        <div className="filter-group">
          <label>Status</label>
          <select 
            value={filters.status}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value });
              setPagination({ ...pagination, page: 1 });
            }}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="verified">✅ Verified</option>
            <option value="review_pending">⏳ Review Pending</option>
            <option value="processing">🔄 Processing</option>
            <option value="failed">❌ Failed</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Search Vendor / Invoice</label>
          <input 
            type="text"
            placeholder="Search..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Date From</label>
          <input 
            type="date"
            value={filters.dateFrom}
            onChange={(e) => {
              setFilters({ ...filters, dateFrom: e.target.value });
              setPagination({ ...pagination, page: 1 });
            }}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Date To</label>
          <input 
            type="date"
            value={filters.dateTo}
            onChange={(e) => {
              setFilters({ ...filters, dateTo: e.target.value });
              setPagination({ ...pagination, page: 1 });
            }}
            className="filter-input"
          />
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading bills...</p>
        </div>
      )}

      {/* Bills Table */}
      {!loading && (
        <>
          <div className="table-wrapper">
            <table className="bills-table">
              <thead>
                <tr>
                  <th>Vendor Name</th>
                  <th>Invoice #</th>
                  <th>Invoice Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Confidence</th>
                  <th>Uploaded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bills.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-state">
                      No bills found. Start by uploading a new invoice.
                    </td>
                  </tr>
                ) : (
                  bills.map(bill => (
                    <tr key={bill.id} className="bill-row">
                      <td>
                        <div className="vendor-info">
                          <strong>{bill.vendor_name || 'Unknown'}</strong>
                        </div>
                      </td>
                      <td>{bill.invoice_number || '-'}</td>
                      <td>{bill.invoice_date ? formatDate(bill.invoice_date) : '-'}</td>
                      <td className="amount">
                        {bill.amount ? `₹${parseFloat(bill.amount).toFixed(2)}` : '-'}
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(bill.status)}`}>
                          {bill.status?.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <div className="confidence-meter">
                          <div className="meter-bar">
                            <div 
                              className="meter-fill"
                              style={{ width: `${bill.confidence_score || 0}%` }}
                            ></div>
                          </div>
                          <span>{bill.confidence_score || 0}%</span>
                        </div>
                      </td>
                      <td>{formatDate(bill.uploaded_at)}</td>
                      <td>
                        <button 
                          className="btn-view"
                          onClick={() => onSelectBill(bill.id)}
                          title="View details"
                        >
                          👁️ View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="pagination">
              <button 
                disabled={pagination.page === 1}
                onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                className="btn-pagination"
              >
                ← Previous
              </button>

              <div className="page-info">
                Page {pagination.page} of {pagination.pages}
              </div>

              <button 
                disabled={pagination.page === pagination.pages}
                onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                className="btn-pagination"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default BillHistoryView;
