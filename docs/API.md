# API Reference

## ElevenLabs Routes

### POST /api/elevenlabs/agent-config
Builds interview prompt and returns ElevenLabs signed URL.

**Request:**
```json
{
  "candidateName": "Jane Smith",
  "position": "Senior Engineer",
  "company": "Acme Corp",
  "jobDescription": "...",
  "resumeText": "..."
}
```
**Response:**
```json
{ "signedUrl": "wss://...", "prompt": "You are conducting..." }
```

### GET /api/elevenlabs/signed-url
Returns a signed URL for public agent access.

## Interview Routes

### POST /api/interview/session/start
Initialize an interview session in your database.

### POST /api/interview/session/progress
Update session progress percentage.

### POST /api/interview/qa/track
Save a question or answer pair.

**Request:**
```json
{
  "session_id": "session_xxx",
  "type": "question | answer | system",
  "content": "Tell me about yourself",
  "timestamp": "2026-01-01T00:00:00Z"
}
```

### POST /api/interview/complete/[token]
Mark an interview as completed. Handles both JSON and FormData (sendBeacon).

## AI Routes

### POST /api/generate-jd
Generate a job description using Groq AI.

**Request:** `{ "position": "...", "company": "...", "resumeText": "..." }`
**Response:** `{ "jobDescription": "..." }`

### POST /api/extract-name
Extract candidate name from resume text using Groq AI.

**Request:** `{ "resumeText": "..." }`
**Response:** `{ "name": "Jane Smith" }`
