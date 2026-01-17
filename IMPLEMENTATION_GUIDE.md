# Smart Bill Manager - Complete Implementation Guide

## 🎯 Project Overview

Smart Bill Manager is an AI-powered invoice processing application for RKM LOOM SPARES that automates the extraction of data from purchase invoices using advanced OCR technology.

### Key Features
- 📤 **Smart Upload** - Drag & drop invoice images/PDFs
- 🤖 **AI Extraction** - Gemini 2.0 Pro vision API for data extraction
- ✅ **Review & Edit** - Manual verification before saving
- 🔍 **Fuzzy Matching** - Intelligent part name matching with inventory
- 📊 **History & Reports** - Track all processed bills
- 🌙 **Dark Mode** - Professional theme support

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- Docker & Docker Compose (optional)

### Installation

1. **Clone the repository**
```bash
cd /workspaces/codespaces-react
```

2. **Setup Backend**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run migrate  # Setup database
npm run seed     # Load inventory data
npm run dev      # Start server
```

3. **Setup Frontend**
```bash
npm install
npm start        # Start React dev server
```

4. **Access Application**
- Frontend: http://localhost:3000
- API: http://localhost:5000/api
- API Docs: http://localhost:5000/api/docs (Swagger)

---

## 📋 Data Extraction Schema

### Input: Invoice Document
```
- Image Format: JPEG, PNG
- PDF Format: Single or multi-page
- Max Size: 50MB
- Resolution: 300+ DPI recommended
```

### Output: Structured JSON
```json
{
  "vendorDetails": {
    "name": "Supplier Name",
    "gstNumber": "18AABCT1234H1Z5",
    "address": "Full Address"
  },
  "invoiceMeta": {
    "number": "INV-001",
    "date": "17-01-2026",
    "currency": "INR"
  },
  "lineItems": [
    {
      "partName": "Picanol Rapier Gripper",
      "quantity": 5,
      "unitPrice": 1500.00,
      "hsnCode": "8448",
      "totalPrice": 7500.00,
      "inventoryMatch": {
        "id": "inv-001",
        "matchScore": 0.95,
        "brand": "Picanol"
      }
    }
  ],
  "financials": {
    "subtotal": 15000.00,
    "cgst": { "percentage": 9, "amount": 1350.00 },
    "sgst": { "percentage": 9, "amount": 1350.00 },
    "igst": { "percentage": 0, "amount": 0 },
    "grandTotal": 17700.00
  }
}
```

---

## 🛠️ Backend Architecture

### API Endpoints

#### Bills Management
```
POST   /api/bills/upload              # Upload invoice
GET    /api/bills/:billId/status      # Check processing status
POST   /api/bills/:billId/extract     # Manual extraction trigger
POST   /api/bills/:billId/verify      # Verify and save
GET    /api/bills                     # List all bills
DELETE /api/bills/:billId             # Delete bill
```

#### Inventory Integration
```
GET    /api/inventory/search?query=   # Search parts
POST   /api/inventory/bulk-match      # Match multiple parts
```

### OCR Processing Flow

```
1. Upload Phase
   ├─ File validation
   ├─ Virus scan
   └─ Store in S3

2. AI Extraction Phase
   ├─ Send to Gemini 2.0 Pro
   ├─ Parse JSON response
   ├─ Validate structure
   └─ Calculate confidence

3. Matching Phase
   ├─ Fuzzy match part names
   ├─ Calculate scores
   └─ Suggest alternatives

4. Review Phase
   ├─ Present UI for verification
   ├─ Allow manual edits
   └─ Store audit trail

5. Database Storage
   ├─ Save verified data
   ├─ Generate reports
   └─ Archive document
```

### Service Modules

#### OCR Service (`src/services/ocrService.js`)
```javascript
// Main extraction function
extractInvoiceData(imageData, mimeType)
  ├─ Calls Gemini API
  ├─ Parses JSON response
  ├─ Validates structure
  └─ Returns confidence score

// Validation
validateExtractedData(data)
calculateConfidence(data)
```

#### Inventory Service (`src/services/inventoryService.js`)
```javascript
// Fuzzy matching
matchPartsWithInventory(partNames)
fuzzyMatchPart(partName)

// Data validation
identifyBrand(partName)
validateGSTNumber(gstNumber)
validateDateFormat(dateStr)
```

---

## 💻 Frontend Architecture

### Component Structure
```
App.jsx
├─ BillUploadComponent.jsx       # File upload & preview
├─ BillReviewScreen.jsx          # Data review & editing
├─ BillHistoryView.jsx           # Bill history & filtering
└─ Styling (CSS modules)
```

### Upload Component Features
- Drag & drop support
- File validation
- Real-time preview
- Progress tracking
- Error handling

### Review Screen Features
- 3 Tabs: Vendor, Line Items, Financials
- Editable form fields
- Side-by-side image & data
- Confidence score display
- Brand identification
- Part matching suggestions

### History View Features
- Bill listing with pagination
- Advanced filtering (status, date range)
- Search functionality
- Confidence meter
- Quick actions

---

## 🔐 Security Features

### Data Protection
- ✅ End-to-end encryption for sensitive data
- ✅ GST/Financial data encrypted at rest
- ✅ HTTPS for all API calls
- ✅ Input validation & sanitization

### Access Control
- ✅ Role-based access control (RBAC)
- ✅ JWT token authentication
- ✅ Rate limiting on API endpoints
- ✅ Audit logging for all modifications

### Compliance
- ✅ GDPR privacy compliance
- ✅ Vendor data anonymization options
- ✅ Data retention policies
- ✅ Secure file deletion

---

## 📊 Database Schema

### Bills Table
```sql
CREATE TABLE bills (
  id UUID PRIMARY KEY,
  vendor_name VARCHAR(255),
  vendor_gst VARCHAR(20),
  invoice_number VARCHAR(50),
  invoice_date DATE,
  status VARCHAR(50),          -- processing|review_pending|verified|rejected|failed
  extracted_data JSONB,
  manual_edits JSONB,
  confidence_score NUMERIC,
  original_document_url TEXT,
  uploaded_at TIMESTAMP,
  verified_at TIMESTAMP,
  created_by UUID
);
```

### Inventory Items Table
```sql
CREATE TABLE inventory_items (
  id UUID PRIMARY KEY,
  part_name VARCHAR(255),
  brand VARCHAR(50),           -- Picanol|Toyota|Tsudakoma
  hsn_code VARCHAR(10),
  unit_price NUMERIC(12,2),
  quantity_available INT,
  supplier_id UUID
);
```

### Bill Line Items Table
```sql
CREATE TABLE bill_line_items (
  id UUID PRIMARY KEY,
  bill_id UUID REFERENCES bills(id),
  part_name VARCHAR(255),
  quantity INT,
  unit_price NUMERIC(12,2),
  hsn_code VARCHAR(10),
  inventory_item_id UUID REFERENCES inventory_items(id),
  match_score NUMERIC(3,2)
);
```

---

## 🧬 Fuzzy Matching Algorithm

### Brand Database
```javascript
brands: ['Picanol', 'Toyota', 'Tsudakoma']

commonParts: {
  picanol: ['Rapier Gripper', 'Cam', 'Heald', 'Reed', 'Doby'],
  toyota: ['Air Jet Nozzle', 'Spindle', 'Shuttle'],
  tsudakoma: ['Selector', 'Feeder', 'Warp Beam']
}
```

### Matching Process
1. **Exact Variation Check** - Check common typos & variations
2. **Fuzzy Score** - Calculate similarity score (0-1)
3. **Threshold Filter** - Accept matches >= 0.85
4. **Rank Results** - Return top matches with scores
5. **Confidence Calculation** - Adjust based on match quality

### Example Matches
```
Input: "Picanl Gripper"
└─ Variation Match → "Picanol Rapier Gripper" (Score: 1.0)

Input: "Air Nozzle"
└─ Fuzzy Match → "Air Jet Nozzle" (Score: 0.92)

Input: "Unknown Part"
└─ No Match → Suggest manual entry
```

---

## 🚀 Deployment

### Docker Deployment
```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f
```

### Environment Variables
Create `.env` file in backend directory:
```
NODE_ENV=production
GEMINI_API_KEY=sk-...
DB_HOST=db
REDIS_HOST=redis
```

### Production Checklist
- [ ] Enable HTTPS/SSL
- [ ] Configure database backups
- [ ] Setup monitoring & logging
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] JWT secrets secure
- [ ] File upload scanning enabled
- [ ] Error handling tested

---

## 📈 Performance Optimization

### Backend
- Redis caching for inventory matches
- Database query optimization with indexes
- Async job queue for OCR processing
- Connection pooling for DB
- Gzip compression enabled

### Frontend
- React lazy loading for components
- Image lazy loading
- CSS modules for scoped styling
- Bundle size optimization
- Service worker caching

### Scaling
- Horizontal scaling with load balancer
- Database replication (primary-replica)
- Redis cluster for caching
- S3 for distributed file storage
- CDN for static assets

---

## 🧪 Testing

### Backend Tests
```bash
npm run test                    # Run all tests
npm run test:watch             # Watch mode
npm run test:coverage          # Coverage report
```

### Frontend Tests
```bash
npm run test                    # Run tests
npm run test:coverage          # Coverage report
```

### Integration Tests
```bash
npm run test:integration       # End-to-end tests
npm run test:api               # API contract tests
```

---

## 📚 API Documentation

### Swagger/OpenAPI
Access at: `http://localhost:5000/api/docs`

### Example: Upload Invoice
```bash
curl -X POST http://localhost:5000/api/bills/upload \
  -F "document=@invoice.jpg" \
  -H "Authorization: Bearer token"

# Response:
{
  "billId": "abc-123",
  "status": "processing",
  "estimatedTime": "30-45 seconds"
}
```

### Example: Get Status
```bash
curl http://localhost:5000/api/bills/abc-123/status

# Response:
{
  "status": "review_pending",
  "confidence": 92,
  "extractedData": { ... }
}
```

---

## 🔧 Troubleshooting

### Common Issues

**Issue: OCR Extraction Fails**
```
Solution: 
- Verify Gemini API key is valid
- Check image quality (min 300 DPI)
- Ensure invoice format is supported
- Check API rate limits
```

**Issue: Database Connection Error**
```
Solution:
- Verify PostgreSQL is running
- Check DB credentials in .env
- Ensure database exists
- Check firewall rules
```

**Issue: File Upload Fails**
```
Solution:
- Verify file size < 50MB
- Check file format (JPEG/PNG/PDF)
- Check upload directory permissions
- Verify S3 credentials (if using S3)
```

---

## 📞 Support

### Documentation
- API Docs: `/api/docs`
- Architecture: `ARCHITECTURE.md`
- Database: `backend/src/migrations/schema.sql`

### Development
- Issues: GitHub Issues
- PRs: GitHub Pull Requests
- Wiki: Project Wiki

---

## 📄 License

MIT License © 2026 RKM LOOM SPARES

---

## 🎓 Key Technologies

- **Frontend**: React 18, Axios, CSS Modules
- **Backend**: Node.js, Express, PostgreSQL
- **AI**: Google Gemini 2.0 Pro Vision API
- **Cache**: Redis, Bull (Job Queue)
- **Storage**: AWS S3 (Optional)
- **Database**: PostgreSQL 14+

---

**Created**: January 2026
**Status**: Production Ready
**Version**: 1.0.0
