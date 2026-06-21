import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), "history.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            processed_at TEXT NOT NULL,
            risk_level TEXT NOT NULL,
            entity_count INTEGER NOT NULL,
            breakdown TEXT NOT NULL,
            summary_word_count INTEGER NOT NULL,
            key_point_count INTEGER NOT NULL
        )
    """)
    conn.commit()
    conn.close()

def log_processing(filename, risk_level, entity_count, breakdown, summary_word_count, key_point_count):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO history (filename, processed_at, risk_level, entity_count, breakdown, summary_word_count, key_point_count)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        filename,
        datetime.now().isoformat(),
        risk_level,
        entity_count,
        json.dumps(breakdown),
        summary_word_count,
        key_point_count
    ))
    conn.commit()
    conn.close()

def get_history():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM history ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()

    result = []
    for row in rows:
        result.append({
            "id": row["id"],
            "filename": row["filename"],
            "processed_at": row["processed_at"],
            "risk_level": row["risk_level"],
            "entity_count": row["entity_count"],
            "breakdown": json.loads(row["breakdown"]),
            "summary_word_count": row["summary_word_count"],
            "key_point_count": row["key_point_count"]
        })
    return result