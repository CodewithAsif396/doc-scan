import cv2
import numpy as np
from typing import Optional
import imutils


def order_points(pts: np.ndarray) -> np.ndarray:
    """Order points: top-left, top-right, bottom-right, bottom-left."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def four_point_transform(image: np.ndarray, pts: np.ndarray) -> np.ndarray:
    """Apply perspective transform to get a top-down view of the document."""
    rect = order_points(pts)
    (tl, tr, br, bl) = rect

    widthA = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
    widthB = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
    maxWidth = max(int(widthA), int(widthB))

    heightA = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
    heightB = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
    maxHeight = max(int(heightA), int(heightB))

    dst = np.array([
        [0, 0],
        [maxWidth - 1, 0],
        [maxWidth - 1, maxHeight - 1],
        [0, maxHeight - 1]
    ], dtype="float32")

    M = cv2.getPerspectiveTransform(rect, dst)
    warped = cv2.warpPerspective(image, M, (maxWidth, maxHeight))
    return warped


def detect_document_corners(image: np.ndarray) -> Optional[np.ndarray]:
    """Detect the four corners of a document in an image."""
    orig = image.copy()
    ratio = image.shape[0] / 500.0
    resized = imutils.resize(image, height=500)

    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edged = cv2.Canny(blurred, 75, 200)

    contours = cv2.findContours(edged.copy(), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    contours = imutils.grab_contours(contours)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:5]

    screen_cnt = None
    for c in contours:
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.02 * peri, True)
        if len(approx) == 4:
            screen_cnt = approx
            break

    if screen_cnt is None:
        return None

    return screen_cnt.reshape(4, 2) * ratio


def scan_document(image: np.ndarray, corners: Optional[np.ndarray] = None) -> np.ndarray:
    """Scan document: detect edges and apply perspective transform."""
    if corners is None:
        corners = detect_document_corners(image)

    if corners is not None:
        return four_point_transform(image, corners)

    # Fallback: return original image
    return image


def apply_filter(image: np.ndarray, filter_type: str) -> np.ndarray:
    """Apply enhancement filter to scanned document."""
    if filter_type == "bw":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        _, result = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        return cv2.cvtColor(result, cv2.COLOR_GRAY2BGR)

    elif filter_type == "grayscale":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

    elif filter_type == "enhance":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        return cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)

    elif filter_type == "sharpen":
        kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
        return cv2.filter2D(image, -1, kernel)

    elif filter_type == "magic":
        # Adaptive thresholding for printed text clarity
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        result = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 11, 10
        )
        return cv2.cvtColor(result, cv2.COLOR_GRAY2BGR)

    # Default: original color
    return image


def get_document_corners_json(image: np.ndarray) -> dict:
    """Return detected corners as JSON-serializable dict."""
    corners = detect_document_corners(image)
    if corners is None:
        h, w = image.shape[:2]
        return {
            "detected": False,
            "corners": [
                {"x": 0, "y": 0},
                {"x": w, "y": 0},
                {"x": w, "y": h},
                {"x": 0, "y": h},
            ]
        }
    return {
        "detected": True,
        "corners": [
            {"x": float(corners[0][0]), "y": float(corners[0][1])},
            {"x": float(corners[1][0]), "y": float(corners[1][1])},
            {"x": float(corners[2][0]), "y": float(corners[2][1])},
            {"x": float(corners[3][0]), "y": float(corners[3][1])},
        ]
    }
