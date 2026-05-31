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

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const connect = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ businessId, sessionId, customerId: customerId || 'anon' });
      const ws = new WebSocket(`${backendUrl}?${qs.toString()}`);

      ws.onopen = () => {
        setIsConnected(true);
        setError(null);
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
      };

      wsRef.current = ws;

      // Setup audio input
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;
      
      const source = audioCtx.createMediaStreamSource(stream);
      audioSourceRef.current = source;
      
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      
      processor.onaudioprocess = (e) => {
        if (!isListening || ws.readyState !== WebSocket.OPEN) return;
        const inputData = e.inputBuffer.getChannelData(0);
        // Convert Float32Array to PCM16
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          let s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        
        // Base64 encode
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
    }
  }, [businessId, sessionId, customerId, backendUrl, isListening]);

  const disconnect = useCallback(() => {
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
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    setIsListening(prev => !prev);
  }, []);

  const playAudioChunk = async (base64: string) => {
    if (!audioContextRef.current) return;
    const binaryStr = atob(base64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    
    // Gemini Live returns 24kHz PCM according to docs, though we asked for 16kHz, let's assume 16kHz for now or use decodeAudioData if it was wav.
    // If it's raw PCM 16-bit, we need to convert it back to Float32.
    const pcm16 = new Int16Array(bytes.buffer);
    const audioBuffer = audioContextRef.current.createBuffer(1, pcm16.length, 24000); // 24kHz is default output rate
    const channelData = audioBuffer.getChannelData(0);
    
    for (let i = 0; i < pcm16.length; i++) {
      channelData[i] = pcm16[i] / 32768.0;
    }
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.start();
  };

  useEffect(() => {
    return () => { disconnect(); };
  }, [disconnect]);

  return {
    isConnected,
    isListening,
    isSpeaking,
    transcript,
    error,
    connect,
    disconnect,
    toggleListening
  };
}
