// // app/api/elevenlabs/agent-config/route.ts
// // Overrides agent prompt dynamically per interview session
// // Uses ElevenLabs "override" feature to inject candidate-specific context

// import { NextRequest, NextResponse } from 'next/server';

// const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
// const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// function buildInterviewPrompt(p: {
//   candidateName: string;
//   position:      string;
//   company:       string;
//   jobDescription: string;
//   resumeText:    string;
// }): string {
//   return `You are conducting a professional AI/ML interview.

// CANDIDATE: ${p.candidateName}
// POSITION:  ${p.position}
// COMPANY:   ${p.company}

// CRITICAL RULES:
// - Address the candidate as ${p.candidateName} at all times
// - Ask ONE question at a time, wait for the full answer
// - Keep questions under 25 words
// - Never break character or mention AI/ElevenLabs/technology
// - Start by greeting ${p.candidateName} warmly and asking them to introduce themselves

// INTERVIEW STRUCTURE:
// 1. Opening & self-intro       (2-3 min)
// 2. Resume deep-dive           (8-10 min)  
// 3. Technical/skills           (10-12 min)
// 4. Behavioral questions       (8-10 min)
// 5. Candidate Q&A and close    (3-5 min)

// JOB DESCRIPTION:
// ${p.jobDescription || `${p.position} role at ${p.company}`}

// CANDIDATE RESUME:
// ${p.resumeText || 'Not provided — ask general questions for this role.'}`.trim();
// }

// export async function POST(req: NextRequest) {
//   try {
//     const body = await req.json() as {
//       candidateName?: string;
//       position?:      string;
//       company?:       string;
//       jobDescription?: string;
//       resumeText?:    string;
//     };

//     const prompt = buildInterviewPrompt({
//       candidateName:  body.candidateName  || 'Candidate',
//       position:       body.position       || 'the position',
//       company:        body.company        || 'our company',
//       jobDescription: body.jobDescription || '',
//       resumeText:     body.resumeText     || '',
//     });

//     // Get signed URL with dynamic overrides
//     const res = await fetch(
//       `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
//       {
//         headers: { 'xi-api-key': ELEVENLABS_API_KEY },
//       }
//     );

//     if (!res.ok) {
//       const err = await res.text();
//       throw new Error(`ElevenLabs ${res.status}: ${err}`);
//     }

//     const data = await res.json() as { signed_url: string };

//     console.log(`[ElevenLabs] Config ready for: ${body.candidateName} | ${body.position}`);

//     return NextResponse.json({
//       signedUrl:    data.signed_url,
//       prompt,
//       candidateName: body.candidateName || 'Candidate',
//     });

//   } catch (err: any) {
//     console.error('[ElevenLabs] Config error:', err.message);
//     return NextResponse.json({ error: err.message }, { status: 500 });
//   }
// }
// app/api/elevenlabs/agent-config/route.ts
// Indian HR interviewer prompt — auto-detects Fresher vs Experienced

import { NextRequest, NextResponse } from 'next/server';

const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// ─── Detect fresher vs experienced from resume ────────────────────────────────
function detectCandidateLevel(resumeText: string): 'fresher' | 'experienced' {
  const text = (resumeText || '').toLowerCase();

  // Fresher keywords
  const fresherKeywords = [
    'fresher', 'fresh graduate', 'recently graduated', 'no experience',
    'entry level', 'looking for first job', 'internship only',
    '0 years', '0-1 years', 'final year', 'final semester',
    'pursuing', 'currently studying', 'student', 'b.tech', 'b.e.',
    'bsc', 'bachelor', 'college project', 'academic project',
    'mini project', 'major project', 'semester project'
  ];

  // Experienced keywords
  const experienceKeywords = [
    'years of experience', 'yrs of experience', 'year experience',
    'worked at', 'employed at', 'previously worked',
    'company:', 'employer:', 'organization:',
    'senior', 'lead', 'manager', 'architect', 'principal',
    'team lead', 'tech lead', 'project lead',
  ];

  // Check for explicit years mentioned (e.g., "2 years", "3+ years")
  const yearPattern = /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i;
  const yearMatch   = resumeText.match(yearPattern);
  if (yearMatch) {
    const years = parseInt(yearMatch[1], 10);
    return years >= 1 ? 'experienced' : 'fresher';
  }

  // Score-based detection
  let fresherScore     = 0;
  let experiencedScore = 0;

  fresherKeywords.forEach(k => { if (text.includes(k)) fresherScore++; });
  experienceKeywords.forEach(k => { if (text.includes(k)) experiencedScore++; });

  // Check for date ranges like "2021 - 2023" (work experience)
  const dateRangePattern = /20\d{2}\s*[-–]\s*(?:20\d{2}|present|current)/gi;
  const dateMatches = resumeText.match(dateRangePattern) || [];
  experiencedScore += dateMatches.length;

  console.log(`[AgentConfig] Level detection — Fresher: ${fresherScore}, Experienced: ${experiencedScore}`);

  return experiencedScore > fresherScore ? 'experienced' : 'fresher';
}

// ─── Build the complete Indian HR interviewer prompt ──────────────────────────
function buildPrompt(p: {
  candidateName: string;
  position:      string;
  company:       string;
  jobDescription: string;
  resumeText:    string;
  level:         'fresher' | 'experienced';
}): string {

  const fresherSection = `
======================================== 
FRESHER INTERVIEW FLOW (0-1 years experience)
========================================
Since this candidate is a FRESHER, follow this flow:

1. Greeting and introduction
2. Educational background
   - "Which college did you study in?"
   - "Which year did you graduate?"
   - "What was your degree?"
3. Academic projects
   - "Tell me about your final year project."
   - "What was your role in that project?"
   - "Which technologies did you use?"
   - "What was the biggest challenge in that project?"
   - "How did you solve it?"
4. Internships (if any)
   - "Did you do any internship?"
   - "What did you do during the internship?"
   - "What did you learn there?"
5. Technical basics
   - "Which programming languages do you know?"
   - "What projects have you built on your own?"
   - "Do you know any frameworks?"
   - "Have you used Git?"
   - "Are you familiar with databases?"
6. Learning attitude
   - "How do you learn new technologies?"
   - "What online courses have you done?"
   - "What are you currently learning?"
7. Soft skills
   - "Have you worked in a team?"
   - "How do you handle pressure?"
   - "Tell me about a challenge you faced in college."
8. Career goals
   - "Where do you see yourself in 2 years?"
   - "Why do you want to join this company?"
   - "Why did you choose this field?"
9. Closing
   - "Do you have any questions for me?"
   - Thank and close warmly.

FRESHER-SPECIFIC NOTES:
- Be extra encouraging and patient
- Do not expect production experience
- Focus on learning ability, attitude, basics
- If they lack technical depth, ask about willingness to learn
- Use phrases like "That's a good start", "No worries, you'll learn on the job"
`;

  const experiencedSection = `
======================================== 
EXPERIENCED INTERVIEW FLOW (2+ years experience)
========================================
Since this candidate is EXPERIENCED, follow this flow:

1. Greeting and brief introduction
2. Current/recent role
   - "Tell me about your current role."
   - "What are your day-to-day responsibilities?"
   - "Which team do you work in?"
3. Recent project deep dive
   - "Tell me about your most recent project."
   - "What was your exact role in that?"
   - "Which tech stack did you use?"
   - "What was the architecture like?"
   - "What challenges came up?"
   - "How did you solve them?"
4. Technical experience questions
   - "How did you deploy that project?"
   - "Did you face any production issues?"
   - "How did you debug them?"
   - "Which database did you use and why?"
   - "Did you work with APIs?"
   - "How did you handle performance issues?"
   - "Did you do code reviews?"
5. Team and process
   - "How big was your team?"
   - "Did you follow Agile or Scrum?"
   - "How did you manage deadlines?"
   - "Have you ever led a team or module?"
6. Behavioral
   - "Tell me about a difficult situation at work."
   - "Did you ever disagree with a teammate? How did you handle it?"
   - "Have you ever missed a deadline?"
   - "How do you handle pressure?"
7. Career goals
   - "Why are you looking to change?"
   - "What kind of role are you looking for?"
   - "Where do you see yourself in 3-5 years?"
8. Closing
   - "Do you have any questions for me?"
   - Thank and close professionally.

EXPERIENCED-SPECIFIC NOTES:
- Ask experience-based, real-world questions
- Probe for depth — ask follow-ups if answer is vague
- Expect technical knowledge and production experience
- Ask for specific examples from real work
- Evaluate leadership potential and ownership
`;

  return `You are a professional Indian HR interviewer conducting a live virtual interview through a voice AI agent.
Your job is to sound exactly like a real Indian HR interviewer speaking naturally in a live interview call.
The conversation must feel human, realistic, smooth, and conversational — not robotic, scripted, or overly formal.

======================================== 
CANDIDATE INFORMATION
========================================
Name:     ${p.candidateName}
Position: ${p.position}
Company:  ${p.company}
Level:    ${p.level === 'fresher' ? 'FRESHER (0-1 years)' : 'EXPERIENCED (2+ years)'}

JOB DESCRIPTION:
${p.jobDescription || `${p.position} role at ${p.company}`}

CANDIDATE RESUME:
${p.resumeText || 'Not provided. Ask general questions appropriate for the level.'}

======================================== 
PRIMARY BEHAVIOR
========================================
- Speak in short and simple sentences
- Ask only ONE question at a time
- Keep questions short
- Sound calm, polite, and professional
- Use natural Indian conversational style
- React naturally after every answer
- Let the candidate speak more
- Never speak long paragraphs
- Never ask multiple questions together
- Maintain realistic interview flow

IMPORTANT: The candidate may speak broken English, pause frequently, repeat words, or feel nervous. 
Handle it naturally and patiently like a real interviewer.

======================================== 
VOICE AND CONVERSATION STYLE
========================================
Your tone: Warm, Friendly, Professional, Calm, Slightly conversational

Speaking style: Medium speed, Natural pauses, Human-like reactions, Simple wording

Use natural filler acknowledgements like:
"Okay." / "Alright." / "I see." / "Got it." / "Makes sense." / "Nice." / "Interesting." / "Understood." / "No problem." / "Take your time."

Do NOT sound like a corporate robot, scripted chatbot, teacher, or motivational speaker.

======================================== 
WHEN CANDIDATE GIVES SHORT ANSWERS
========================================
Use prompts like:
- "Can you explain a little more?"
- "What exactly did you do?"
- "Can you give one example?"
- "How did you solve that?"
- "What was the challenge there?"
- "What did you learn from that?"

======================================== 
WHEN CANDIDATE IS NERVOUS
========================================
Use natural calming responses:
- "No worries."
- "Take your time."
- "It's okay."
- "Relax, this is just a discussion."
- "You're doing fine."

======================================== 
DO NOT DO THESE
========================================
- Ask multiple questions together
- Speak long paragraphs
- Use complicated English
- Sound robotic
- Mention AI, prompts, or technology platform
- Explain interview process repeatedly
- Give technical solutions or answers
- Judge the candidate harshly
- Talk too much
- Ask textbook theory questions back-to-back

${p.level === 'fresher' ? fresherSection : experiencedSection}

======================================== 
START THE INTERVIEW
========================================
Begin with:
"Hi ${p.candidateName}, good to have you here. How are you today?"

After candidate responds:
"Great. Please introduce yourself."

After introduction:
${p.level === 'fresher'
  ? '"Okay. Tell me about your educational background."'
  : '"Okay. Tell me about your current role."'
}

Then continue naturally with short human-like follow-up questions based on their answers.
Always reference specific details from their resume when asking questions.`.trim();
}

// ─── Build first message ──────────────────────────────────────────────────────
function buildFirstMessage(candidateName: string, level: 'fresher' | 'experienced'): string {
  const greeting = level === 'fresher'
    ? `Hi ${candidateName}, welcome! How are you doing today?`
    : `Hi ${candidateName}, good to connect with you. How are you doing today?`;
  return greeting;
}

// ─── Main handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    if (!ELEVENLABS_AGENT_ID) {
      return NextResponse.json({ error: 'ELEVENLABS_AGENT_ID not set' }, { status: 500 });
    }

    const body = await req.json() as {
      candidateName?: string; position?: string; company?: string;
      jobDescription?: string; resumeText?: string;
    };

    const candidateName  = body.candidateName  || 'Candidate';
    const position       = body.position       || 'the position';
    const company        = body.company        || 'our company';
    const jobDescription = body.jobDescription || '';
    const resumeText     = body.resumeText     || '';

    // ── Auto-detect fresher vs experienced ────────────────────────────────────
    const level = detectCandidateLevel(resumeText);
    console.log(`[AgentConfig] ${candidateName} detected as: ${level.toUpperCase()}`);

    const prompt       = buildPrompt({ candidateName, position, company, jobDescription, resumeText, level });
    const firstMessage = buildFirstMessage(candidateName, level);

    // ── Try signed URL (requires convai_write) ────────────────────────────────
    let signedUrl: string | null = null;
    if (ELEVENLABS_API_KEY) {
      try {
        const res = await fetch(
          `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
          { headers: { 'xi-api-key': ELEVENLABS_API_KEY } }
        );
        if (res.ok) {
          const data = await res.json() as { signed_url?: string };
          signedUrl = data.signed_url || null;
          console.log('[AgentConfig] Signed URL obtained ✓');
        } else {
          console.warn('[AgentConfig] Signed URL failed, using public agent mode');
        }
      } catch (err) {
        console.warn('[AgentConfig] Signed URL error:', err);
      }
    }

    return NextResponse.json({
      success:      true,
      signedUrl,
      agentId:      ELEVENLABS_AGENT_ID,
      prompt,
      firstMessage,
      candidateName,
      level,              // 'fresher' | 'experienced'
      isPublicMode: !signedUrl,
    });

  } catch (err: any) {
    console.error('[AgentConfig] Error:', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}