import React from 'react';
import {
  Activity,
  Bot,
  Compass,
  Database,
  LayoutDashboard,
  MapPin,
  Package,
  Radio,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Command Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Tactical Live Map', icon: Compass },
  { id: 'zones', label: 'Affected Zones', icon: MapPin },
  { id: 'depots', label: 'Supply Depots', icon: Package },
  { id: 'fleet', label: 'Fleet & Routing', icon: Truck },
  { id: 'swarm', label: 'AI Swarm Hub', icon: Bot },
];

export function Sidebar({ activeTab, onSelectTab, aiStatus, kpis, mobileOpen, onCloseMobile }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sky-500/15 bg-navy-900/95 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-sky-500/15 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 shadow-lg shadow-sky-500/25">
              <ShieldAlert className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-bold tracking-tight text-white">ReliefSwarm AI</h1>
                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] font-medium text-sky-300/80">
                Autonomous Disaster Logistics
              </p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Operations Center
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/20 to-blue-600/10 text-sky-200 border border-sky-400/30 shadow-sm shadow-sky-500/10'
                    : 'text-slate-400 border border-transparent hover:bg-navy-800/70 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-sky-300'
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === 'zones' && kpis?.criticalZones > 0 && (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-300">
                    {kpis.criticalZones}
                  </span>
                )}
                {item.id === 'fleet' && kpis?.activeMissionsCount > 0 && (
                  <span className="rounded-full bg-sky-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                    {kpis.activeMissionsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* System Status Footer */}
        <div className="space-y-2.5 border-t border-sky-500/15 bg-navy-950/60 p-4">
          <div className="rounded-xl border border-sky-500/15 bg-navy-900/90 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-300">
                <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                AI Swarm Engine
              </span>
              <span className="font-mono text-[10px] text-sky-300">5 AGENTS</span>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-400">
              {aiStatus?.activeMode || 'Rule-Based Autonomous Swarm'}
            </p>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-sky-400" />
              JSON Persistent Store
            </span>
            <span className="flex items-center gap-1 text-emerald-400">
              <Activity className="h-3 w-3" /> Ready
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
