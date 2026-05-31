'use client';
import { VoiceOrb } from './VoiceOrb';
import { VoiceTranscript } from './VoiceTranscript';
import { useVoice } from '@/hooks/useVoice';
import { Mic, MicOff, PhoneOff, Volume2, VolumeX, Loader2 } from 'lucide-react';

interface VoiceWidgetProps {
  businessId: string;
  businessName?: string;
  customerId?: string;
}

const STATE_LABELS: Record<string, string> = {
  idle: 'Tap the orb to speak',
  listening: 'Listening...',
  thinking: 'Thinking...',
  speaking: 'Speaking...',
  error: 'Something went wrong',
};

export function VoiceWidget({ businessId, businessName = 'AstraCX', customerId }: VoiceWidgetProps) {
  const {
    state, sessionId, transcript, messages, error,
    isMuted, isActive,
    startSession, startListening, stopListening, endSession, toggleMute,
  } = useVoice({ businessId, customerId });

  const handleOrbClick = () => {
    if (!isActive) { startSession(); return; }
    if (state === 'listening') { stopListening(); return; }
    if (state === 'idle') { startListening(); return; }
  };

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-b from-[#0f0f1a] via-[#131328] to-[#0a0a14] rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-white/80 text-sm font-medium">{businessName}</span>
        </div>
        {isActive && (
          <span className="text-xs text-white/30 font-mono bg-white/5 px-2 py-1 rounded-md">
            {sessionId?.slice(0, 8)}...
          </span>
        )}
      </div>

      {/* Transcript area */}
      <div className="flex-1 overflow-hidden">
        <VoiceTranscript messages={messages} liveTranscript={transcript} />
      </div>

      {/* Orb + state label */}
      <div className="flex flex-col items-center gap-4 py-6 px-4">
        {/* Error message */}
        {error && (
          <p className="text-red-400/80 text-xs text-center bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
            {error}
          </p>
        )}

        {/* State label */}
        <div className="flex items-center gap-2 h-5">
          {state === 'thinking' && (
            <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          )}
          <p className="text-white/50 text-xs tracking-wide">
            {isActive ? STATE_LABELS[state] : 'Tap to start'}
          </p>
        </div>

        {/* Voice Orb */}
        <VoiceOrb
          state={isActive ? state : 'idle'}
          onClick={handleOrbClick}
          size={140}
        />

        {/* Controls */}
        {isActive && (
          <div className="flex items-center gap-4 mt-2">
            {/* Mute */}
            <button
              onClick={toggleMute}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Mic toggle */}
            <button
              onClick={state === 'listening' ? stopListening : startListening}
              disabled={state === 'thinking' || state === 'speaking'}
              className={`flex items-center justify-center w-12 h-12 rounded-full border transition-all disabled:opacity-40 ${
                state === 'listening'
                  ? 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/30'
                  : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
              aria-label={state === 'listening' ? 'Stop' : 'Speak'}
            >
              {state === 'listening'
                ? <MicOff className="w-5 h-5" />
                : <Mic className="w-5 h-5" />
              }
            </button>

            {/* End call */}
            <button
              onClick={endSession}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 hover:text-red-300 transition-all"
              aria-label="End session"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Start CTA */}
        {!isActive && (
          <button
            onClick={startSession}
            className="mt-1 px-5 py-2 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-sm hover:bg-indigo-500/30 hover:text-indigo-200 transition-all"
          >
            Start conversation
          </button>
        )}
      </div>
    </div>
  );
}
