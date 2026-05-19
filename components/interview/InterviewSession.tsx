// // // // 'use client';
// // // // // components/interview/InterviewSession.tsx
// // // // // Replaces InteractiveAvatar.tsx — uses ElevenLabs voice AI (no video avatar)

// // // // import { useEffect, useRef, useState, useCallback } from 'react';
// // // // import { useUnmount } from 'ahooks';
// // // // import {
// // // //   Mic, MicOff, Video, VideoOff, PhoneOff,
// // // //   MessageSquare, Maximize2, Minimize2,
// // // //   Shield, AlertTriangle, Volume2, VolumeX,
// // // //   Radio,
// // // // } from 'lucide-react';

// // // // import { useElevenLabsAgent } from '@/hooks/useElevenLabsAgent';
// // // // import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
// // // // import { Transcript }  from './Transcript';
// // // // import IntegrityMonitor from './IntegrityMonitor';
// // // // import { Button }      from '@/components/ui/Button';
// // // // import { Input }       from '@/components/ui/Input';
// // // // import { LoadingIcon } from './Icons';

// // // // import {
// // // //   loadInterviewData, formatDuration,
// // // //   generateSessionId, sendBeaconCompletion,
// // // // } from '@/lib/utils';
// // // // import {
// // // //   INTERVIEW_TIMING, DEFAULT_INTEGRITY_SETTINGS, API_ROUTES,
// // // // } from '@/lib/constants';
// // // // import type {
// // // //   InterviewData, Message, VoiceTranscriptEntry,
// // // //   IntegritySettings, IntegrityViolation,
// // // // } from '@/lib/types';

// // // // // ─────────────────────────────────────────────────────────────────────────────
// // // // export default function InterviewSession() {
// // // //   const agent = useElevenLabsAgent();

// // // //   // ── Data ─────────────────────────────────────────────────────────────────
// // // //   const [interviewData, setInterviewData] = useState<InterviewData | null>(null);
// // // //   const [isProfessionalMode, setIsProfessionalMode] = useState(false);

// // // //   // ── Streams ──────────────────────────────────────────────────────────────
// // // //   const [userStream, setUserStream]   = useState<MediaStream | null>(null);

// // // //   // ── UI ───────────────────────────────────────────────────────────────────
// // // //   const [messages, setMessages]       = useState<Message[]>([]);
// // // //   const [chatInput, setChatInput]     = useState('');
// // // //   const [showChat, setShowChat]       = useState(false);
// // // //   const [showTranscript, setShowTranscript] = useState(true);
// // // //   const [isFullscreen, setIsFullscreen] = useState(false);
// // // //   const [isVideoOn, setIsVideoOn]     = useState(true);
// // // //   const [elapsedTime, setElapsedTime] = useState(0);
// // // //   const [currentTime, setCurrentTime] = useState(new Date());

// // // //   // ── Session ──────────────────────────────────────────────────────────────
// // // //   const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
// // // //   const [sessionInitialized, setSessionInitialized] = useState(false);
// // // //   const [trackingEnabled, setTrackingEnabled]     = useState(false);
// // // //   const [interviewCompleted, setInterviewCompleted] = useState(false);
// // // //   const [completionInProgress, setCompletionInProgress] = useState(false);
// // // //   const [interviewProgress, setInterviewProgress] = useState(0);
// // // //   const [totalQuestions, setTotalQuestions]       = useState(0);
// // // //   const [answeredQuestions, setAnsweredQuestions] = useState(0);

// // // //   // ── Integrity ─────────────────────────────────────────────────────────────
// // // //   const [integritySettings] = useState<IntegritySettings>(DEFAULT_INTEGRITY_SETTINGS);
// // // //   const [integrityViolations, setIntegrityViolations] = useState<IntegrityViolation[]>([]);
// // // //   const [isIntegrityActive, setIsIntegrityActive] = useState(false);

// // // //   // ── Voice transcript ──────────────────────────────────────────────────────
// // // //   const [voiceHistory, setVoiceHistory] = useState<VoiceTranscriptEntry[]>([]);

// // // //   // ── Refs ──────────────────────────────────────────────────────────────────
// // // //   const userVideoRef    = useRef<HTMLVideoElement>(null);
// // // //   const containerRef    = useRef<HTMLDivElement>(null);
// // // //   const lastTrackedQRef = useRef('');
// // // //   const lastTrackedARef = useRef('');
// // // //   const questionTracked = useRef(false);
// // // //   const answerTracked   = useRef(false);
// // // //   const maxTimerRef     = useRef<NodeJS.Timeout | null>(null);
// // // //   const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

// // // //   const { interimTranscript, isListening: isSpeechListening,
// // // //           isSupported: isSpeechSupported, startListening, stopListening,
// // // //           resetTranscript } = useSpeechRecognition();

// // // //   // ─── Helpers ───────────────────────────────────────────────────────────────
// // // //   const addSystemMessage = useCallback((text: string, level: Message['level'] = 'info') => {
// // // //     setMessages(prev => [...prev, { id: Date.now(), text, type: 'system', level, timestamp: new Date(), isUser: false }]);
// // // //   }, []);

// // // //   const clearAllTimers = useCallback(() => {
// // // //     if (maxTimerRef.current)    { clearTimeout(maxTimerRef.current);    maxTimerRef.current = null; }
// // // //     if (silenceTimerRef.current){ clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
// // // //   }, []);

// // // //   // ─── Load interview data ───────────────────────────────────────────────────
// // // //   useEffect(() => {
// // // //     const data = loadInterviewData();
// // // //     if (data) {
// // // //       setInterviewData(data);
// // // //       setIsProfessionalMode(true);
// // // //       if (data.integritySettings) setIsIntegrityActive(true);
// // // //     }
// // // //   }, []);

// // // //   // ─── DB session init ───────────────────────────────────────────────────────
// // // //   const initSession = useCallback(async (sid: string) => {
// // // //     try {
// // // //       const res = await fetch(API_ROUTES.SESSION_START, {
// // // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // // //         body: JSON.stringify({ session_id: sid, interview_token: interviewData?.token,
// // // //           candidate_name: interviewData?.candidateName, position: interviewData?.position }),
// // // //       });
// // // //       const data = await res.json() as { success: boolean; session_id?: string };
// // // //       if (data.success) {
// // // //         setCurrentSessionId(data.session_id || sid);
// // // //         sessionStorage.setItem('interview_session_id', data.session_id || sid);
// // // //         setSessionInitialized(true);
// // // //         setTrackingEnabled(true);
// // // //       }
// // // //     } catch { setSessionInitialized(true); }
// // // //   }, [interviewData]);

// // // //   useEffect(() => {
// // // //     if (!isProfessionalMode || !interviewData || currentSessionId || sessionInitialized) return;
// // // //     const sid = generateSessionId(interviewData.candidateId);
// // // //     setCurrentSessionId(sid);
// // // //     sessionStorage.setItem('interview_session_id', sid);
// // // //     initSession(sid);
// // // //   }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized, initSession]);

// // // //   // ─── Q&A tracking ──────────────────────────────────────────────────────────
// // // //   const trackQA = useCallback(async (
// // // //     type: 'question' | 'answer' | 'system', content: string, metadata?: Record<string, unknown>
// // // //   ) => {
// // // //     const sid = currentSessionId || sessionStorage.getItem('interview_session_id');
// // // //     if (!sid || !trackingEnabled) return;

// // // //     if (type === 'question') {
// // // //       if (lastTrackedQRef.current === content || questionTracked.current) return;
// // // //       lastTrackedQRef.current = content; questionTracked.current = true; answerTracked.current = false;
// // // //     }
// // // //     if (type === 'answer') {
// // // //       if (lastTrackedARef.current === content || answerTracked.current) return;
// // // //       lastTrackedARef.current = content; answerTracked.current = true; questionTracked.current = false;
// // // //     }

// // // //     try {
// // // //       const res = await fetch(API_ROUTES.QA_TRACK, {
// // // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // // //         body: JSON.stringify({ session_id: sid, interview_token: interviewData?.token,
// // // //           type, content, timestamp: new Date().toISOString(), metadata }),
// // // //       });
// // // //       if (res.ok) {
// // // //         const d = await res.json() as { stats?: { total_questions: number; answered_questions: number; progress_percentage: number } };
// // // //         if (d.stats) {
// // // //           setTotalQuestions(d.stats.total_questions);
// // // //           setAnsweredQuestions(d.stats.answered_questions);
// // // //           setInterviewProgress(d.stats.progress_percentage ?? 0);
// // // //         }
// // // //       }
// // // //     } catch {}
// // // //   }, [currentSessionId, trackingEnabled, interviewData]);

// // // //   // ─── Interview completion ───────────────────────────────────────────────────
// // // //   const handleInterviewComplete = useCallback(async () => {
// // // //     if (interviewCompleted || completionInProgress) return;
// // // //     setCompletionInProgress(true);
// // // //     setInterviewCompleted(true);
// // // //     const token = interviewData?.token;
// // // //     if (!token) { setCompletionInProgress(false); return; }
// // // //     try {
// // // //       await agent.endSession();
// // // //       await fetch(API_ROUTES.COMPLETE(token), {
// // // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // // //         body: JSON.stringify({ session_id: currentSessionId, completed_at: new Date().toISOString(),
// // // //           progress: 100, duration: elapsedTime }),
// // // //       });
// // // //       addSystemMessage('✅ Interview completed!', 'success');
// // // //       clearAllTimers();
// // // //     } catch {} finally { setCompletionInProgress(false); }
// // // //   }, [interviewCompleted, completionInProgress, interviewData, agent, currentSessionId, elapsedTime, clearAllTimers, addSystemMessage]);

// // // //   // ─── Webcam ────────────────────────────────────────────────────────────────
// // // //   const startWebcam = useCallback(async () => {
// // // //     try {
// // // //       const s = await navigator.mediaDevices.getUserMedia({
// // // //         video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' },
// // // //         audio: true,
// // // //       });
// // // //       setUserStream(s);
// // // //       if (userVideoRef.current) userVideoRef.current.srcObject = s;
// // // //     } catch (err) { console.error('Camera error:', err); }
// // // //   }, []);

// // // //   const stopWebcam = useCallback(() => {
// // // //     userStream?.getTracks().forEach(t => t.stop());
// // // //     setUserStream(null);
// // // //   }, [userStream]);

// // // //   useEffect(() => {
// // // //     if (isProfessionalMode && interviewData && !userStream) startWebcam();
// // // //   }, [isProfessionalMode, interviewData, userStream, startWebcam]);

// // // //   // ─── START ELEVENLABS SESSION ──────────────────────────────────────────────
// // // //   const startInterviewSession = useCallback(async () => {
// // // //     try {
// // // //       addSystemMessage('Starting voice interview...', 'info');
// // // //       if (!userStream) await startWebcam();

// // // //       // Init DB session
// // // //       if (!currentSessionId || !sessionInitialized) {
// // // //         const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
// // // //         setCurrentSessionId(newId);
// // // //         sessionStorage.setItem('interview_session_id', newId);
// // // //         await initSession(newId);
// // // //       }

// // // //       // Get signed URL with interview context override
// // // //       const configRes = await fetch('/api/elevenlabs/agent-config', {
// // // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // // //         body: JSON.stringify({
// // // //           candidateName:  interviewData?.candidateName,
// // // //           position:       interviewData?.position,
// // // //           company:        interviewData?.company,
// // // //           jobDescription: interviewData?.jobDescription,
// // // //           resumeText:     interviewData?.resumeText,
// // // //         }),
// // // //       });

// // // //       const configData = await configRes.json() as { signedUrl?: string; prompt?: string; error?: string };
// // // //       if (configData.error) throw new Error(configData.error);

// // // //       // Start ElevenLabs conversation
// // // //       await agent.startSession({
// // // //         signedUrl:      configData.signedUrl,
// // // //         overridePrompt: configData.prompt,
// // // //         candidateName:  interviewData?.candidateName,
// // // //         position:       interviewData?.position,

// // // //         onMessage: (role, text) => {
// // // //           // Add to messages and voice history
// // // //           const isAgent = role === 'agent';
// // // //           setMessages(prev => [...prev, {
// // // //             id: Date.now(), text, isUser: !isAgent, timestamp: new Date(),
// // // //           }]);
// // // //           setVoiceHistory(prev => [...prev, {
// // // //             timestamp: new Date(), text, speaker: isAgent ? 'avatar' : 'user',
// // // //           }]);

// // // //           // Track Q&A
// // // //           if (isProfessionalMode) {
// // // //             if (isAgent) trackQA('question', text, { source: 'elevenlabs_agent' });
// // // //             else          trackQA('answer',   text, { source: 'elevenlabs_voice' });
// // // //           }
// // // //         },

// // // //         onStatusChange: (status) => {
// // // //           if (status === 'connected') {
// // // //             addSystemMessage('AI Interviewer connected ✓', 'success');
// // // //             setTrackingEnabled(true);
// // // //             setIsIntegrityActive(integritySettings.enabled && isProfessionalMode);
// // // //             // Auto timers
// // // //             maxTimerRef.current = setTimeout(() => { if (!interviewCompleted) handleInterviewComplete(); }, INTERVIEW_TIMING.MAX_DURATION_MS) as any;
// // // //             silenceTimerRef.current = setTimeout(() => { if (!interviewCompleted) handleInterviewComplete(); }, INTERVIEW_TIMING.INACTIVITY_TIMEOUT_MS) as any;
// // // //           }
// // // //           if (status === 'error') {
// // // //             addSystemMessage('Connection error — please retry', 'error');
// // // //           }
// // // //         },

// // // //         onModeChange: (mode) => {
// // // //           console.log('[Interview] Agent mode:', mode);
// // // //           if (mode === 'listening' && isSpeechSupported) {
// // // //             startListening();
// // // //           } else {
// // // //             stopListening();
// // // //           }
// // // //         },
// // // //       });

// // // //     } catch (err: any) {
// // // //       console.error('[InterviewSession] Start error:', err);
// // // //       addSystemMessage(`Failed to start: ${err.message}`, 'error');
// // // //     }
// // // //   }, [agent, interviewData, userStream, currentSessionId, sessionInitialized,
// // // //       isProfessionalMode, interviewCompleted, integritySettings, isSpeechSupported,
// // // //       startWebcam, initSession, trackQA, addSystemMessage, handleInterviewComplete,
// // // //       startListening, stopListening]);

// // // //   // ─── Elapsed timer ─────────────────────────────────────────────────────────
// // // //   useEffect(() => {
// // // //     if (!isProfessionalMode) return;
// // // //     const t = setInterval(() => { setElapsedTime(s => s + 1); setCurrentTime(new Date()); }, 1000);
// // // //     return () => clearInterval(t);
// // // //   }, [isProfessionalMode]);

// // // //   // ─── Page unload ───────────────────────────────────────────────────────────
// // // //   useEffect(() => {
// // // //     if (!isProfessionalMode || !interviewData?.token) return;
// // // //     const fn = () => {
// // // //       if (!interviewCompleted && agent.isConnected && currentSessionId) {
// // // //         sendBeaconCompletion(interviewData.token, {
// // // //           session_id: currentSessionId, progress: 100, duration: elapsedTime,
// // // //         });
// // // //       }
// // // //     };
// // // //     window.addEventListener('beforeunload', fn);
// // // //     return () => window.removeEventListener('beforeunload', fn);
// // // //   }, [isProfessionalMode, interviewData, interviewCompleted, agent.isConnected,
// // // //       currentSessionId, elapsedTime]);

// // // //   useUnmount(() => {
// // // //     agent.endSession();
// // // //     stopWebcam();
// // // //     clearAllTimers();
// // // //   });

// // // //   // ─── Control handlers ───────────────────────────────────────────────────────
// // // //   const handleEndInterview = async () => {
// // // //     if (!confirm('End the interview?')) return;
// // // //     await handleInterviewComplete();
// // // //     stopWebcam();
// // // //   };

// // // //   const toggleFullscreen = () => {
// // // //     if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
// // // //     else document.exitFullscreen();
// // // //     setIsFullscreen(p => !p);
// // // //   };

// // // //   const toggleVideo = () => {
// // // //     (userVideoRef.current?.srcObject as MediaStream | null)
// // // //       ?.getVideoTracks().forEach(t => (t.enabled = !t.enabled));
// // // //     setIsVideoOn(p => !p);
// // // //   };

// // // //   // ─── Voice level indicator ──────────────────────────────────────────────────
// // // //   const VolumeBar = () => (
// // // //     <div className="flex items-center gap-1">
// // // //       {[...Array(5)].map((_, i) => (
// // // //         <div key={i} className={`w-1 rounded-full transition-all ${
// // // //           agent.currentVolume * 5 > i ? 'h-4 bg-green-400' : 'h-1.5 bg-gray-600'
// // // //         }`} />
// // // //       ))}
// // // //     </div>
// // // //   );

// // // //   // ─────────────────────────────────────────────────────────────────────────
// // // //   // UI
// // // //   // ─────────────────────────────────────────────────────────────────────────
// // // //   return (
// // // //     <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">

// // // //       {/* Banners */}
// // // //       {interviewCompleted && (
// // // //         <div className="bg-green-600 text-white px-4 py-2 text-sm text-center">
// // // //           ✅ Interview completed! Responses submitted.
// // // //         </div>
// // // //       )}

// // // //       {/* Top bar */}
// // // //       <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
// // // //         <div className="flex items-center space-x-4">
// // // //           <div className="flex items-center space-x-2">
// // // //             <div className={`w-3 h-3 rounded-full animate-pulse ${
// // // //               agent.isConnected ? 'bg-green-500' : 'bg-yellow-500'
// // // //             }`} />
// // // //             <span className="text-white text-sm font-medium">AI Interview Session</span>
// // // //           </div>

// // // //           {/* Agent mode indicator */}
// // // //           {agent.isConnected && (
// // // //             <div className={`flex items-center gap-1.5 text-sm px-2 py-0.5 rounded-full ${
// // // //               agent.agentMode === 'speaking'
// // // //                 ? 'bg-green-900/50 text-green-400'
// // // //                 : agent.agentMode === 'listening'
// // // //                 ? 'bg-blue-900/50 text-blue-400'
// // // //                 : 'bg-gray-700 text-gray-400'
// // // //             }`}>
// // // //               <Radio className="w-3 h-3" />
// // // //               {agent.agentMode === 'speaking' ? 'AI Speaking' : agent.agentMode === 'listening' ? 'Listening' : 'Ready'}
// // // //             </div>
// // // //           )}

// // // //           {agent.isConnected && <VolumeBar />}

// // // //           {isIntegrityActive && (
// // // //             <div className="flex items-center gap-1 text-green-400 text-sm">
// // // //               <Shield className="w-4 h-4" /><span>Integrity Active</span>
// // // //             </div>
// // // //           )}
// // // //           {integrityViolations.length > 0 && (
// // // //             <div className="flex items-center gap-1 text-red-400 text-sm">
// // // //               <AlertTriangle className="w-4 h-4" /><span>Violations: {integrityViolations.length}</span>
// // // //             </div>
// // // //           )}
// // // //           {trackingEnabled && !interviewCompleted && (
// // // //             <div className="flex items-center gap-2">
// // // //               <div className="w-24 bg-gray-700 rounded-full h-1.5">
// // // //                 <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${interviewProgress}%` }} />
// // // //               </div>
// // // //               <span className="text-gray-300 text-xs">{Math.round(interviewProgress)}%</span>
// // // //             </div>
// // // //           )}
// // // //         </div>

// // // //         <div className="flex items-center space-x-3">
// // // //           <span className="text-white text-sm font-mono">{formatDuration(elapsedTime)}</span>
// // // //           <span className="text-gray-400 text-xs">{currentTime.toLocaleTimeString()}</span>
// // // //         </div>
// // // //       </div>

// // // //       {/* Main content */}
// // // //       <div className="flex-1 flex min-h-0 min-w-0">

// // // //         {/* Left — AI Voice Visualizer (no video avatar) */}
// // // //         <div className="basis-1/2 min-w-0 bg-black relative flex items-center justify-center">
// // // //           <div className="text-center">
// // // //             {/* Animated voice circle */}
// // // //             <div className={`w-40 h-40 rounded-full border-4 flex items-center justify-center mx-auto mb-6 transition-all duration-300 ${
// // // //               !agent.isConnected
// // // //                 ? 'border-gray-700 bg-gray-900'
// // // //                 : agent.agentMode === 'speaking'
// // // //                 ? 'border-green-500 bg-green-950 shadow-lg shadow-green-900/50 animate-pulse'
// // // //                 : agent.agentMode === 'listening'
// // // //                 ? 'border-blue-500 bg-blue-950 shadow-lg shadow-blue-900/50'
// // // //                 : 'border-gray-600 bg-gray-900'
// // // //             }`}>
// // // //               <Volume2 className={`w-16 h-16 ${
// // // //                 agent.agentMode === 'speaking' ? 'text-green-400' : 'text-gray-500'
// // // //               }`} />
// // // //             </div>

// // // //             {!agent.isConnected ? (
// // // //               <>
// // // //                 {agent.status === 'connecting'
// // // //                   ? <><LoadingIcon /><p className="text-gray-400 mt-4 text-sm">Connecting to AI Interviewer...</p></>
// // // //                   : <p className="text-gray-500 text-sm">Click "Start Interview" to begin</p>
// // // //                 }
// // // //               </>
// // // //             ) : (
// // // //               <>
// // // //                 <p className="text-white font-medium">AI Interviewer</p>
// // // //                 <p className="text-gray-400 text-xs mt-1">{interviewData?.company}</p>
// // // //                 <p className={`text-xs mt-2 ${
// // // //                   agent.agentMode === 'speaking' ? 'text-green-400' : 'text-blue-400'
// // // //                 }`}>
// // // //                   {agent.agentMode === 'speaking' ? '🔊 Speaking...' : '👂 Listening...'}
// // // //                 </p>
// // // //               </>
// // // //             )}
// // // //           </div>

// // // //           {/* Live captions from messages */}
// // // //           {agent.isConnected && messages.length > 0 && (
// // // //             <div className="absolute bottom-6 left-4 right-4">
// // // //               <div className="bg-black/80 rounded-xl px-4 py-3 text-center">
// // // //                 <p className="text-white text-sm leading-relaxed">
// // // //                   {messages.filter(m => !m.isUser && m.type !== 'system').slice(-1)[0]?.text || ''}
// // // //                 </p>
// // // //               </div>
// // // //             </div>
// // // //           )}
// // // //         </div>

// // // //         {/* Right — Candidate webcam */}
// // // //         <div className="basis-1/2 min-w-0 bg-gray-800 relative">
// // // //           {userStream ? (
// // // //             <>
// // // //               <video ref={userVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
// // // //               {isIntegrityActive && (
// // // //                 <IntegrityMonitor
// // // //                   videoRef={userVideoRef}
// // // //                   token={interviewData?.token ?? ''}
// // // //                   enabled={true}
// // // //                   settings={integritySettings}
// // // //                   onViolation={(v) => setIntegrityViolations(prev => [...prev, ...v])}
// // // //                   onTerminate={async (reason) => {
// // // //                     await agent.endSession();
// // // //                     stopWebcam();
// // // //                     window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`;
// // // //                   }}
// // // //                 />
// // // //               )}
// // // //               <div className="absolute bottom-4 left-4 bg-gray-900/90 rounded-lg px-3 py-2">
// // // //                 <p className="text-white text-sm font-medium">{interviewData?.candidateName}</p>
// // // //                 <p className="text-gray-400 text-xs">{interviewData?.position}</p>
// // // //               </div>
// // // //             </>
// // // //           ) : (
// // // //             <div className="w-full h-full flex items-center justify-center text-gray-500">
// // // //               <div className="text-center">
// // // //                 <VideoOff className="w-12 h-12 mx-auto mb-2 opacity-50" />
// // // //                 <p className="text-sm">Camera not available</p>
// // // //               </div>
// // // //             </div>
// // // //           )}
// // // //         </div>

// // // //         {/* Transcript panel */}
// // // //         {showTranscript && (
// // // //           <div className="w-80 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// // // //             <div className="p-4 border-b border-gray-700 flex items-center justify-between">
// // // //               <h3 className="text-white text-sm font-medium">Live Transcript</h3>
// // // //               <div className="flex items-center gap-2">
// // // //                 <button onClick={() => { resetTranscript(); setVoiceHistory([]); }}
// // // //                   className="text-gray-400 hover:text-white text-xs">Clear</button>
// // // //                 <button onClick={() => setShowTranscript(false)} className="text-gray-400 hover:text-white">×</button>
// // // //               </div>
// // // //             </div>
// // // //             <div className="flex-1 overflow-y-auto p-3 space-y-2">
// // // //               {voiceHistory.map((entry, i) => (
// // // //                 <div key={i} className={`p-2.5 rounded-lg text-sm ${
// // // //                   entry.speaker === 'user' ? 'bg-blue-900/50 ml-4' : 'bg-green-900/50 mr-4'
// // // //                 }`}>
// // // //                   <div className="flex justify-between items-center mb-1">
// // // //                     <span className={`text-xs font-medium ${entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'}`}>
// // // //                       {entry.speaker === 'user' ? 'You' : 'AI Interviewer'}
// // // //                     </span>
// // // //                     <span className="text-xs text-gray-500">{entry.timestamp.toLocaleTimeString()}</span>
// // // //                   </div>
// // // //                   <p className="text-white">{entry.text}</p>
// // // //                 </div>
// // // //               ))}
// // // //               {interimTranscript && (
// // // //                 <div className="p-2.5 rounded-lg bg-blue-900/30 ml-4 border border-blue-500/30">
// // // //                   <p className="text-blue-300 text-xs mb-1">You (speaking...)</p>
// // // //                   <p className="text-white text-sm italic">{interimTranscript}</p>
// // // //                 </div>
// // // //               )}
// // // //             </div>
// // // //           </div>
// // // //         )}

// // // //         {/* Chat panel */}
// // // //         {showChat && (
// // // //           <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// // // //             <div className="p-4 border-b border-gray-700">
// // // //               <h3 className="text-white text-sm font-medium">Chat</h3>
// // // //             </div>
// // // //             <div className="flex-1 overflow-y-auto p-3">
// // // //               <Transcript messages={messages} />
// // // //             </div>
// // // //             <div className="p-3 border-t border-gray-700 flex gap-2">
// // // //               <Input value={chatInput} onChange={setChatInput} placeholder="Type..."
// // // //                 className="flex-1 text-sm"
// // // //                 onKeyDown={(e) => { if (e.key === 'Enter' && chatInput.trim()) {
// // // //                   setMessages(prev => [...prev, { id: Date.now(), text: chatInput, isUser: true, timestamp: new Date() }]);
// // // //                   setChatInput('');
// // // //                 }}} />
// // // //               <Button onClick={() => {}} className="bg-blue-600 text-sm px-3">Send</Button>
// // // //             </div>
// // // //           </div>
// // // //         )}
// // // //       </div>

// // // //       {/* Control bar */}
// // // //       <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex-shrink-0">
// // // //         <div className="flex items-center justify-between max-w-5xl mx-auto">
// // // //           <div className="flex items-center space-x-2">
// // // //             {[
// // // //               { icon: agent.isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />,
// // // //                 onClick: agent.toggleMute, active: agent.isMuted, title: 'Mute' },
// // // //               { icon: isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />,
// // // //                 onClick: toggleVideo, active: !isVideoOn, title: 'Video' },
// // // //               { icon: <MessageSquare className="w-5 h-5" />,
// // // //                 onClick: () => setShowChat(p => !p), active: showChat, title: 'Chat' },
// // // //               { icon: <Volume2 className="w-5 h-5" />,
// // // //                 onClick: () => setShowTranscript(p => !p), active: showTranscript, title: 'Transcript' },
// // // //               { icon: isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />,
// // // //                 onClick: toggleFullscreen, active: false, title: 'Fullscreen' },
// // // //             ].map((btn, i) => (
// // // //               <button key={i} onClick={btn.onClick} title={btn.title}
// // // //                 className={`p-3 rounded-full text-white transition-colors ${
// // // //                   btn.active ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
// // // //                 }`}>
// // // //                 {btn.icon}
// // // //               </button>
// // // //             ))}
// // // //           </div>

// // // //           <div className="flex items-center gap-3">
// // // //             {!agent.isConnected && agent.status !== 'connecting' && (
// // // //               <button onClick={startInterviewSession}
// // // //                 className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-medium flex items-center gap-2 transition-colors">
// // // //                 <Mic className="w-4 h-4" /> Start Interview
// // // //               </button>
// // // //             )}
// // // //             {agent.status === 'connecting' && <LoadingIcon />}
// // // //             <button onClick={handleEndInterview}
// // // //               className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-medium flex items-center gap-2 transition-colors">
// // // //               <PhoneOff className="w-4 h-4" /> End Interview
// // // //             </button>
// // // //           </div>
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }
// // // 'use client';
// // // // components/interview/InterviewSession.tsx
// // // // Webcam auto-opens immediately on mount

// // // import { useEffect, useRef, useState, useCallback } from 'react';
// // // import { useUnmount } from 'ahooks';
// // // import {
// // //   Mic, MicOff, Video, VideoOff, PhoneOff,
// // //   MessageSquare, Maximize2, Minimize2,
// // //   Shield, AlertTriangle, Volume2, VolumeX,
// // //   Radio, Camera,
// // // } from 'lucide-react';

// // // import { useElevenLabsAgent }    from '@/hooks/useElevenLabsAgent';
// // // import { useSpeechRecognition }  from '@/hooks/useSpeechRecognition';
// // // import { Transcript }            from './Transcript';
// // // import IntegrityMonitor          from './IntegrityMonitor';
// // // import { Button }                from '@/components/ui/Button';
// // // import { Input }                 from '@/components/ui/Input';
// // // import { LoadingIcon }           from './Icons';

// // // import {
// // //   loadInterviewData, formatDuration,
// // //   generateSessionId, sendBeaconCompletion,
// // // } from '@/lib/utils';
// // // import {
// // //   INTERVIEW_TIMING, DEFAULT_INTEGRITY_SETTINGS, API_ROUTES,
// // // } from '@/lib/constants';
// // // import type {
// // //   InterviewData, Message, VoiceTranscriptEntry,
// // //   IntegritySettings, IntegrityViolation,
// // // } from '@/lib/types';

// // // // ─────────────────────────────────────────────────────────────────────────────
// // // export default function InterviewSession({
// // //   onInterviewComplete,
// // // }: {
// // //   onInterviewComplete?: (elapsed: number, txCount: number) => void;
// // // }) {
// // //   const agent = useElevenLabsAgent();

// // //   const [interviewData, setInterviewData]   = useState<InterviewData | null>(null);
// // //   const [isProfessionalMode, setIsProfessionalMode] = useState(false);

// // //   // ── Camera state ────────────────────────────────────────────────────────────
// // //   const [userStream, setUserStream]         = useState<MediaStream | null>(null);
// // //   const [cameraError, setCameraError]       = useState('');
// // //   const [cameraReady, setCameraReady]       = useState(false);
// // //   const [isVideoOn, setIsVideoOn]           = useState(true);
// // //   const [isMicOn, setIsMicOn]               = useState(true);

// // //   // ── UI ──────────────────────────────────────────────────────────────────────
// // //   const [messages, setMessages]             = useState<Message[]>([]);
// // //   const [chatInput, setChatInput]           = useState('');
// // //   const [showChat, setShowChat]             = useState(false);
// // //   const [showTranscript, setShowTranscript] = useState(true);
// // //   const [isFullscreen, setIsFullscreen]     = useState(false);
// // //   const [elapsedTime, setElapsedTime]       = useState(0);
// // //   const [currentTime, setCurrentTime]       = useState(new Date());

// // //   // ── Session ──────────────────────────────────────────────────────────────────
// // //   const [currentSessionId, setCurrentSessionId]   = useState<string | null>(null);
// // //   const [sessionInitialized, setSessionInitialized] = useState(false);
// // //   const [trackingEnabled, setTrackingEnabled]       = useState(false);
// // //   const [interviewCompleted, setInterviewCompleted] = useState(false);
// // //   const [completionInProgress, setCompletionInProgress] = useState(false);
// // //   const [interviewProgress, setInterviewProgress]   = useState(0);
// // //   const [totalQuestions, setTotalQuestions]         = useState(0);
// // //   const [answeredQuestions, setAnsweredQuestions]   = useState(0);

// // //   // ── Integrity ────────────────────────────────────────────────────────────────
// // //   const [integritySettings] = useState<IntegritySettings>(DEFAULT_INTEGRITY_SETTINGS);
// // //   const [integrityViolations, setIntegrityViolations] = useState<IntegrityViolation[]>([]);
// // //   const [isIntegrityActive, setIsIntegrityActive] = useState(false);

// // //   // ── Voice transcript ─────────────────────────────────────────────────────────
// // //   const [voiceHistory, setVoiceHistory] = useState<VoiceTranscriptEntry[]>([]);

// // //   // ── Refs ─────────────────────────────────────────────────────────────────────
// // //   const userVideoRef    = useRef<HTMLVideoElement>(null);
// // //   const containerRef    = useRef<HTMLDivElement>(null);
// // //   const lastTrackedQRef = useRef('');
// // //   const lastTrackedARef = useRef('');
// // //   const questionTracked = useRef(false);
// // //   const answerTracked   = useRef(false);
// // //   const maxTimerRef     = useRef<NodeJS.Timeout | null>(null);
// // //   const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

// // //   const {
// // //     interimTranscript, isListening: isSpeechListening,
// // //     isSupported: isSpeechSupported,
// // //     startListening, stopListening, resetTranscript,
// // //   } = useSpeechRecognition();

// // //   // ─── Helpers ─────────────────────────────────────────────────────────────────
// // //   const addSystemMessage = useCallback((text: string, level: Message['level'] = 'info') => {
// // //     setMessages(prev => [...prev, {
// // //       id: Date.now(), text, type: 'system', level, timestamp: new Date(), isUser: false,
// // //     }]);
// // //   }, []);

// // //   const clearAllTimers = useCallback(() => {
// // //     if (maxTimerRef.current)    { clearTimeout(maxTimerRef.current);    maxTimerRef.current = null; }
// // //     if (silenceTimerRef.current){ clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
// // //   }, []);

// // //   // ─── Load interview data ──────────────────────────────────────────────────────
// // //   useEffect(() => {
// // //     const data = loadInterviewData();
// // //     if (data) {
// // //       setInterviewData(data);
// // //       setIsProfessionalMode(true);
// // //     }
// // //   }, []);

// // //   // ─── AUTO-START WEBCAM on mount ───────────────────────────────────────────────
// // //   useEffect(() => {
// // //     startWebcam();
// // //   // eslint-disable-next-line react-hooks/exhaustive-deps
// // //   }, []);

// // //   // ─── Start webcam ─────────────────────────────────────────────────────────────
// // //   const startWebcam = useCallback(async () => {
// // //     setCameraError('');
// // //     try {
// // //       const stream = await navigator.mediaDevices.getUserMedia({
// // //         video: {
// // //           width:       { ideal: 1280 },
// // //           height:      { ideal: 720 },
// // //           facingMode:  'user',
// // //         },
// // //         audio: {
// // //           echoCancellation:  true,
// // //           noiseSuppression:  true,
// // //           autoGainControl:   true,
// // //         },
// // //       });

// // //       setUserStream(stream);
// // //       setCameraReady(true);

// // //       // Attach to video element
// // //       if (userVideoRef.current) {
// // //         userVideoRef.current.srcObject = stream;
// // //         userVideoRef.current.onloadedmetadata = () => {
// // //           userVideoRef.current?.play().catch(() => {});
// // //         };
// // //       }

// // //       console.log('[Camera] ✅ Webcam started');
// // //     } catch (err: any) {
// // //       console.error('[Camera] Error:', err);
// // //       if (err.name === 'NotAllowedError') {
// // //         setCameraError('Camera access denied. Please allow camera in browser settings and refresh.');
// // //       } else if (err.name === 'NotFoundError') {
// // //         setCameraError('No camera found. Please connect a camera and refresh.');
// // //       } else {
// // //         setCameraError(`Camera error: ${err.message}`);
// // //       }
// // //     }
// // //   }, []);

// // //   // Attach stream to video element when both are ready
// // //   useEffect(() => {
// // //     if (userStream && userVideoRef.current) {
// // //       userVideoRef.current.srcObject = userStream;
// // //       userVideoRef.current.play().catch(() => {});
// // //     }
// // //   }, [userStream]);

// // //   const stopWebcam = useCallback(() => {
// // //     userStream?.getTracks().forEach(t => t.stop());
// // //     setUserStream(null);
// // //     setCameraReady(false);
// // //     if (userVideoRef.current) userVideoRef.current.srcObject = null;
// // //   }, [userStream]);

// // //   // ─── Toggle video track ───────────────────────────────────────────────────────
// // //   const toggleVideo = useCallback(() => {
// // //     if (!userStream) return;
// // //     userStream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
// // //     setIsVideoOn(p => !p);
// // //   }, [userStream]);

// // //   // ─── Toggle mic track ─────────────────────────────────────────────────────────
// // //   const toggleMic = useCallback(() => {
// // //     if (!userStream) return;
// // //     userStream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
// // //     setIsMicOn(p => !p);
// // //   }, [userStream]);

// // //   // ─── DB session init ──────────────────────────────────────────────────────────
// // //   const initSession = useCallback(async (sid: string) => {
// // //     try {
// // //       const res = await fetch(API_ROUTES.SESSION_START, {
// // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({
// // //           session_id: sid, interview_token: interviewData?.token,
// // //           candidate_name: interviewData?.candidateName, position: interviewData?.position,
// // //         }),
// // //       });
// // //       const data = await res.json() as { success: boolean; session_id?: string };
// // //       if (data.success) {
// // //         setCurrentSessionId(data.session_id || sid);
// // //         sessionStorage.setItem('interview_session_id', data.session_id || sid);
// // //         setSessionInitialized(true);
// // //         setTrackingEnabled(true);
// // //       }
// // //     } catch { setSessionInitialized(true); }
// // //   }, [interviewData]);

// // //   useEffect(() => {
// // //     if (!isProfessionalMode || !interviewData || currentSessionId || sessionInitialized) return;
// // //     const sid = generateSessionId(interviewData.candidateId);
// // //     setCurrentSessionId(sid);
// // //     sessionStorage.setItem('interview_session_id', sid);
// // //     initSession(sid);
// // //   }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized, initSession]);

// // //   // ─── Q&A tracking ─────────────────────────────────────────────────────────────
// // //   const trackQA = useCallback(async (
// // //     type: 'question' | 'answer' | 'system', content: string,
// // //     metadata?: Record<string, unknown>
// // //   ) => {
// // //     const sid = currentSessionId || sessionStorage.getItem('interview_session_id');
// // //     if (!sid || !trackingEnabled) return;
// // //     if (type === 'question') {
// // //       if (lastTrackedQRef.current === content || questionTracked.current) return;
// // //       lastTrackedQRef.current = content; questionTracked.current = true; answerTracked.current = false;
// // //     }
// // //     if (type === 'answer') {
// // //       if (lastTrackedARef.current === content || answerTracked.current) return;
// // //       lastTrackedARef.current = content; answerTracked.current = true; questionTracked.current = false;
// // //     }
// // //     try {
// // //       const res = await fetch(API_ROUTES.QA_TRACK, {
// // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({
// // //           session_id: sid, interview_token: interviewData?.token,
// // //           type, content, timestamp: new Date().toISOString(), metadata,
// // //         }),
// // //       });
// // //       if (res.ok) {
// // //         const d = await res.json() as {
// // //           stats?: { total_questions: number; answered_questions: number; progress_percentage: number }
// // //         };
// // //         if (d.stats) {
// // //           setTotalQuestions(d.stats.total_questions);
// // //           setAnsweredQuestions(d.stats.answered_questions);
// // //           setInterviewProgress(d.stats.progress_percentage ?? 0);
// // //         }
// // //       }
// // //     } catch {}
// // //   }, [currentSessionId, trackingEnabled, interviewData]);

// // //   // ─── Interview completion ──────────────────────────────────────────────────────
// // //   const handleInterviewComplete = useCallback(async () => {
// // //     if (interviewCompleted || completionInProgress) return;
// // //     setCompletionInProgress(true);
// // //     setInterviewCompleted(true);
// // //     addSystemMessage('✅ Interview completed!', 'success');
// // //     const token = interviewData?.token;
// // //     if (!token) { setCompletionInProgress(false); return; }
// // //     try {
// // //       await agent.endSession();
// // //       await fetch(API_ROUTES.COMPLETE(token), {
// // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({
// // //           session_id: currentSessionId, completed_at: new Date().toISOString(),
// // //           progress: 100, duration: elapsedTime,
// // //         }),
// // //       });
// // //       clearAllTimers();
// // //     } catch {} finally { setCompletionInProgress(false); }
// // //   }, [interviewCompleted, completionInProgress, interviewData, agent,
// // //       currentSessionId, elapsedTime, clearAllTimers, addSystemMessage]);

// // //   // ─── START ELEVENLABS SESSION ─────────────────────────────────────────────────
// // //   const startInterviewSession = useCallback(async () => {
// // //     try {
// // //       addSystemMessage('Connecting to AI Interviewer...', 'info');

// // //       if (!currentSessionId || !sessionInitialized) {
// // //         const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
// // //         setCurrentSessionId(newId);
// // //         sessionStorage.setItem('interview_session_id', newId);
// // //         await initSession(newId);
// // //       }

// // //       const configRes = await fetch('/api/elevenlabs/agent-config', {
// // //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({
// // //           candidateName:  interviewData?.candidateName,
// // //           position:       interviewData?.position,
// // //           company:        interviewData?.company,
// // //           jobDescription: interviewData?.jobDescription,
// // //           resumeText:     interviewData?.resumeText,
// // //         }),
// // //       });

// // //       const configData = await configRes.json() as {
// // //         signedUrl?:    string | null;
// // //         agentId?:      string;
// // //         prompt?:       string;
// // //         firstMessage?: string;
// // //         error?:        string;
// // //         isPublicMode?: boolean;
// // //       };

// // //       if (configData.error) throw new Error(configData.error);

// // //       await agent.startSession({
// // //         signedUrl:      configData.signedUrl  || undefined,
// // //         agentId:        configData.agentId    || undefined,
// // //         overridePrompt: configData.prompt     || undefined,
// // //         firstMessage:   configData.firstMessage || undefined,
// // //         candidateName:  interviewData?.candidateName,
// // //         position:       interviewData?.position,

// // //         onMessage: (role, text) => {
// // //           const isAgent = role === 'agent';
// // //           setMessages(prev => [...prev, {
// // //             id: Date.now(), text, isUser: !isAgent, timestamp: new Date(),
// // //           }]);
// // //           setVoiceHistory(prev => [...prev, {
// // //             timestamp: new Date(), text, speaker: isAgent ? 'avatar' : 'user',
// // //           }]);
// // //           if (isProfessionalMode) {
// // //             if (isAgent) trackQA('question', text, { source: 'elevenlabs_agent' });
// // //             else          trackQA('answer',   text, { source: 'elevenlabs_voice' });
// // //           }
// // //         },

// // //         onStatusChange: (status) => {
// // //           if (status === 'connected') {
// // //             addSystemMessage('🎙️ AI Interviewer connected — speak now!', 'success');
// // //             setTrackingEnabled(true);
// // //             setIsIntegrityActive(integritySettings.enabled && isProfessionalMode);
// // //             maxTimerRef.current = setTimeout(() => {
// // //               if (!interviewCompleted) handleInterviewComplete();
// // //             }, INTERVIEW_TIMING.MAX_DURATION_MS) as any;
// // //             silenceTimerRef.current = setTimeout(() => {
// // //               if (!interviewCompleted) handleInterviewComplete();
// // //             }, INTERVIEW_TIMING.INACTIVITY_TIMEOUT_MS) as any;
// // //           }
// // //           if (status === 'error') addSystemMessage('Connection error', 'error');
// // //         },

// // //         onModeChange: (mode) => {
// // //           if (mode === 'listening' && isSpeechSupported) startListening();
// // //           else stopListening();
// // //         },
// // //       });

// // //     } catch (err: any) {
// // //       console.error('[InterviewSession]', err);
// // //       addSystemMessage(`Failed to start: ${err.message}`, 'error');
// // //     }
// // //   }, [
// // //     agent, interviewData, currentSessionId, sessionInitialized, isProfessionalMode,
// // //     interviewCompleted, integritySettings, isSpeechSupported,
// // //     initSession, trackQA, addSystemMessage, handleInterviewComplete,
// // //     startListening, stopListening,
// // //   ]);

// // //   // ─── Elapsed timer ────────────────────────────────────────────────────────────
// // //   useEffect(() => {
// // //     const t = setInterval(() => {
// // //       setElapsedTime(s => s + 1);
// // //       setCurrentTime(new Date());
// // //     }, 1000);
// // //     return () => clearInterval(t);
// // //   }, []);

// // //   // ─── Page unload ──────────────────────────────────────────────────────────────
// // //   useEffect(() => {
// // //     if (!interviewData?.token) return;
// // //     const fn = () => {
// // //       if (!interviewCompleted && agent.isConnected && currentSessionId) {
// // //         sendBeaconCompletion(interviewData.token, {
// // //           session_id: currentSessionId, progress: 100, duration: elapsedTime,
// // //         });
// // //       }
// // //     };
// // //     window.addEventListener('beforeunload', fn);
// // //     return () => window.removeEventListener('beforeunload', fn);
// // //   }, [interviewData, interviewCompleted, agent.isConnected, currentSessionId, elapsedTime]);

// // //   useUnmount(() => {
// // //     agent.endSession();
// // //     stopWebcam();
// // //     clearAllTimers();
// // //   });

// // //   // ─── Control handlers ─────────────────────────────────────────────────────────
// // //   const handleEndInterview = async () => {
// // //     if (!confirm('End the interview?')) return;
// // //     await handleInterviewComplete();
// // //     stopWebcam();
// // //   };

// // //   const toggleFullscreen = () => {
// // //     if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
// // //     else document.exitFullscreen();
// // //     setIsFullscreen(p => !p);
// // //   };

// // //   // ─── Volume bars ──────────────────────────────────────────────────────────────
// // //   const VolumeBars = () => (
// // //     <div className="flex items-end gap-0.5 h-5">
// // //       {[...Array(5)].map((_, i) => (
// // //         <div key={i} className={`w-1.5 rounded-sm transition-all duration-100 ${
// // //           agent.currentVolume * 5 > i ? 'bg-green-400' : 'bg-gray-600'
// // //         }`} style={{ height: `${(i + 1) * 20}%` }} />
// // //       ))}
// // //     </div>
// // //   );

// // //   // ─────────────────────────────────────────────────────────────────────────────
// // //   // RENDER
// // //   // ─────────────────────────────────────────────────────────────────────────────
// // //   return (
// // //     <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">

// // //       {/* ── Completion banner ─────────────────────────────────────────────── */}
// // //       {interviewCompleted && (
// // //         <div className="bg-green-600 text-white px-4 py-2 text-sm text-center font-medium">
// // //           ✅ Interview completed! Your responses have been saved.
// // //         </div>
// // //       )}

// // //       {/* ── Camera error banner ───────────────────────────────────────────── */}
// // //       {cameraError && (
// // //         <div className="bg-red-600 text-white px-4 py-2 text-sm flex items-center justify-between">
// // //           <span>⚠️ {cameraError}</span>
// // //           <button onClick={startWebcam} className="bg-red-800 hover:bg-red-900 px-3 py-1 rounded text-xs">
// // //             Retry Camera
// // //           </button>
// // //         </div>
// // //       )}

// // //       {/* ── Top bar ───────────────────────────────────────────────────────── */}
// // //       <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
// // //         <div className="flex items-center space-x-3 flex-wrap gap-y-1">
// // //           <div className="flex items-center space-x-2">
// // //             <div className={`w-3 h-3 rounded-full animate-pulse ${
// // //               agent.isConnected ? 'bg-green-500' : 'bg-yellow-500'
// // //             }`} />
// // //             <span className="text-white text-sm font-medium">AI Interview Session</span>
// // //           </div>

// // //           {/* Camera status */}
// // //           <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
// // //             cameraReady ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'
// // //           }`}>
// // //             <Camera className="w-3 h-3" />
// // //             {cameraReady ? 'Camera Ready' : 'Camera Loading...'}
// // //           </div>

// // //           {/* Agent mode */}
// // //           {agent.isConnected && (
// // //             <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
// // //               agent.agentMode === 'speaking'
// // //                 ? 'bg-green-900/50 text-green-400'
// // //                 : agent.agentMode === 'listening'
// // //                 ? 'bg-blue-900/50 text-blue-400'
// // //                 : 'bg-gray-700 text-gray-400'
// // //             }`}>
// // //               <Radio className="w-3 h-3" />
// // //               {agent.agentMode === 'speaking' ? 'AI Speaking'
// // //                 : agent.agentMode === 'listening' ? 'Listening' : 'Ready'}
// // //             </div>
// // //           )}

// // //           {agent.isConnected && <VolumeBars />}

// // //           {isIntegrityActive && (
// // //             <div className="flex items-center gap-1 text-green-400 text-xs">
// // //               <Shield className="w-3 h-3" /><span>Integrity</span>
// // //             </div>
// // //           )}
// // //           {integrityViolations.length > 0 && (
// // //             <div className="flex items-center gap-1 text-red-400 text-xs">
// // //               <AlertTriangle className="w-3 h-3" /><span>{integrityViolations.length} violations</span>
// // //             </div>
// // //           )}
// // //           {trackingEnabled && !interviewCompleted && totalQuestions > 0 && (
// // //             <div className="flex items-center gap-1.5">
// // //               <div className="w-20 bg-gray-700 rounded-full h-1.5">
// // //                 <div className="bg-blue-500 h-1.5 rounded-full transition-all"
// // //                   style={{ width: `${interviewProgress}%` }} />
// // //               </div>
// // //               <span className="text-gray-400 text-xs">{answeredQuestions}/{totalQuestions}</span>
// // //             </div>
// // //           )}
// // //         </div>

// // //         <div className="flex items-center gap-3">
// // //           <span className="text-white text-sm font-mono">{formatDuration(elapsedTime)}</span>
// // //           <span className="text-gray-400 text-xs">{currentTime.toLocaleTimeString()}</span>
// // //         </div>
// // //       </div>

// // //       {/* ── Main content ──────────────────────────────────────────────────── */}
// // //       <div className="flex-1 flex min-h-0 min-w-0">

// // //         {/* Left — AI Voice Visualizer */}
// // //         <div className="basis-1/2 min-w-0 bg-black relative flex items-center justify-center">
// // //           <div className="text-center px-8">
// // //             {/* Animated voice circle */}
// // //             <div className={`w-44 h-44 rounded-full border-4 flex items-center justify-center mx-auto mb-6 transition-all duration-300 ${
// // //               !agent.isConnected
// // //                 ? 'border-gray-700 bg-gray-900'
// // //                 : agent.agentMode === 'speaking'
// // //                 ? 'border-green-500 bg-green-950 shadow-2xl shadow-green-900/60 scale-105'
// // //                 : agent.agentMode === 'listening'
// // //                 ? 'border-blue-500 bg-blue-950 shadow-xl shadow-blue-900/40'
// // //                 : 'border-gray-600 bg-gray-900'
// // //             }`}>
// // //               <Volume2 className={`w-16 h-16 transition-colors ${
// // //                 agent.agentMode === 'speaking'
// // //                   ? 'text-green-400'
// // //                   : agent.agentMode === 'listening'
// // //                   ? 'text-blue-400'
// // //                   : 'text-gray-600'
// // //               }`} />
// // //             </div>

// // //             {!agent.isConnected ? (
// // //               <div>
// // //                 {agent.status === 'connecting' ? (
// // //                   <><LoadingIcon /><p className="text-gray-400 mt-3 text-sm">Connecting...</p></>
// // //                 ) : (
// // //                   <>
// // //                     <p className="text-white font-medium text-lg mb-1">AI Interviewer</p>
// // //                     <p className="text-gray-500 text-sm mb-4">{interviewData?.company || 'Ready to start'}</p>
// // //                   </>
// // //                 )}
// // //               </div>
// // //             ) : (
// // //               <div>
// // //                 <p className="text-white font-semibold text-lg">AI Interviewer</p>
// // //                 <p className="text-gray-400 text-sm mt-1">{interviewData?.company}</p>
// // //                 <p className={`text-sm mt-3 font-medium ${
// // //                   agent.agentMode === 'speaking' ? 'text-green-400'
// // //                   : agent.agentMode === 'listening' ? 'text-blue-400'
// // //                   : 'text-gray-500'
// // //                 }`}>
// // //                   {agent.agentMode === 'speaking' ? '🔊 Speaking...'
// // //                     : agent.agentMode === 'listening' ? '👂 Listening...'
// // //                     : '⏸ Waiting'}
// // //                 </p>
// // //               </div>
// // //             )}

// // //             {/* Live caption */}
// // //             {agent.isConnected && messages.length > 0 && (
// // //               <div className="mt-6 max-w-sm mx-auto">
// // //                 <div className="bg-black/70 border border-gray-700 rounded-xl px-4 py-3 text-center">
// // //                   <p className="text-white text-sm leading-relaxed line-clamp-3">
// // //                     {messages.filter(m => !m.isUser && m.type !== 'system').slice(-1)[0]?.text || ''}
// // //                   </p>
// // //                 </div>
// // //               </div>
// // //             )}
// // //           </div>
// // //         </div>

// // //         {/* Right — Candidate Webcam */}
// // //         <div className="basis-1/2 min-w-0 bg-gray-800 relative">
// // //           {/* VIDEO ELEMENT — always present, shows feed when available */}
// // //           <video
// // //             ref={userVideoRef}
// // //             autoPlay
// // //             playsInline
// // //             muted
// // //             className={`w-full h-full object-cover transition-opacity duration-300 ${
// // //               cameraReady && isVideoOn ? 'opacity-100' : 'opacity-0'
// // //             }`}
// // //           />

// // //           {/* Camera off overlay */}
// // //           {(!cameraReady || !isVideoOn) && (
// // //             <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
// // //               <div className="text-center">
// // //                 {cameraError ? (
// // //                   <>
// // //                     <VideoOff className="w-16 h-16 mx-auto mb-3 text-red-400 opacity-70" />
// // //                     <p className="text-red-300 text-sm max-w-xs px-4">{cameraError}</p>
// // //                     <button onClick={startWebcam}
// // //                       className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">
// // //                       Allow Camera
// // //                     </button>
// // //                   </>
// // //                 ) : !cameraReady ? (
// // //                   <>
// // //                     <Camera className="w-16 h-16 mx-auto mb-3 text-gray-500 animate-pulse" />
// // //                     <p className="text-gray-400 text-sm">Starting camera...</p>
// // //                   </>
// // //                 ) : (
// // //                   <>
// // //                     <VideoOff className="w-16 h-16 mx-auto mb-3 text-gray-500" />
// // //                     <p className="text-gray-400 text-sm">Camera paused</p>
// // //                   </>
// // //                 )}
// // //               </div>
// // //             </div>
// // //           )}

// // //           {/* Integrity monitor */}
// // //           {isIntegrityActive && cameraReady && (
// // //             <IntegrityMonitor
// // //               videoRef={userVideoRef}
// // //               token={interviewData?.token ?? ''}
// // //               enabled={true}
// // //               settings={integritySettings}
// // //               onViolation={(v) => setIntegrityViolations(prev => [...prev, ...v])}
// // //               onTerminate={async (reason) => {
// // //                 await agent.endSession(); stopWebcam();
// // //                 window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`;
// // //               }}
// // //             />
// // //           )}

// // //           {/* Name label */}
// // //           <div className="absolute bottom-4 left-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2">
// // //             <p className="text-white text-sm font-medium">{interviewData?.candidateName || 'You'}</p>
// // //             <p className="text-gray-400 text-xs">{interviewData?.position || 'Candidate'}</p>
// // //           </div>

// // //           {/* Mic indicator */}
// // //           <div className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${
// // //             isMicOn ? 'bg-green-600/80' : 'bg-red-600/80'
// // //           }`}>
// // //             {isMicOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
// // //           </div>
// // //         </div>

// // //         {/* Live Transcript panel */}
// // //         {showTranscript && (
// // //           <div className="w-80 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// // //             <div className="p-4 border-b border-gray-700 flex items-center justify-between">
// // //               <h3 className="text-white text-sm font-medium">Live Transcript</h3>
// // //               <div className="flex items-center gap-2">
// // //                 <button onClick={() => { resetTranscript(); setVoiceHistory([]); }}
// // //                   className="text-gray-400 hover:text-white text-xs">Clear</button>
// // //                 <button onClick={() => setShowTranscript(false)} className="text-gray-400 hover:text-white text-lg leading-none">×</button>
// // //               </div>
// // //             </div>
// // //             <div className="flex-1 overflow-y-auto p-3 space-y-2">
// // //               {voiceHistory.map((entry, i) => (
// // //                 <div key={i} className={`p-2.5 rounded-lg text-sm ${
// // //                   entry.speaker === 'user' ? 'bg-blue-900/50 ml-4' : 'bg-green-900/50 mr-4'
// // //                 }`}>
// // //                   <div className="flex justify-between items-center mb-1">
// // //                     <span className={`text-xs font-medium ${entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'}`}>
// // //                       {entry.speaker === 'user' ? 'You' : 'AI Interviewer'}
// // //                     </span>
// // //                     <span className="text-xs text-gray-500">{entry.timestamp.toLocaleTimeString()}</span>
// // //                   </div>
// // //                   <p className="text-white leading-relaxed">{entry.text}</p>
// // //                 </div>
// // //               ))}
// // //               {interimTranscript && (
// // //                 <div className="p-2.5 rounded-lg bg-blue-900/30 ml-4 border border-blue-500/40">
// // //                   <p className="text-blue-300 text-xs mb-1">You (speaking...)</p>
// // //                   <p className="text-white text-sm italic">{interimTranscript}</p>
// // //                 </div>
// // //               )}
// // //               {voiceHistory.length === 0 && !interimTranscript && (
// // //                 <p className="text-gray-500 text-sm text-center mt-8">
// // //                   Transcript will appear here during the interview
// // //                 </p>
// // //               )}
// // //             </div>
// // //           </div>
// // //         )}

// // //         {/* Chat panel */}
// // //         {showChat && (
// // //           <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// // //             <div className="p-4 border-b border-gray-700">
// // //               <h3 className="text-white text-sm font-medium">Chat</h3>
// // //             </div>
// // //             <div className="flex-1 overflow-y-auto p-3"><Transcript messages={messages} /></div>
// // //             <div className="p-3 border-t border-gray-700 flex gap-2">
// // //               <Input value={chatInput} onChange={setChatInput} placeholder="Type..."
// // //                 className="flex-1 text-sm"
// // //                 onKeyDown={(e) => { if (e.key === 'Enter' && chatInput.trim()) {
// // //                   setMessages(prev => [...prev, { id: Date.now(), text: chatInput, isUser: true, timestamp: new Date() }]);
// // //                   setChatInput('');
// // //                 }}} />
// // //               <Button onClick={() => {}} className="bg-blue-600 text-sm px-3">Send</Button>
// // //             </div>
// // //           </div>
// // //         )}
// // //       </div>

// // //       {/* ── Control bar ───────────────────────────────────────────────────── */}
// // //       <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex-shrink-0">
// // //         <div className="flex items-center justify-between max-w-5xl mx-auto">
// // //           <div className="flex items-center space-x-2">
// // //             {/* Mic toggle */}
// // //             <button onClick={toggleMic} title={isMicOn ? 'Mute mic' : 'Unmute mic'}
// // //               className={`p-3 rounded-full text-white transition-colors ${
// // //                 !isMicOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
// // //               }`}>
// // //               {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
// // //             </button>

// // //             {/* Video toggle */}
// // //             <button onClick={toggleVideo} title={isVideoOn ? 'Turn off camera' : 'Turn on camera'}
// // //               className={`p-3 rounded-full text-white transition-colors ${
// // //                 !isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
// // //               }`}>
// // //               {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
// // //             </button>

// // //             {/* Chat toggle */}
// // //             <button onClick={() => setShowChat(p => !p)} title="Chat"
// // //               className={`p-3 rounded-full text-white transition-colors ${
// // //                 showChat ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'
// // //               }`}>
// // //               <MessageSquare className="w-5 h-5" />
// // //             </button>

// // //             {/* Transcript toggle */}
// // //             <button onClick={() => setShowTranscript(p => !p)} title="Transcript"
// // //               className={`p-3 rounded-full text-white transition-colors ${
// // //                 showTranscript ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'
// // //               }`}>
// // //               <Volume2 className="w-5 h-5" />
// // //             </button>

// // //             {/* Fullscreen */}
// // //             <button onClick={toggleFullscreen} title="Fullscreen"
// // //               className="p-3 rounded-full text-white bg-gray-700 hover:bg-gray-600 transition-colors">
// // //               {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
// // //             </button>

// // //             {/* Agent mute */}
// // //             <button onClick={agent.toggleMute} title="Mute AI voice"
// // //               className={`p-3 rounded-full text-white transition-colors ${
// // //                 agent.isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
// // //               }`}>
// // //               {agent.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
// // //             </button>
// // //           </div>

// // //           <div className="flex items-center gap-3">
// // //             {/* Start button */}
// // //             {!agent.isConnected && agent.status !== 'connecting' && (
// // //               <button onClick={startInterviewSession}
// // //                 className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-green-900/40">
// // //                 <Mic className="w-4 h-4" /> Start Interview
// // //               </button>
// // //             )}
// // //             {agent.status === 'connecting' && (
// // //               <div className="flex items-center gap-2 text-gray-400 text-sm">
// // //                 <LoadingIcon /> Connecting...
// // //               </div>
// // //             )}

// // //             {/* End button */}
// // //             <button onClick={handleEndInterview}
// // //               className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-medium flex items-center gap-2 transition-colors">
// // //               <PhoneOff className="w-4 h-4" /> End Interview
// // //             </button>
// // //           </div>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // }
// // 'use client';
// // // components/interview/InterviewSession.tsx

// // import { useEffect, useRef, useState, useCallback } from 'react';
// // import { useUnmount } from 'ahooks';
// // import {
// //   Mic, MicOff, Video, VideoOff, PhoneOff,
// //   MessageSquare, Maximize2, Minimize2,
// //   Shield, AlertTriangle, Volume2, VolumeX,
// //   Radio, Camera,
// // } from 'lucide-react';

// // import { useElevenLabsAgent }   from '@/hooks/useElevenLabsAgent';
// // import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
// // import { Transcript }           from './Transcript';
// // import IntegrityMonitor         from './IntegrityMonitor';
// // import { Button }               from '@/components/ui/Button';
// // import { Input }                from '@/components/ui/Input';
// // import { LoadingIcon }          from './Icons';

// // import {
// //   loadInterviewData, formatDuration,
// //   generateSessionId, sendBeaconCompletion,
// // } from '@/lib/utils';
// // import {
// //   INTERVIEW_TIMING, DEFAULT_INTEGRITY_SETTINGS, API_ROUTES,
// // } from '@/lib/constants';
// // import type {
// //   InterviewData, Message, VoiceTranscriptEntry,
// //   IntegritySettings, IntegrityViolation,
// // } from '@/lib/types';

// // // ─────────────────────────────────────────────────────────────────────────────
// // export default function InterviewSession({
// //   onInterviewComplete,
// // }: {
// //   onInterviewComplete?: (elapsed: number, txCount: number) => void;
// // }) {
// //   const agent = useElevenLabsAgent();

// //   const [interviewData, setInterviewData]         = useState<InterviewData | null>(null);
// //   const [isProfessionalMode, setIsProfessionalMode] = useState(false);

// //   // ── Camera ───────────────────────────────────────────────────────────────
// //   const [userStream, setUserStream]   = useState<MediaStream | null>(null);
// //   const [cameraError, setCameraError] = useState('');
// //   const [cameraReady, setCameraReady] = useState(false);
// //   const [isVideoOn, setIsVideoOn]     = useState(true);
// //   const [isMicOn, setIsMicOn]         = useState(true);

// //   // ── UI ───────────────────────────────────────────────────────────────────
// //   const [messages, setMessages]             = useState<Message[]>([]);
// //   const [chatInput, setChatInput]           = useState('');
// //   const [showChat, setShowChat]             = useState(false);
// //   const [showTranscript, setShowTranscript] = useState(true);
// //   const [isFullscreen, setIsFullscreen]     = useState(false);
// //   const [elapsedTime, setElapsedTime]       = useState(0);
// //   const [currentTime, setCurrentTime]       = useState(new Date());

// //   // ── Session ──────────────────────────────────────────────────────────────
// //   const [currentSessionId, setCurrentSessionId]     = useState<string | null>(null);
// //   const [sessionInitialized, setSessionInitialized] = useState(false);
// //   const [trackingEnabled, setTrackingEnabled]       = useState(false);
// //   const [interviewCompleted, setInterviewCompleted] = useState(false);
// //   const [completionInProgress, setCompletionInProgress] = useState(false);
// //   const [interviewProgress, setInterviewProgress]   = useState(0);
// //   const [totalQuestions, setTotalQuestions]         = useState(0);
// //   const [answeredQuestions, setAnsweredQuestions]   = useState(0);

// //   // ── Integrity ────────────────────────────────────────────────────────────
// //   const [integritySettings] = useState<IntegritySettings>(DEFAULT_INTEGRITY_SETTINGS);
// //   const [integrityViolations, setIntegrityViolations] = useState<IntegrityViolation[]>([]);
// //   const [isIntegrityActive, setIsIntegrityActive]   = useState(false);

// //   // ── Voice transcript ─────────────────────────────────────────────────────
// //   const [voiceHistory, setVoiceHistory] = useState<VoiceTranscriptEntry[]>([]);

// //   // ── Refs ─────────────────────────────────────────────────────────────────
// //   const userVideoRef    = useRef<HTMLVideoElement>(null);
// //   const containerRef    = useRef<HTMLDivElement>(null);
// //   const lastTrackedQRef = useRef('');
// //   const lastTrackedARef = useRef('');
// //   const questionTracked = useRef(false);
// //   const answerTracked   = useRef(false);
// //   const maxTimerRef     = useRef<NodeJS.Timeout | null>(null);
// //   const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

// //   const {
// //     interimTranscript, isListening: isSpeechListening,
// //     isSupported: isSpeechSupported,
// //     startListening, stopListening, resetTranscript,
// //   } = useSpeechRecognition();

// //   // ─── Helpers ──────────────────────────────────────────────────────────────
// //   const addSystemMessage = useCallback((text: string, level: Message['level'] = 'info') => {
// //     setMessages(prev => [...prev, {
// //       id: Date.now(), text, type: 'system', level, timestamp: new Date(), isUser: false,
// //     }]);
// //   }, []);

// //   const clearAllTimers = useCallback(() => {
// //     if (maxTimerRef.current)     { clearTimeout(maxTimerRef.current);    maxTimerRef.current = null; }
// //     if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
// //   }, []);

// //   // ─── Load interview data ──────────────────────────────────────────────────
// //   useEffect(() => {
// //     const data = loadInterviewData();
// //     if (data) { setInterviewData(data); setIsProfessionalMode(true); }
// //   }, []);

// //   // ─── AUTO-START WEBCAM on mount ───────────────────────────────────────────
// //   useEffect(() => {
// //     startWebcam();
// //   // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, []);

// //   // ─── Start webcam ─────────────────────────────────────────────────────────
// //   const startWebcam = useCallback(async () => {
// //     setCameraError('');
// //     try {
// //       const stream = await navigator.mediaDevices.getUserMedia({
// //         video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
// //         audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
// //       });
// //       setUserStream(stream);
// //       setCameraReady(true);
// //       if (userVideoRef.current) {
// //         userVideoRef.current.srcObject = stream;
// //         userVideoRef.current.onloadedmetadata = () => userVideoRef.current?.play().catch(() => {});
// //       }
// //       console.log('[Camera] ✅ Started');
// //     } catch (err: any) {
// //       if (err.name === 'NotAllowedError')
// //         setCameraError('Camera access denied. Allow camera in browser settings and refresh.');
// //       else if (err.name === 'NotFoundError')
// //         setCameraError('No camera found. Connect a camera and refresh.');
// //       else
// //         setCameraError(`Camera error: ${err.message}`);
// //     }
// //   }, []);

// //   useEffect(() => {
// //     if (userStream && userVideoRef.current) {
// //       userVideoRef.current.srcObject = userStream;
// //       userVideoRef.current.play().catch(() => {});
// //     }
// //   }, [userStream]);

// //   const stopWebcam = useCallback(() => {
// //     userStream?.getTracks().forEach(t => t.stop());
// //     setUserStream(null);
// //     setCameraReady(false);
// //     if (userVideoRef.current) userVideoRef.current.srcObject = null;
// //   }, [userStream]);

// //   const toggleVideo = useCallback(() => {
// //     if (!userStream) return;
// //     userStream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
// //     setIsVideoOn(p => !p);
// //   }, [userStream]);

// //   const toggleMic = useCallback(() => {
// //     if (!userStream) return;
// //     userStream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
// //     setIsMicOn(p => !p);
// //   }, [userStream]);

// //   // ─── DB session init ───────────────────────────────────────────────────────
// //   const initSession = useCallback(async (sid: string) => {
// //     try {
// //       const res = await fetch(API_ROUTES.SESSION_START, {
// //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({
// //           session_id: sid, interview_token: interviewData?.token,
// //           candidate_name: interviewData?.candidateName, position: interviewData?.position,
// //         }),
// //       });
// //       const data = await res.json() as { success: boolean; session_id?: string };
// //       if (data.success) {
// //         setCurrentSessionId(data.session_id || sid);
// //         sessionStorage.setItem('interview_session_id', data.session_id || sid);
// //         setSessionInitialized(true);
// //         setTrackingEnabled(true);
// //       }
// //     } catch { setSessionInitialized(true); }
// //   }, [interviewData]);

// //   useEffect(() => {
// //     if (!isProfessionalMode || !interviewData || currentSessionId || sessionInitialized) return;
// //     const sid = generateSessionId(interviewData.candidateId);
// //     setCurrentSessionId(sid);
// //     sessionStorage.setItem('interview_session_id', sid);
// //     initSession(sid);
// //   }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized, initSession]);

// //   // ─── Q&A tracking ──────────────────────────────────────────────────────────
// //   const trackQA = useCallback(async (
// //     type: 'question' | 'answer' | 'system', content: string,
// //     metadata?: Record<string, unknown>
// //   ) => {
// //     const sid = currentSessionId || sessionStorage.getItem('interview_session_id');
// //     if (!sid || !trackingEnabled) return;
// //     if (type === 'question') {
// //       if (lastTrackedQRef.current === content || questionTracked.current) return;
// //       lastTrackedQRef.current = content; questionTracked.current = true; answerTracked.current = false;
// //     }
// //     if (type === 'answer') {
// //       if (lastTrackedARef.current === content || answerTracked.current) return;
// //       lastTrackedARef.current = content; answerTracked.current = true; questionTracked.current = false;
// //     }
// //     try {
// //       const res = await fetch(API_ROUTES.QA_TRACK, {
// //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({
// //           session_id: sid, interview_token: interviewData?.token,
// //           type, content, timestamp: new Date().toISOString(), metadata,
// //         }),
// //       });
// //       if (res.ok) {
// //         const d = await res.json() as {
// //           stats?: { total_questions: number; answered_questions: number; progress_percentage: number }
// //         };
// //         if (d.stats) {
// //           setTotalQuestions(d.stats.total_questions);
// //           setAnsweredQuestions(d.stats.answered_questions);
// //           setInterviewProgress(d.stats.progress_percentage ?? 0);
// //         }
// //       }
// //     } catch {}
// //   }, [currentSessionId, trackingEnabled, interviewData]);

// //   // ─── Interview completion ──────────────────────────────────────────────────
// //   const handleInterviewComplete = useCallback(async () => {
// //     if (interviewCompleted || completionInProgress) return;
// //     setCompletionInProgress(true);
// //     setInterviewCompleted(true);
// //     addSystemMessage('✅ Interview completed!', 'success');
// //     const token = interviewData?.token;

// //     try {
// //       await agent.endSession();
// //       stopWebcam(); // ← stop camera immediately

// //       if (token) {
// //         await fetch(API_ROUTES.COMPLETE(token), {
// //           method: 'POST', headers: { 'Content-Type': 'application/json' },
// //           body: JSON.stringify({
// //             session_id: currentSessionId,
// //             completed_at: new Date().toISOString(),
// //             progress: 100, duration: elapsedTime,
// //           }),
// //         });
// //       }

// //       clearAllTimers();

// //       // ← Transition to completion screen after 2 seconds
// //       setTimeout(() => {
// //         onInterviewComplete?.(elapsedTime, voiceHistory.length);
// //       }, 2000);

// //     } catch (err) {
// //       console.error('[Complete]', err);
// //       setTimeout(() => {
// //         onInterviewComplete?.(elapsedTime, voiceHistory.length);
// //       }, 2000);
// //     } finally {
// //       setCompletionInProgress(false);
// //     }
// //   }, [
// //     interviewCompleted, completionInProgress, interviewData, agent,
// //     currentSessionId, elapsedTime, voiceHistory.length,
// //     clearAllTimers, addSystemMessage, stopWebcam, onInterviewComplete,
// //   ]);

// //   // ─── Start ElevenLabs session ──────────────────────────────────────────────
// //   const startInterviewSession = useCallback(async () => {
// //     try {
// //       addSystemMessage('Connecting to AI Interviewer...', 'info');

// //       if (!currentSessionId || !sessionInitialized) {
// //         const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
// //         setCurrentSessionId(newId);
// //         sessionStorage.setItem('interview_session_id', newId);
// //         await initSession(newId);
// //       }

// //       const configRes = await fetch('/api/elevenlabs/agent-config', {
// //         method: 'POST', headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({
// //           candidateName:  interviewData?.candidateName,
// //           position:       interviewData?.position,
// //           company:        interviewData?.company,
// //           jobDescription: interviewData?.jobDescription,
// //           resumeText:     interviewData?.resumeText,
// //         }),
// //       });

// //       const configData = await configRes.json() as {
// //         signedUrl?:    string | null;
// //         agentId?:      string;
// //         prompt?:       string;
// //         firstMessage?: string;
// //         error?:        string;
// //         isPublicMode?: boolean;
// //       };

// //       if (configData.error) throw new Error(configData.error);

// //       await agent.startSession({
// //         signedUrl:      configData.signedUrl     || undefined,
// //         agentId:        configData.agentId       || undefined,
// //         overridePrompt: configData.prompt        || undefined,
// //         firstMessage:   configData.firstMessage  || undefined,
// //         candidateName:  interviewData?.candidateName,
// //         position:       interviewData?.position,

// //         onMessage: (role, text) => {
// //           const isAgent = role === 'agent';
// //           setMessages(prev => [...prev, { id: Date.now(), text, isUser: !isAgent, timestamp: new Date() }]);
// //           setVoiceHistory(prev => [...prev, {
// //             timestamp: new Date(), text, speaker: isAgent ? 'avatar' : 'user',
// //           }]);
// //           if (isProfessionalMode) {
// //             if (isAgent) trackQA('question', text, { source: 'elevenlabs_agent' });
// //             else          trackQA('answer',   text, { source: 'elevenlabs_voice' });
// //           }
// //         },

// //         onStatusChange: (status) => {
// //           if (status === 'connected') {
// //             addSystemMessage('🎙️ AI Interviewer connected — speak now!', 'success');
// //             setTrackingEnabled(true);
// //             setIsIntegrityActive(integritySettings.enabled && isProfessionalMode);
// //             maxTimerRef.current = setTimeout(() => {
// //               if (!interviewCompleted) handleInterviewComplete();
// //             }, INTERVIEW_TIMING.MAX_DURATION_MS) as any;
// //             silenceTimerRef.current = setTimeout(() => {
// //               if (!interviewCompleted) handleInterviewComplete();
// //             }, INTERVIEW_TIMING.INACTIVITY_TIMEOUT_MS) as any;
// //           }
// //           if (status === 'error') addSystemMessage('Connection error', 'error');
// //         },

// //         onModeChange: (mode) => {
// //           if (mode === 'listening' && isSpeechSupported) startListening();
// //           else stopListening();
// //         },
// //       });

// //     } catch (err: any) {
// //       console.error('[InterviewSession]', err);
// //       addSystemMessage(`Failed to start: ${err.message}`, 'error');
// //     }
// //   }, [
// //     agent, interviewData, currentSessionId, sessionInitialized, isProfessionalMode,
// //     interviewCompleted, integritySettings, isSpeechSupported,
// //     initSession, trackQA, addSystemMessage, handleInterviewComplete,
// //     startListening, stopListening,
// //   ]);

// //   // ─── Elapsed timer ─────────────────────────────────────────────────────────
// //   useEffect(() => {
// //     const t = setInterval(() => { setElapsedTime(s => s + 1); setCurrentTime(new Date()); }, 1000);
// //     return () => clearInterval(t);
// //   }, []);

// //   // ─── Page unload ────────────────────────────────────────────────────────────
// //   useEffect(() => {
// //     if (!interviewData?.token) return;
// //     const fn = () => {
// //       if (!interviewCompleted && agent.isConnected && currentSessionId)
// //         sendBeaconCompletion(interviewData.token, {
// //           session_id: currentSessionId, progress: 100, duration: elapsedTime,
// //         });
// //     };
// //     window.addEventListener('beforeunload', fn);
// //     return () => window.removeEventListener('beforeunload', fn);
// //   }, [interviewData, interviewCompleted, agent.isConnected, currentSessionId, elapsedTime]);

// //   useUnmount(() => { agent.endSession(); stopWebcam(); clearAllTimers(); });

// //   // ─── Controls ──────────────────────────────────────────────────────────────
// //   const handleEndInterview = async () => {
// //     if (!confirm('End the interview?')) return;
// //     await handleInterviewComplete();
// //   };

// //   const toggleFullscreen = () => {
// //     if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
// //     else document.exitFullscreen();
// //     setIsFullscreen(p => !p);
// //   };

// //   const VolumeBars = () => (
// //     <div className="flex items-end gap-0.5 h-5">
// //       {[...Array(5)].map((_, i) => (
// //         <div key={i} className={`w-1.5 rounded-sm transition-all duration-100 ${
// //           agent.currentVolume * 5 > i ? 'bg-green-400' : 'bg-gray-600'
// //         }`} style={{ height: `${(i + 1) * 20}%` }} />
// //       ))}
// //     </div>
// //   );

// //   // ─────────────────────────────────────────────────────────────────────────
// //   // RENDER
// //   // ─────────────────────────────────────────────────────────────────────────
// //   return (
// //     <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">

// //       {/* Completion banner */}
// //       {interviewCompleted && (
// //         <div className="bg-green-600 text-white px-4 py-2 text-sm text-center font-medium animate-pulse">
// //           ✅ Interview completed! Saving your responses...
// //         </div>
// //       )}

// //       {/* Camera error banner */}
// //       {cameraError && (
// //         <div className="bg-red-600 text-white px-4 py-2 text-sm flex items-center justify-between">
// //           <span>⚠️ {cameraError}</span>
// //           <button onClick={startWebcam} className="bg-red-800 hover:bg-red-900 px-3 py-1 rounded text-xs">Retry</button>
// //         </div>
// //       )}

// //       {/* Top bar */}
// //       <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
// //         <div className="flex items-center space-x-3 flex-wrap gap-y-1">
// //           <div className="flex items-center space-x-2">
// //             <div className={`w-3 h-3 rounded-full animate-pulse ${agent.isConnected ? 'bg-green-500' : 'bg-yellow-500'}`} />
// //             <span className="text-white text-sm font-medium">AI Interview Session</span>
// //           </div>
// //           <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
// //             cameraReady ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'
// //           }`}>
// //             <Camera className="w-3 h-3" />
// //             {cameraReady ? 'Camera Ready' : 'Camera Loading...'}
// //           </div>
// //           {agent.isConnected && (
// //             <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
// //               agent.agentMode === 'speaking' ? 'bg-green-900/50 text-green-400'
// //               : agent.agentMode === 'listening' ? 'bg-blue-900/50 text-blue-400'
// //               : 'bg-gray-700 text-gray-400'
// //             }`}>
// //               <Radio className="w-3 h-3" />
// //               {agent.agentMode === 'speaking' ? 'AI Speaking' : agent.agentMode === 'listening' ? 'Listening' : 'Ready'}
// //             </div>
// //           )}
// //           {agent.isConnected && <VolumeBars />}
// //           {isIntegrityActive && (
// //             <div className="flex items-center gap-1 text-green-400 text-xs">
// //               <Shield className="w-3 h-3" /><span>Integrity</span>
// //             </div>
// //           )}
// //           {integrityViolations.length > 0 && (
// //             <div className="flex items-center gap-1 text-red-400 text-xs">
// //               <AlertTriangle className="w-3 h-3" /><span>{integrityViolations.length} violations</span>
// //             </div>
// //           )}
// //           {trackingEnabled && !interviewCompleted && totalQuestions > 0 && (
// //             <div className="flex items-center gap-1.5">
// //               <div className="w-20 bg-gray-700 rounded-full h-1.5">
// //                 <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${interviewProgress}%` }} />
// //               </div>
// //               <span className="text-gray-400 text-xs">{answeredQuestions}/{totalQuestions}</span>
// //             </div>
// //           )}
// //         </div>
// //         <div className="flex items-center gap-3">
// //           <span className="text-white text-sm font-mono">{formatDuration(elapsedTime)}</span>
// //           <span className="text-gray-400 text-xs">{currentTime.toLocaleTimeString()}</span>
// //         </div>
// //       </div>

// //       {/* Main */}
// //       <div className="flex-1 flex min-h-0 min-w-0">

// //         {/* Left — AI Voice Visualizer */}
// //         <div className="basis-1/2 min-w-0 bg-black relative flex items-center justify-center">
// //           <div className="text-center px-8">
// //             <div className={`w-44 h-44 rounded-full border-4 flex items-center justify-center mx-auto mb-6 transition-all duration-300 ${
// //               !agent.isConnected ? 'border-gray-700 bg-gray-900'
// //               : agent.agentMode === 'speaking' ? 'border-green-500 bg-green-950 shadow-2xl shadow-green-900/60 scale-105'
// //               : agent.agentMode === 'listening' ? 'border-blue-500 bg-blue-950 shadow-xl shadow-blue-900/40'
// //               : 'border-gray-600 bg-gray-900'
// //             }`}>
// //               <Volume2 className={`w-16 h-16 transition-colors ${
// //                 agent.agentMode === 'speaking' ? 'text-green-400'
// //                 : agent.agentMode === 'listening' ? 'text-blue-400'
// //                 : 'text-gray-600'
// //               }`} />
// //             </div>

// //             {!agent.isConnected ? (
// //               agent.status === 'connecting'
// //                 ? <><LoadingIcon /><p className="text-gray-400 mt-3 text-sm">Connecting...</p></>
// //                 : <>
// //                     <p className="text-white font-medium text-lg mb-1">AI Interviewer</p>
// //                     <p className="text-gray-500 text-sm">{interviewData?.company || 'Ready to start'}</p>
// //                   </>
// //             ) : (
// //               <>
// //                 <p className="text-white font-semibold text-lg">AI Interviewer</p>
// //                 <p className="text-gray-400 text-sm mt-1">{interviewData?.company}</p>
// //                 <p className={`text-sm mt-3 font-medium ${
// //                   agent.agentMode === 'speaking' ? 'text-green-400'
// //                   : agent.agentMode === 'listening' ? 'text-blue-400'
// //                   : 'text-gray-500'
// //                 }`}>
// //                   {agent.agentMode === 'speaking' ? '🔊 Speaking...'
// //                     : agent.agentMode === 'listening' ? '👂 Listening...'
// //                     : '⏸ Waiting'}
// //                 </p>
// //               </>
// //             )}

// //             {agent.isConnected && messages.length > 0 && (
// //               <div className="mt-6 max-w-sm mx-auto">
// //                 <div className="bg-black/70 border border-gray-700 rounded-xl px-4 py-3 text-center">
// //                   <p className="text-white text-sm leading-relaxed line-clamp-3">
// //                     {messages.filter(m => !m.isUser && m.type !== 'system').slice(-1)[0]?.text || ''}
// //                   </p>
// //                 </div>
// //               </div>
// //             )}
// //           </div>
// //         </div>

// //         {/* Right — Candidate Webcam */}
// //         <div className="basis-1/2 min-w-0 bg-gray-800 relative">
// //           <video
// //             ref={userVideoRef}
// //             autoPlay playsInline muted
// //             className={`w-full h-full object-cover transition-opacity duration-300 ${
// //               cameraReady && isVideoOn ? 'opacity-100' : 'opacity-0'
// //             }`}
// //           />
// //           {(!cameraReady || !isVideoOn) && (
// //             <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
// //               <div className="text-center">
// //                 {cameraError ? (
// //                   <>
// //                     <VideoOff className="w-16 h-16 mx-auto mb-3 text-red-400 opacity-70" />
// //                     <p className="text-red-300 text-sm max-w-xs px-4">{cameraError}</p>
// //                     <button onClick={startWebcam} className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">Allow Camera</button>
// //                   </>
// //                 ) : !cameraReady ? (
// //                   <>
// //                     <Camera className="w-16 h-16 mx-auto mb-3 text-gray-500 animate-pulse" />
// //                     <p className="text-gray-400 text-sm">Starting camera...</p>
// //                   </>
// //                 ) : (
// //                   <>
// //                     <VideoOff className="w-16 h-16 mx-auto mb-3 text-gray-500" />
// //                     <p className="text-gray-400 text-sm">Camera paused</p>
// //                   </>
// //                 )}
// //               </div>
// //             </div>
// //           )}
// //           {isIntegrityActive && cameraReady && (
// //             <IntegrityMonitor
// //               videoRef={userVideoRef}
// //               token={interviewData?.token ?? ''}
// //               enabled={true}
// //               settings={integritySettings}
// //               onViolation={(v) => setIntegrityViolations(prev => [...prev, ...v])}
// //               onTerminate={async (reason) => {
// //                 await agent.endSession(); stopWebcam();
// //                 window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`;
// //               }}
// //             />
// //           )}
// //           <div className="absolute bottom-4 left-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2">
// //             <p className="text-white text-sm font-medium">{interviewData?.candidateName || 'You'}</p>
// //             <p className="text-gray-400 text-xs">{interviewData?.position || 'Candidate'}</p>
// //           </div>
// //           <div className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${
// //             isMicOn ? 'bg-green-600/80' : 'bg-red-600/80'
// //           }`}>
// //             {isMicOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
// //           </div>
// //         </div>

// //         {/* Transcript panel */}
// //         {showTranscript && (
// //           <div className="w-80 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// //             <div className="p-4 border-b border-gray-700 flex items-center justify-between">
// //               <h3 className="text-white text-sm font-medium">Live Transcript</h3>
// //               <div className="flex items-center gap-2">
// //                 <button onClick={() => { resetTranscript(); setVoiceHistory([]); }} className="text-gray-400 hover:text-white text-xs">Clear</button>
// //                 <button onClick={() => setShowTranscript(false)} className="text-gray-400 hover:text-white text-lg leading-none">×</button>
// //               </div>
// //             </div>
// //             <div className="flex-1 overflow-y-auto p-3 space-y-2">
// //               {voiceHistory.map((entry, i) => (
// //                 <div key={i} className={`p-2.5 rounded-lg text-sm ${
// //                   entry.speaker === 'user' ? 'bg-blue-900/50 ml-4' : 'bg-green-900/50 mr-4'
// //                 }`}>
// //                   <div className="flex justify-between items-center mb-1">
// //                     <span className={`text-xs font-medium ${entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'}`}>
// //                       {entry.speaker === 'user' ? 'You' : 'AI Interviewer'}
// //                     </span>
// //                     <span className="text-xs text-gray-500">{entry.timestamp.toLocaleTimeString()}</span>
// //                   </div>
// //                   <p className="text-white leading-relaxed">{entry.text}</p>
// //                 </div>
// //               ))}
// //               {interimTranscript && (
// //                 <div className="p-2.5 rounded-lg bg-blue-900/30 ml-4 border border-blue-500/40">
// //                   <p className="text-blue-300 text-xs mb-1">You (speaking...)</p>
// //                   <p className="text-white text-sm italic">{interimTranscript}</p>
// //                 </div>
// //               )}
// //               {voiceHistory.length === 0 && !interimTranscript && (
// //                 <p className="text-gray-500 text-sm text-center mt-8">Transcript will appear here</p>
// //               )}
// //             </div>
// //           </div>
// //         )}

// //         {/* Chat panel */}
// //         {showChat && (
// //           <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
// //             <div className="p-4 border-b border-gray-700"><h3 className="text-white text-sm font-medium">Chat</h3></div>
// //             <div className="flex-1 overflow-y-auto p-3"><Transcript messages={messages} /></div>
// //             <div className="p-3 border-t border-gray-700 flex gap-2">
// //               <Input value={chatInput} onChange={setChatInput} placeholder="Type..." className="flex-1 text-sm"
// //                 onKeyDown={(e) => { if (e.key === 'Enter' && chatInput.trim()) {
// //                   setMessages(prev => [...prev, { id: Date.now(), text: chatInput, isUser: true, timestamp: new Date() }]);
// //                   setChatInput('');
// //                 }}} />
// //               <Button onClick={() => {}} className="bg-blue-600 text-sm px-3">Send</Button>
// //             </div>
// //           </div>
// //         )}
// //       </div>

// //       {/* Control bar */}
// //       <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex-shrink-0">
// //         <div className="flex items-center justify-between max-w-5xl mx-auto">
// //           <div className="flex items-center space-x-2">
// //             <button onClick={toggleMic} className={`p-3 rounded-full text-white transition-colors ${!isMicOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
// //               {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
// //             </button>
// //             <button onClick={toggleVideo} className={`p-3 rounded-full text-white transition-colors ${!isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
// //               {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
// //             </button>
// //             <button onClick={() => setShowChat(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showChat ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
// //               <MessageSquare className="w-5 h-5" />
// //             </button>
// //             <button onClick={() => setShowTranscript(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showTranscript ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
// //               <Volume2 className="w-5 h-5" />
// //             </button>
// //             <button onClick={toggleFullscreen} className="p-3 rounded-full text-white bg-gray-700 hover:bg-gray-600 transition-colors">
// //               {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
// //             </button>
// //             <button onClick={agent.toggleMute} className={`p-3 rounded-full text-white transition-colors ${agent.isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
// //               {agent.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
// //             </button>
// //           </div>

// //           <div className="flex items-center gap-3">
// //             {!agent.isConnected && agent.status !== 'connecting' && (
// //               <button onClick={startInterviewSession}
// //                 className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-green-900/40">
// //                 <Mic className="w-4 h-4" /> Start Interview
// //               </button>
// //             )}
// //             {agent.status === 'connecting' && (
// //               <div className="flex items-center gap-2 text-gray-400 text-sm"><LoadingIcon /> Connecting...</div>
// //             )}
// //             <button onClick={handleEndInterview}
// //               className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-medium flex items-center gap-2 transition-colors">
// //               <PhoneOff className="w-4 h-4" /> End Interview
// //             </button>
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }
// 'use client';
// // components/interview/InterviewSession.tsx
// // Replace speaker icon with avatar photo in the AI Interviewer pane

// import { useEffect, useRef, useState, useCallback } from 'react';
// import { useUnmount } from 'ahooks';
// import {
//   Mic, MicOff, Video, VideoOff, PhoneOff,
//   MessageSquare, Maximize2, Minimize2,
//   Shield, AlertTriangle, Volume2, VolumeX,
//   Radio, Camera,
// } from 'lucide-react';

// import { useElevenLabsAgent }   from '@/hooks/useElevenLabsAgent';
// import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
// import { Transcript }           from './Transcript';
// import IntegrityMonitor         from './IntegrityMonitor';
// import { Button }               from '@/components/ui/Button';
// import { Input }                from '@/components/ui/Input';
// import { LoadingIcon }          from './Icons';

// import {
//   loadInterviewData, formatDuration,
//   generateSessionId, sendBeaconCompletion,
// } from '@/lib/utils';
// import {
//   INTERVIEW_TIMING, DEFAULT_INTEGRITY_SETTINGS, API_ROUTES,
// } from '@/lib/constants';
// import type {
//   InterviewData, Message, VoiceTranscriptEntry,
//   IntegritySettings, IntegrityViolation,
// } from '@/lib/types';

// // ─── Avatar image — set NEXT_PUBLIC_INTERVIEWER_AVATAR in .env.local ──────────
// // Or drop any image into /public/avatar.png
// const AVATAR_IMAGE =
//   process.env.NEXT_PUBLIC_INTERVIEWER_AVATAR ||
//   '/avatar.png';

// // ─── Animated avatar circle with photo ───────────────────────────────────────
// function AvatarCircle({
//   mode,
//   isConnected,
// }: {
//   mode: 'speaking' | 'listening' | 'idle';
//   isConnected: boolean;
// }) {
//   return (
//     <div className="relative flex items-center justify-center">
//       {/* Outer pulse ring — only when speaking */}
//       {isConnected && mode === 'speaking' && (
//         <>
//           <div className="absolute w-52 h-52 rounded-full bg-green-500/20 animate-ping" />
//           <div className="absolute w-48 h-48 rounded-full bg-green-500/10 animate-pulse" />
//         </>
//       )}

//       {/* Listening ring */}
//       {isConnected && mode === 'listening' && (
//         <div className="absolute w-48 h-48 rounded-full bg-blue-500/15 animate-pulse" />
//       )}

//       {/* Main avatar circle */}
//       <div className={`relative w-44 h-44 rounded-full border-4 overflow-hidden transition-all duration-300 shadow-2xl ${
//         !isConnected
//           ? 'border-gray-600'
//           : mode === 'speaking'
//           ? 'border-green-500 shadow-green-900/60'
//           : mode === 'listening'
//           ? 'border-blue-500 shadow-blue-900/40'
//           : 'border-gray-500'
//       }`}>
//         {/* Avatar photo */}
//         {/* <img  // eslint-disable-line @next/next/no-img-element
//           src={AVATAR_IMAGE}
//           alt="AI Interviewer"
//           className="w-full h-full object-cover"
//           onError={(e) => {
//             (e.target as HTMLImageElement).src =
//               'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&backgroundColor=b6e3f4&clothingColor=3c4f5c&facialHairType=Blank&hairColor=2c1b18&skinColor=ae5d29&topType=LongHairStraight&clotheType=Blazer%2BShirt';
//           }}
//         /> */}
//         <img  // eslint-disable-line @next/next/no-img-element
//           src={AVATAR_IMAGE}
//           alt="AI Interviewer"
//           className="w-full h-full object-cover"
//           onError={(e) => {
//             console.error('[Avatar] Image failed to load:', AVATAR_IMAGE);
//             (e.target as HTMLImageElement).style.display = 'none';
//           }}
//         />

//         {/* Speaking overlay — subtle green shimmer on image */}
//         {isConnected && mode === 'speaking' && (
//           <div className="absolute inset-0 bg-green-500/10 animate-pulse" />
//         )}
//       </div>

//       {/* Status badge — bottom of circle */}
//       {isConnected && (
//         <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${
//           mode === 'speaking'
//             ? 'bg-green-600 text-white'
//             : mode === 'listening'
//             ? 'bg-blue-600 text-white'
//             : 'bg-gray-700 text-gray-300'
//         }`}>
//           {mode === 'speaking' && (
//             <>
//               <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
//               <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
//               <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
//             </>
//           )}
//           {mode === 'speaking' ? 'Speaking'
//             : mode === 'listening' ? '🎤 Listening'
//             : 'Ready'}
//         </div>
//       )}
//     </div>
//   );
// }

// // ─────────────────────────────────────────────────────────────────────────────
// export default function InterviewSession({
//   onInterviewComplete,
// }: {
//   onInterviewComplete?: (elapsed: number, txCount: number) => void;
// }) {
//   const agent = useElevenLabsAgent();

//   const [interviewData, setInterviewData]         = useState<InterviewData | null>(null);
//   const [isProfessionalMode, setIsProfessionalMode] = useState(false);

//   const [userStream, setUserStream]   = useState<MediaStream | null>(null);
//   const [cameraError, setCameraError] = useState('');
//   const [cameraReady, setCameraReady] = useState(false);
//   const [isVideoOn, setIsVideoOn]     = useState(true);
//   const [isMicOn, setIsMicOn]         = useState(true);

//   const [messages, setMessages]             = useState<Message[]>([]);
//   const [chatInput, setChatInput]           = useState('');
//   const [showChat, setShowChat]             = useState(false);
//   const [showTranscript, setShowTranscript] = useState(true);
//   const [isFullscreen, setIsFullscreen]     = useState(false);
//   const [elapsedTime, setElapsedTime]       = useState(0);
//   const [currentTime, setCurrentTime]       = useState(new Date());

//   const [currentSessionId, setCurrentSessionId]     = useState<string | null>(null);
//   const [sessionInitialized, setSessionInitialized] = useState(false);
//   const [trackingEnabled, setTrackingEnabled]       = useState(false);
//   const [interviewCompleted, setInterviewCompleted] = useState(false);
//   const [completionInProgress, setCompletionInProgress] = useState(false);
//   const [interviewProgress, setInterviewProgress]   = useState(0);
//   const [totalQuestions, setTotalQuestions]         = useState(0);
//   const [answeredQuestions, setAnsweredQuestions]   = useState(0);

//   // const [integritySettings] = useState<IntegritySettings>(DEFAULT_INTEGRITY_SETTINGS);
//   const [integritySettings] = useState<IntegritySettings>({
//   ...DEFAULT_INTEGRITY_SETTINGS,
//   prohibitedObjects: [...DEFAULT_INTEGRITY_SETTINGS.prohibitedObjects],
// });
//   const [integrityViolations, setIntegrityViolations] = useState<IntegrityViolation[]>([]);
//   const [isIntegrityActive, setIsIntegrityActive]   = useState(false);

//   const [voiceHistory, setVoiceHistory] = useState<VoiceTranscriptEntry[]>([]);

//   const userVideoRef    = useRef<HTMLVideoElement>(null);
//   const containerRef    = useRef<HTMLDivElement>(null);
//   const lastTrackedQRef = useRef('');
//   const lastTrackedARef = useRef('');
//   const questionTracked = useRef(false);
//   const answerTracked   = useRef(false);
//   const maxTimerRef     = useRef<NodeJS.Timeout | null>(null);
//   const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

//   const {
//     interimTranscript, isListening: isSpeechListening,
//     isSupported: isSpeechSupported,
//     startListening, stopListening, resetTranscript,
//   } = useSpeechRecognition();

//   const addSystemMessage = useCallback((text: string, level: Message['level'] = 'info') => {
//     setMessages(prev => [...prev, {
//       id: Date.now(), text, type: 'system', level, timestamp: new Date(), isUser: false,
//     }]);
//   }, []);

//   const clearAllTimers = useCallback(() => {
//     if (maxTimerRef.current)     { clearTimeout(maxTimerRef.current);    maxTimerRef.current = null; }
//     if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
//   }, []);

//   useEffect(() => {
//     const data = loadInterviewData();
//     if (data) { setInterviewData(data); setIsProfessionalMode(true); }
//   }, []);

//   useEffect(() => { startWebcam(); }, []); // eslint-disable-line

//   const startWebcam = useCallback(async () => {
//     setCameraError('');
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({
//         video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
//         audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
//       });
//       setUserStream(stream);
//       setCameraReady(true);
//       if (userVideoRef.current) {
//         userVideoRef.current.srcObject = stream;
//         userVideoRef.current.onloadedmetadata = () => userVideoRef.current?.play().catch(() => {});
//       }
//     } catch (err: any) {
//       if (err.name === 'NotAllowedError')
//         setCameraError('Camera access denied. Allow camera in browser settings and refresh.');
//       else if (err.name === 'NotFoundError')
//         setCameraError('No camera found. Connect a camera and refresh.');
//       else
//         setCameraError(`Camera error: ${err.message}`);
//     }
//   }, []);

//   useEffect(() => {
//     if (userStream && userVideoRef.current) {
//       userVideoRef.current.srcObject = userStream;
//       userVideoRef.current.play().catch(() => {});
//     }
//   }, [userStream]);

//   const stopWebcam = useCallback(() => {
//     userStream?.getTracks().forEach(t => t.stop());
//     setUserStream(null);
//     setCameraReady(false);
//     if (userVideoRef.current) userVideoRef.current.srcObject = null;
//   }, [userStream]);

//   const toggleVideo = useCallback(() => {
//     if (!userStream) return;
//     userStream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
//     setIsVideoOn(p => !p);
//   }, [userStream]);

//   const toggleMic = useCallback(() => {
//     if (!userStream) return;
//     userStream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
//     setIsMicOn(p => !p);
//   }, [userStream]);

//   const initSession = useCallback(async (sid: string) => {
//     try {
//       const res = await fetch(API_ROUTES.SESSION_START, {
//         method: 'POST', headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           session_id: sid, interview_token: interviewData?.token,
//           candidate_name: interviewData?.candidateName, position: interviewData?.position,
//         }),
//       });
//       const data = await res.json() as { success: boolean; session_id?: string };
//       if (data.success) {
//         setCurrentSessionId(data.session_id || sid);
//         sessionStorage.setItem('interview_session_id', data.session_id || sid);
//         setSessionInitialized(true);
//         setTrackingEnabled(true);
//       }
//     } catch { setSessionInitialized(true); }
//   }, [interviewData]);

//   useEffect(() => {
//     if (!isProfessionalMode || !interviewData || currentSessionId || sessionInitialized) return;
//     const sid = generateSessionId(interviewData.candidateId);
//     setCurrentSessionId(sid);
//     sessionStorage.setItem('interview_session_id', sid);
//     initSession(sid);
//   }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized, initSession]);

//   const trackQA = useCallback(async (
//     type: 'question' | 'answer' | 'system', content: string, metadata?: Record<string, unknown>
//   ) => {
//     const sid = currentSessionId || sessionStorage.getItem('interview_session_id');
//     if (!sid || !trackingEnabled) return;
//     if (type === 'question') {
//       if (lastTrackedQRef.current === content || questionTracked.current) return;
//       lastTrackedQRef.current = content; questionTracked.current = true; answerTracked.current = false;
//     }
//     if (type === 'answer') {
//       if (lastTrackedARef.current === content || answerTracked.current) return;
//       lastTrackedARef.current = content; answerTracked.current = true; questionTracked.current = false;
//     }
//     try {
//       const res = await fetch(API_ROUTES.QA_TRACK, {
//         method: 'POST', headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ session_id: sid, interview_token: interviewData?.token, type, content, timestamp: new Date().toISOString(), metadata }),
//       });
//       if (res.ok) {
//         const d = await res.json() as { stats?: { total_questions: number; answered_questions: number; progress_percentage: number } };
//         if (d.stats) { setTotalQuestions(d.stats.total_questions); setAnsweredQuestions(d.stats.answered_questions); setInterviewProgress(d.stats.progress_percentage ?? 0); }
//       }
//     } catch {}
//   }, [currentSessionId, trackingEnabled, interviewData]);

//   const handleInterviewComplete = useCallback(async () => {
//     if (interviewCompleted || completionInProgress) return;
//     setCompletionInProgress(true);
//     setInterviewCompleted(true);
//     addSystemMessage('✅ Interview completed!', 'success');
//     const token = interviewData?.token;
//     try {
//       await agent.endSession();
//       stopWebcam();
//       if (token) {
//         await fetch(API_ROUTES.COMPLETE(token), {
//           method: 'POST', headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({ session_id: currentSessionId, completed_at: new Date().toISOString(), progress: 100, duration: elapsedTime }),
//         });
//       }
//       clearAllTimers();
//       setTimeout(() => { onInterviewComplete?.(elapsedTime, voiceHistory.length); }, 2000);
//     } catch (err) {
//       console.error('[Complete]', err);
//       setTimeout(() => { onInterviewComplete?.(elapsedTime, voiceHistory.length); }, 2000);
//     } finally { setCompletionInProgress(false); }
//   }, [interviewCompleted, completionInProgress, interviewData, agent, currentSessionId, elapsedTime, voiceHistory.length, clearAllTimers, addSystemMessage, stopWebcam, onInterviewComplete]);

//   const startInterviewSession = useCallback(async () => {
//     try {
//       addSystemMessage('Connecting to AI Interviewer...', 'info');
//       if (!currentSessionId || !sessionInitialized) {
//         const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
//         setCurrentSessionId(newId);
//         sessionStorage.setItem('interview_session_id', newId);
//         await initSession(newId);
//       }
//       const configRes = await fetch('/api/elevenlabs/agent-config', {
//         method: 'POST', headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ candidateName: interviewData?.candidateName, position: interviewData?.position, company: interviewData?.company, jobDescription: interviewData?.jobDescription, resumeText: interviewData?.resumeText }),
//       });
//       const configData = await configRes.json() as { signedUrl?: string | null; agentId?: string; prompt?: string; firstMessage?: string; error?: string; isPublicMode?: boolean };
//       if (configData.error) throw new Error(configData.error);
//       await agent.startSession({
//         signedUrl: configData.signedUrl || undefined,
//         agentId:   configData.agentId   || undefined,
//         overridePrompt: configData.prompt || undefined,
//         firstMessage:   configData.firstMessage || undefined,
//         candidateName:  interviewData?.candidateName,
//         position:       interviewData?.position,
//         onMessage: (role, text) => {
//           const isAgent = role === 'agent';
//           setMessages(prev => [...prev, { id: Date.now(), text, isUser: !isAgent, timestamp: new Date() }]);
//           setVoiceHistory(prev => [...prev, { timestamp: new Date(), text, speaker: isAgent ? 'avatar' : 'user' }]);
//           if (isProfessionalMode) {
//             if (isAgent) trackQA('question', text, { source: 'elevenlabs_agent' });
//             else          trackQA('answer',   text, { source: 'elevenlabs_voice' });
//           }
//         },
//         onStatusChange: (status) => {
//           if (status === 'connected') {
//             addSystemMessage('AI Interviewer connected', 'success');
//             setTrackingEnabled(true);
//             setIsIntegrityActive(integritySettings.enabled && isProfessionalMode);
//             maxTimerRef.current = setTimeout(() => { if (!interviewCompleted) handleInterviewComplete(); }, INTERVIEW_TIMING.MAX_DURATION_MS) as any;
//             silenceTimerRef.current = setTimeout(() => { if (!interviewCompleted) handleInterviewComplete(); }, INTERVIEW_TIMING.INACTIVITY_TIMEOUT_MS) as any;
//           }
//           if (status === 'error') addSystemMessage('Connection error', 'error');
//         },
//         onModeChange: (mode) => {
//           if (mode === 'listening' && isSpeechSupported) startListening();
//           else stopListening();
//         },
//       });
//     } catch (err: any) {
//       console.error('[InterviewSession]', err);
//       addSystemMessage(`Failed to start: ${err.message}`, 'error');
//     }
//   }, [agent, interviewData, currentSessionId, sessionInitialized, isProfessionalMode, interviewCompleted, integritySettings, isSpeechSupported, initSession, trackQA, addSystemMessage, handleInterviewComplete, startListening, stopListening]);

//   useEffect(() => {
//     const t = setInterval(() => { setElapsedTime(s => s + 1); setCurrentTime(new Date()); }, 1000);
//     return () => clearInterval(t);
//   }, []);

//   useEffect(() => {
//     if (!interviewData?.token) return;
//     const fn = () => { if (!interviewCompleted && agent.isConnected && currentSessionId) sendBeaconCompletion(interviewData.token, { session_id: currentSessionId, progress: 100, duration: elapsedTime }); };
//     window.addEventListener('beforeunload', fn);
//     return () => window.removeEventListener('beforeunload', fn);
//   }, [interviewData, interviewCompleted, agent.isConnected, currentSessionId, elapsedTime]);

//   useUnmount(() => { agent.endSession(); stopWebcam(); clearAllTimers(); });

//   const handleEndInterview = async () => {
//     if (!confirm('End the interview?')) return;
//     await handleInterviewComplete();
//   };

//   const toggleFullscreen = () => {
//     if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
//     else document.exitFullscreen();
//     setIsFullscreen(p => !p);
//   };

//   const VolumeBars = () => (
//     <div className="flex items-end gap-0.5 h-5">
//       {[...Array(5)].map((_, i) => (
//         <div key={i} className={`w-1.5 rounded-sm transition-all duration-100 ${agent.agentMode === 'speaking' ? 'bg-green-400' : 'bg-gray-600'}`}
//           style={{ height: `${(i + 1) * 20}%` }} />
//       ))}
//     </div>
//   );

//   return (
//     <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">

//       {interviewCompleted && (
//         <div className="bg-green-600 text-white px-4 py-2 text-sm text-center font-medium">
//           ✅ Interview completed! Saving your responses...
//         </div>
//       )}
//       {cameraError && (
//         <div className="bg-red-600 text-white px-4 py-2 text-sm flex items-center justify-between">
//           <span>⚠️ {cameraError}</span>
//           <button onClick={startWebcam} className="bg-red-800 px-3 py-1 rounded text-xs">Retry</button>
//         </div>
//       )}

//       {/* Top bar */}
//       <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
//         <div className="flex items-center space-x-3 flex-wrap gap-y-1">
//           <div className="flex items-center space-x-2">
//             <div className={`w-3 h-3 rounded-full animate-pulse ${agent.isConnected ? 'bg-green-500' : 'bg-yellow-500'}`} />
//             <span className="text-white text-sm font-medium">AI Interview Session</span>
//           </div>
//           <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${cameraReady ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
//             <Camera className="w-3 h-3" />{cameraReady ? 'Camera Ready' : 'Starting Camera...'}
//           </div>
//           {agent.isConnected && (
//             <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${agent.agentMode === 'speaking' ? 'bg-green-900/50 text-green-400' : agent.agentMode === 'listening' ? 'bg-blue-900/50 text-blue-400' : 'bg-gray-700 text-gray-400'}`}>
//               <Radio className="w-3 h-3" />
//               {agent.agentMode === 'speaking' ? 'AI Speaking' : agent.agentMode === 'listening' ? 'Listening' : 'Ready'}
//             </div>
//           )}
//           {agent.isConnected && <VolumeBars />}
//           {isIntegrityActive && <div className="flex items-center gap-1 text-green-400 text-xs"><Shield className="w-3 h-3" /><span>Integrity</span></div>}
//           {integrityViolations.length > 0 && <div className="flex items-center gap-1 text-red-400 text-xs"><AlertTriangle className="w-3 h-3" /><span>{integrityViolations.length} violations</span></div>}
//           {trackingEnabled && !interviewCompleted && totalQuestions > 0 && (
//             <div className="flex items-center gap-1.5">
//               <div className="w-20 bg-gray-700 rounded-full h-1.5"><div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${interviewProgress}%` }} /></div>
//               <span className="text-gray-400 text-xs">{answeredQuestions}/{totalQuestions}</span>
//             </div>
//           )}
//         </div>
//         <div className="flex items-center gap-3">
//           <span className="text-white text-sm font-mono">{formatDuration(elapsedTime)}</span>
//           <span className="text-gray-400 text-xs">{currentTime.toLocaleTimeString()}</span>
//         </div>
//       </div>

//       {/* Main */}
//       <div className="flex-1 flex min-h-0 min-w-0">

//         {/* ── Left — AI Interviewer with AVATAR PHOTO ─────────────────────── */}
//         <div className="basis-1/2 min-w-0 bg-black relative flex items-center justify-center">
//           <div className="text-center px-8">

//             {/* AVATAR CIRCLE — shows photo instead of speaker icon */}
//             <div className="mb-6">
//               {agent.status === 'connecting' ? (
//                 <div className="w-44 h-44 rounded-full border-4 border-gray-600 flex items-center justify-center mx-auto">
//                   <LoadingIcon />
//                 </div>
//               ) : (
//                 <AvatarCircle
//                   mode={agent.agentMode}
//                   isConnected={agent.isConnected}
//                 />
//               )}
//             </div>

//             {/* Name + company */}
//             <p className="text-white font-semibold text-lg">
//               {agent.isConnected ? 'Priya' : 'AI Interviewer'}
//             </p>
//             <p className="text-gray-400 text-sm mt-1">{interviewData?.company || 'HR Manager'}</p>

//             {!agent.isConnected && agent.status !== 'connecting' && (
//               <p className="text-gray-500 text-sm mt-3">Click &#34;Start Interview&#34; to begin</p>
//             )}
//             {agent.status === 'connecting' && (
//               <p className="text-gray-400 text-sm mt-3">Connecting...</p>
//             )}

//             {/* Live caption */}
//             {agent.isConnected && messages.length > 0 && (
//               <div className="mt-6 max-w-sm mx-auto">
//                 <div className="bg-gray-900/90 border border-gray-700 rounded-xl px-4 py-3 text-center">
//                   <p className="text-white text-sm leading-relaxed line-clamp-3">
//                     {messages.filter(m => !m.isUser && m.type !== 'system').slice(-1)[0]?.text || ''}
//                   </p>
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Right — Candidate Webcam */}
//         <div className="basis-1/2 min-w-0 bg-gray-800 relative">
//           <video ref={userVideoRef} autoPlay playsInline muted
//             className={`w-full h-full object-cover transition-opacity duration-300 ${cameraReady && isVideoOn ? 'opacity-100' : 'opacity-0'}`}
//           />
//           {(!cameraReady || !isVideoOn) && (
//             <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
//               <div className="text-center">
//                 {cameraError ? (
//                   <>
//                     <VideoOff className="w-16 h-16 mx-auto mb-3 text-red-400 opacity-70" />
//                     <p className="text-red-300 text-sm max-w-xs px-4">{cameraError}</p>
//                     <button onClick={startWebcam} className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">Allow Camera</button>
//                   </>
//                 ) : !cameraReady ? (
//                   <><Camera className="w-16 h-16 mx-auto mb-3 text-gray-500 animate-pulse" /><p className="text-gray-400 text-sm">Starting camera...</p></>
//                 ) : (
//                   <><VideoOff className="w-16 h-16 mx-auto mb-3 text-gray-500" /><p className="text-gray-400 text-sm">Camera paused</p></>
//                 )}
//               </div>
//             </div>
//           )}
//           {isIntegrityActive && cameraReady && (
//             <IntegrityMonitor videoRef={userVideoRef} token={interviewData?.token ?? ''} enabled={true} settings={integritySettings}
//               onViolation={(v) => setIntegrityViolations(prev => [...prev, ...v])}
//               onTerminate={async (reason) => { await agent.endSession(); stopWebcam(); window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`; }}
//             />
//           )}
//           <div className="absolute bottom-4 left-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2">
//             <p className="text-white text-sm font-medium">{interviewData?.candidateName || 'You'}</p>
//             <p className="text-gray-400 text-xs">{interviewData?.position || 'Candidate'}</p>
//           </div>
//           <div className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${isMicOn ? 'bg-green-600/80' : 'bg-red-600/80'}`}>
//             {isMicOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
//           </div>
//         </div>

//         {/* Transcript */}
//         {showTranscript && (
//           <div className="w-80 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
//             <div className="p-4 border-b border-gray-700 flex items-center justify-between">
//               <h3 className="text-white text-sm font-medium">Live Transcript</h3>
//               <div className="flex items-center gap-2">
//                 <button onClick={() => { resetTranscript(); setVoiceHistory([]); }} className="text-gray-400 hover:text-white text-xs">Clear</button>
//                 <button onClick={() => setShowTranscript(false)} className="text-gray-400 hover:text-white text-lg leading-none">×</button>
//               </div>
//             </div>
//             <div className="flex-1 overflow-y-auto p-3 space-y-2">
//               {voiceHistory.map((entry, i) => (
//                 <div key={i} className={`p-2.5 rounded-lg text-sm ${entry.speaker === 'user' ? 'bg-blue-900/50 ml-4' : 'bg-green-900/50 mr-4'}`}>
//                   <div className="flex justify-between items-center mb-1">
//                     <span className={`text-xs font-medium ${entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'}`}>{entry.speaker === 'user' ? 'You' : 'Priya'}</span>
//                     <span className="text-xs text-gray-500">{entry.timestamp.toLocaleTimeString()}</span>
//                   </div>
//                   <p className="text-white leading-relaxed">{entry.text}</p>
//                 </div>
//               ))}
//               {interimTranscript && (
//                 <div className="p-2.5 rounded-lg bg-blue-900/30 ml-4 border border-blue-500/40">
//                   <p className="text-blue-300 text-xs mb-1">You (speaking...)</p>
//                   <p className="text-white text-sm italic">{interimTranscript}</p>
//                 </div>
//               )}
//               {voiceHistory.length === 0 && !interimTranscript && (
//                 <p className="text-gray-500 text-sm text-center mt-8">Transcript appears here</p>
//               )}
//             </div>
//           </div>
//         )}

//         {showChat && (
//           <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
//             <div className="p-4 border-b border-gray-700"><h3 className="text-white text-sm font-medium">Chat</h3></div>
//             <div className="flex-1 overflow-y-auto p-3"><Transcript messages={messages} /></div>
//             <div className="p-3 border-t border-gray-700 flex gap-2">
//               <Input value={chatInput} onChange={setChatInput} placeholder="Type..." className="flex-1 text-sm"
//                 onKeyDown={(e) => { if (e.key === 'Enter' && chatInput.trim()) { setMessages(prev => [...prev, { id: Date.now(), text: chatInput, isUser: true, timestamp: new Date() }]); setChatInput(''); }}} />
//               <Button onClick={() => {}} className="bg-blue-600 text-sm px-3">Send</Button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* Control bar */}
//       <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex-shrink-0">
//         <div className="flex items-center justify-between max-w-5xl mx-auto">
//           <div className="flex items-center space-x-2">
//             <button onClick={toggleMic} className={`p-3 rounded-full text-white transition-colors ${!isMicOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
//               {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
//             </button>
//             <button onClick={toggleVideo} className={`p-3 rounded-full text-white transition-colors ${!isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
//               {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
//             </button>
//             <button onClick={() => setShowChat(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showChat ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
//               <MessageSquare className="w-5 h-5" />
//             </button>
//             <button onClick={() => setShowTranscript(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showTranscript ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
//               <Volume2 className="w-5 h-5" />
//             </button>
//             <button onClick={toggleFullscreen} className="p-3 rounded-full text-white bg-gray-700 hover:bg-gray-600 transition-colors">
//               {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
//             </button>
//             <button onClick={agent.toggleMute} className={`p-3 rounded-full text-white transition-colors ${agent.isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
//               {agent.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
//             </button>
//           </div>
//           <div className="flex items-center gap-3">
//             {!agent.isConnected && agent.status !== 'connecting' && (
//               <button onClick={startInterviewSession}
//                 className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-green-900/40">
//                 <Mic className="w-4 h-4" /> Start Interview
//               </button>
//             )}
//             {agent.status === 'connecting' && (
//               <div className="flex items-center gap-2 text-gray-400 text-sm"><LoadingIcon /> Connecting...</div>
//             )}
//             <button onClick={handleEndInterview}
//               className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-medium flex items-center gap-2 transition-colors">
//               <PhoneOff className="w-4 h-4" /> End Interview
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

'use client';
// components/interview/InterviewSession.tsx
// Auto-starts on mount, auto-completes when agent disconnects. No Start/End buttons.

import { useEffect, useRef, useState, useCallback } from 'react';
import { useUnmount } from 'ahooks';
import {
  Mic, MicOff, Video, VideoOff,
  MessageSquare, Maximize2, Minimize2,
  Shield, AlertTriangle, Volume2, VolumeX,
  Radio, Camera,
} from 'lucide-react';

import { useElevenLabsAgent }   from '@/hooks/useElevenLabsAgent';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { Transcript }           from './Transcript';
import IntegrityMonitor         from './IntegrityMonitor';
import { Button }               from '@/components/ui/Button';
import { Input }                from '@/components/ui/Input';
import { LoadingIcon }          from './Icons';

import {
  loadInterviewData, formatDuration,
  generateSessionId, sendBeaconCompletion,
} from '@/lib/utils';
import {
  INTERVIEW_TIMING, DEFAULT_INTEGRITY_SETTINGS, API_ROUTES,
} from '@/lib/constants';
import type {
  InterviewData, Message, VoiceTranscriptEntry,
  IntegritySettings, IntegrityViolation,
} from '@/lib/types';

const AVATAR_IMAGE =
  process.env.NEXT_PUBLIC_INTERVIEWER_AVATAR || '/avatar.jpg';

// ─── Avatar circle with photo ─────────────────────────────────────────────────
function AvatarCircle({
  mode, isConnected,
}: {
  mode: 'speaking' | 'listening' | 'idle';
  isConnected: boolean;
}) {
  return (
    <div className="relative flex items-center justify-center">
      {isConnected && mode === 'speaking' && (
        <>
          <div className="absolute w-52 h-52 rounded-full bg-green-500/20 animate-ping" />
          <div className="absolute w-48 h-48 rounded-full bg-green-500/10 animate-pulse" />
        </>
      )}
      {isConnected && mode === 'listening' && (
        <div className="absolute w-48 h-48 rounded-full bg-blue-500/15 animate-pulse" />
      )}
      <div className={`relative w-44 h-44 rounded-full border-4 overflow-hidden transition-all duration-300 shadow-2xl ${
        !isConnected ? 'border-gray-600'
        : mode === 'speaking' ? 'border-green-500 shadow-green-900/60'
        : mode === 'listening' ? 'border-blue-500 shadow-blue-900/40'
        : 'border-gray-500'
      }`}>
        <img // eslint-disable-line @next/next/no-img-element
          src={AVATAR_IMAGE}
          alt="AI Interviewer"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
        {isConnected && mode === 'speaking' && (
          <div className="absolute inset-0 bg-green-500/10 animate-pulse" />
        )}
      </div>
      {isConnected && (
        <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${
          mode === 'speaking' ? 'bg-green-600 text-white'
          : mode === 'listening' ? 'bg-blue-600 text-white'
          : 'bg-gray-700 text-gray-300'
        }`}>
          {mode === 'speaking' && (
            <>
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </>
          )}
          {mode === 'speaking' ? 'Speaking' : mode === 'listening' ? '🎤 Listening' : 'Ready'}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function InterviewSession({
  onInterviewComplete,
}: {
  onInterviewComplete?: (elapsed: number, txCount: number) => void;
}) {
  const agent = useElevenLabsAgent();

  const [interviewData, setInterviewData]           = useState<InterviewData | null>(null);
  const [isProfessionalMode, setIsProfessionalMode] = useState(false);

  const [userStream, setUserStream]   = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [isVideoOn, setIsVideoOn]     = useState(true);
  const [isMicOn, setIsMicOn]         = useState(true);

  const [messages, setMessages]             = useState<Message[]>([]);
  const [chatInput, setChatInput]           = useState('');
  const [showChat, setShowChat]             = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);
  const [isFullscreen, setIsFullscreen]     = useState(false);
  const [elapsedTime, setElapsedTime]       = useState(0);
  const [currentTime, setCurrentTime]       = useState(new Date());

  const [currentSessionId, setCurrentSessionId]         = useState<string | null>(null);
  const [sessionInitialized, setSessionInitialized]     = useState(false);
  const [trackingEnabled, setTrackingEnabled]           = useState(false);
  const [interviewCompleted, setInterviewCompleted]     = useState(false);
  const [completionInProgress, setCompletionInProgress] = useState(false);
  const [interviewProgress, setInterviewProgress]       = useState(0);
  const [totalQuestions, setTotalQuestions]             = useState(0);
  const [answeredQuestions, setAnsweredQuestions]       = useState(0);
  const [autoStarted, setAutoStarted]                   = useState(false);

  const [integritySettings] = useState<IntegritySettings>({
    ...DEFAULT_INTEGRITY_SETTINGS,
    prohibitedObjects: [...DEFAULT_INTEGRITY_SETTINGS.prohibitedObjects],
  });
  const [integrityViolations, setIntegrityViolations] = useState<IntegrityViolation[]>([]);
  const [isIntegrityActive, setIsIntegrityActive]     = useState(false);

  const [voiceHistory, setVoiceHistory] = useState<VoiceTranscriptEntry[]>([]);

  const userVideoRef    = useRef<HTMLVideoElement>(null);
  const containerRef    = useRef<HTMLDivElement>(null);
  const lastTrackedQRef = useRef('');
  const lastTrackedARef = useRef('');
  const questionTracked = useRef(false);
  const answerTracked   = useRef(false);
  const maxTimerRef     = useRef<NodeJS.Timeout | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoStartRef    = useRef(false);

  const {
    interimTranscript, isSupported: isSpeechSupported,
    startListening, stopListening, resetTranscript,
  } = useSpeechRecognition();

  const addSystemMessage = useCallback((text: string, level: Message['level'] = 'info') => {
    setMessages(prev => [...prev, {
      id: Date.now(), text, type: 'system', level, timestamp: new Date(), isUser: false,
    }]);
  }, []);

  const clearAllTimers = useCallback(() => {
    if (maxTimerRef.current)     { clearTimeout(maxTimerRef.current);    maxTimerRef.current = null; }
    if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
  }, []);

  // ─── Load interview data ───────────────────────────────────────────────────
  useEffect(() => {
    const data = loadInterviewData();
    if (data) { setInterviewData(data); setIsProfessionalMode(true); }
  }, []);

  // ─── Auto-start webcam on mount ────────────────────────────────────────────
  useEffect(() => { startWebcam(); }, []); // eslint-disable-line

  const startWebcam = useCallback(async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      setUserStream(stream);
      setCameraReady(true);
      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
        userVideoRef.current.onloadedmetadata = () => userVideoRef.current?.play().catch(() => {});
      }
    } catch (err: any) {
      if (err.name === 'NotAllowedError')
        setCameraError('Camera access denied. Allow camera and refresh.');
      else if (err.name === 'NotFoundError')
        setCameraError('No camera found. Connect a camera and refresh.');
      else
        setCameraError(`Camera error: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    if (userStream && userVideoRef.current) {
      userVideoRef.current.srcObject = userStream;
      userVideoRef.current.play().catch(() => {});
    }
  }, [userStream]);

  const stopWebcam = useCallback(() => {
    userStream?.getTracks().forEach(t => t.stop());
    setUserStream(null);
    setCameraReady(false);
    if (userVideoRef.current) userVideoRef.current.srcObject = null;
  }, [userStream]);

  const toggleVideo = useCallback(() => {
    if (!userStream) return;
    userStream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsVideoOn(p => !p);
  }, [userStream]);

  const toggleMic = useCallback(() => {
    if (!userStream) return;
    userStream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setIsMicOn(p => !p);
  }, [userStream]);

  // ─── DB session ────────────────────────────────────────────────────────────
  const initSession = useCallback(async (sid: string) => {
    try {
      const res = await fetch(API_ROUTES.SESSION_START, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sid, interview_token: interviewData?.token,
          candidate_name: interviewData?.candidateName, position: interviewData?.position,
        }),
      });
      const data = await res.json() as { success: boolean; session_id?: string };
      if (data.success) {
        setCurrentSessionId(data.session_id || sid);
        sessionStorage.setItem('interview_session_id', data.session_id || sid);
        setSessionInitialized(true);
        setTrackingEnabled(true);
      }
    } catch { setSessionInitialized(true); }
  }, [interviewData]);

  useEffect(() => {
    if (!isProfessionalMode || !interviewData || currentSessionId || sessionInitialized) return;
    const sid = generateSessionId(interviewData.candidateId);
    setCurrentSessionId(sid);
    sessionStorage.setItem('interview_session_id', sid);
    initSession(sid);
  }, [isProfessionalMode, interviewData, currentSessionId, sessionInitialized, initSession]);

  // ─── Q&A tracking ──────────────────────────────────────────────────────────
  const trackQA = useCallback(async (
    type: 'question' | 'answer' | 'system', content: string, metadata?: Record<string, unknown>
  ) => {
    const sid = currentSessionId || sessionStorage.getItem('interview_session_id');
    if (!sid || !trackingEnabled) return;
    if (type === 'question') {
      if (lastTrackedQRef.current === content || questionTracked.current) return;
      lastTrackedQRef.current = content; questionTracked.current = true; answerTracked.current = false;
    }
    if (type === 'answer') {
      if (lastTrackedARef.current === content || answerTracked.current) return;
      lastTrackedARef.current = content; answerTracked.current = true; questionTracked.current = false;
    }
    try {
      const res = await fetch(API_ROUTES.QA_TRACK, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sid, interview_token: interviewData?.token, type, content, timestamp: new Date().toISOString(), metadata }),
      });
      if (res.ok) {
        const d = await res.json() as { stats?: { total_questions: number; answered_questions: number; progress_percentage: number } };
        if (d.stats) {
          setTotalQuestions(d.stats.total_questions);
          setAnsweredQuestions(d.stats.answered_questions);
          setInterviewProgress(d.stats.progress_percentage ?? 0);
        }
      }
    } catch {}
  }, [currentSessionId, trackingEnabled, interviewData]);

  // ─── Interview completion ───────────────────────────────────────────────────
  const handleInterviewComplete = useCallback(async () => {
    if (interviewCompleted || completionInProgress) return;
    setCompletionInProgress(true);
    setInterviewCompleted(true);
    addSystemMessage('✅ Interview completed!', 'success');
    const token = interviewData?.token;
    try {
      await agent.endSession();
      stopWebcam();
      if (token) {
        await fetch(API_ROUTES.COMPLETE(token), {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: currentSessionId, completed_at: new Date().toISOString(), progress: 100, duration: elapsedTime }),
        });
      }
      clearAllTimers();
      setTimeout(() => { onInterviewComplete?.(elapsedTime, voiceHistory.length); }, 2000);
    } catch (err) {
      console.error('[Complete]', err);
      setTimeout(() => { onInterviewComplete?.(elapsedTime, voiceHistory.length); }, 2000);
    } finally { setCompletionInProgress(false); }
  }, [interviewCompleted, completionInProgress, interviewData, agent, currentSessionId, elapsedTime, voiceHistory.length, clearAllTimers, addSystemMessage, stopWebcam, onInterviewComplete]);

  // ─── Start ElevenLabs session ───────────────────────────────────────────────
  const startInterviewSession = useCallback(async () => {
    if (autoStartRef.current) return; // prevent double start
    autoStartRef.current = true;
    try {
      addSystemMessage('Connecting to AI Interviewer...', 'info');
      if (!currentSessionId || !sessionInitialized) {
        const newId = `session_${interviewData?.candidateId || Date.now()}_${Date.now()}`;
        setCurrentSessionId(newId);
        sessionStorage.setItem('interview_session_id', newId);
        await initSession(newId);
      }
      const configRes = await fetch('/api/elevenlabs/agent-config', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName:  interviewData?.candidateName,
          position:       interviewData?.position,
          company:        interviewData?.company,
          jobDescription: interviewData?.jobDescription,
          resumeText:     interviewData?.resumeText,
        }),
      });
      const configData = await configRes.json() as {
        signedUrl?: string | null; agentId?: string; prompt?: string;
        firstMessage?: string; error?: string; isPublicMode?: boolean;
      };
      if (configData.error) throw new Error(configData.error);

      await agent.startSession({
        signedUrl:      configData.signedUrl     || undefined,
        agentId:        configData.agentId       || undefined,
        overridePrompt: configData.prompt        || undefined,
        firstMessage:   configData.firstMessage  || undefined,
        candidateName:  interviewData?.candidateName,
        position:       interviewData?.position,

        onMessage: (role, text) => {
          const isAgent = role === 'agent';
          setMessages(prev => [...prev, { id: Date.now(), text, isUser: !isAgent, timestamp: new Date() }]);
          setVoiceHistory(prev => [...prev, { timestamp: new Date(), text, speaker: isAgent ? 'avatar' : 'user' }]);
          if (isProfessionalMode) {
            if (isAgent) trackQA('question', text, { source: 'elevenlabs_agent' });
            else          trackQA('answer',   text, { source: 'elevenlabs_voice' });
          }
        },

        onStatusChange: (status) => {
          if (status === 'connected') {
            addSystemMessage('AI Interviewer connected', 'success');
            setTrackingEnabled(true);
            setIsIntegrityActive(integritySettings.enabled && isProfessionalMode);
            maxTimerRef.current = setTimeout(() => {
              if (!interviewCompleted) handleInterviewComplete();
            }, INTERVIEW_TIMING.MAX_DURATION_MS) as any;
            silenceTimerRef.current = setTimeout(() => {
              if (!interviewCompleted) handleInterviewComplete();
            }, INTERVIEW_TIMING.INACTIVITY_TIMEOUT_MS) as any;
          }
          // ── AUTO-COMPLETE when agent disconnects naturally ──────────────────
          if (status === 'disconnected' && !interviewCompleted) {
            handleInterviewComplete();
          }
          if (status === 'error') addSystemMessage('Connection error', 'error');
        },

        onModeChange: (mode) => {
          if (mode === 'listening' && isSpeechSupported) startListening();
          else stopListening();
        },
      });
    } catch (err: any) {
      console.error('[InterviewSession]', err);
      addSystemMessage(`Failed to start: ${err.message}`, 'error');
      autoStartRef.current = false; // allow retry on error
    }
  }, [
    agent, interviewData, currentSessionId, sessionInitialized, isProfessionalMode,
    interviewCompleted, integritySettings, isSpeechSupported,
    initSession, trackQA, addSystemMessage, handleInterviewComplete,
    startListening, stopListening,
  ]);

  // ─── AUTO-START when interviewData is ready ────────────────────────────────
  useEffect(() => {
    if (interviewData && !autoStarted && !agent.isConnected && agent.status === 'idle') {
      setAutoStarted(true);
      const timer = setTimeout(() => { startInterviewSession(); }, 1500);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interviewData]);

  // ─── Elapsed timer ─────────────────────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => { setElapsedTime(s => s + 1); setCurrentTime(new Date()); }, 1000);
    return () => clearInterval(t);
  }, []);

  // ─── Page unload ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!interviewData?.token) return;
    const fn = () => {
      if (!interviewCompleted && agent.isConnected && currentSessionId)
        sendBeaconCompletion(interviewData.token, { session_id: currentSessionId, progress: 100, duration: elapsedTime });
    };
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [interviewData, interviewCompleted, agent.isConnected, currentSessionId, elapsedTime]);

  useUnmount(() => { agent.endSession(); stopWebcam(); clearAllTimers(); });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen();
    else document.exitFullscreen();
    setIsFullscreen(p => !p);
  };

  const VolumeBars = () => (
    <div className="flex items-end gap-0.5 h-5">
      {[...Array(5)].map((_, i) => (
        <div key={i} className={`w-1.5 rounded-sm transition-all duration-100 ${
          agent.agentMode === 'speaking' ? 'bg-green-400' : 'bg-gray-600'
        }`} style={{ height: `${(i + 1) * 20}%` }} />
      ))}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div ref={containerRef} className="h-screen w-full bg-gray-900 flex flex-col overflow-hidden">

      {interviewCompleted && (
        <div className="bg-green-600 text-white px-4 py-2 text-sm text-center font-medium animate-pulse">
          ✅ Interview completed! Saving your responses...
        </div>
      )}
      {cameraError && (
        <div className="bg-red-600 text-white px-4 py-2 text-sm flex items-center justify-between">
          <span>⚠️ {cameraError}</span>
          <button onClick={startWebcam} className="bg-red-800 px-3 py-1 rounded text-xs">Retry</button>
        </div>
      )}

      {/* Top bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3 flex-wrap gap-y-1">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full animate-pulse ${agent.isConnected ? 'bg-green-500' : 'bg-yellow-500'}`} />
            <span className="text-white text-sm font-medium">AI Interview Session</span>
          </div>
          <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${cameraReady ? 'bg-green-900/50 text-green-400' : 'bg-gray-700 text-gray-400'}`}>
            <Camera className="w-3 h-3" />{cameraReady ? 'Camera Ready' : 'Starting Camera...'}
          </div>
          {agent.isConnected && (
            <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
              agent.agentMode === 'speaking' ? 'bg-green-900/50 text-green-400'
              : agent.agentMode === 'listening' ? 'bg-blue-900/50 text-blue-400'
              : 'bg-gray-700 text-gray-400'
            }`}>
              <Radio className="w-3 h-3" />
              {agent.agentMode === 'speaking' ? 'AI Speaking' : agent.agentMode === 'listening' ? 'Listening' : 'Ready'}
            </div>
          )}
          {agent.status === 'connecting' && (
            <div className="flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full bg-yellow-900/50 text-yellow-400">
              <LoadingIcon /> Connecting...
            </div>
          )}
          {agent.isConnected && <VolumeBars />}
          {isIntegrityActive && <div className="flex items-center gap-1 text-green-400 text-xs"><Shield className="w-3 h-3" /><span>Integrity</span></div>}
          {integrityViolations.length > 0 && <div className="flex items-center gap-1 text-red-400 text-xs"><AlertTriangle className="w-3 h-3" /><span>{integrityViolations.length} violations</span></div>}
          {trackingEnabled && !interviewCompleted && totalQuestions > 0 && (
            <div className="flex items-center gap-1.5">
              <div className="w-20 bg-gray-700 rounded-full h-1.5">
                <div className="bg-blue-500 h-1.5 rounded-full transition-all" style={{ width: `${interviewProgress}%` }} />
              </div>
              <span className="text-gray-400 text-xs">{answeredQuestions}/{totalQuestions}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-white text-sm font-mono">{formatDuration(elapsedTime)}</span>
          <span className="text-gray-400 text-xs">{currentTime.toLocaleTimeString()}</span>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex min-h-0 min-w-0">

        {/* Left — AI Interviewer */}
        <div className="basis-1/2 min-w-0 bg-black relative flex items-center justify-center">
          <div className="text-center px-8">
            <div className="mb-6">
              {agent.status === 'connecting' ? (
                <div className="w-44 h-44 rounded-full border-4 border-gray-600 flex items-center justify-center mx-auto">
                  <LoadingIcon />
                </div>
              ) : (
                <AvatarCircle mode={agent.agentMode} isConnected={agent.isConnected} />
              )}
            </div>
            <p className="text-white font-semibold text-lg">
              {agent.isConnected ? 'Priya' : 'AI Interviewer'}
            </p>
            <p className="text-gray-400 text-sm mt-1">{interviewData?.company || 'HR Manager'}</p>
            {!agent.isConnected && agent.status !== 'connecting' && (
              <p className="text-gray-500 text-sm mt-3">Starting interview...</p>
            )}
            {agent.isConnected && messages.length > 0 && (
              <div className="mt-6 max-w-sm mx-auto">
                <div className="bg-gray-900/90 border border-gray-700 rounded-xl px-4 py-3 text-center">
                  <p className="text-white text-sm leading-relaxed line-clamp-3">
                    {messages.filter(m => !m.isUser && m.type !== 'system').slice(-1)[0]?.text || ''}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right — Candidate Webcam */}
        <div className="basis-1/2 min-w-0 bg-gray-800 relative">
          <video ref={userVideoRef} autoPlay playsInline muted
            className={`w-full h-full object-cover transition-opacity duration-300 ${cameraReady && isVideoOn ? 'opacity-100' : 'opacity-0'}`}
          />
          {(!cameraReady || !isVideoOn) && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
              <div className="text-center">
                {cameraError ? (
                  <>
                    <Camera className="w-16 h-16 mx-auto mb-3 text-red-400 opacity-70" />
                    <p className="text-red-300 text-sm max-w-xs px-4">{cameraError}</p>
                    <button onClick={startWebcam} className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">Allow Camera</button>
                  </>
                ) : !cameraReady ? (
                  <><Camera className="w-16 h-16 mx-auto mb-3 text-gray-500 animate-pulse" /><p className="text-gray-400 text-sm">Starting camera...</p></>
                ) : (
                  <><Camera className="w-16 h-16 mx-auto mb-3 text-gray-500" /><p className="text-gray-400 text-sm">Camera paused</p></>
                )}
              </div>
            </div>
          )}
          {isIntegrityActive && cameraReady && (
            <IntegrityMonitor videoRef={userVideoRef} token={interviewData?.token ?? ''} enabled={true} settings={integritySettings}
              onViolation={(v) => setIntegrityViolations(prev => [...prev, ...v])}
              onTerminate={async (reason) => { await agent.endSession(); stopWebcam(); window.location.href = `/interview-terminated?reason=${encodeURIComponent(reason)}`; }}
            />
          )}
          <div className="absolute bottom-4 left-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2">
            <p className="text-white text-sm font-medium">{interviewData?.candidateName || 'You'}</p>
            <p className="text-gray-400 text-xs">{interviewData?.position || 'Candidate'}</p>
          </div>
          <div className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${isMicOn ? 'bg-green-600/80' : 'bg-red-600/80'}`}>
            {isMicOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
          </div>
        </div>

        {/* Transcript */}
        {showTranscript && (
          <div className="w-80 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-white text-sm font-medium">Live Transcript</h3>
              <div className="flex items-center gap-2">
                <button onClick={() => { resetTranscript(); setVoiceHistory([]); }} className="text-gray-400 hover:text-white text-xs">Clear</button>
                <button onClick={() => setShowTranscript(false)} className="text-gray-400 hover:text-white text-lg leading-none">×</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {voiceHistory.map((entry, i) => (
                <div key={i} className={`p-2.5 rounded-lg text-sm ${entry.speaker === 'user' ? 'bg-blue-900/50 ml-4' : 'bg-green-900/50 mr-4'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-medium ${entry.speaker === 'user' ? 'text-blue-300' : 'text-green-300'}`}>
                      {entry.speaker === 'user' ? 'You' : 'Priya'}
                    </span>
                    <span className="text-xs text-gray-500">{entry.timestamp.toLocaleTimeString()}</span>
                  </div>
                  <p className="text-white leading-relaxed">{entry.text}</p>
                </div>
              ))}
              {interimTranscript && (
                <div className="p-2.5 rounded-lg bg-blue-900/30 ml-4 border border-blue-500/40">
                  <p className="text-blue-300 text-xs mb-1">You (speaking...)</p>
                  <p className="text-white text-sm italic">{interimTranscript}</p>
                </div>
              )}
              {voiceHistory.length === 0 && !interimTranscript && (
                <p className="text-gray-500 text-sm text-center mt-8">Transcript appears here</p>
              )}
            </div>
          </div>
        )}

        {showChat && (
          <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700 flex flex-col">
            <div className="p-4 border-b border-gray-700"><h3 className="text-white text-sm font-medium">Chat</h3></div>
            <div className="flex-1 overflow-y-auto p-3"><Transcript messages={messages} /></div>
            <div className="p-3 border-t border-gray-700 flex gap-2">
              <Input value={chatInput} onChange={setChatInput} placeholder="Type..." className="flex-1 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter' && chatInput.trim()) {
                  setMessages(prev => [...prev, { id: Date.now(), text: chatInput, isUser: true, timestamp: new Date() }]);
                  setChatInput('');
                }}} />
              <Button onClick={() => {}} className="bg-blue-600 text-sm px-3">Send</Button>
            </div>
          </div>
        )}
      </div>

      {/* Control bar — NO Start/End buttons */}
      <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 flex-shrink-0">
        <div className="flex items-center justify-center max-w-5xl mx-auto gap-2">
          <button onClick={toggleMic} className={`p-3 rounded-full text-white transition-colors ${!isMicOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
            {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <button onClick={toggleVideo} className={`p-3 rounded-full text-white transition-colors ${!isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
            {isVideoOn ? <Video className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
          </button>
          <button onClick={() => setShowChat(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showChat ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
            <MessageSquare className="w-5 h-5" />
          </button>
          <button onClick={() => setShowTranscript(p => !p)} className={`p-3 rounded-full text-white transition-colors ${showTranscript ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
            <Volume2 className="w-5 h-5" />
          </button>
          <button onClick={toggleFullscreen} className="p-3 rounded-full text-white bg-gray-700 hover:bg-gray-600 transition-colors">
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
          <button onClick={agent.toggleMute} className={`p-3 rounded-full text-white transition-colors ${agent.isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}>
            {agent.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
