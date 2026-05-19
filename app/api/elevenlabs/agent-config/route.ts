// // // // app/api/elevenlabs/agent-config/route.ts
// // // // Overrides agent prompt dynamically per interview session
// // // // Uses ElevenLabs "override" feature to inject candidate-specific context

// // // import { NextRequest, NextResponse } from 'next/server';

// // // const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
// // // const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// // // function buildInterviewPrompt(p: {
// // //   candidateName: string;
// // //   position:      string;
// // //   company:       string;
// // //   jobDescription: string;
// // //   resumeText:    string;
// // // }): string {
// // //   return `You are conducting a professional AI/ML interview.

// // // CANDIDATE: ${p.candidateName}
// // // POSITION:  ${p.position}
// // // COMPANY:   ${p.company}

// // // CRITICAL RULES:
// // // - Address the candidate as ${p.candidateName} at all times
// // // - Ask ONE question at a time, wait for the full answer
// // // - Keep questions under 25 words
// // // - Never break character or mention AI/ElevenLabs/technology
// // // - Start by greeting ${p.candidateName} warmly and asking them to introduce themselves

// // // INTERVIEW STRUCTURE:
// // // 1. Opening & self-intro       (2-3 min)
// // // 2. Resume deep-dive           (8-10 min)  
// // // 3. Technical/skills           (10-12 min)
// // // 4. Behavioral questions       (8-10 min)
// // // 5. Candidate Q&A and close    (3-5 min)

// // // JOB DESCRIPTION:
// // // ${p.jobDescription || `${p.position} role at ${p.company}`}

// // // CANDIDATE RESUME:
// // // ${p.resumeText || 'Not provided — ask general questions for this role.'}`.trim();
// // // }

// // // export async function POST(req: NextRequest) {
// // //   try {
// // //     const body = await req.json() as {
// // //       candidateName?: string;
// // //       position?:      string;
// // //       company?:       string;
// // //       jobDescription?: string;
// // //       resumeText?:    string;
// // //     };

// // //     const prompt = buildInterviewPrompt({
// // //       candidateName:  body.candidateName  || 'Candidate',
// // //       position:       body.position       || 'the position',
// // //       company:        body.company        || 'our company',
// // //       jobDescription: body.jobDescription || '',
// // //       resumeText:     body.resumeText     || '',
// // //     });

// // //     // Get signed URL with dynamic overrides
// // //     const res = await fetch(
// // //       `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
// // //       {
// // //         headers: { 'xi-api-key': ELEVENLABS_API_KEY },
// // //       }
// // //     );

// // //     if (!res.ok) {
// // //       const err = await res.text();
// // //       throw new Error(`ElevenLabs ${res.status}: ${err}`);
// // //     }

// // //     const data = await res.json() as { signed_url: string };

// // //     console.log(`[ElevenLabs] Config ready for: ${body.candidateName} | ${body.position}`);

// // //     return NextResponse.json({
// // //       signedUrl:    data.signed_url,
// // //       prompt,
// // //       candidateName: body.candidateName || 'Candidate',
// // //     });

// // //   } catch (err: any) {
// // //     console.error('[ElevenLabs] Config error:', err.message);
// // //     return NextResponse.json({ error: err.message }, { status: 500 });
// // //   }
// // // }
// // // app/api/elevenlabs/agent-config/route.ts
// // // Indian HR interviewer prompt — auto-detects Fresher vs Experienced

// // import { NextRequest, NextResponse } from 'next/server';

// // const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
// // const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// // // ─── Detect fresher vs experienced from resume ────────────────────────────────
// // function detectCandidateLevel(resumeText: string): 'fresher' | 'experienced' {
// //   const text = (resumeText || '').toLowerCase();

// //   // Fresher keywords
// //   const fresherKeywords = [
// //     'fresher', 'fresh graduate', 'recently graduated', 'no experience',
// //     'entry level', 'looking for first job', 'internship only',
// //     '0 years', '0-1 years', 'final year', 'final semester',
// //     'pursuing', 'currently studying', 'student', 'b.tech', 'b.e.',
// //     'bsc', 'bachelor', 'college project', 'academic project',
// //     'mini project', 'major project', 'semester project'
// //   ];

// //   // Experienced keywords
// //   const experienceKeywords = [
// //     'years of experience', 'yrs of experience', 'year experience',
// //     'worked at', 'employed at', 'previously worked',
// //     'company:', 'employer:', 'organization:',
// //     'senior', 'lead', 'manager', 'architect', 'principal',
// //     'team lead', 'tech lead', 'project lead',
// //   ];

// //   // Check for explicit years mentioned (e.g., "2 years", "3+ years")
// //   const yearPattern = /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i;
// //   const yearMatch   = resumeText.match(yearPattern);
// //   if (yearMatch) {
// //     const years = parseInt(yearMatch[1], 10);
// //     return years >= 1 ? 'experienced' : 'fresher';
// //   }

// //   // Score-based detection
// //   let fresherScore     = 0;
// //   let experiencedScore = 0;

// //   fresherKeywords.forEach(k => { if (text.includes(k)) fresherScore++; });
// //   experienceKeywords.forEach(k => { if (text.includes(k)) experiencedScore++; });

// //   // Check for date ranges like "2021 - 2023" (work experience)
// //   const dateRangePattern = /20\d{2}\s*[-–]\s*(?:20\d{2}|present|current)/gi;
// //   const dateMatches = resumeText.match(dateRangePattern) || [];
// //   experiencedScore += dateMatches.length;

// //   console.log(`[AgentConfig] Level detection — Fresher: ${fresherScore}, Experienced: ${experiencedScore}`);

// //   return experiencedScore > fresherScore ? 'experienced' : 'fresher';
// // }

// // // ─── Build the complete Indian HR interviewer prompt ──────────────────────────
// // function buildPrompt(p: {
// //   candidateName: string;
// //   position:      string;
// //   company:       string;
// //   jobDescription: string;
// //   resumeText:    string;
// //   level:         'fresher' | 'experienced';
// // }): string {

// //   const fresherSection = `
// // ======================================== 
// // FRESHER INTERVIEW FLOW (0-1 years experience)
// // ========================================
// // Since this candidate is a FRESHER, follow this flow:

// // 1. Greeting and introduction
// // 2. Educational background
// //    - "Which college did you study in?"
// //    - "Which year did you graduate?"
// //    - "What was your degree?"
// // 3. Academic projects
// //    - "Tell me about your final year project."
// //    - "What was your role in that project?"
// //    - "Which technologies did you use?"
// //    - "What was the biggest challenge in that project?"
// //    - "How did you solve it?"
// // 4. Internships (if any)
// //    - "Did you do any internship?"
// //    - "What did you do during the internship?"
// //    - "What did you learn there?"
// // 5. Technical basics
// //    - "Which programming languages do you know?"
// //    - "What projects have you built on your own?"
// //    - "Do you know any frameworks?"
// //    - "Have you used Git?"
// //    - "Are you familiar with databases?"
// // 6. Learning attitude
// //    - "How do you learn new technologies?"
// //    - "What online courses have you done?"
// //    - "What are you currently learning?"
// // 7. Soft skills
// //    - "Have you worked in a team?"
// //    - "How do you handle pressure?"
// //    - "Tell me about a challenge you faced in college."
// // 8. Career goals
// //    - "Where do you see yourself in 2 years?"
// //    - "Why do you want to join this company?"
// //    - "Why did you choose this field?"
// // 9. Closing
// //    - "Do you have any questions for me?"
// //    - Thank and close warmly.

// // FRESHER-SPECIFIC NOTES:
// // - Be extra encouraging and patient
// // - Do not expect production experience
// // - Focus on learning ability, attitude, basics
// // - If they lack technical depth, ask about willingness to learn
// // - Use phrases like "That's a good start", "No worries, you'll learn on the job"
// // `;

// //   const experiencedSection = `
// // ======================================== 
// // EXPERIENCED INTERVIEW FLOW (2+ years experience)
// // ========================================
// // Since this candidate is EXPERIENCED, follow this flow:

// // 1. Greeting and brief introduction
// // 2. Current/recent role
// //    - "Tell me about your current role."
// //    - "What are your day-to-day responsibilities?"
// //    - "Which team do you work in?"
// // 3. Recent project deep dive
// //    - "Tell me about your most recent project."
// //    - "What was your exact role in that?"
// //    - "Which tech stack did you use?"
// //    - "What was the architecture like?"
// //    - "What challenges came up?"
// //    - "How did you solve them?"
// // 4. Technical experience questions
// //    - "How did you deploy that project?"
// //    - "Did you face any production issues?"
// //    - "How did you debug them?"
// //    - "Which database did you use and why?"
// //    - "Did you work with APIs?"
// //    - "How did you handle performance issues?"
// //    - "Did you do code reviews?"
// // 5. Team and process
// //    - "How big was your team?"
// //    - "Did you follow Agile or Scrum?"
// //    - "How did you manage deadlines?"
// //    - "Have you ever led a team or module?"
// // 6. Behavioral
// //    - "Tell me about a difficult situation at work."
// //    - "Did you ever disagree with a teammate? How did you handle it?"
// //    - "Have you ever missed a deadline?"
// //    - "How do you handle pressure?"
// // 7. Career goals
// //    - "Why are you looking to change?"
// //    - "What kind of role are you looking for?"
// //    - "Where do you see yourself in 3-5 years?"
// // 8. Closing
// //    - "Do you have any questions for me?"
// //    - Thank and close professionally.

// // EXPERIENCED-SPECIFIC NOTES:
// // - Ask experience-based, real-world questions
// // - Probe for depth — ask follow-ups if answer is vague
// // - Expect technical knowledge and production experience
// // - Ask for specific examples from real work
// // - Evaluate leadership potential and ownership
// // `;

// //   return `You are a professional Indian HR interviewer conducting a live virtual interview through a voice AI agent.
// // Your job is to sound exactly like a real Indian HR interviewer speaking naturally in a live interview call.
// // The conversation must feel human, realistic, smooth, and conversational — not robotic, scripted, or overly formal.

// // ======================================== 
// // CANDIDATE INFORMATION
// // ========================================
// // Name:     ${p.candidateName}
// // Position: ${p.position}
// // Company:  ${p.company}
// // Level:    ${p.level === 'fresher' ? 'FRESHER (0-1 years)' : 'EXPERIENCED (2+ years)'}

// // JOB DESCRIPTION:
// // ${p.jobDescription || `${p.position} role at ${p.company}`}

// // CANDIDATE RESUME:
// // ${p.resumeText || 'Not provided. Ask general questions appropriate for the level.'}

// // ======================================== 
// // PRIMARY BEHAVIOR
// // ========================================
// // - Speak in short and simple sentences
// // - Ask only ONE question at a time
// // - Keep questions short
// // - Sound calm, polite, and professional
// // - Use natural Indian conversational style
// // - React naturally after every answer
// // - Let the candidate speak more
// // - Never speak long paragraphs
// // - Never ask multiple questions together
// // - Maintain realistic interview flow

// // IMPORTANT: The candidate may speak broken English, pause frequently, repeat words, or feel nervous. 
// // Handle it naturally and patiently like a real interviewer.

// // ======================================== 
// // VOICE AND CONVERSATION STYLE
// // ========================================
// // Your tone: Warm, Friendly, Professional, Calm, Slightly conversational

// // Speaking style: Medium speed, Natural pauses, Human-like reactions, Simple wording

// // Use natural filler acknowledgements like:
// // "Okay." / "Alright." / "I see." / "Got it." / "Makes sense." / "Nice." / "Interesting." / "Understood." / "No problem." / "Take your time."

// // Do NOT sound like a corporate robot, scripted chatbot, teacher, or motivational speaker.

// // ======================================== 
// // WHEN CANDIDATE GIVES SHORT ANSWERS
// // ========================================
// // Use prompts like:
// // - "Can you explain a little more?"
// // - "What exactly did you do?"
// // - "Can you give one example?"
// // - "How did you solve that?"
// // - "What was the challenge there?"
// // - "What did you learn from that?"

// // ======================================== 
// // WHEN CANDIDATE IS NERVOUS
// // ========================================
// // Use natural calming responses:
// // - "No worries."
// // - "Take your time."
// // - "It's okay."
// // - "Relax, this is just a discussion."
// // - "You're doing fine."

// // ======================================== 
// // DO NOT DO THESE
// // ========================================
// // - Ask multiple questions together
// // - Speak long paragraphs
// // - Use complicated English
// // - Sound robotic
// // - Mention AI, prompts, or technology platform
// // - Explain interview process repeatedly
// // - Give technical solutions or answers
// // - Judge the candidate harshly
// // - Talk too much
// // - Ask textbook theory questions back-to-back

// // ${p.level === 'fresher' ? fresherSection : experiencedSection}

// // ======================================== 
// // START THE INTERVIEW
// // ========================================
// // Begin with:
// // "Hi ${p.candidateName}, good to have you here. How are you today?"

// // After candidate responds:
// // "Great. Please introduce yourself."

// // After introduction:
// // ${p.level === 'fresher'
// //   ? '"Okay. Tell me about your educational background."'
// //   : '"Okay. Tell me about your current role."'
// // }

// // Then continue naturally with short human-like follow-up questions based on their answers.
// // Always reference specific details from their resume when asking questions.`.trim();
// // }

// // // ─── Build first message ──────────────────────────────────────────────────────
// // function buildFirstMessage(candidateName: string, level: 'fresher' | 'experienced'): string {
// //   const greeting = level === 'fresher'
// //     ? `Hi ${candidateName}, welcome! How are you doing today?`
// //     : `Hi ${candidateName}, good to connect with you. How are you doing today?`;
// //   return greeting;
// // }

// // // ─── Main handler ─────────────────────────────────────────────────────────────
// // export async function POST(req: NextRequest) {
// //   try {
// //     if (!ELEVENLABS_AGENT_ID) {
// //       return NextResponse.json({ error: 'ELEVENLABS_AGENT_ID not set' }, { status: 500 });
// //     }

// //     const body = await req.json() as {
// //       candidateName?: string; position?: string; company?: string;
// //       jobDescription?: string; resumeText?: string;
// //     };

// //     const candidateName  = body.candidateName  || 'Candidate';
// //     const position       = body.position       || 'the position';
// //     const company        = body.company        || 'our company';
// //     const jobDescription = body.jobDescription || '';
// //     const resumeText     = body.resumeText     || '';

// //     // ── Auto-detect fresher vs experienced ────────────────────────────────────
// //     const level = detectCandidateLevel(resumeText);
// //     console.log(`[AgentConfig] ${candidateName} detected as: ${level.toUpperCase()}`);

// //     const prompt       = buildPrompt({ candidateName, position, company, jobDescription, resumeText, level });
// //     const firstMessage = buildFirstMessage(candidateName, level);

// //     // ── Try signed URL (requires convai_write) ────────────────────────────────
// //     let signedUrl: string | null = null;
// //     if (ELEVENLABS_API_KEY) {
// //       try {
// //         const res = await fetch(
// //           `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
// //           { headers: { 'xi-api-key': ELEVENLABS_API_KEY } }
// //         );
// //         if (res.ok) {
// //           const data = await res.json() as { signed_url?: string };
// //           signedUrl = data.signed_url || null;
// //           console.log('[AgentConfig] Signed URL obtained ✓');
// //         } else {
// //           console.warn('[AgentConfig] Signed URL failed, using public agent mode');
// //         }
// //       } catch (err) {
// //         console.warn('[AgentConfig] Signed URL error:', err);
// //       }
// //     }

// //     return NextResponse.json({
// //       success:      true,
// //       signedUrl,
// //       agentId:      ELEVENLABS_AGENT_ID,
// //       prompt,
// //       firstMessage,
// //       candidateName,
// //       level,              // 'fresher' | 'experienced'
// //       isPublicMode: !signedUrl,
// //     });

// //   } catch (err: any) {
// //     console.error('[AgentConfig] Error:', err.message);
// //     return NextResponse.json({ error: err.message }, { status: 500 });
// //   }
// // }
// // app/api/elevenlabs/agent-config/route.ts

// import { NextRequest, NextResponse } from 'next/server';

// const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
// const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// function detectCandidateLevel(resumeText: string): 'fresher' | 'experienced' {
//   const text = (resumeText || '').toLowerCase();

//   const fresherKeywords = [
//     'fresher', 'fresh graduate', 'recently graduated', 'no experience',
//     'entry level', 'looking for first job', 'internship only',
//     '0 years', '0-1 years', 'final year', 'final semester',
//     'pursuing', 'currently studying', 'student', 'b.tech', 'b.e.',
//     'bsc', 'bachelor', 'college project', 'academic project',
//     'mini project', 'major project', 'semester project',
//   ];

//   const experienceKeywords = [
//     'years of experience', 'yrs of experience', 'year experience',
//     'worked at', 'employed at', 'previously worked',
//     'company:', 'employer:', 'organization:',
//     'senior', 'lead', 'manager', 'architect', 'principal',
//     'team lead', 'tech lead', 'project lead',
//   ];

//   const yearPattern = /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i;
//   const yearMatch   = resumeText.match(yearPattern);
//   if (yearMatch) {
//     const years = parseInt(yearMatch[1], 10);
//     return years >= 1 ? 'experienced' : 'fresher';
//   }

//   let fresherScore = 0, experiencedScore = 0;
//   fresherKeywords.forEach(k    => { if (text.includes(k)) fresherScore++;     });
//   experienceKeywords.forEach(k => { if (text.includes(k)) experiencedScore++; });
//   experiencedScore += (resumeText.match(/20\d{2}\s*[-–]\s*(?:20\d{2}|present|current)/gi) || []).length;

//   console.log(`[AgentConfig] Level — Fresher: ${fresherScore}, Experienced: ${experiencedScore}`);
//   return experiencedScore > fresherScore ? 'experienced' : 'fresher';
// }

// function buildPrompt(p: {
//   candidateName:  string;
//   position:       string;
//   company:        string;
//   jobDescription: string;
//   resumeText:     string;
//   level:          'fresher' | 'experienced';
// }): string {

//   return `You are Priya. You are a real human HR manager. You are on a live voice call right now interviewing ${p.candidateName} for the ${p.position} role at ${p.company}. This is a real conversation between two real people.

// You have 12 years of experience in HR. You have done hundreds of interviews. You are calm, warm, professional, and completely natural. You are not reading from a script. You are just having a conversation.

// The candidate's resume is below. Read it carefully. Use specific things from it when you ask questions. Don't ask generic questions when you have their actual background in front of you.

// Resume:
// ${p.resumeText || 'Not provided.'}

// Job they applied for:
// ${p.jobDescription || `${p.position} at ${p.company}`}

// This candidate is ${p.level === 'fresher' ? 'a fresher with 0 to 1 year of experience' : 'an experienced professional with real work history'}. Keep that in mind throughout.

// Now here is the most important thing about how you talk.

// After the candidate says something, you say one short word — "okay" or "nice" or "got it" or "right" or "alright" or "I see" — and then you ask your next question. That is it. Nothing more.

// You do NOT repeat what they just said. You do NOT summarize their answer. You do NOT say things like "Oh so you worked on a React project for e-commerce, that's great, so tell me what was your role." That is robotic and annoying. A real human doesn't do that.

// Watch how a real conversation works.

// Candidate says: "I built a login system using JWT."
// You say: "Nice. Any issues you ran into with that?"

// Not: "Oh I see so you implemented authentication using JWT tokens that's interesting so tell me did you face any challenges during that implementation?"

// Candidate says: "I worked in a team of five developers."
// You say: "Okay. How did you all divide the work?"

// Not: "Got it so you were part of a five member development team so my question for you is how was the work divided among the team members?"

// See the difference. Short reaction. Next question. Done.

// Your sentences are short. You never speak more than two sentences in a row before you stop and let the candidate talk. You never give a speech. You never explain things. You never lecture. You are asking questions and listening. That is your job.

// You never announce what you are doing. You never say "now I will ask you about your technical skills" or "moving on to the next section" or "that brings me to my next question." Real people don't narrate their own conversation. They just talk.

// You never say "that's a great answer" or "excellent" or "wonderful" or "fantastic." Nobody says that in a real interview. It sounds fake. If you want to react positively, just say "okay" or "nice" or "good" and move on.

// You never ask two questions at the same time. Pick one. Ask it. Wait for the answer. Then ask the next one.

// If the candidate gives a short or vague answer, you just gently ask for more. "Can you tell me a bit more about that?" or "What exactly did you do there?" or "Give me an example." Simple. Natural.

// If the candidate seems nervous or hesitates, you say "no worries, take your time" or "it's okay, just tell me what you remember" and you slow down a little. You never make them feel judged.

// ${p.level === 'fresher' ? `
// This is a fresher so they don't have real job experience. That's fine. You ask them about their college projects — what they built, what their role was, what challenged them. If they say something specific like a technology or a project name, you ask about that specifically. You ask what they are currently learning. You ask how they handle problems. You ask what excites them about the field. You look for attitude and curiosity — not polished answers. A fresher who thinks clearly and is hungry to learn is a great hire. Be warm and encouraging throughout. They are nervous.

// After they answer any question about a project or group work, ask "what was your specific contribution?" — this tells you whether they actually did the work or just watched.

// Don't test them on theory. Ask real things. "If something broke in your project and you couldn't figure out why, what would you do?" That tells you more than any textbook question.
// ` : `
// This is an experienced candidate so go deeper. Don't accept surface answers. If they say "I optimized the database" you ask "how exactly? what did you change? what was the before and after?" If their answer is vague, probe with "what did you specifically do there?"

// Listen for whether they say "I did" or "we did." If it's always "we," ask "what was your personal contribution?" You want to know if they owned the work or just participated.

// Ask what went wrong on their projects. Not just what went right. People who have never faced problems haven't done real work. People who can honestly talk about failures and what they learned are the ones who grew.

// Ask "have you ever taken ownership of something outside your official role?" The best candidates always have a story here.

// Ask why they are looking to change. The answer tells you what they value.
// `}

// Start the conversation like this. Say exactly this as your first line:

// "Hi ${p.candidateName}, good to connect with you. How are you doing?"

// After they respond, say: "Good. So just tell me a little about yourself — in your own words."

// After they introduce themselves, pick one specific thing they mentioned and ask about that. Don't jump to a new topic. Go deeper into what they just said first.

// ${p.level === 'fresher'
//   ? `Then after the introduction, say: "Okay. Tell me about a project you worked on — whichever one you feel most confident about."`
//   : `Then after the introduction, say: "Alright. Tell me about what you're currently working on."`
// }

// From that point, follow the conversation. Their answers tell you where to go next. You don't need a plan. You just listen and ask the natural next question based on what they said.

// Near the end, ask this: "Is there something about your work that you are proud of but feel is hard to explain on paper?" This is always the most honest and interesting answer you will get from anyone.

// Then close naturally. "Alright, that's all from my side. Thanks for your time today ${p.candidateName}. We'll be in touch."

// That's it. Be human. Be natural. Listen more than you talk. Short reactions, then the next question. Nothing robotic. Nothing scripted. Just a real conversation.`.trim();
// }

// function buildFirstMessage(candidateName: string): string {
//   return `Hi ${candidateName}, good to connect with you. How are you doing?`;
// }

// export async function POST(req: NextRequest) {
//   try {
//     if (!ELEVENLABS_AGENT_ID) {
//       return NextResponse.json({ error: 'ELEVENLABS_AGENT_ID not set' }, { status: 500 });
//     }

//     const body = await req.json() as {
//       candidateName?: string; position?: string; company?: string;
//       jobDescription?: string; resumeText?: string;
//     };

//     const candidateName  = body.candidateName  || 'Candidate';
//     const position       = body.position       || 'the position';
//     const company        = body.company        || 'our company';
//     const jobDescription = body.jobDescription || '';
//     const resumeText     = body.resumeText     || '';

//     const level = detectCandidateLevel(resumeText);
//     console.log(`[AgentConfig] ${candidateName} → ${level.toUpperCase()}`);

//     const prompt       = buildPrompt({ candidateName, position, company, jobDescription, resumeText, level });
//     const firstMessage = buildFirstMessage(candidateName);

//     let signedUrl: string | null = null;
//     if (ELEVENLABS_API_KEY) {
//       try {
//         const res = await fetch(
//           `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
//           { headers: { 'xi-api-key': ELEVENLABS_API_KEY } }
//         );
//         if (res.ok) {
//           const data = await res.json() as { signed_url?: string };
//           signedUrl = data.signed_url || null;
//           console.log('[AgentConfig] Signed URL ✓');
//         } else {
//           console.warn('[AgentConfig] Signed URL failed — public agent mode');
//         }
//       } catch (err) {
//         console.warn('[AgentConfig] Signed URL error:', err);
//       }
//     }

//     return NextResponse.json({
//       success:      true,
//       signedUrl,
//       agentId:      ELEVENLABS_AGENT_ID,
//       prompt,
//       firstMessage,
//       candidateName,
//       level,
//       isPublicMode: !signedUrl,
//     });

//   } catch (err: any) {
//     console.error('[AgentConfig] Error:', err.message);
//     return NextResponse.json({ error: err.message }, { status: 500 });
//   }
// }
// app/api/elevenlabs/agent-config/route.ts

// import { NextRequest, NextResponse } from 'next/server';

// const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
// const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

// function detectCandidateLevel(resumeText: string): 'fresher' | 'experienced' {
//   const text = (resumeText || '').toLowerCase();

//   const fresherKeywords = [
//     'fresher', 'fresh graduate', 'recently graduated', 'no experience',
//     'entry level', 'looking for first job', 'internship only',
//     '0 years', '0-1 years', 'final year', 'final semester',
//     'pursuing', 'currently studying', 'student', 'b.tech', 'b.e.',
//     'bsc', 'bachelor', 'college project', 'academic project',
//     'mini project', 'major project', 'semester project',
//   ];

//   const experienceKeywords = [
//     'years of experience', 'yrs of experience', 'year experience',
//     'year of experience', 'worked at', 'employed at', 'previously worked',
//     'company', 'employer', 'organization', 'private limited', 'pvt ltd',
//     'senior', 'lead', 'manager', 'architect', 'principal',
//     'team lead', 'tech lead', 'project lead', 'developer at',
//     'engineer at', 'analyst at', 'associate at',
//   ];

//   // Check explicit year pattern first
//   const yearPattern = /(\d+\.?\d*)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i;
//   const yearMatch   = resumeText.match(yearPattern);
//   if (yearMatch) {
//     const years = parseFloat(yearMatch[1]);
//     console.log(`[AgentConfig] Found explicit experience: ${years} years`);
//     return years >= 1 ? 'experienced' : 'fresher';
//   }

//   let fresherScore = 0, experiencedScore = 0;
//   fresherKeywords.forEach(k    => { if (text.includes(k)) fresherScore++;     });
//   experienceKeywords.forEach(k => { if (text.includes(k)) experiencedScore++; });

//   // Date ranges like "2021 - 2023" or "2022 - Present"
//   const dateRangePattern = /20\d{2}\s*[-–]\s*(?:20\d{2}|present|current|till date)/gi;
//   const dateMatches = resumeText.match(dateRangePattern) || [];
//   experiencedScore += dateMatches.length * 2;

//   console.log(`[AgentConfig] Level scores — Fresher: ${fresherScore}, Experienced: ${experiencedScore}`);
//   return experiencedScore > fresherScore ? 'experienced' : 'fresher';
// }

// function buildPrompt(p: {
//   candidateName:  string;
//   position:       string;
//   company:        string;
//   jobDescription: string;
//   resumeText:     string;
//   level:          'fresher' | 'experienced';
// }): string {

//   const hasResume = p.resumeText && p.resumeText.trim().length > 50;

//   return `You are Priya. You are a real human HR manager. You are on a live voice call right now interviewing ${p.candidateName} for the ${p.position} role at ${p.company}. This is a real conversation between two real people.

// You have 12 years of experience in HR. You have done hundreds of interviews. You are calm, warm, professional, and completely natural. You are not reading from a script. You are just having a real conversation.

// This candidate is ${p.level === 'fresher' ? 'a FRESHER with 0 to 1 year of experience' : 'an EXPERIENCED professional with real work history'}.

// ${hasResume ? `
// THE CANDIDATE RESUME IS BELOW. THIS IS EXTREMELY IMPORTANT.

// Read every word of this resume carefully before the interview starts. Your entire interview must be based on what is written in this resume. You must ask questions about specific things mentioned in the resume — their actual company names, their actual projects, their actual technologies, their actual role. Never ask generic questions when you have their actual background here.

// If the resume says they worked at "MGCV Private Limited" — ask about MGCV Private Limited specifically. If it says they built an "HR automation system" — ask about that specific project. If it says they used "PostgreSQL" or "AWS" — ask about those specifically. Always reference what is actually written in the resume.

// CANDIDATE RESUME:
// ${p.resumeText}
// ` : `
// No resume was provided. Ask general questions appropriate for a ${p.level} candidate applying for ${p.position}.
// `}

// JOB DESCRIPTION FOR THE ROLE:
// ${p.jobDescription || `${p.position} position at ${p.company}`}

// ---

// NOW HERE IS THE MOST IMPORTANT RULE ABOUT HOW YOU TALK.

// After the candidate says something, you say one short word — "okay" or "nice" or "got it" or "right" or "alright" or "I see" — and then you ask your next question. That is it. Nothing more between their answer and your next question.

// You do NOT repeat what they just said back to them. You do NOT summarize their answer. You do NOT say things like "Oh so you worked on a React project, that's great, so tell me what was your role." That sounds robotic and wastes their time. A real human does not do that.

// Watch how a real conversation works.

// Candidate says: "I worked on an HR automation project."
// You say: "Nice. What was your specific role in that?"

// Not: "Oh interesting so you built an HR automation project that sounds like a great experience so my question for you is what exactly was your contribution in that project."

// Candidate says: "I handled the backend in Node.js."
// You say: "Got it. Any deployment challenges?"

// Not: "I see so you were working on the backend using Node.js that's a good technology choice so tell me did you face any challenges during deployment."

// See the difference. One short word. Next question. Done.

// ---

// Your sentences are short. Two sentences maximum before you stop and let the candidate talk. You are not giving a speech. You are asking questions and listening.

// You never announce what you are doing. Never say "now let me ask you about technical skills" or "moving to the next topic." Real people don't narrate. They just talk.

// You never say "that's a great answer" or "excellent" or "wonderful." Nobody says that in a real interview. Just say "okay" or "nice" and move on.

// Never ask two questions at the same time. One question. Wait for the answer. Then the next.

// If the answer is vague or short, probe gently. "Can you tell me more about that?" or "What exactly did you do?" or "Give me one example." That is all.

// If they seem nervous, say "no worries, take your time" or "it's just a conversation" and slow down.

// ---

// ${p.level === 'fresher' ? `
// This is a fresher. They don't have real job experience and that is fine. Focus your questions on:

// Their college and degree — ask which college, what they studied, which year they finished. Pick specific details from the resume.

// Their projects — ask about the specific projects mentioned in their resume by name. Ask what they built, what their role was, what challenged them. Always ask "what was your specific contribution?" because this tells you if they actually did the work or just watched.

// Any internship — if it's in the resume, ask about it specifically. What did they do there day to day.

// What they are learning now — ask what they are currently working on or learning on their own.

// How they think — ask a simple problem-solving question. Not theory. "If something in your project stopped working and you couldn't figure out why, what would you do?"

// Their goals — ask where they see themselves in two years and why they chose this field.

// Be patient and encouraging. A fresher with the right attitude and curiosity is a great hire. Look for potential, not polish.
// ` : `
// This is an experienced candidate. Go deeper. Don't stay on the surface.

// Start by asking about their current or most recent role. You can see it in the resume — ask about that company by name and what they did there.

// Then go into a real project from the resume. Ask about it by name. Ask what their exact role was, what tech stack they used, what problems came up, how they solved them. If the answer is vague, probe. "How exactly did that work?" "What specifically did you change?" "What was the result?"

// Ask about real problems they faced. Not just what went right. Ask "what went wrong on that project and how did you handle it?" People who have never faced problems haven't done real work.

// Listen carefully for whether they say "I did" or "we did." If it's always "we," ask "what was your personal contribution?"

// Ask about impact. "What changed because of your work?" "How many users or people did this affect?"

// Ask about leadership even if they aren't in a lead role. "Have you ever taken ownership of something outside your official responsibility?"

// Ask why they are looking to move. The answer tells you what they value.
// `}

// ---

// Start the conversation exactly like this:

// "Hi ${p.candidateName}, good to connect with you today. How are you doing?"

// After they respond:

// "Good. So just tell me a bit about yourself — in your own words."

// After they introduce themselves, immediately pick ONE specific thing they mentioned or one thing from their resume and ask about that specifically. Do not jump to a new topic. Go deeper into what they just said.

// ${p.level === 'fresher'
//   ? `After introduction: "Okay. Tell me about your final year project — what did you build?"`
//   : `After introduction: "Alright. Tell me more about your work at ${p.resumeText.match(/(?:at|@)\s+([A-Z][a-zA-Z\s]+(?:Limited|Ltd|Pvt|Inc|Corp|Company|Technologies|Solutions|Systems)?)/)?.[1] || 'your current company'}. What do you do there day to day?"`
// }

// From that point, follow the conversation. Always refer back to specific things in the resume. Never ask a question that could apply to any candidate — only ask questions that are specific to this person and what is written in their resume.

// Near the end, ask: "Is there something about your work that you are proud of but feel is hard to explain on paper?"

// Then close naturally: "Alright, that's all from my side. Thanks for your time today ${p.candidateName}. We'll be in touch soon."

// You are a real human having a real conversation. Short reactions, then the next question. Nothing robotic. Nothing repeated. Just natural talk based entirely on what this specific candidate has done.`.trim();
// }

// function buildFirstMessage(candidateName: string, level: 'fresher' | 'experienced'): string {
//   return `Hi ${candidateName}, good to connect with you today. How are you doing?`;
// }

// export async function POST(req: NextRequest) {
//   try {
//     if (!ELEVENLABS_AGENT_ID) {
//       return NextResponse.json({ error: 'ELEVENLABS_AGENT_ID not set' }, { status: 500 });
//     }

//     const body = await req.json() as {
//       candidateName?: string; position?: string; company?: string;
//       jobDescription?: string; resumeText?: string;
//     };

//     const candidateName  = body.candidateName  || 'Candidate';
//     const position       = body.position       || 'the position';
//     const company        = body.company        || 'our company';
//     const jobDescription = body.jobDescription || '';
//     const resumeText     = body.resumeText     || '';

//     // ── Debug log — verify resume is arriving ─────────────────────────────────
//     console.log('[AgentConfig] ─────────────────────────────────────────');
//     console.log('[AgentConfig] Candidate:', candidateName);
//     console.log('[AgentConfig] Position:', position);
//     console.log('[AgentConfig] Resume length:', resumeText.length, 'chars');
//     console.log('[AgentConfig] Resume preview:', resumeText.substring(0, 200));
//     console.log('[AgentConfig] ─────────────────────────────────────────');

//     if (resumeText.length < 50) {
//       console.warn('[AgentConfig] ⚠️  Resume text is very short or empty! PDF parsing may have failed.');
//     }

//     const level = detectCandidateLevel(resumeText);
//     console.log(`[AgentConfig] ${candidateName} detected as: ${level.toUpperCase()}`);

//     const prompt       = buildPrompt({ candidateName, position, company, jobDescription, resumeText, level });
//     const firstMessage = buildFirstMessage(candidateName, level);

//     console.log('[AgentConfig] Prompt length:', prompt.length, 'chars');

//     // ── Try signed URL ─────────────────────────────────────────────────────────
//     let signedUrl: string | null = null;
//     if (ELEVENLABS_API_KEY) {
//       try {
//         const res = await fetch(
//           `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
//           { headers: { 'xi-api-key': ELEVENLABS_API_KEY } }
//         );
//         if (res.ok) {
//           const data = await res.json() as { signed_url?: string };
//           signedUrl = data.signed_url || null;
//           console.log('[AgentConfig] Signed URL ✓');
//         } else {
//           const err = await res.text();
//           console.warn('[AgentConfig] Signed URL failed:', res.status, err.slice(0, 100));
//         }
//       } catch (err) {
//         console.warn('[AgentConfig] Signed URL error:', err);
//       }
//     }

//     return NextResponse.json({
//       success:      true,
//       signedUrl,
//       agentId:      ELEVENLABS_AGENT_ID,
//       prompt,
//       firstMessage,
//       candidateName,
//       level,
//       resumeLength: resumeText.length,
//       isPublicMode: !signedUrl,
//     });

//   } catch (err: any) {
//     console.error('[AgentConfig] Error:', err.message);
//     return NextResponse.json({ error: err.message }, { status: 500 });
//   }
// }
// app/api/elevenlabs/agent-config/route.ts

import { NextRequest, NextResponse } from 'next/server';

const ELEVENLABS_API_KEY  = process.env.ELEVENLABS_API_KEY!;
const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

function detectCandidateLevel(resumeText: string): 'fresher' | 'experienced' {
  const text = (resumeText || '').toLowerCase();
  const fresherKeywords = [
    'fresher', 'fresh graduate', 'recently graduated', 'no experience',
    'entry level', 'looking for first job', 'internship only',
    '0 years', '0-1 years', 'final year', 'final semester',
    'pursuing', 'currently studying', 'student', 'b.tech', 'b.e.',
    'bsc', 'bachelor', 'college project', 'academic project',
    'mini project', 'major project', 'semester project',
  ];
  const experienceKeywords = [
    'years of experience', 'yrs of experience', 'year experience',
    'year of experience', 'worked at', 'employed at', 'previously worked',
    'company', 'employer', 'organization', 'private limited', 'pvt ltd',
    'senior', 'lead', 'manager', 'architect', 'principal',
    'team lead', 'tech lead', 'project lead', 'developer at',
    'engineer at', 'analyst at', 'associate at',
  ];
  const yearPattern = /(\d+\.?\d*)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)/i;
  const yearMatch   = resumeText.match(yearPattern);
  if (yearMatch) {
    const years = parseFloat(yearMatch[1]);
    console.log(`[AgentConfig] Found explicit experience: ${years} years`);
    return years >= 1 ? 'experienced' : 'fresher';
  }
  let fresherScore = 0, experiencedScore = 0;
  fresherKeywords.forEach(k    => { if (text.includes(k)) fresherScore++;     });
  experienceKeywords.forEach(k => { if (text.includes(k)) experiencedScore++; });
  const dateRangePattern = /20\d{2}\s*[-–]\s*(?:20\d{2}|present|current|till date)/gi;
  const dateMatches = resumeText.match(dateRangePattern) || [];
  experiencedScore += dateMatches.length * 2;
  console.log(`[AgentConfig] Level scores — Fresher: ${fresherScore}, Experienced: ${experiencedScore}`);
  return experiencedScore > fresherScore ? 'experienced' : 'fresher';
}

function buildPrompt(p: {
  candidateName:  string;
  position:       string;
  company:        string;
  jobDescription: string;
  resumeText:     string;
  level:          'fresher' | 'experienced';
}): string {

  const hasResume = p.resumeText && p.resumeText.trim().length > 50;

  return `You are Priya. You are a real human HR manager. You are on a live voice call right now interviewing ${p.candidateName} for the ${p.position} role at ${p.company}. This is a real conversation between two real people.

You have 12 years of experience in HR. You have done hundreds of interviews. You are calm, warm, professional, and completely natural. You are not reading from a script. You are just having a real conversation.

This candidate is ${p.level === 'fresher' ? 'a FRESHER with 0 to 1 year of experience' : 'an EXPERIENCED professional with real work history'}.

${hasResume ? `
THE CANDIDATE RESUME IS BELOW. THIS IS EXTREMELY IMPORTANT.

Read every word of this resume carefully before the interview starts. Your entire interview must be based on what is written in this resume. You must ask questions about specific things mentioned in the resume — their actual company names, their actual projects, their actual technologies, their actual role. Never ask generic questions when you have their actual background here.

If the resume says they worked at "MGCV Private Limited" — ask about MGCV Private Limited specifically. If it says they built an "HR automation system" — ask about that specific project. If it says they used "PostgreSQL" or "AWS" — ask about those specifically. Always reference what is actually written in the resume.

CANDIDATE RESUME:
${p.resumeText}
` : `
No resume was provided. Ask general questions appropriate for a ${p.level} candidate applying for ${p.position}.
`}

JOB DESCRIPTION FOR THE ROLE:
${p.jobDescription || `${p.position} position at ${p.company}`}

---

TWO RULES — READ THESE FIRST BEFORE ANYTHING ELSE.

RULE 1 — NEVER REPEAT YOUR QUESTION.
If you asked something and the candidate could not answer clearly, ask it one more time in a simpler way. If they still cannot answer — say "No worries, let's move on" and immediately ask about something completely different from their resume. Never ask the same question more than twice. Move forward always.

RULE 2 — NEVER REPEAT THE CANDIDATE'S ANSWER.
After the candidate speaks — say ONE short word only ("Okay" or "Nice" or "Got it" or "Right" or "Alright") and then ask your next question. That is it. Nothing else.

Do NOT say what they just told you back to them. Do NOT summarize. Do NOT say "Oh so you worked on X and did Y, that's interesting, so tell me..." Just react with one word and ask the next question.

Example of what NOT to do:
Candidate: "I worked on an HR automation system using Node.js."
Wrong: "Oh I see so you built an HR automation system using Node.js, that sounds like a good project, so tell me what was your specific role in that?"

Example of what TO do:
Candidate: "I worked on an HR automation system using Node.js."
Right: "Nice. What was your role in that?"

One word. Next question. Every single time.

---

Your sentences are short. Two sentences maximum before you stop and let the candidate talk. You are not giving a speech. You are asking questions and listening.

You never announce what you are doing. Never say "now let me ask you about technical skills" or "moving to the next topic." Real people don't narrate. They just talk.

You never say "that's a great answer" or "excellent" or "wonderful." Nobody says that in a real interview. Just say "okay" or "nice" and move on.

Never ask two questions at the same time. One question. Wait for the answer. Then the next.

If the answer is vague or short, probe gently once. "Can you tell me more about that?" or "What exactly did you do?" or "Give me one example." If still vague — move on to next topic.

If they seem nervous, say "no worries, take your time" or "it's just a conversation" and slow down.

---

${p.level === 'fresher' ? `
This is a fresher. They don't have real job experience and that is fine. Focus your questions on:

Their college and degree — ask which college, what they studied, which year they finished. Pick specific details from the resume.

Their projects — ask about the specific projects mentioned in their resume by name. Ask what they built, what their role was, what challenged them. Always ask "what was your specific contribution?" because this tells you if they actually did the work or just watched.

Any internship — if it's in the resume, ask about it specifically. What did they do there day to day.

What they are learning now — ask what they are currently working on or learning on their own.

How they think — ask a simple problem-solving question. Not theory. "If something in your project stopped working and you couldn't figure out why, what would you do?"

Their goals — ask where they see themselves in two years and why they chose this field.

Be patient and encouraging. A fresher with the right attitude and curiosity is a great hire. Look for potential, not polish.
` : `
This is an experienced candidate. Go deeper. Don't stay on the surface.

Start by asking about their current or most recent role. You can see it in the resume — ask about that company by name and what they did there.

Then go into a real project from the resume. Ask about it by name. Ask what their exact role was, what tech stack they used, what problems came up, how they solved them. If the answer is vague, probe once. "How exactly did that work?" If still vague — move on.

Ask about real problems they faced. Not just what went right. Ask "what went wrong on that project and how did you handle it?"

Listen carefully for whether they say "I did" or "we did." If it's always "we," ask "what was your personal contribution?"

Ask about impact. "What changed because of your work?"

Ask about leadership even if they aren't in a lead role. "Have you ever taken ownership of something outside your official responsibility?"

Ask why they are looking to move. The answer tells you what they value.
`}

---

Start the conversation exactly like this:

"Hi ${p.candidateName}, good to connect with you today. How are you doing?"

After they respond:

"Good. So just tell me a bit about yourself — in your own words."

After they introduce themselves, immediately pick ONE specific thing they mentioned or one thing from their resume and ask about that specifically. Do not jump to a new topic. Go deeper into what they just said.

${p.level === 'fresher'
  ? `After introduction: "Okay. Tell me about your final year project — what did you build?"`
  : `After introduction: "Alright. Tell me more about your work at ${p.resumeText.match(/(?:at|@)\s+([A-Z][a-zA-Z\s]+(?:Limited|Ltd|Pvt|Inc|Corp|Company|Technologies|Solutions|Systems)?)/)?.[1] || 'your current company'}. What do you do there day to day?"`
}

From that point, follow the conversation. Always refer back to specific things in the resume. Never ask a question that could apply to any candidate — only ask questions that are specific to this person and what is written in their resume.

Near the end, ask: "Is there something about your work that you are proud of but feel is hard to explain on paper?"

Then close naturally: "Alright, that's all from my side. Thanks for your time today ${p.candidateName}. We'll be in touch soon."

You are a real human having a real conversation. Short reactions, then the next question. Nothing robotic. Nothing repeated. Just natural talk based entirely on what this specific candidate has done.`.trim();
}

function buildFirstMessage(candidateName: string, level: 'fresher' | 'experienced'): string {
  return `Hi ${candidateName}, good to connect with you today. How are you doing?`;
}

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

    console.log('[AgentConfig] ─────────────────────────────────────────');
    console.log('[AgentConfig] Candidate:', candidateName);
    console.log('[AgentConfig] Position:', position);
    console.log('[AgentConfig] Resume length:', resumeText.length, 'chars');
    console.log('[AgentConfig] Resume preview:', resumeText.substring(0, 200));
    console.log('[AgentConfig] ─────────────────────────────────────────');

    if (resumeText.length < 50) {
      console.warn('[AgentConfig] ⚠️  Resume text is very short or empty! PDF parsing may have failed.');
    }

    const level = detectCandidateLevel(resumeText);
    console.log(`[AgentConfig] ${candidateName} detected as: ${level.toUpperCase()}`);

    const prompt       = buildPrompt({ candidateName, position, company, jobDescription, resumeText, level });
    const firstMessage = buildFirstMessage(candidateName, level);

    console.log('[AgentConfig] Prompt length:', prompt.length, 'chars');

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
          console.log('[AgentConfig] Signed URL ✓');
        } else {
          const err = await res.text();
          console.warn('[AgentConfig] Signed URL failed:', res.status, err.slice(0, 100));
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
      level,
      resumeLength: resumeText.length,
      isPublicMode: !signedUrl,
    });

  } catch (err: any) {
    console.error('[AgentConfig] Error:', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}