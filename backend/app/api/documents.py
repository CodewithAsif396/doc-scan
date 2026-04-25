import json
import os
import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException
from typing import List

router = APIRouter()
DB_FILE = "documents.json"


def load_db() -> dict:
    if not os.path.exists(DB_FILE):
        return {"documents": []}
    with open(DB_FILE, "r") as f:
        return json.load(f)


def save_db(data: dict):
    with open(DB_FILE, "w") as f:
        json.dump(data, f, indent=2, default=str)


@router.get("/")
async def list_documents():
    db = load_db()
    return {"documents": db["documents"]}


@router.post("/")
async def create_document(name: str = "Untitled Document"):
    db = load_db()
    doc = {
        "id": str(uuid.uuid4()),
        "name": name,
        "pages": [],
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat(),
    }
    db["documents"].append(doc)
    save_db(db)
    return doc


@router.get("/{doc_id}")
async def get_document(doc_id: str):
    db = load_db()
    doc = next((d for d in db["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.put("/{doc_id}/rename")
async def rename_document(doc_id: str, name: str):
    db = load_db()
    doc = next((d for d in db["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    doc["name"] = name
    doc["updated_at"] = datetime.now().isoformat()
    save_db(db)
    return doc


@router.post("/{doc_id}/pages")
async def add_page(doc_id: str, image_url: str, processed_url: str = None, filter_applied: str = "original"):
    db = load_db()
    doc = next((d for d in db["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    page = {
        "id": str(uuid.uuid4()),
        "image_url": image_url,
        "processed_url": processed_url,
        "filter_applied": filter_applied,
        "created_at": datetime.now().isoformat(),
    }
    doc["pages"].append(page)
    doc["updated_at"] = datetime.now().isoformat()
    save_db(db)
    return page


@router.delete("/{doc_id}/pages/{page_id}")
async def delete_page(doc_id: str, page_id: str):
    db = load_db()
    doc = next((d for d in db["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    doc["pages"] = [p for p in doc["pages"] if p["id"] != page_id]
    doc["updated_at"] = datetime.now().isoformat()
    save_db(db)
    return {"message": "Page deleted"}


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    db = load_db()
    db["documents"] = [d for d in db["documents"] if d["id"] != doc_id]
    save_db(db)
    return {"message": "Document deleted"}
