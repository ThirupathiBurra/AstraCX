'use client';
import { useState, useEffect, useRef } from 'react';
import { useGeminiLive } from '@/hooks/useGeminiLive';
import { Mic, MicOff, Loader2, PhoneOff } from 'lucide-react';

interface LiveVoiceWidgetProps {
  businessId: string;
  sessionId: string;
  customerId?: string;
  backendUrl?: string;
}

export function LiveVoiceWidget({ businessId, sessionId, customerId, backendUrl }: LiveVoiceWidgetProps) {
  const {
    isConnected,
    isListening,
    isSpeaking,
    isDemoMode,
    transcript,
    error,
    connect,
    disconnect,
    toggleListening
  } = useGeminiLive({ businessId, sessionId, customerId, backendUrl });

  const [connecting, setConnecting] = useState(false);
  const isDebouncing = useRef(false);

  const handleConnect = async () => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 500);

    setConnecting(true);
    await connect();
    setConnecting(false);
  };

  const handleToggle = () => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 300);
    toggleListening();
  };

  const handleDisconnect = () => {
    if (isDebouncing.current) return;
    isDebouncing.current = true;
    setTimeout(() => { isDebouncing.current = false; }, 300);
    disconnect();
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
        <h3 className="font-semibold text-slate-800">Voice Assistant</h3>
        <div className="flex items-center gap-2">
          {isConnected && (
            <span className={`flex items-center gap-1.5 text-xs font-medium ${isDemoMode ? 'text-amber-500' : 'text-emerald-600'}`}>
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isDemoMode ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isDemoMode ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              </span>
              {isDemoMode ? 'Demo Mode' : 'Connected'}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {transcript.length === 0 && !isConnected && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
            <Mic className="h-8 w-8 text-slate-300" />
            <p className="text-sm">Click connect to start voice conversation</p>
          </div>
        )}
        
        {transcript.map((msg, i) => (
          <div key={i} className={
            "flex w-max max-w-[80%] rounded-2xl px-4 py-2 text-sm " +
            (msg.role === 'assistant' 
              ? "bg-slate-100 text-slate-800 self-start" 
              : "bg-indigo-600 text-white self-end ml-auto")
          }>
            {msg.text}
          </div>
        ))}

        {isSpeaking && (
          <div className="flex w-max max-w-[80%] rounded-2xl px-4 py-2 text-sm bg-slate-100 text-slate-800 self-start">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="px-4 py-2 bg-rose-50 text-rose-600 text-xs text-center border-t border-rose-100">
          {error}
        </div>
      )}

      <div className="p-4 border-t border-slate-100 bg-white flex justify-center gap-4">
        {!isConnected ? (
          <button 
            onClick={handleConnect} 
            disabled={connecting}
            className="flex items-center justify-center w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 py-2 disabled:opacity-50 transition-colors"
          >
            {connecting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mic className="w-4 h-4 mr-2" />}
            Connect Voice
          </button>
        ) : (
          <>
            <button 
              onClick={handleToggle}
              className={
                "flex items-center justify-center rounded-full w-12 h-12 transition-all duration-300 " +
                (isListening 
                  ? "bg-rose-100 text-rose-600 border border-rose-200 hover:bg-rose-200 hover:text-rose-700 shadow-[0_0_15px_rgba(225,29,72,0.3)] animate-pulse" 
                  : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200")
              }
            >
              {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            
            <button 
              onClick={handleDisconnect}
              className="flex items-center justify-center rounded-full w-12 h-12 bg-slate-800 text-white hover:bg-slate-900 transition-colors"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
