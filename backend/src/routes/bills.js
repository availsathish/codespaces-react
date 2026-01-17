/**
 * Bills Route Handler
 * Manages invoice upload, processing, and review workflows
 */

const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const ocrService = require('../services/ocrService');
const inventoryService = require('../services/inventoryService');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF allowed.'));
    }
  }
});

/**
 * POST /api/bills/upload
 * Upload an invoice image or PDF for processing
 */
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const billId = uuidv4();
    const db = req.app.locals.db;
    const ocrQueue = req.app.locals.ocrQueue;

    // Read file and convert to base64
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64Data = fileBuffer.toString('base64');

    // Create bill record
    const insertQuery = `
      INSERT INTO bills (id, vendor_name, status, original_document_url, uploaded_at)
      VALUES ($1, 'PENDING', 'processing', $2, NOW())
      RETURNING id, status
    `;

    const result = await db.query(insertQuery, [billId, req.file.path]);

    // Queue the OCR job
    const job = await ocrQueue.add({
      billId,
      fileData: base64Data,
      mimeType: req.file.mimetype,
      fileName: req.file.originalname
    });

    res.json({
      success: true,
      billId,
      jobId: job.id,
      status: 'processing',
      estimatedTime: '30-45 seconds',
      message: 'Document queued for processing'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      error: error.message,
      success: false
    });
  }
});

/**
 * GET /api/bills/:billId/status
 * Check processing status of a bill
 */
router.get('/:billId/status', async (req, res) => {
  try {
    const { billId } = req.params;
    const db = req.app.locals.db;

    const query = `
      SELECT id, status, extracted_data, confidence_score, error_message, updated_at
      FROM bills
      WHERE id = $1
    `;

    const result = await db.query(query, [billId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const bill = result.rows[0];

    res.json({
      billId,
      status: bill.status,
      confidenceScore: bill.confidence_score,
      extractedData: bill.extracted_data ? JSON.parse(bill.extracted_data) : null,
      errorMessage: bill.error_message,
      updatedAt: bill.updated_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/bills/:billId/extract
 * Manually trigger OCR extraction (for testing)
 */
router.post('/:billId/extract', async (req, res) => {
  try {
    const { billId } = req.params;
    const { fileData, mimeType } = req.body;
    const db = req.app.locals.db;

    if (!fileData || !mimeType) {
      return res.status(400).json({ error: 'fileData and mimeType required' });
    }

    // Perform extraction
    const extractionResult = await ocrService.extractInvoiceData(
      fileData,
      mimeType
    );

    if (!extractionResult.success) {
      // Update bill with error
      await db.query(
        `UPDATE bills SET status = $1, error_message = $2, updated_at = NOW()
         WHERE id = $3`,
        ['failed', extractionResult.error, billId]
      );

      return res.status(400).json({
        success: false,
        error: extractionResult.error
      });
    }

    // Match parts with inventory
    const partNames = extractionResult.data.lineItems.map(item => item.partName);
    const matchedParts = await inventoryService.matchPartsWithInventory(partNames);

    // Enrich line items with inventory matches
    extractionResult.data.lineItems = extractionResult.data.lineItems.map(item => ({
      ...item,
      inventoryMatch: matchedParts[item.partName],
      brand: inventoryService.identifyBrand(item.partName)
    }));

    // Validate GST if present
    if (extractionResult.data.vendorDetails.gstNumber) {
      extractionResult.data.vendorDetails.gstValidation = 
        inventoryService.validateGSTNumber(extractionResult.data.vendorDetails.gstNumber);
    }

    // Validate date
    extractionResult.data.invoiceMeta.dateValidation = 
      inventoryService.validateDateFormat(extractionResult.data.invoiceMeta.date);

    // Update bill record
    const updateQuery = `
      UPDATE bills 
      SET status = $1, 
          extracted_data = $2, 
          confidence_score = $3, 
          vendor_name = $4,
          invoice_number = $5,
          invoice_date = $6,
          updated_at = NOW()
      WHERE id = $7
      RETURNING *
    `;

    const gstNum = extractionResult.data.vendorDetails.gstNumber || null;
    const invoiceDate = extractionResult.data.invoiceMeta.dateValidation?.parsed || null;

    await db.query(updateQuery, [
      'review_pending',
      JSON.stringify(extractionResult.data),
      extractionResult.confidence,
      extractionResult.data.vendorDetails.name,
      extractionResult.data.invoiceMeta.number,
      invoiceDate,
      billId
    ]);

    res.json({
      success: true,
      billId,
      status: 'review_pending',
      extractedData: extractionResult.data,
      confidence: extractionResult.confidence,
      message: 'Data extracted successfully. Ready for review.'
    });
  } catch (error) {
    console.error('Extraction error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/bills/:billId/verify
 * Verify and finalize extracted bill data
 */
router.post('/:billId/verify', async (req, res) => {
  try {
    const { billId } = req.params;
    const { manualEdits } = req.body;
    const db = req.app.locals.db;

    // Get current bill
    const billQuery = `SELECT extracted_data FROM bills WHERE id = $1`;
    const billResult = await db.query(billQuery, [billId]);

    if (billResult.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    let extractedData = JSON.parse(billResult.rows[0].extracted_data);

    // Apply manual edits if provided
    if (manualEdits) {
      if (manualEdits.vendorDetails) {
        extractedData.vendorDetails = {
          ...extractedData.vendorDetails,
          ...manualEdits.vendorDetails
        };
      }
      if (manualEdits.lineItems) {
        extractedData.lineItems = extractedData.lineItems.map((item, idx) => ({
          ...item,
          ...(manualEdits.lineItems[idx] || {})
        }));
      }
      if (manualEdits.financials) {
        extractedData.financials = {
          ...extractedData.financials,
          ...manualEdits.financials
        };
      }
    }

    // Update bill status
    const updateQuery = `
      UPDATE bills 
      SET status = $1, 
          extracted_data = $2, 
          manual_edits = $3,
          verified_at = NOW(),
          updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;

    await db.query(updateQuery, [
      'verified',
      JSON.stringify(extractedData),
      JSON.stringify(manualEdits || {}),
      billId
    ]);

    res.json({
      success: true,
      billId,
      status: 'verified',
      message: 'Bill verified and saved successfully',
      verifiedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/bills
 * List all bills with pagination and filtering
 */
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, dateFrom, dateTo } = req.query;
    const offset = (page - 1) * limit;
    const db = req.app.locals.db;

    let query = 'SELECT id, vendor_name, status, invoice_number, invoice_date, confidence_score, uploaded_at FROM bills WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount++}`;
      params.push(status);
    }

    if (dateFrom) {
      query += ` AND uploaded_at >= $${paramCount++}`;
      params.push(new Date(dateFrom));
    }

    if (dateTo) {
      query += ` AND uploaded_at <= $${paramCount++}`;
      params.push(new Date(dateTo));
    }

    query += ` ORDER BY uploaded_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    const countResult = await db.query('SELECT COUNT(*) FROM bills');

    res.json({
      bills: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/bills/:billId
 * Delete a bill and associated data
 */
router.delete('/:billId', async (req, res) => {
  try {
    const { billId } = req.params;
    const db = req.app.locals.db;

    // Get file path for deletion
    const query = `SELECT original_document_url FROM bills WHERE id = $1`;
    const result = await db.query(query, [billId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Delete from database
    await db.query('DELETE FROM bills WHERE id = $1', [billId]);

    // Delete file if exists
    const filePath = result.rows[0].original_document_url;
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: 'Bill deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
