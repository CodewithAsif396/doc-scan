# DocScan — CamScanner Clone

A full-stack document scanning app with Python backend (OpenCV) and React Native frontend.

## Project Structure

```
├── backend/          Python FastAPI + OpenCV backend
│   ├── app/
│   │   ├── main.py
│   │   ├── api/      scan, documents, ocr, export
│   │   ├── services/ document_detector, pdf_generator, ocr_service
│   │   └── models/
│   ├── uploads/      raw uploaded images
│   ├── processed/    scanned + filtered images + PDFs
│   └── run.py
│
└── frontend/         React Native app (produces APK)
    ├── App.tsx
    └── src/
        ├── screens/  Home, Camera, Edit, Document, OCR
        ├── navigation/
        ├── theme/    colors, typography
        └── utils/    API client
```

## Features

- **Document Detection** — OpenCV edge detection + perspective transform
- **6 Filters** — Original, Magic (adaptive threshold), B&W, Grayscale, Enhance (CLAHE), Sharpen
- **Multi-page Documents** — Scan multiple pages into one document
- **OCR** — Tesseract-powered text extraction with confidence score
- **PDF Export** — Export any document as a PDF
- **Beautiful Dark UI** — Animated scan overlay, filter strips, document grid

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
# Install Tesseract: https://github.com/tesseract-ocr/tesseract
python run.py
# API runs on http://localhost:8000
# Docs at http://localhost:8000/docs
```

### Frontend

```bash
cd frontend
npm install
# For Android emulator (backend on localhost):
# Edit src/utils/api.ts → BASE_URL = 'http://10.0.2.2:8000'
# For real device:
# Edit src/utils/api.ts → BASE_URL = 'http://<your-PC-IP>:8000'
npx react-native run-android
```

### Build APK

```bash
cd frontend/android
./gradlew assembleRelease
# APK at: android/app/build/outputs/apk/release/app-release.apk
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/scan/upload | Upload image, detect corners |
| POST | /api/scan/process/{id} | Perspective correct + filter |
| POST | /api/scan/filter/{id} | Apply filter only |
| GET | /api/documents/ | List all documents |
| POST | /api/documents/ | Create document |
| POST | /api/documents/{id}/pages | Add page |
| POST | /api/ocr/{file_id} | Extract text (OCR) |
| POST | /api/export/pdf/{doc_id} | Export document as PDF |
