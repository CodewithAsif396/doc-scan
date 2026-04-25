import cv2
import numpy as np
import pytesseract
from PIL import Image
import os


def preprocess_for_ocr(image: np.ndarray) -> np.ndarray:
    """Preprocess image for better OCR accuracy."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    # Denoise
    denoised = cv2.fastNlMeansDenoising(gray, h=10)
    # Increase contrast
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(denoised)
    # Adaptive threshold
    thresh = cv2.adaptiveThreshold(
        enhanced, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY, 11, 2
    )
    return thresh


def extract_text(image_path: str, language: str = "eng") -> dict:
    """Extract text from an image using Tesseract OCR."""
    if not os.path.exists(image_path):
        return {"text": "", "confidence": 0.0, "error": "File not found"}

    try:
        image = cv2.imread(image_path)
        preprocessed = preprocess_for_ocr(image)

        # Get detailed data including confidence
        data = pytesseract.image_to_data(
            preprocessed,
            lang=language,
            output_type=pytesseract.Output.DICT
        )

        text = pytesseract.image_to_string(preprocessed, lang=language)

        # Calculate average confidence (ignore -1 values)
        confidences = [c for c in data["conf"] if c != -1]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0.0

        return {
            "text": text.strip(),
            "confidence": round(avg_confidence, 2),
            "word_count": len([w for w in text.split() if w.strip()]),
            "error": None
        }
    except Exception as e:
        return {"text": "", "confidence": 0.0, "error": str(e)}
