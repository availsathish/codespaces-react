/**
 * AI OCR Extraction Service
 * Handles integration with Gemini 2.0 Pro for invoice data extraction
 */

const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const OCR_PROMPT = `You are an expert invoice data extractor. Extract the following information from the invoice image:

1. VENDOR DETAILS:
   - Business Name
   - GST Number (if visible)
   - Address

2. INVOICE METADATA:
   - Invoice Number
   - Invoice Date (format as DD-MM-YYYY)
   - Currency (default INR)

3. LINE ITEMS (create a table):
   - Part Name/Description
   - Quantity
   - Unit Price
   - HSN Code (if available)
   - Total Price per line item

4. FINANCIAL SUMMARY:
   - Subtotal
   - CGST % and Amount
   - SGST % and Amount
   - IGST % and Amount (if applicable)
   - Grand Total

Return ONLY valid JSON, no additional text:
{
  "vendorDetails": {
    "name": "string",
    "gstNumber": "string",
    "address": "string"
  },
  "invoiceMeta": {
    "number": "string",
    "date": "DD-MM-YYYY",
    "currency": "INR"
  },
  "lineItems": [
    {
      "partName": "string",
      "quantity": number,
      "unitPrice": number,
      "hsnCode": "string",
      "totalPrice": number
    }
  ],
  "financials": {
    "subtotal": number,
    "cgst": { "percentage": number, "amount": number },
    "sgst": { "percentage": number, "amount": number },
    "igst": { "percentage": number, "amount": number },
    "grandTotal": number
  }
}`;

/**
 * Extract invoice data from image using Gemini API
 * @param {Buffer|string} imageData - Image buffer or base64 string
 * @param {string} mimeType - MIME type of image (image/jpeg, image/png, application/pdf)
 * @returns {Promise<Object>} Extracted invoice data
 */
async function extractInvoiceData(imageData, mimeType = 'image/jpeg') {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-pro-exp-02-05' });

    // Handle different input types
    let imagePart;
    if (typeof imageData === 'string') {
      // Base64 string
      imagePart = {
        inlineData: {
          data: imageData,
          mimeType
        }
      };
    } else if (Buffer.isBuffer(imageData)) {
      // Buffer
      imagePart = {
        inlineData: {
          data: imageData.toString('base64'),
          mimeType
        }
      };
    }

    const response = await model.generateContent([
      {
        text: OCR_PROMPT
      },
      imagePart
    ]);

    // Extract text from response
    let extractedText = response.response.text();
    
    // Clean up JSON if wrapped in markdown code blocks
    extractedText = extractedText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    // Parse JSON response
    const extractedData = JSON.parse(extractedText);

    // Validate extracted data structure
    validateExtractedData(extractedData);

    return {
      success: true,
      data: extractedData,
      extractedAt: new Date().toISOString(),
      confidence: calculateConfidence(extractedData)
    };
  } catch (error) {
    console.error('OCR Extraction Error:', error);
    return {
      success: false,
      error: error.message,
      data: null
    };
  }
}

/**
 * Validate extracted data structure
 * @param {Object} data - Extracted data to validate
 * @throws {Error} If data structure is invalid
 */
function validateExtractedData(data) {
  if (!data.vendorDetails || !data.invoiceMeta || !data.lineItems || !data.financials) {
    throw new Error('Invalid data structure: missing required sections');
  }

  if (!data.vendorDetails.name) {
    throw new Error('Vendor name is required');
  }

  if (!data.invoiceMeta.number || !data.invoiceMeta.date) {
    throw new Error('Invoice number and date are required');
  }

  if (!Array.isArray(data.lineItems) || data.lineItems.length === 0) {
    throw new Error('Line items must be a non-empty array');
  }

  if (!data.financials.grandTotal) {
    throw new Error('Grand total is required');
  }
}

/**
 * Calculate confidence score for extracted data
 * @param {Object} data - Extracted data
 * @returns {number} Confidence score 0-100
 */
function calculateConfidence(data) {
  let score = 100;

  // Deduct points for missing optional fields
  if (!data.vendorDetails.gstNumber) score -= 5;
  if (!data.invoiceMeta.currency) score -= 2;
  
  // Deduct for missing HSN codes
  const missingHsnCount = data.lineItems.filter(item => !item.hsnCode).length;
  score -= missingHsnCount * 3;

  // Deduct if financial data seems inconsistent
  const calculatedTotal = data.lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
  if (Math.abs(calculatedTotal - data.financials.subtotal) > 0.01) {
    score -= 10;
  }

  return Math.max(0, Math.min(100, score));
}

module.exports = {
  extractInvoiceData,
  validateExtractedData,
  calculateConfidence
};
