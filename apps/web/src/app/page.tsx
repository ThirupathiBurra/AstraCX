import Link from 'next/link';
import { Mic, BarChart3, Zap, Shield, ArrowRight, Star } from 'lucide-react';

const features = [
  {
    icon: Mic,
    title: 'Voice-First AI',
    description: 'Natural conversations powered by Gemini 2.0 Flash. No IVR trees, no chatbot frustration — just intelligent dialogue.',
    color: 'text-indigo-400',
    bg: 'rgba(99,102,241,0.08)',
    border: 'rgba(99,102,241,0.2)',
  },
  {
    icon: Zap,
    title: 'MCP Tool Integration',
    description: 'Check orders, create tickets, search FAQs, and escalate to humans — all orchestrated automatically mid-conversation.',
    color: 'text-amber-400',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.2)',
  },
  {
    icon: BarChart3,
    title: 'Live CX Intelligence',
    description: 'Every call transcribed, analyzed, and visualized. Sentiment trends, topic clusters, and CSAT — in real time.',
    color: 'text-emerald-400',
    bg: 'rgba(16,185,129,0.08)',
    border: 'rgba(16,185,129,0.2)',
  },
  {
    icon: Shield,
    title: 'Deploy in Minutes',
    description: 'Configure your persona, upload FAQs, and go live. Powered by Firebase — no infra headaches, free tier included.',
    color: 'text-purple-400',
    bg: 'rgba(168,85,247,0.08)',
    border: 'rgba(168,85,247,0.2)',
  },
];

const stats = [
  { value: '< 1s', label: 'Voice response time' },
  { value: '6', label: 'Built-in AI tools' },
  { value: '100%', label: 'Google free-tier' },
  { value: '∞', label: 'Concurrent sessions' },
];

export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-[#080810] overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 bg-grid opacity-100 pointer-events-none" />
      <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] rounded-full bg-indigo-600/8 blur-[120px] pointer-events-none" />
      <div className="absolute top-[30%] right-[-10%] w-[500px] h-[500px] rounded-full bg-purple-600/6 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full bg-cyan-600/5 blur-[100px] pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Mic className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-white tracking-tight">AstraCX</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/demo" className="btn-ghost text-sm py-2 px-4">
            Live Demo
          </Link>
          <Link href="/dashboard" className="btn-primary text-sm py-2 px-4">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 pt-20 pb-16 max-w-5xl mx-auto">
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-white/60">Powered by Gemini 2.0 Flash + MCP</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6">
          Customer experience,
          <br />
          <span className="gradient-text text-glow-primary">voice-first.</span>
        </h1>

        <p className="text-lg text-white/50 max-w-2xl leading-relaxed mb-10">
          Deploy an intelligent AI voice assistant that handles support queries, integrates with your tools,
          and surfaces real-time CX insights — all in one platform, built on Google&apos;s free tier.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/demo" id="hero-demo-btn" className="btn-primary text-base py-3 px-7">
            Try live demo
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/dashboard" className="btn-ghost text-base py-3 px-7">
            View dashboard
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 w-full">
          {stats.map(stat => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <span className="text-3xl font-bold gradient-text">{stat.value}</span>
              <span className="text-xs text-white/40">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Voice Widget Preview */}
      <section className="relative z-10 flex justify-center px-6 py-8">
        <div className="relative w-full max-w-sm">
          {/* Glow halo */}
          <div className="absolute inset-0 rounded-3xl bg-indigo-600/20 blur-3xl scale-105" />
          <div className="relative glass-strong rounded-3xl overflow-hidden shadow-2xl animate-float" style={{ animationDelay: '0.5s' }}>
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm text-white/70 font-medium">ShopBot AI</span>
              <span className="ml-auto text-[10px] text-white/25 bg-white/5 px-2 py-0.5 rounded-md">Live</span>
            </div>
            {/* Mock transcript */}
            <div className="px-4 py-4 flex flex-col gap-3 min-h-[200px]">
              <div className="flex justify-end">
                <div className="max-w-[80%] bg-indigo-500/25 border border-indigo-500/25 rounded-2xl rounded-tr-sm px-3.5 py-2 text-sm text-white/85">
                  Hi, where&apos;s my order ORD-001?
                </div>
              </div>
              <div className="flex flex-col items-start gap-1">
                <span className="flex items-center gap-1 text-[10px] text-white/40 bg-white/5 px-2 py-0.5 rounded-full">
                  <Zap className="w-2.5 h-2.5 text-amber-400" /> Checked Order Status
                </span>
                <div className="max-w-[80%] bg-white/7 border border-white/8 rounded-2xl rounded-tl-sm px-3.5 py-2 text-sm text-white/85">
                  Great news! Your order is out for delivery and should arrive today by 6 PM.
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[80%] bg-indigo-500/25 border border-indigo-500/25 rounded-2xl rounded-tr-sm px-3.5 py-2 text-sm text-white/85">
                  Awesome, can I talk to someone?
                </div>
              </div>
              <div className="flex flex-col items-start gap-1">
                <span className="flex items-center gap-1 text-[10px] text-white/40 bg-white/5 px-2 py-0.5 rounded-full">
                  <Shield className="w-2.5 h-2.5 text-red-400" /> Escalating to Human
                </span>
                <div className="max-w-[80%] bg-white/7 border border-white/8 rounded-2xl rounded-tl-sm px-3.5 py-2 text-sm text-white/85">
                  Of course! Connecting you to our support team now. Estimated wait: 2 minutes.
                </div>
              </div>
            </div>
            {/* Orb preview */}
            <div className="flex justify-center pb-6 pt-2">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30 flex items-center justify-center">
                <Mic className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-3">
          Everything your CX team needs
        </h2>
        <p className="text-center text-white/40 mb-12 text-sm">Built on Google Cloud. Ready in minutes.</p>
        <div className="grid md:grid-cols-2 gap-4">
          {features.map(f => (
            <div
              key={f.title}
              className="group p-6 rounded-2xl border transition-all duration-300 hover:scale-[1.01]"
              style={{ background: f.bg, borderColor: f.border }}
            >
              <div className={`flex items-center gap-3 mb-3 ${f.color}`}>
                <f.icon className="w-5 h-5" />
                <h3 className="font-semibold text-white text-base">{f.title}</h3>
              </div>
              <p className="text-white/50 text-sm leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 py-20">
        <div className="glass-strong rounded-3xl px-10 py-12 max-w-2xl w-full">
          <div className="flex justify-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
            ))}
          </div>
          <h2 className="text-3xl font-bold mb-4">
            Ready to transform your <span className="gradient-text">customer experience?</span>
          </h2>
          <p className="text-white/45 text-sm mb-8 leading-relaxed">
            Deploy your first AI voice agent in under 5 minutes. No credit card required.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/settings" id="cta-start-btn" className="btn-primary py-3 px-8">
              Deploy your agent
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/demo" id="cta-demo-btn" className="btn-ghost py-3 px-8">
              Watch demo first
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-12 py-6 flex items-center justify-between">
        <span className="text-white/25 text-xs">© 2025 AstraCX. Built with Google AI.</span>
        <span className="text-white/20 text-xs">Powered by Gemini · Firebase · MCP</span>
      </footer>
    </main>
  );
}
