# Architecture Overview

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Voice AI**: ElevenLabs Conversational AI
- **JD Generation**: Groq AI (llama-3.3-70b-versatile)
- **Name Extraction**: Groq AI

## Directory Structure
```
ai-interview-platform/
├── app/                         Next.js App Router
│   ├── page.tsx                 Home page
│   ├── interview/page.tsx       Interview route
│   └── api/
│       ├── elevenlabs/          ElevenLabs API routes
│       │   ├── signed-url/      Secure session token
│       │   └── agent-config/    Dynamic prompt injection
│       ├── generate-jd/         Groq JD generation
│       ├── extract-name/        Groq name extraction
│       └── interview/           Session tracking routes
│           ├── session/start    Init session in DB
│           ├── session/progress Update progress
│           ├── qa/track         Save Q&A pairs
│           └── complete/[token] Mark interview done
├── components/
│   ├── interview/
│   │   ├── InteractiveAvatarWrapper.tsx  Root component
│   │   ├── InterviewSession.tsx          ElevenLabs voice UI
│   │   ├── InterviewSetup.tsx            4-step setup wizard
│   │   ├── LaunchScreen.tsx              Loading animation
│   │   ├── StepIndicator.tsx             Progress steps
│   │   ├── IntegrityMonitor.tsx          Proctoring (placeholder)
│   │   └── setup/                        Setup step components
│   └── ui/                              Shared UI components
├── hooks/
│   ├── useElevenLabsAgent.ts    ElevenLabs conversation hook
│   ├── useInterviewSetup.ts     Setup wizard logic
│   └── useSpeechRecognition.ts  Browser speech API
└── lib/
    ├── types.ts                 TypeScript interfaces
    ├── constants.ts             App-wide constants
    └── utils.ts                 Shared utilities
```

## Data Flow
```
User → /interview
  → InteractiveAvatarWrapper (checks sessionStorage)
  → InterviewSetup (4-step wizard if no session)
      Step 1: Position + Company + Candidate Name
      Step 2: Resume Upload (Groq extracts name)
      Step 3: Groq generates Job Description
      Step 4: Ready → "Start Interview"
          → POST /api/elevenlabs/agent-config
              → Builds interview prompt
              → Gets ElevenLabs signed URL
          → ElevenLabs Conversation.startSession()
          → Voice interview begins
          → Q&A tracked via /api/interview/qa/track
          → Completed via /api/interview/complete/[token]
```
