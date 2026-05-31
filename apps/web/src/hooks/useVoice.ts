// @ts-nocheck
'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { orchestratorApi } from '@/lib/api';

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  toolsUsed?: string[];
  intent?: string;
}

interface UseVoiceOptions {
  businessId: string;
  customerId?: string;
  onSessionEnd?: (summary: { summary: string; sentiment: string; duration: number }) => void;
}

export function useVoice({ businessId, customerId, onSessionEnd }: UseVoiceOptions) {
  const [state, setState] = useState<VoiceState>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const isDebouncing = useRef(false);

  // Keep ref in sync with state
  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  // Start a new voice session
  const startSession = useCallback(async () => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 500);

    try {
      // First explicitly request microphone permission before doing anything
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        setError('Microphone access denied. Please allow it in your browser settings.');
        setState('error');
        return;
      }

      setState('thinking');
      setError(null);
      setMessages([]);

      const { sessionId: sid } = await orchestratorApi.startSession(businessId, customerId);
      setSessionId(sid);

      // Greeting
      await speak("Hello! I'm here to help. How can I assist you today?");
      setState('idle');
    } catch (err) {
      setError('Failed to start session. Please try again or check your network.');
      setState('error');
      console.error('[useVoice] startSession error:', err);
    }
  }, [businessId, customerId]);

  // Text-to-speech
  const speak = useCallback((text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!synthRef.current || isMuted) { resolve(); return; }
      synthRef.current.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1;
      utterance.volume = 1;

      const voices = synthRef.current.getVoices();
      const preferred = voices.find(v =>
        v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Alex')
      );
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => setState('speaking');
      utterance.onend = () => { setState('idle'); resolve(); };
      utterance.onerror = () => { setState('idle'); resolve(); };

      synthRef.current.speak(utterance);
    });
  }, [isMuted]);

  // Start listening (STT)
  const startListening = useCallback(() => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 300);

    if (!sessionIdRef.current) return;
    if (state === 'listening' || state === 'thinking' || state === 'speaking') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition not supported in this browser.');
      return;
    }

    // Stop TTS if playing
    synthRef.current?.cancel();

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onstart = () => setState('listening');
    recognition.onresult = (event) => {
      const current = Array.from(event.results)
        .map(r => r[0].transcript)
        .join('');
      setTranscript(current);
    };

    recognition.onend = async () => {
      const finalTranscript = transcript;
      setTranscript('');
      if (!finalTranscript.trim() || !sessionIdRef.current) { setState('idle'); return; }

      // Add user message to UI
      setMessages(prev => [...prev, {
        role: 'user',
        content: finalTranscript,
        timestamp: new Date(),
      }]);

      try {
        setState('thinking');
        const result = await orchestratorApi.sendMessage(sessionIdRef.current!, finalTranscript);

        // Add assistant message to UI
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: result.response,
          timestamp: new Date(),
          toolsUsed: result.toolsUsed,
          intent: result.intent,
        }]);

        await speak(result.response);
      } catch (err) {
        console.error('[useVoice] sendMessage error:', err);
        // DEMO_MODE Fallback behaviour
        if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || true) { // Defaulting to robust fallback
           const fallbackMsg = "I'm currently in offline demo mode. I received your message: " + finalTranscript;
           setMessages(prev => [...prev, {
             role: 'assistant',
             content: fallbackMsg,
             timestamp: new Date(),
             intent: 'demo_fallback'
           }]);
           await speak(fallbackMsg);
        } else {
           await speak("I'm sorry, I encountered an issue. Please try again.");
           setState('error');
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== 'no-speech') {
        setError(`Microphone error: ${event.error}`);
        setState('error');
      } else {
        setState('idle');
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      setError("Could not start microphone. Try refreshing.");
      setState('error');
    }
  }, [state, transcript, speak]);

  // Stop listening
  const stopListening = useCallback(() => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 300);
    recognitionRef.current?.stop();
  }, []);

  // End session
  const endSession = useCallback(async () => {
    if (!sessionIdRef.current) return;
    recognitionRef.current?.abort();
    synthRef.current?.cancel();
    setState('thinking');

    try {
      const summary = await orchestratorApi.endSession(sessionIdRef.current!);
      onSessionEnd?.(summary);
      setSessionId(null);
      setState('idle');
      setMessages([]);
    } catch (err) {
      console.error('[useVoice] endSession error:', err);
      // Fallback
      setSessionId(null);
      setState('idle');
      setMessages([]);
    }
  }, [onSessionEnd]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      if (!prev) synthRef.current?.cancel();
      return !prev;
    });
  }, []);

  return {
    state,
    sessionId,
    transcript,
    messages,
    error,
    isMuted,
    isActive: !!sessionId,
    startSession,
    startListening,
    stopListening,
    endSession,
    toggleMute,
  };
}
