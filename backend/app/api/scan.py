from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import uuid
import os
import aiofiles
from typing import Optional

from app.services.document_detector import (
    scan_document, apply_filter, get_document_corners_json
)

router = APIRouter()
UPLOAD_DIR = "uploads"
PROCESSED_DIR = "processed"


@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    """Upload an image and detect document corners."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    file_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"{file_id}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    async with aiofiles.open(filepath, "wb") as f:
        content = await file.read()
        await f.write(content)

    image = cv2.imread(filepath)
    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    h, w = image.shape[:2]
    corners_data = get_document_corners_json(image)

    return {
        "file_id": file_id,
        "filename": filename,
        "image_url": f"/uploads/{filename}",
        "width": w,
        "height": h,
        "corners": corners_data
    }


@router.post("/process/{file_id}")
async def process_scan(
    file_id: str,
    filter_type: str = Form("original"),
    tl_x: float = Form(None), tl_y: float = Form(None),
    tr_x: float = Form(None), tr_y: float = Form(None),
    br_x: float = Form(None), br_y: float = Form(None),
    bl_x: float = Form(None), bl_y: float = Form(None),
):
    """Process a scanned image: perspective correction + filter."""
    # Find uploaded file
    filepath = None
    for ext in [".jpg", ".jpeg", ".png", ".webp"]:
        candidate = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
        if os.path.exists(candidate):
            filepath = candidate
            break

    if not filepath:
        raise HTTPException(status_code=404, detail="Image not found")

    image = cv2.imread(filepath)
    if image is None:
        raise HTTPException(status_code=400, detail="Cannot read image")

    # Build corners if provided
    corners = None
    if all(v is not None for v in [tl_x, tl_y, tr_x, tr_y, br_x, br_y, bl_x, bl_y]):
        corners = np.array([
            [tl_x, tl_y], [tr_x, tr_y],
            [br_x, br_y], [bl_x, bl_y]
        ], dtype="float32")

    scanned = scan_document(image, corners)
    filtered = apply_filter(scanned, filter_type)

    out_filename = f"{file_id}_processed_{filter_type}.jpg"
    out_path = os.path.join(PROCESSED_DIR, out_filename)
    cv2.imwrite(out_path, filtered, [cv2.IMWRITE_JPEG_QUALITY, 95])

    return {
        "file_id": file_id,
        "processed_url": f"/processed/{out_filename}",
        "filter_type": filter_type
    }


@router.post("/filter/{file_id}")
async def apply_filter_only(
    file_id: str,
    filter_type: str = Form("original")
):
    """Apply a different filter to an already-processed image."""
    # Look for processed file first, fallback to original
    processed_candidates = [
        f for f in os.listdir(PROCESSED_DIR)
        if f.startswith(file_id) and "processed" in f
    ]

    if processed_candidates:
        filepath = os.path.join(PROCESSED_DIR, processed_candidates[0])
    else:
        filepath = None
        for ext in [".jpg", ".jpeg", ".png"]:
            candidate = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
            if os.path.exists(candidate):
                filepath = candidate
                break

    if not filepath:
        raise HTTPException(status_code=404, detail="Image not found")

    image = cv2.imread(filepath)
    filtered = apply_filter(image, filter_type)

    out_filename = f"{file_id}_filter_{filter_type}.jpg"
    out_path = os.path.join(PROCESSED_DIR, out_filename)
    cv2.imwrite(out_path, filtered, [cv2.IMWRITE_JPEG_QUALITY, 95])

    return {
        "file_id": file_id,
        "filtered_url": f"/processed/{out_filename}",
        "filter_type": filter_type
    }
