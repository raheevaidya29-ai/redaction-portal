import re
import spacy
import json
from sumy.parsers.plaintext import PlaintextParser
from sumy.nlp.tokenizers import Tokenizer
from sumy.summarizers.lsa import LsaSummarizer

nlp = spacy.load("en_core_web_sm")

PATTERNS = [
    (r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b', '[EMAIL]', 'Email address'),
    (r'\+?[\d\s\-().]{7,15}', '[PHONE_NUMBER]', 'Phone number'),
    (r'₹[\d,]+(\.\d+)?(\s*(crores?|lakhs?))?', '[FINANCIAL_FIGURE]', 'Financial figure (INR)'),
    (r'\$[\d,]+(\.\d+)?', '[FINANCIAL_FIGURE]', 'Financial figure (USD)'),
    (r'\b\d+(\.\d+)?%', '[FINANCIAL_FIGURE]', 'Percentage figure'),
    (r'\bPlot\s+\d+[^,\n]+', '[ADDRESS]', 'Physical address'),
    (r'\b\d{3}\s?\d{3}\b', '[PIN_CODE]', 'PIN/ZIP code'),
]

def redact_transcript(text: str) -> dict:
    redacted = text
    audit_log = []

    # Regex-based redaction
    for pattern, placeholder, reason in PATTERNS:
        matches = list(re.finditer(pattern, redacted, re.IGNORECASE))
        for match in reversed(matches):
            original = match.group()
            audit_log.append({
                "original": original,
                "replacement": placeholder,
                "reason": reason
            })
            redacted = redacted[:match.start()] + placeholder + redacted[match.end():]

    # NER-based redaction using spaCy
    doc = nlp(redacted)
    ner_replacements = []
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            ner_replacements.append((ent.text, "[PERSON_NAME]", "Person name"))
        elif ent.label_ == "ORG":
            ner_replacements.append((ent.text, "[COMPANY_NAME]", "Organization name"))
        elif ent.label_ in ("GPE", "LOC", "FAC"):
            ner_replacements.append((ent.text, "[ADDRESS]", "Location/address"))

    for original, placeholder, reason in ner_replacements:
        if original in redacted:
            audit_log.append({
                "original": original,
                "replacement": placeholder,
                "reason": reason
            })
            redacted = redacted.replace(original, placeholder)

    # Extractive summary using sumy
    parser = PlaintextParser.from_string(text, Tokenizer("english"))
    summarizer = LsaSummarizer()
    summary_sentences = summarizer(parser.document, 5)
    summary = " ".join(str(s) for s in summary_sentences)

    # Key points = first meaningful lines from each speaker turn
    lines = [l.strip() for l in text.split("\n") if l.strip() and ":" in l]
    key_points = lines[:8]

    return {
        "redacted_text": redacted,
        "summary": summary,
        "key_points": key_points,
        "audit_log": audit_log
    }