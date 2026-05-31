'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseGeminiLiveOptions {
  businessId: string;
  sessionId: string;
  customerId?: string;
  backendUrl?: string; // e.g. ws://localhost:8080/live
}

const DEFAULT_WS_URL = (process.env.NEXT_PUBLIC_ORCHESTRATOR_URL || 'http://localhost:8080').replace(/^http/, 'ws') + '/live';

export function useGeminiLive({ businessId, sessionId, customerId, backendUrl = DEFAULT_WS_URL }: UseGeminiLiveOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<{ role: 'user' | 'assistant', text: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnects = 3;

  const demoIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(async () => {
    try {
      setError(null);
      // Setup audio input FIRST so we catch mic errors before ws connection
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (micErr) {
        throw new Error('Microphone permission denied. Please allow access to use voice features.');
      }

      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      audioSourceRef.current = source;

      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const qs = new URLSearchParams({ businessId, sessionId, customerId: customerId || 'anon' });
      const ws = new WebSocket(`${backendUrl}?${qs.toString()}`);

      ws.onopen = () => {
        setIsConnected(true);
        setIsDemoMode(false);
        setError(null);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'text') {
          setTranscript(prev => [...prev, { role: 'assistant', text: msg.text }]);
        } else if (msg.type === 'audio') {
          setIsSpeaking(true);
          await playAudioChunk(msg.data);
        } else if (msg.type === 'turnComplete') {
          setIsSpeaking(false);
        } else if (msg.type === 'error') {
          setError(msg.message);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsListening(false);
        if (reconnectAttempts.current < maxReconnects) {
          reconnectAttempts.current++;
          setTimeout(() => {
            if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
              connect().catch(console.error);
            }
          }, 2000 * reconnectAttempts.current);
        } else {
          // Fallback to Demo Mode
          console.warn("WebSocket connection failed. Falling back to DEMO_MODE.");
          setIsDemoMode(true);
          setIsConnected(true); // Fake connection
        }
      };

      ws.onerror = () => {
        // Handled in onclose
      };

      wsRef.current = ws;

      processor.onaudioprocess = (e) => {
        if (!isListening) return;

        if (isDemoMode) {
          // In demo mode, we just ignore audio data and occasionally pretend to respond
          if (!demoIntervalRef.current) {
            demoIntervalRef.current = setTimeout(() => {
              setIsSpeaking(true);
              setTranscript(prev => [...prev, { role: 'assistant', text: "I'm in offline demo mode. I heard you, but I can't process speech right now. Try saying 'Where is my order?' when I'm online." }]);
              setTimeout(() => {
                setIsSpeaking(false);
                demoIntervalRef.current = null;
              }, 3000);
            }, 5000);
          }
          return;
        }

        if (ws.readyState !== WebSocket.OPEN) return;

        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          let s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        const buffer = new ArrayBuffer(pcm16.length * 2);
        new Int16Array(buffer).set(pcm16);
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);

        ws.send(JSON.stringify({ type: 'audio', data: base64 }));
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);

    } catch (err: any) {
      setError(err.message);
      setIsConnected(false);
      setIsListening(false);
    }
  }, [businessId, sessionId, customerId, backendUrl, isListening, isDemoMode]);

  const disconnect = useCallback(() => {
    if (demoIntervalRef.current) {
      clearTimeout(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioSourceRef.current) {
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    if (wsRef.current) {
      // Prevent reconnect logic on intentional disconnect
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsListening(false);
    setIsDemoMode(false);
    reconnectAttempts.current = 0;
  }, []);

  const toggleListening = useCallback(() => {
    setIsListening(prev => !prev);
  }, []);

  const playAudioChunk = async (base64: string) => {
    if (!audioContextRef.current) return;
    try {
      const binaryStr = atob(base64);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      
      const pcm16 = new Int16Array(bytes.buffer);
      const audioBuffer = audioContextRef.current.createBuffer(1, pcm16.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      
      for (let i = 0; i < pcm16.length; i++) {
        channelData[i] = pcm16[i] / 32768.0;
      }
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start();
    } catch (err) {
      console.error("Failed to play audio chunk", err);
    }
  };

  useEffect(() => {
    return () => { disconnect(); };
  }, [disconnect]);

  return {
    isConnected,
    isListening,
    isSpeaking,
    isDemoMode,
    transcript,
    error,
    connect,
    disconnect,
    toggleListening
  };
}
