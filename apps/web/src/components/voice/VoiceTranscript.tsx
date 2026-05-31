'use client';
import { ConversationMessage } from '@/hooks/useVoice';
import { useEffect, useRef } from 'react';
import { Wrench } from 'lucide-react';

interface VoiceTranscriptProps {
  messages: ConversationMessage[];
  liveTranscript?: string;
}

const TOOL_LABELS: Record<string, string> = {
  search_faq: 'Searched FAQ',
  create_ticket: 'Created Ticket',
  check_order_status: 'Checked Order',
  escalate_to_human: 'Escalating to Human',
  capture_feedback: 'Captured Feedback',
  get_business_info: 'Got Business Info',
};

export function VoiceTranscript({ messages, liveTranscript }: VoiceTranscriptProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTranscript]);

  if (messages.length === 0 && !liveTranscript) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <p className="text-white/40 text-sm font-light">
          Tap the orb and start speaking
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-4 py-3 overflow-y-auto h-full">
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
        >
          {/* Tool badges */}
          {msg.toolsUsed && msg.toolsUsed.length > 0 && (
            <div className="flex flex-wrap gap-1 px-2">
              {msg.toolsUsed.map(tool => (
                <span
                  key={tool}
                  className="flex items-center gap-1 text-[10px] bg-white/10 text-white/60 rounded-full px-2 py-0.5"
                >
                  <Wrench className="w-2.5 h-2.5" />
                  {TOOL_LABELS[tool] || tool}
                </span>
              ))}
            </div>
          )}

          <div
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-indigo-500/30 text-white rounded-tr-sm border border-indigo-500/30'
                : 'bg-white/10 text-white/90 rounded-tl-sm border border-white/10'
            }`}
          >
            {msg.content}
          </div>

          <span className="text-white/30 text-[10px] px-1">
            {msg.role === 'user' ? 'You' : 'AstraCX'} · {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      ))}

      {/* Live interim transcript */}
      {liveTranscript && (
        <div className="flex flex-col items-end gap-1">
          <div className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-indigo-500/15 text-white/60 border border-indigo-500/20 italic">
            {liveTranscript}
            <span className="ml-1 animate-pulse">|</span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
