from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import tempfile
from collections import Counter

from parser import parse_file
from redactor import redact_transcript
import database

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

database.init_db()

def get_risk_level(count):
    if count >= 10:
        return "High Risk"
    elif count >= 5:
        return "Medium Risk"
    return "Low Risk"

@app.post("/process")
async def process_transcript(file: UploadFile = File(...)):
    allowed = [".txt", ".pdf", ".docx"]
    ext = os.path.splitext(file.filename)[1].lower()

    if ext not in allowed:
        raise HTTPException(status_code=400, detail="Unsupported file type. Upload TXT, PDF, or DOCX.")

    if file.size == 0:
        raise HTTPException(status_code=400, detail="File is empty.")

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        text = parse_file(tmp_path, file.filename)
        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from file.")

        result = redact_transcript(text)

        entity_count = len(result["audit_log"])
        risk_level = get_risk_level(entity_count)
        breakdown = dict(Counter(entry["replacement"] for entry in result["audit_log"]))
        summary_word_count = len(result["summary"].split())
        key_point_count = len(result["key_points"])

        database.log_processing(
            filename=file.filename,
            risk_level=risk_level,
            entity_count=entity_count,
            breakdown=breakdown,
            summary_word_count=summary_word_count,
            key_point_count=key_point_count
        )

        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        os.unlink(tmp_path)

@app.get("/history")
async def get_processing_history():
    return database.get_history()