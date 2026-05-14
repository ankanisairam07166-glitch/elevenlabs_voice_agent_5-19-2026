# Deployment Guide

## Prerequisites
- Node.js 18+
- ElevenLabs account with Conversational AI agent created
- Groq API key

## Local Development
```bash
npm install
cp .env.example .env.local
# Fill in .env.local with your API keys
npm run dev
```

## Production (Vercel)
```bash
npm install -g vercel
vercel
# Add environment variables in Vercel dashboard
```

## Production (Self-hosted)
```bash
npm install
npm run build
npm start
```

## Environment Variables
| Variable | Required | Description |
|---|---|---|
| ELEVENLABS_API_KEY | ✅ | ElevenLabs API key |
| ELEVENLABS_AGENT_ID | ✅ | Your Conversational AI agent ID |
| NEXT_PUBLIC_ELEVENLABS_AGENT_ID | ✅ | Same as above (client-side) |
| GROQ_API_KEY | ✅ | Groq AI key for JD generation |
| BACKEND_URL | ❌ | Your backend for DB persistence |

## Database Integration
The API routes in `/app/api/interview/` contain TODO comments
where you should add your database calls (Prisma, Supabase, etc.)
