# Smart Bill Manager - Architecture Documentation

## Project Overview
Smart Bill Manager automates invoice data extraction using AI OCR for RKM LOOM SPARES textile components business.

## Data Schema & Extraction Requirements

### Invoice Document Structure
```json
{
  "id": "uuid",
  "uploadedAt": "2026-01-17T10:30:00Z",
  "status": "processing|verified|rejected",
  "rawImageUrl": "s3://path-to-image",
  "extractedData": {
    "vendorDetails": {
      "name": "Vendor Name",
      "gstNumber": "18AABCT1234H1Z5",
      "address": "Street, City, State, PIN"
    },
    "invoiceMeta": {
      "number": "INV-12345",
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
          "suggestedPartId": "picanol-rapier-gripper-001"
        }
      }
    ],
    "financials": {
      "subtotal": 15000.00,
      "cgst": 1350.00,
      "sgst": 1350.00,
      "igst": null,
      "grandTotal": 17700.00,
      "gstPercentage": 18
    }
  },
  "manualEdits": {
    "vendorDetails": {},
    "lineItems": {},
    "financials": {}
  }
}
```

## Tech Stack

### Frontend
- **Framework**: React 18+
- **UI Components**: Material-UI or Tailwind CSS
- **File Upload**: react-dropzone
- **Image Preview**: react-medium-image-zoom
- **State Management**: Redux Toolkit or Zustand
- **HTTP Client**: Axios or React Query

### Backend
- **Runtime**: Node.js with Express.js
- **API Documentation**: Swagger/OpenAPI
- **File Storage**: AWS S3 or local storage with CDN
- **Queue Processing**: Bull (Redis) for async OCR jobs
- **AI Integration**: Gemini 2.0 Pro or GPT-4o with vision capability
- **Validation**: Joi or Yup

### Database
- **Primary**: PostgreSQL 14+
- **Cache**: Redis
- **Schema**: See database section below

### DevOps
- **Containerization**: Docker
- **CI/CD**: GitHub Actions
- **Deployment**: AWS ECS/Lambda or DigitalOcean App Platform

## API Endpoints

### File Upload & Processing
```
POST /api/bills/upload
- Accept: multipart/form-data (image/pdf)
- Response: { jobId, status, estimatedTime }

GET /api/bills/:jobId/status
- Response: { status, progress, extractedData (if ready) }

POST /api/bills/:billId/verify
- Body: { manualEdits: {} }
- Response: { status: 'verified', savedAt }

GET /api/bills
- Query: { page, limit, status, dateRange }
- Response: { items: [], total, pages }
```

### Inventory Integration
```
GET /api/inventory/search?query=picanol
- Response: { matches: [{ id, name, matchScore }] }

POST /api/inventory/bulk-match
- Body: { partNames: [] }
- Response: { matches: { partName: { id, score } } }
```

## Brand/Part Matching Strategy

### Fuzzy Matching Rules
- **Exact Match**: Picanol, Toyota, Tsudakoma
- **Fuzzy Threshold**: 0.85+
- **Common Variations**:
  - Picanl → Picanol
  - Toyata → Toyota
  - Tsudakoma parts database

### Reference Database
```json
{
  "brands": ["Picanol", "Toyota", "Tsudakoma"],
  "commonParts": {
    "picanol": ["Rapier Gripper", "Cam", "Heald", "Reed", "Doby"],
    "toyota": ["Air Jet Nozzle", "Spindle", "Shuttle"],
    "tsudakoma": ["Selector", "Feeder", "Warp Beam"]
  }
}
```

## Processing Pipeline

1. **Upload Phase**
   - File validation (size, format)
   - S3 upload with virus scan
   - Generate job ID and queue task

2. **AI Extraction Phase**
   - Send to Gemini 2.0 Pro with vision prompt
   - Parse JSON response with validation
   - Store raw extraction

3. **Matching Phase**
   - Fuzzy match part names against inventory
   - Calculate match scores
   - Suggest alternatives

4. **Review Phase**
   - Present UI for manual verification
   - Allow edits before finalization
   - Store audit trail

5. **Database Storage**
   - Save verified data to PostgreSQL
   - Generate reports
   - Archive original document

## Security Considerations
- File upload validation and sanitization
- GST/Financial data encryption at rest
- Role-based access control (RBAC)
- Audit logging for all data modifications
- GDPR/privacy compliance for vendor data
