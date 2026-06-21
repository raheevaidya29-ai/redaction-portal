import re
import spacy
from sumy.parsers.plaintext import PlaintextParser
from sumy.nlp.tokenizers import Tokenizer
from sumy.summarizers.lsa import LsaSummarizer

nlp = spacy.load("en_core_web_md")

TITLE_BLOCKLIST = {
    "cfo", "ceo", "coo", "cto", "vp", "vp sales", "analyst", "manager",
    "director", "founder", "president", "chairman"
}

REGEX_PATTERNS = [
    (r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b', '[EMAIL]', 'Email address'),
    (r'(?:\+\d{1,3}[\s-]?)?\d{3,5}[\s-]?\d{4,6}\b', '[PHONE_NUMBER]', 'Phone number'),
    (r'₹\s?[\d,]+(?:\.\d+)?\s?(?:crores?|lakhs?)?', '[FINANCIAL_FIGURE]', 'Financial figure (INR)'),
    (r'\$\s?[\d,]+(?:\.\d+)?', '[FINANCIAL_FIGURE]', 'Financial figure (USD)'),
    (r'\b\d+(?:\.\d+)?%', '[FINANCIAL_FIGURE]', 'Percentage figure'),
    (r'\bPlot\s+\d+[^.\n]*?\b\d{6}\b', '[ADDRESS]', 'Physical address'),
]

SPEAKER_LABEL_PATTERN = re.compile(r'\(([A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2})\)')

def get_regex_matches(text):
    matches = []
    for pattern, placeholder, reason in REGEX_PATTERNS:
        for m in re.finditer(pattern, text, re.IGNORECASE):
            matches.append((m.start(), m.end(), placeholder, reason, m.group()))
    return matches

def get_ner_matches(text):
    doc = nlp(text)
    matches = []
    for ent in doc.ents:
        clean = ent.text.strip().lower().strip("()")
        if clean in TITLE_BLOCKLIST or len(ent.text.strip()) <= 2:
            continue
        if ent.label_ == "PERSON":
            matches.append((ent.start_char, ent.end_char, "[PERSON_NAME]", "Person name", ent.text))
        elif ent.label_ == "ORG":
            matches.append((ent.start_char, ent.end_char, "[COMPANY_NAME]", "Organization name", ent.text))
        elif ent.label_ in ("GPE", "LOC", "FAC"):
            matches.append((ent.start_char, ent.end_char, "[ADDRESS]", "Location/address", ent.text))
    return matches

def get_speaker_name_matches(text):
    names = set()
    for m in SPEAKER_LABEL_PATTERN.finditer(text):
        full_name = m.group(1)
        names.add(full_name)
        for part in full_name.split():
            if len(part) > 2:
                names.add(part)

    matches = []
    for name in names:
        for m in re.finditer(r'\b' + re.escape(name) + r'\b', text):
            matches.append((m.start(), m.end(), "[PERSON_NAME]", "Person name (speaker reference)", m.group()))
    return matches

def resolve_overlaps(matches):
    matches.sort(key=lambda m: (m[0], -(m[1] - m[0])))
    resolved = []
    last_end = -1
    for m in matches:
        start, end = m[0], m[1]
        if start >= last_end:
            resolved.append(m)
            last_end = end
    return resolved

def apply_redactions(text, matches):
    result = []
    audit_log = []
    cursor = 0
    for start, end, placeholder, reason, original in matches:
        result.append(text[cursor:start])
        result.append(placeholder)
        audit_log.append({"original": original, "replacement": placeholder, "reason": reason})
        cursor = end
    result.append(text[cursor:])
    return "".join(result), audit_log

def redact_transcript(text: str) -> dict:
    all_matches = get_regex_matches(text) + get_ner_matches(text) + get_speaker_name_matches(text)
    resolved_matches = resolve_overlaps(all_matches)
    redacted, audit_log = apply_redactions(text, resolved_matches)

    parser = PlaintextParser.from_string(text, Tokenizer("english"))
    summarizer = LsaSummarizer()
    summary_sentences = summarizer(parser.document, 6)
    summary = " ".join(str(s) for s in summary_sentences)

    words = summary.split()
    if len(words) > 250:
        summary = " ".join(words[:250])
    elif len(words) < 150:
        summary_sentences = summarizer(parser.document, 9)
        summary = " ".join(str(s) for s in summary_sentences)
        words = summary.split()
        if len(words) > 250:
            summary = " ".join(words[:250])

    lines = [l.strip() for l in text.split("\n") if l.strip() and ":" in l]
    key_points = []
    for line in lines:
        content = line.split(":", 1)[1].strip()
        if len(content.split()) >= 6:
            key_points.append(content)
        if len(key_points) >= 8:
            break
    if len(key_points) < 5:
        key_points = [l.split(":", 1)[1].strip() for l in lines[:8]]

    return {
        "redacted_text": redacted,
        "summary": summary,
        "key_points": key_points,
        "audit_log": audit_log
    }