from fastapi import APIRouter, HTTPException
import os

from app.services.ocr_service import extract_text

router = APIRouter()
PROCESSED_DIR = "processed"
UPLOAD_DIR = "uploads"


@router.post("/{file_id}")
async def run_ocr(file_id: str, language: str = "eng"):
    """Extract text from a processed document image."""
    # Try processed first, then original
    filepath = None
    processed_files = [
        f for f in os.listdir(PROCESSED_DIR)
        if f.startswith(file_id)
    ]
    if processed_files:
        filepath = os.path.join(PROCESSED_DIR, processed_files[0])
    else:
        for ext in [".jpg", ".jpeg", ".png"]:
            candidate = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
            if os.path.exists(candidate):
                filepath = candidate
                break

    if not filepath:
        raise HTTPException(status_code=404, detail="Image not found")

    result = extract_text(filepath, language)
    if result.get("error") and not result.get("text"):
        raise HTTPException(status_code=500, detail=result["error"])

    return result
