'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, AlertTriangle, Users, HeartPulse, Activity } from 'lucide-react';
import { ExecutiveKPIs, FollowUpAction } from '@astracx/shared';

// Mock data for hackathon demo purposes (would normally be fetched from the API)
const mockKPIs: ExecutiveKPIs = {
  businessId: 'demo-business',
  computedAt: new Date(),
  period: '7d',
  cxHealthScore: 84.5,
  npsEstimate: 42,
  revenueAtRisk: 12500,
  deflectionRate: 68.2,
  totalSessions: 1450,
  avgSessionDuration: 124,
  escalationRate: 12.4,
  firstContactResolutionRate: 75.8,
  avgFrustrationScore: 0.22,
  avgResolutionConfidence: 0.88,
  avgChurnRisk: 0.15,
  topFrustrationDrivers: [
    { topic: 'Delivery delays', score: 0.85, count: 142 },
    { topic: 'App crash on checkout', score: 0.76, count: 89 },
    { topic: 'Missing refund', score: 0.92, count: 45 }
  ],
  topInsights: [
    'Customers are increasingly frustrated by the new 5-7 day standard shipping tier.',
    'Agent interventions successfully saved 85% of high-churn-risk sessions this week.',
    'The new returns policy FAQ successfully deflected 30% of related inquiries.'
  ],
  pendingActions: 24
};

const mockActions: FollowUpAction[] = [
  { type: 'offer_discount', priority: 'high', title: 'Offer 15% discount to 45 delayed orders', description: 'Address churn risk for delivery delays' },
  { type: 'alert_cx_team', priority: 'high', title: 'Investigate iOS Checkout Crashes', description: '89 users reported crashes during payment' },
  { type: 'create_kb_entry', priority: 'medium', title: 'Add "Where is my refund?" FAQ', description: 'High volume of inquiries regarding refund timelines' }
];

export default function ExecutiveDashboard() {
  const [kpis, setKpis] = useState<ExecutiveKPIs>(mockKPIs);
  
  // In a real implementation:
  // useEffect(() => {
  //   fetch('/api/analytics/executive')
  //     .then(res => res.json())
  //     .then(data => setKpis(data));
  // }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Executive Intelligence</h1>
          <p className="text-white/50 mt-1">Real-time insights across your voice operations</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="bg-white/5 border border-white/10 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-indigo-500">
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <button disabled title="Not available in demo" className="bg-indigo-600/50 cursor-not-allowed text-white/50 rounded-lg px-4 py-2 text-sm font-medium">
            Export Report
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          title="CX Health Score" 
          value={kpis.cxHealthScore.toFixed(1)} 
          subtext="+2.4% vs last week"
          icon={<HeartPulse className="w-5 h-5 text-emerald-400" />}
          trend="up"
        />
        <MetricCard 
          title="Est. NPS Impact" 
          value={kpis.npsEstimate.toString()} 
          subtext="+4 vs last week"
          icon={<TrendingUp className="w-5 h-5 text-indigo-400" />}
          trend="up"
        />
        <MetricCard 
          title="Revenue at Risk" 
          value={`$${kpis.revenueAtRisk.toLocaleString()}`} 
          subtext="-12% vs last week"
          icon={<AlertTriangle className="w-5 h-5 text-amber-400" />}
          trend="down"
        />
        <MetricCard 
          title="Automated Deflection" 
          value={`${kpis.deflectionRate.toFixed(1)}%`} 
          subtext="+5.1% vs last week"
          icon={<Activity className="w-5 h-5 text-blue-400" />}
          trend="up"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 bg-[#0a0a14]/60 border border-white/5 backdrop-blur-xl rounded-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-white">Key Insights</h2>
            </div>
            <div className="space-y-4">
              {kpis.topInsights.map((insight, idx) => (
                <div key={idx} className="flex gap-4 items-start p-4 bg-white/5 rounded-xl border border-white/5">
                  <div className="mt-0.5 p-2 bg-indigo-500/20 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-indigo-400" />
                  </div>
                  <p className="text-white/80 text-sm leading-relaxed">{insight}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-[#0a0a14]/60 border border-white/5 backdrop-blur-xl rounded-2xl">
            <h2 className="text-lg font-semibold text-white mb-6">Top Frustration Drivers</h2>
            <div className="space-y-4">
              {kpis.topFrustrationDrivers.map((driver, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-white/80">{driver.topic} ({driver.count} cases)</span>
                    <span className="text-rose-400 font-medium">Score: {(driver.score * 10).toFixed(1)}/10</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-rose-500 to-rose-400 rounded-full" 
                      style={{ width: `${driver.score * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Queue Sidebar */}
        <div className="space-y-6">
          <div className="p-6 bg-[#0a0a14]/60 border border-white/5 backdrop-blur-xl rounded-2xl h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-white">Recommended Actions</h2>
              <span className="bg-rose-500/20 text-rose-400 text-xs px-2 py-1 rounded-full font-medium">
                {kpis.pendingActions} Pending
              </span>
            </div>
            
            <div className="space-y-3 flex-1">
              {mockActions.map((action, idx) => (
                <div key={idx} className="p-4 bg-white/5 border border-white/5 hover:border-white/10 rounded-xl transition-all cursor-pointer group">
                  <div className="flex justify-between items-start mb-2">
                    <span className={
                      "text-xs font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider " +
                      (action.priority === 'high' ? 'bg-rose-500/20 text-rose-400' :
                      action.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-emerald-500/20 text-emerald-400')
                    }>
                      {action.priority} Priority
                    </span>
                  </div>
                  <h3 className="text-white text-sm font-medium mb-1 group-hover:text-indigo-300 transition-colors">{action.title}</h3>
                  <p className="text-white/40 text-xs">{action.description}</p>
                </div>
              ))}
            </div>
            
            <button disabled title="Not available in demo" className="w-full mt-6 bg-white/5 text-white/30 cursor-not-allowed border border-white/5 py-2 rounded-md font-medium text-sm">
              View All Actions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, subtext, icon, trend }: { title: string, value: string, subtext: string, icon: React.ReactNode, trend: 'up'|'down' }) {
  return (
    <div className="p-5 bg-[#0a0a14]/60 border border-white/5 backdrop-blur-xl rounded-2xl flex flex-col justify-between hover:bg-white/5 transition-colors">
      <div className="flex justify-between items-start mb-4">
        <p className="text-white/50 text-sm font-medium">{title}</p>
        <div className="p-2 bg-white/5 rounded-lg border border-white/5">
          {icon}
        </div>
      </div>
      <div>
        <h3 className="text-3xl font-bold text-white mb-1 tracking-tight">{value}</h3>
        <p className={"text-xs font-medium " + (trend === 'up' ? 'text-emerald-400' : 'text-rose-400')}>
          {subtext}
        </p>
      </div>
    </div>
  );
}
