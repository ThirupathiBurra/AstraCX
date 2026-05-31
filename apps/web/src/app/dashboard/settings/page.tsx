'use client';
import { useState } from 'react';
import { Settings, Mic, Wrench, BookOpen, Save, Plus, Trash2, CheckCircle } from 'lucide-react';

const TOOLS = [
  { id: 'search_faq', label: 'FAQ Search', description: 'Search knowledge base before answering', icon: BookOpen },
  { id: 'create_ticket', label: 'Create Ticket', description: 'Create support tickets automatically', icon: Plus },
  { id: 'check_order_status', label: 'Order Status', description: 'Look up order tracking information', icon: Wrench },
  { id: 'escalate_to_human', label: 'Human Escalation', description: 'Route frustrated customers to agents', icon: Mic },
  { id: 'capture_feedback', label: 'Capture Feedback', description: 'Collect CSAT ratings at session end', icon: CheckCircle },
  { id: 'get_business_info', label: 'Business Info', description: 'Share hours, location, and policies', icon: Settings },
];

const TONES = [
  { value: 'professional', label: 'Professional', desc: 'Formal and precise' },
  { value: 'friendly', label: 'Friendly', desc: 'Warm and approachable' },
  { value: 'casual', label: 'Casual', desc: 'Relaxed and conversational' },
  { value: 'empathetic', label: 'Empathetic', desc: 'Understanding and supportive' },
];

export default function SettingsPage() {
  const [persona, setPersona] = useState({ name: 'Maya', tone: 'friendly' });
  const [enabledTools, setEnabledTools] = useState(['search_faq', 'create_ticket', 'check_order_status', 'escalate_to_human', 'capture_feedback', 'get_business_info']);
  const [faqs, setFaqs] = useState([
    { q: 'What is your return policy?', a: 'We offer free returns within 30 days of purchase.' },
    { q: 'How long does shipping take?', a: 'Standard shipping takes 5-7 business days.' },
  ]);
  const [saved, setSaved] = useState(false);
  const [newFaq, setNewFaq] = useState({ q: '', a: '' });

  const toggleTool = (toolId: string) => {
    setEnabledTools(prev =>
      prev.includes(toolId) ? prev.filter(t => t !== toolId) : [...prev, toolId]
    );
  };

  const addFaq = () => {
    if (newFaq.q.trim() && newFaq.a.trim()) {
      setFaqs(prev => [...prev, newFaq]);
      setNewFaq({ q: '', a: '' });
    }
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    // In production: POST to /api/business/update with these settings
  };

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Agent Settings</h1>
          <p className="text-white/40 text-sm mt-0.5">Configure your AI voice assistant</p>
        </div>
        <button
          onClick={handleSave}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            saved
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'btn-primary'
          }`}
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save changes'}
        </button>
      </div>

      {/* Persona Config */}
      <section className="glass rounded-2xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Mic className="w-4 h-4 text-indigo-400" />
          Voice Persona
        </h2>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-xs text-white/40 mb-1.5 block">Assistant Name</label>
            <input
              type="text"
              value={persona.name}
              onChange={e => setPersona(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Maya, Alex, Sam"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-indigo-500/50 focus:bg-indigo-500/5 transition-all"
            />
          </div>
          <div>
            <label className="text-xs text-white/40 mb-2 block">Conversation Tone</label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map(tone => (
                <button
                  key={tone.value}
                  onClick={() => setPersona(p => ({ ...p, tone: tone.value }))}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                    persona.tone === tone.value
                      ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                      : 'bg-white/3 border-white/8 text-white/50 hover:border-white/15'
                  }`}
                >
                  <span className="text-sm font-medium">{tone.label}</span>
                  <span className="text-xs opacity-70 mt-0.5">{tone.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MCP Tools */}
      <section className="glass rounded-2xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <Wrench className="w-4 h-4 text-amber-400" />
          Enabled Tools
        </h2>
        <div className="grid gap-2">
          {TOOLS.map(tool => {
            const enabled = enabledTools.includes(tool.id);
            return (
              <button
                key={tool.id}
                onClick={() => toggleTool(tool.id)}
                className={`flex items-center gap-4 p-3.5 rounded-xl border text-left transition-all ${
                  enabled
                    ? 'bg-indigo-500/8 border-indigo-500/25 hover:bg-indigo-500/12'
                    : 'bg-white/2 border-white/6 hover:border-white/12'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  enabled ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/5 text-white/30'
                }`}>
                  <tool.icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className={`text-sm font-medium ${enabled ? 'text-white' : 'text-white/45'}`}>{tool.label}</p>
                  <p className="text-xs text-white/30 mt-0.5">{tool.description}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  enabled ? 'bg-indigo-500 border-indigo-500' : 'border-white/20'
                }`}>
                  {enabled && <CheckCircle className="w-3 h-3 text-white" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* FAQ Management */}
      <section className="glass rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          Knowledge Base ({faqs.length} FAQs)
        </h2>
        <div className="flex flex-col gap-2 mb-4">
          {faqs.map((faq, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/2 border border-white/6">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white/80 font-medium truncate">{faq.q}</p>
                <p className="text-xs text-white/35 mt-0.5 line-clamp-1">{faq.a}</p>
              </div>
              <button
                onClick={() => setFaqs(prev => prev.filter((_, fi) => fi !== i))}
                className="text-white/20 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        {/* Add new FAQ */}
        <div className="flex flex-col gap-2 p-4 rounded-xl bg-white/2 border border-dashed border-white/10">
          <p className="text-xs text-white/40 mb-1">Add FAQ</p>
          <input
            type="text"
            value={newFaq.q}
            onChange={e => setNewFaq(p => ({ ...p, q: e.target.value }))}
            placeholder="Question..."
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-indigo-500/40 transition-all"
          />
          <input
            type="text"
            value={newFaq.a}
            onChange={e => setNewFaq(p => ({ ...p, a: e.target.value }))}
            placeholder="Answer..."
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-indigo-500/40 transition-all"
          />
          <button
            onClick={addFaq}
            disabled={!newFaq.q.trim() || !newFaq.a.trim()}
            className="flex items-center gap-2 btn-ghost text-xs py-2 self-start disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            Add FAQ
          </button>
        </div>
      </section>
    </div>
  );
}
