/**
 * PostgreSQL Database Schema
 * Run this with: psql -U postgres -d smart_bill_manager -f schema.sql
 */

-- Create tables
CREATE TABLE IF NOT EXISTS bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name VARCHAR(255),
  vendor_gst VARCHAR(20),
  invoice_number VARCHAR(50),
  invoice_date DATE,
  status VARCHAR(50) DEFAULT 'processing' CHECK (status IN ('processing', 'review_pending', 'verified', 'rejected', 'failed')),
  original_document_url TEXT,
  extracted_data JSONB,
  manual_edits JSONB,
  confidence_score NUMERIC(5,2),
  error_message TEXT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  verified_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  CONSTRAINT bills_vendor_invoice_unique UNIQUE(vendor_name, invoice_number)
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_name VARCHAR(255) NOT NULL,
  brand VARCHAR(50),
  hsn_code VARCHAR(10),
  description TEXT,
  unit_price NUMERIC(12,2),
  quantity_available INT DEFAULT 0,
  reorder_level INT,
  supplier_id UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bill_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  part_name VARCHAR(255),
  quantity INT,
  unit_price NUMERIC(12,2),
  total_price NUMERIC(12,2),
  hsn_code VARCHAR(10),
  inventory_item_id UUID REFERENCES inventory_items(id),
  match_score NUMERIC(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name VARCHAR(255) NOT NULL,
  gst_number VARCHAR(20) UNIQUE,
  address_line_1 TEXT,
  address_line_2 TEXT,
  city VARCHAR(100),
  state VARCHAR(50),
  postal_code VARCHAR(10),
  email VARCHAR(255),
  phone VARCHAR(20),
  contact_person VARCHAR(100),
  payment_terms VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bill_extraction_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  action VARCHAR(50), -- 'extracted', 'edited', 'verified'
  changes JSONB,
  user_id UUID,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_bills_status ON bills(status);
CREATE INDEX idx_bills_vendor_name ON bills(vendor_name);
CREATE INDEX idx_bills_invoice_date ON bills(invoice_date);
CREATE INDEX idx_bills_uploaded_at ON bills(uploaded_at DESC);
CREATE INDEX idx_inventory_brand ON inventory_items(brand);
CREATE INDEX idx_inventory_part_name ON inventory_items(part_name);
CREATE INDEX idx_vendors_gst ON vendors(gst_number);
CREATE INDEX idx_bill_line_items_bill_id ON bill_line_items(bill_id);

-- Create views for reporting
CREATE OR REPLACE VIEW bill_summary AS
SELECT 
  b.id,
  b.vendor_name,
  b.invoice_number,
  b.invoice_date,
  b.status,
  b.confidence_score,
  (b.extracted_data->>'financials')::jsonb->>'grandTotal' as total_amount,
  b.uploaded_at
FROM bills
ORDER BY b.uploaded_at DESC;

CREATE OR REPLACE VIEW vendor_statistics AS
SELECT 
  vendor_name,
  COUNT(*) as total_bills,
  COUNT(CASE WHEN status = 'verified' THEN 1 END) as verified_bills,
  AVG(confidence_score) as avg_confidence,
  MAX(invoice_date) as last_invoice_date
FROM bills
WHERE vendor_name IS NOT NULL
GROUP BY vendor_name
ORDER BY total_bills DESC;
