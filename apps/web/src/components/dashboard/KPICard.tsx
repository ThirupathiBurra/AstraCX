'use client';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  color?: string;
}

export function KPICard({ icon: Icon, label, value, trend, trendUp, color = '#6366f1' }: KPICardProps) {
  return (
    <div className="kpi-card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/40 font-medium">{label}</span>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${color}18`, border: `1px solid ${color}30` }}
        >
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-white tracking-tight">{value}</p>
        {trend && (
          <p className={`text-xs mt-1 ${trendUp ? 'text-emerald-400' : 'text-white/35'}`}>
            {trendUp && '↑ '}{trend}
          </p>
        )}
      </div>
    </div>
  );
}
