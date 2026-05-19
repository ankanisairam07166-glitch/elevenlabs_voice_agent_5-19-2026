// 'use client';
// // hooks/useElevenLabsAgent.ts
// // Replaces: useStreamingAvatarSession + useVoiceChat + useTextChat
// // Uses @11labs/client for real-time voice conversation

// import { useState, useRef, useCallback } from 'react';
// import { Conversation } from '@elevenlabs/client';

// export type AgentStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';
// export type AgentMode   = 'listening' | 'speaking' | 'idle';

// interface UseElevenLabsAgentReturn {
//   status:         AgentStatus;
//   agentMode:      AgentMode;
//   isMuted:        boolean;
//   isConnected:    boolean;
//   startSession:   (config: ElevenLabsConfig) => Promise<void>;
//   endSession:     () => Promise<void>;
//   toggleMute:     () => void;
//   sendText:       (text: string) => void;
//   currentVolume:  number;
// }

// interface ElevenLabsConfig {
//   signedUrl?:     string;   // for private agents (from /api/elevenlabs/signed-url)
//   agentId?:       string;   // for public agents (NEXT_PUBLIC_ELEVENLABS_AGENT_ID)
//   candidateName?: string;
//   position?:      string;
//   firstMessage?:   string;  
//   onMessage?:     (role: 'agent' | 'user', text: string) => void;
//   onStatusChange?:(status: AgentStatus) => void;
//   onModeChange?:  (mode: AgentMode) => void;
//   overridePrompt?: string;
// }

// export function useElevenLabsAgent(): UseElevenLabsAgentReturn {
//   const [status, setStatus]           = useState<AgentStatus>('idle');
//   const [agentMode, setAgentMode]     = useState<AgentMode>('idle');
//   const [isMuted, setIsMuted]         = useState(false);
//   const [currentVolume, setCurrentVolume] = useState(0);

//   const conversationRef = useRef<Conversation | null>(null);
//   const onMessageRef    = useRef<ElevenLabsConfig['onMessage'] | null>(null);
//   const onStatusRef     = useRef<ElevenLabsConfig['onStatusChange'] | null>(null);
//   const onModeRef       = useRef<ElevenLabsConfig['onModeChange'] | null>(null);

//   const updateStatus = useCallback((s: AgentStatus) => {
//     setStatus(s);
//     onStatusRef.current?.(s);
//   }, []);

//   const updateMode = useCallback((m: AgentMode) => {
//     setAgentMode(m);
//     onModeRef.current?.(m);
//   }, []);

//   // ── Start ElevenLabs conversation session ──────────────────────────────────
//   const startSession = useCallback(async (config: ElevenLabsConfig) => {
//     try {
//       updateStatus('connecting');

//       // Store callbacks
//       if (config.onMessage)      onMessageRef.current = config.onMessage;
//       if (config.onStatusChange) onStatusRef.current  = config.onStatusChange;
//       if (config.onModeChange)   onModeRef.current    = config.onModeChange;

//       // Request microphone permission
//       await navigator.mediaDevices.getUserMedia({ audio: true });

//       const sessionOptions: Parameters<typeof Conversation.startSession>[0] = {
//         // Use signedUrl for private agents (more secure)
//         // Use agentId for public agents (simpler)
//         ...(config.signedUrl
//           ? { signedUrl: config.signedUrl }
//           : { agentId: config.agentId || process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || '' }
//         ),

//         // Dynamic prompt override (injects candidate context)
//         ...(config.overridePrompt ? {
//           overrides: {
//             agent: {
//               prompt: {
//                 prompt: config.overridePrompt,
//               },
//               firstMessage: config.candidateName
//                 ? `Hello ${config.candidateName}! Welcome to your interview for the ${config.position || 'position'}. I'm your AI interviewer today. Could you start by telling me a little about yourself?`
//                 : undefined,
//             },
//           },
//         } : {}),

//         // Event handlers
//         onConnect: () => {
//           console.log('[ElevenLabs] ✅ Connected');
//           updateStatus('connected');
//           updateMode('idle');
//         },

//         onDisconnect: () => {
//           console.log('[ElevenLabs] Disconnected');
//           updateStatus('disconnected');
//           updateMode('idle');
//           conversationRef.current = null;
//         },

//         onError: (message: string, context?: any) => {
//           console.error('[ElevenLabs] Error:', message, context);
//           updateStatus('error');
//         },

//         // Agent speaking → track transcript
//         onMessage: (props: { message: string; source: 'ai' | 'user' }) => {
//           const role = props.source === 'ai' ? 'agent' : 'user';
//           console.log(`[ElevenLabs] ${role}: ${props.message.substring(0, 80)}`);
//           onMessageRef.current?.(role, props.message);
//         },

//         // Mode changes: agent speaking vs listening
//         onModeChange: (props: { mode: 'speaking' | 'listening' }) => {
//           updateMode(props.mode);
//         },

//         // Volume level for UI indicator
//         onVolumeChange: (volume: number) => {
//           setCurrentVolume(volume);
//         },
//       };

//       conversationRef.current = await Conversation.startSession(sessionOptions);
//       console.log('[ElevenLabs] Session started ✓');

//     } catch (err: any) {
//       console.error('[ElevenLabs] startSession error:', err);
//       updateStatus('error');
//       throw err;
//     }
//   }, [updateStatus, updateMode]);

//   // ── End session ────────────────────────────────────────────────────────────
//   const endSession = useCallback(async () => {
//     if (!conversationRef.current) return;
//     try {
//       await conversationRef.current.endSession();
//       console.log('[ElevenLabs] Session ended');
//     } catch (err) {
//       console.warn('[ElevenLabs] endSession error:', err);
//     } finally {
//       conversationRef.current = null;
//       updateStatus('idle');
//       updateMode('idle');
//     }
//   }, [updateStatus, updateMode]);

//   // ── Toggle mute ────────────────────────────────────────────────────────────
//   const toggleMute = useCallback(() => {
//     if (!conversationRef.current) return;
//     if (isMuted) {
//       conversationRef.current.setVolume({ volume: 1 });
//       setIsMuted(false);
//     } else {
//       conversationRef.current.setVolume({ volume: 0 });
//       setIsMuted(true);
//     }
//   }, [isMuted]);

//   // ── Send text message to agent ─────────────────────────────────────────────
//   const sendText = useCallback((text: string) => {
//     // Note: ElevenLabs Conversational AI is voice-first
//     // Text input is not directly supported in the client SDK
//     // Use voice for input — agent responds via voice
//     console.log('[ElevenLabs] sendText (voice-only mode):', text);
//   }, []);

//   return {
//     status,
//     agentMode,
//     isMuted,
//     isConnected: status === 'connected',
//     startSession,
//     endSession,
//     toggleMute,
//     sendText,
//     currentVolume,
//   };
// }
'use client';
// hooks/useElevenLabsAgent.ts

import { useState, useRef, useCallback } from 'react';
import { Conversation } from '@elevenlabs/client';

export type AgentStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';
export type AgentMode   = 'listening' | 'speaking' | 'idle';

export interface ElevenLabsConfig {
  signedUrl?:      string;
  agentId?:        string;
  overridePrompt?: string;
  firstMessage?:   string;
  candidateName?:  string;
  position?:       string;
  onMessage?:      (role: 'agent' | 'user', text: string) => void;
  onStatusChange?: (status: AgentStatus) => void;
  onModeChange?:   (mode: AgentMode) => void;
}

export interface UseElevenLabsAgentReturn {
  status:        AgentStatus;
  agentMode:     AgentMode;
  isMuted:       boolean;
  isConnected:   boolean;
  startSession:  (config: ElevenLabsConfig) => Promise<void>;
  endSession:    () => Promise<void>;
  toggleMute:    () => void;
  sendText:      (text: string) => void;
}

export function useElevenLabsAgent(): UseElevenLabsAgentReturn {
  const [status, setStatus]       = useState<AgentStatus>('idle');
  const [agentMode, setAgentMode] = useState<AgentMode>('idle');
  const [isMuted, setIsMuted]     = useState(false);

  const conversationRef = useRef<Conversation | null>(null);
  const onMessageRef    = useRef<ElevenLabsConfig['onMessage'] | null>(null);
  const onStatusRef     = useRef<ElevenLabsConfig['onStatusChange'] | null>(null);
  const onModeRef       = useRef<ElevenLabsConfig['onModeChange'] | null>(null);

  const updateStatus = useCallback((s: AgentStatus) => {
    setStatus(s);
    onStatusRef.current?.(s);
  }, []);

  const updateMode = useCallback((m: AgentMode) => {
    setAgentMode(m);
    onModeRef.current?.(m);
  }, []);

  const startSession = useCallback(async (config: ElevenLabsConfig) => {
    try {
      updateStatus('connecting');

      if (config.onMessage)      onMessageRef.current = config.onMessage;
      if (config.onStatusChange) onStatusRef.current  = config.onStatusChange;
      if (config.onModeChange)   onModeRef.current    = config.onModeChange;

      await navigator.mediaDevices.getUserMedia({ audio: true });

      // Resolve first message — use explicit or build from candidateName
      const resolvedFirstMessage =
        config.firstMessage ||
        (config.candidateName
          ? `Hi ${config.candidateName}, good to connect with you today. How are you doing?`
          : undefined);

      const sessionOptions: Parameters<typeof Conversation.startSession>[0] = {
        ...(config.signedUrl
          ? { signedUrl: config.signedUrl }
          : { agentId: config.agentId || process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || '' }
        ),

        ...(config.overridePrompt ? {
          overrides: {
            agent: {
              prompt:       { prompt: config.overridePrompt },
              firstMessage: resolvedFirstMessage,
            },
          },
        } : {}),

        onConnect: () => {
          console.log('[ElevenLabs] ✅ Connected');
          updateStatus('connected');
          updateMode('idle');
        },

        onDisconnect: () => {
          console.log('[ElevenLabs] Disconnected');
          updateStatus('disconnected');
          updateMode('idle');
          conversationRef.current = null;
        },

        onError: (message: string, context?: any) => {
          console.error('[ElevenLabs] Error:', message, context);
          updateStatus('error');
        },

        onMessage: (props: { message: string; source: 'ai' | 'user' }) => {
          const role = props.source === 'ai' ? 'agent' : 'user';
          console.log(`[ElevenLabs] ${role}: ${props.message.substring(0, 80)}`);
          onMessageRef.current?.(role, props.message);
        },

        onModeChange: (props: { mode: 'speaking' | 'listening' }) => {
          updateMode(props.mode);
        },
        // onVolumeChange removed — not in SDK type definition
      };

      conversationRef.current = await Conversation.startSession(sessionOptions);
      console.log('[ElevenLabs] Session started ✓');

    } catch (err: any) {
      console.error('[ElevenLabs] startSession error:', err);
      updateStatus('error');
      throw err;
    }
  }, [updateStatus, updateMode]);

  const endSession = useCallback(async () => {
    if (!conversationRef.current) return;
    try {
      await conversationRef.current.endSession();
      console.log('[ElevenLabs] Session ended');
    } catch (err) {
      console.warn('[ElevenLabs] endSession error:', err);
    } finally {
      conversationRef.current = null;
      updateStatus('idle');
      updateMode('idle');
    }
  }, [updateStatus, updateMode]);

  const toggleMute = useCallback(() => {
    if (!conversationRef.current) return;
    if (isMuted) {
      conversationRef.current.setVolume({ volume: 1 });
      setIsMuted(false);
    } else {
      conversationRef.current.setVolume({ volume: 0 });
      setIsMuted(true);
    }
  }, [isMuted]);

  const sendText = useCallback((text: string) => {
    console.log('[ElevenLabs] sendText (voice-only):', text);
  }, []);

  return {
    status,
    agentMode,
    isMuted,
    isConnected: status === 'connected',
    startSession,
    endSession,
    toggleMute,
    sendText,
  };
}
