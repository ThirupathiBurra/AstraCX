'use client';
import { LiveVoiceWidget } from '@/components/chat/LiveVoiceWidget';
import { Mic, BarChart3, Zap, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const DEMO_BUSINESS_ID = process.env.NEXT_PUBLIC_DEMO_BUSINESS_ID || 'demo-shopbot';

const demoScripts = [
  { icon: '📦', label: 'Order status', prompt: '"Hi, where\'s my order ORD-001?"' },
  { icon: '🎫', label: 'Create ticket', prompt: '"My product arrived damaged, help!"' },
  { icon: '🕐', label: 'Business hours', prompt: '"What are your store hours?"' },
  { icon: '👤', label: 'Human escalation', prompt: '"I want to talk to a real person."' },
];

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-[#080810] bg-grid flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <Link href="/" className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Mic className="w-3 h-3 text-white" />
          </div>
          <span className="text-sm font-medium text-white">AstraCX Demo</span>
        </div>
        <Link href="/dashboard" className="text-white/50 hover:text-white text-sm flex items-center gap-1 transition-colors">
          <BarChart3 className="w-4 h-4" />
          Dashboard
        </Link>
      </nav>

      <div className="flex flex-1 flex-col lg:flex-row gap-8 px-6 py-10 max-w-6xl mx-auto w-full">
        {/* Left: Context */}
        <div className="flex-1 flex flex-col gap-8">
          {/* Business context */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border border-indigo-500/30 flex items-center justify-center text-xl">
                🛍️
              </div>
              <div>
                <h2 className="font-semibold text-white">ShopBot AI</h2>
                <p className="text-white/40 text-sm">Demo e-commerce store · AI-powered support</p>
              </div>
              <div className="ml-auto badge-active">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </div>
            </div>
            <p className="text-white/50 text-sm leading-relaxed">
              This is a live demo of AstraCX deployed for a mock e-commerce store. The voice agent can
              check orders, create tickets, answer FAQs, and escalate to human agents — all powered by Gemini.
            </p>
          </div>

          {/* Try saying */}
          <div className="glass rounded-2xl p-6">
            <h3 className="text-sm font-medium text-white/60 mb-4 flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Try saying...
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {demoScripts.map(script => (
                <div
                  key={script.label}
                  className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-white/3 border border-white/6 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all cursor-default"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{script.icon}</span>
                    <span className="text-white/70 text-xs font-medium">{script.label}</span>
                  </div>
                  <p className="text-white/35 text-xs italic leading-relaxed">{script.prompt}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tech stack badge */}
          <div className="glass rounded-2xl p-5">
            <p className="text-white/30 text-xs text-center mb-3">Powered by</p>
            <div className="flex flex-wrap justify-center gap-2">
              {['Gemini 2.0 Flash', 'MCP Tools', 'Firebase', 'Web Speech API', 'Cloud Run'].map(t => (
                <span key={t} className="text-[11px] bg-white/5 border border-white/8 text-white/50 px-2.5 py-1 rounded-full">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Voice Widget */}
        <div className="w-full lg:w-[360px] flex-shrink-0">
          <div className="sticky top-10">
            <div className="relative">
              <div className="absolute inset-0 rounded-2xl bg-indigo-600/15 blur-2xl scale-105" />
              <div className="relative h-[580px] rounded-2xl overflow-hidden border border-white/8 shadow-2xl">
                <LiveVoiceWidget
                  businessId={DEMO_BUSINESS_ID}
                  sessionId="demo-session-live"
                />
              </div>
            </div>
            <p className="text-center text-white/25 text-xs mt-4">
              Tap the orb or &quot;Start conversation&quot; to begin
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
