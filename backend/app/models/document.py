from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class Corner(BaseModel):
    x: float
    y: float


class ScanRequest(BaseModel):
    filter_type: Optional[str] = "original"
    corners: Optional[List[Corner]] = None


class DocumentPage(BaseModel):
    id: str
    image_url: str
    processed_url: Optional[str] = None
    filter_applied: str = "original"
    created_at: datetime = datetime.now()


class Document(BaseModel):
    id: str
    name: str
    pages: List[DocumentPage] = []
    created_at: datetime = datetime.now()
    updated_at: datetime = datetime.now()


class FilterResponse(BaseModel):
    filtered_url: str
    filter_type: str


class OCRResponse(BaseModel):
    text: str
    confidence: float
    word_count: int
    error: Optional[str] = None


class ExportResponse(BaseModel):
    pdf_url: str
    filename: str
    page_count: int
