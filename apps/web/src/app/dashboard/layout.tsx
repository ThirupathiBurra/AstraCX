import Link from 'next/link';
import { Mic, BarChart3, MessageSquare, Settings, Bell } from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: BarChart3 },
  { href: '/dashboard/executive', label: 'Executive', icon: BarChart3 }, // TODO: consider a different icon like Presentation or TrendingUp
  { href: '/dashboard/sessions', label: 'Sessions', icon: MessageSquare },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#080810] flex flex-col">
      {/* Top nav */}
      <header className="flex items-center justify-between px-6 py-3.5 border-b border-white/5 bg-[#0a0a14]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="flex items-center gap-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Mic className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-white text-sm">AstraCX</span>
          </Link>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/6 text-sm transition-all"
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/6 transition-all" aria-label="Notifications">
            <Bell className="w-4 h-4" />
          </button>
          <Link href="/demo" className="btn-ghost text-xs py-1.5 px-3">
            Live Demo
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto bg-grid">
        {children}
      </main>
    </div>
  );
}
