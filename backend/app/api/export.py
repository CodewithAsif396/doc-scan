from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
import os
import json

from app.services.pdf_generator import images_to_pdf

router = APIRouter()
PROCESSED_DIR = "processed"
UPLOAD_DIR = "uploads"
DB_FILE = "documents.json"


def get_image_path(file_id: str) -> str | None:
    for ext in [".jpg", ".jpeg", ".png"]:
        # Prefer processed
        processed = [
            f for f in os.listdir(PROCESSED_DIR)
            if f.startswith(file_id)
        ]
        if processed:
            return os.path.join(PROCESSED_DIR, processed[0])
        candidate = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
        if os.path.exists(candidate):
            return candidate
    return None


@router.post("/pdf/{doc_id}")
async def export_document_pdf(doc_id: str):
    """Export a document (all pages) as a PDF."""
    if not os.path.exists(DB_FILE):
        raise HTTPException(status_code=404, detail="No documents found")

    with open(DB_FILE) as f:
        db = json.load(f)

    doc = next((d for d in db["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    image_paths = []
    for page in doc["pages"]:
        # Extract file_id from URL
        url = page.get("processed_url") or page.get("image_url", "")
        filename = os.path.basename(url)
        filepath = os.path.join(PROCESSED_DIR, filename)
        if not os.path.exists(filepath):
            filepath = os.path.join(UPLOAD_DIR, filename)
        if os.path.exists(filepath):
            image_paths.append(filepath)

    if not image_paths:
        raise HTTPException(status_code=400, detail="No images found for this document")

    pdf_path = images_to_pdf(image_paths)
    safe_name = doc["name"].replace(" ", "_")

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=f"{safe_name}.pdf"
    )


@router.post("/pdf/single/{file_id}")
async def export_single_pdf(file_id: str):
    """Export a single scanned image as PDF."""
    filepath = get_image_path(file_id)
    if not filepath:
        raise HTTPException(status_code=404, detail="Image not found")

    pdf_path = images_to_pdf([filepath])
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename="document.pdf"
    )
