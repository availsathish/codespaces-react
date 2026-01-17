# 🚀 Quick Start Guide - Smart Bill Manager

## 5-Minute Setup

### Prerequisites Check
```bash
node --version        # Should be 18+
npm --version         # Should be 9+
psql --version        # Should be 14+
redis-cli --version   # Should be 7+
```

### Step 1: Backend Setup (2 min)
```bash
cd backend
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your Gemini API key:
# - Get from: https://aistudio.google.com/apikey
# - DB credentials (default: postgres/postgres)
# - Redis config (default: localhost:6379)
```

### Step 2: Database Setup (1 min)
```bash
# Create database (in separate terminal)
createdb smart_bill_manager

# Run migrations
psql -U postgres -d smart_bill_manager -f backend/src/migrations/schema.sql

# Verify (should see tables and views)
psql -U postgres -d smart_bill_manager -c "\dt"
```

### Step 3: Start Backend (1 min)
```bash
cd backend
npm run dev
# ✓ Server running on port 5000
```

### Step 4: Start Frontend (1 min)
```bash
# In new terminal
npm install
npm start
# ✓ Browser opens at http://localhost:3000
```

---

## 🎯 First Test

1. **Navigate to Upload Tab**
   - Open http://localhost:3000
   - Click "📤 Upload Bill"

2. **Upload Sample Invoice**
   - Drag & drop an invoice image (JPEG/PNG)
   - Or click to browse
   - Click "🚀 Extract Data"

3. **Wait for Processing**
   - Progress bar shows "AI is reading your document..."
   - Typically 30-45 seconds

4. **Review Extracted Data**
   - Check "👤 Vendor" tab for business info
   - Check "📦 Line Items" for parts
   - Check "💰 Financials" for amounts

5. **Verify & Save**
   - Click ✏️ Edit to make changes (optional)
   - Click ✅ Verify & Save
   - Success! Bill is now in database

6. **View History**
   - Click "📊 History" tab
   - See all processed bills
   - Filter by status, date, vendor
   - Click 👁️ View to see details again

---

## 📊 Expected Data Flow

```
Invoice Image
    ↓
[Upload Component]
    ↓
Backend Validation
    ↓
Gemini AI Extraction
    ↓
Fuzzy Matching
    ↓
[Review Screen]
    ↓
Manual Edits (optional)
    ↓
Database Storage
    ↓
[History View]
```

---

## 🔧 Common Issues & Solutions

### "Cannot find module" errors
```bash
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### "GEMINI_API_KEY not found"
```bash
# Solution: Check .env file
cat backend/.env | grep GEMINI_API_KEY

# Should see: GEMINI_API_KEY=sk-...
# If not, get key from: https://aistudio.google.com/apikey
```

### "Database connection refused"
```bash
# Solution: Verify PostgreSQL is running
psql -U postgres -d smart_bill_manager -c "SELECT 1"

# If fails, start PostgreSQL:
# macOS: brew services start postgresql
# Ubuntu: sudo service postgresql start
# Docker: docker run -d -p 5432:5432 postgres:14
```

### "Port 5000 already in use"
```bash
# Solution: Kill existing process
lsof -i :5000
kill -9 <PID>

# Or use different port in .env
PORT=5001
```

### "Port 3000 already in use"
```bash
# Solution: Use different port
PORT=3001 npm start
```

---

## 📂 File Organization

```
Quick Reference:

Backend API:       http://localhost:5000/api
Frontend UI:       http://localhost:3000
Swagger Docs:      http://localhost:5000/api/docs

Key Files:
- server.js        → Main backend entry
- App.jsx          → Main frontend entry
- ocrService.js    → AI extraction logic
- inventoryService.js → Fuzzy matching
- schema.sql       → Database setup
```

---

## 💾 Sample Invoice for Testing

You can use any textile invoice PDF/image with:
- Vendor name and GST number
- Invoice number and date
- Line items with part names and quantities
- Total amount with GST breakdown

**Example line items to test:**
- Picanol Rapier Gripper (fuzzy matching test: "Picanl Gripper")
- Toyota Air Jet Nozzle (brand identification)
- Tsudakoma Selector (multi-brand support)

---

## 🛠️ Development Workflow

### Backend Development
```bash
cd backend

# Development mode (auto-restart on changes)
npm run dev

# Run tests
npm run test

# Check linting
npm run lint
```

### Frontend Development
```bash
# Hot reload on changes
npm start

# Build for production
npm run build

# Run tests
npm run test
```

---

## 📊 Monitoring

### Backend Logs
```bash
# See real-time API calls
tail -f backend/logs/access.log

# See errors
tail -f backend/logs/error.log
```

### Database Status
```bash
# Connect to database
psql -U postgres -d smart_bill_manager

# View all bills
SELECT id, vendor_name, status, confidence_score FROM bills;

# View a specific bill
SELECT extracted_data FROM bills WHERE id = 'bill-uuid';
```

---

## 🚀 Next: Deploy to Production

After testing locally, see [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for:
- Docker deployment
- AWS deployment
- Environment configuration
- Security hardening
- Performance optimization

---

## 🎓 Learning Resources

1. **Architecture Overview**
   - Read: [ARCHITECTURE.md](./ARCHITECTURE.md)
   - Understand: Data flow, API endpoints, database schema

2. **Implementation Details**
   - Read: [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
   - Learn: Setup, testing, troubleshooting

3. **API Documentation**
   - Access: http://localhost:5000/api/docs (when running)
   - Try: Interactive API explorer

4. **Code Comments**
   - Backend: `backend/src/services/*.js`
   - Frontend: `src/components/*.jsx`

---

## 📞 Getting Help

### Check Logs
```bash
# Backend errors
tail -100 backend/logs/error.log

# Browser console (F12)
# React errors and network issues
```

### Test API Manually
```bash
# List bills
curl http://localhost:5000/api/bills

# Get bill status
curl http://localhost:5000/api/bills/{billId}/status

# Search inventory
curl "http://localhost:5000/api/inventory/search?query=picanol"
```

### Debug Frontend
```bash
# Open React Developer Tools (Chrome extension)
# Check Network tab for API calls
# Check Console for JavaScript errors
```

---

## ✨ Pro Tips

1. **Keyboard Shortcuts**
   - Tab key: Navigate between fields
   - Enter: Submit forms
   - Esc: Close dialogs

2. **Batch Processing**
   - Upload multiple invoices sequentially
   - They're processed in background queue
   - Check history to see all

3. **Dark Mode**
   - Click 🌙 in header to toggle
   - Preference saved in localStorage
   - Better for low-light environments

4. **Responsive Design**
   - Works on desktop, tablet, mobile
   - Touch-friendly on mobile devices
   - Resizable components

---

## 🎯 Success Checklist

After setup, verify:
- [ ] Backend server running (port 5000)
- [ ] Frontend UI loads (port 3000)
- [ ] Database connected (psql works)
- [ ] Can upload a test invoice
- [ ] AI extraction completes
- [ ] Data appears in review screen
- [ ] Can verify and save
- [ ] Bill appears in history
- [ ] Dark mode toggle works
- [ ] Responsive on mobile

---

**All set! Start uploading invoices! 🎉**

For detailed setup, see [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
For architecture details, see [ARCHITECTURE.md](./ARCHITECTURE.md)
For project overview, see [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)
