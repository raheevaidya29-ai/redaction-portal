# Transcript Redaction Portal

This is a web app I built for the intern assignment. It takes a call transcript (analyst calls with portfolio companies) and automatically removes sensitive info like names, emails, phone numbers, financial figures, etc. before the transcript gets shared more widely.

Basically: upload a transcript → get back a redacted version + a summary + key points + a log showing exactly what was removed and why.

## What it does

- Upload a transcript as TXT, PDF, or DOCX
- Finds and redacts PII automatically — names, emails, phone numbers, addresses, company names, financial numbers, legal counsel info
- Replaces each one with a placeholder like [PERSON_NAME] or [EMAIL] instead of just deleting it
- Writes a short summary of the call (150-250 words)
- Pulls out 5-10 key points as bullets
- Shows a risk score based on how much sensitive info was found
- Lets you download the redacted transcript and the audit log
- Keeps a history of past uploads (just stats, not the actual content)

## Tech I used

- Frontend: React + Vite, React Router for pages, Axios for API calls
- Backend: FastAPI (Python)
- Reading files: pdfplumber for PDFs, python-docx for Word docs
- Finding PII: a mix of regex (for emails, phone numbers, money figures, etc.) and spaCy's NER model (for names and companies, since those don't follow a fixed pattern), plus a custom rule that catches standalone name mentions once a speaker's full name is known from the call labels
- Summary: Sumy library, which picks the most important sentences from the actual transcript instead of generating new text
- History/database: SQLite, just to log basic stats about each upload

## How to run it

### Backend
```bash
cd backend
pip install -r requirements.txt
python -m spacy download en_core_web_md
uvicorn main:app --reload
```
Runs on localhost:8000

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs on localhost:5173

## API keys / env variables

None needed. Everything runs locally — no external AI API is used for redaction or summarization, so there's nothing to leak and nothing to pay for.

## Why I built it this way

Redaction: I went with regex + spaCy instead of calling an LLM API. Two reasons — first, I didn't want to send actual transcript data (with real names, emails, financials) to a third-party API, since that kind of defeats the purpose of a privacy tool. Second, regex handles the predictable stuff well (emails, phone numbers, money amounts) and spaCy's NER model handles the unpredictable stuff (names, company names) that regex can't catch with patterns alone. I also added a position-based overlap resolver so regex and NER matches don't collide or corrupt the text, plus a rule that propagates a speaker's name to any standalone mention of it later in the transcript, since the NER model alone sometimes misses repeated short-form mentions.

Summary: I used extractive summarization (Sumy/LSA) instead of an LLM generating a summary from scratch. This picks actual sentences from the transcript rather than paraphrasing, which keeps it accurate to what was really said — the assignment specifically said the summary shouldn't change the meaning of anything.

Data handling: Uploaded files get processed and then immediately deleted — nothing is saved permanently. The history database only stores things like the filename, timestamp, and how many of each PII type were found, never the actual sensitive text or numbers.

## Things I made sure to handle

- Every redacted bit gets a labeled placeholder, nothing is just silently deleted
- Speaker labels and the order of the conversation stay exactly the same
- If you upload a weird file type, an empty file, or the backend is down, you get a proper error message instead of the page just breaking
- No API keys anywhere in the code (didn't need any in the first place)

## Known limitations

- The NER model isn't perfect — on unusual names or phrasing it could occasionally miss something or over-redact a non-sensitive term. I tested it on the sample transcript and a couple of my own and it performs well, but it's not a guarantee on every possible transcript.
- Key points are pulled from the most substantial dialogue lines rather than being fully rewritten summaries, so they stay close to the original wording on purpose (ties back to "must not alter meaning").