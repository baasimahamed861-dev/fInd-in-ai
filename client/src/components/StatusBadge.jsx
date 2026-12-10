import React from 'react';

const STYLES = {
  Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  EXTREME: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
  SEVERE: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  High: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  ELEVATED: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
  Moderate: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  NORMAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  'En Route': 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  'In Transit': 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  Dispatching: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
  'Awaiting Dispatch': 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Stabilizing: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
  Stabilized: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Operational: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Maintenance: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  Alerting: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  Active: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  Coordinating: 'bg-violet-500/20 text-violet-300 border-violet-400/40',
  Monitoring: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
  Standby: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  Flooded: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  Damaged: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Restricted: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40',
  Clear: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

const PULSE_KEYS = new Set(['Critical', 'EXTREME', 'En Route', 'Alerting', 'Coordinating']);

export function StatusBadge({ status, className = '' }) {
  const style = STYLES[status] || 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  const showPulse = PULSE_KEYS.has(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${style} ${className}`}
    >
      {showPulse && <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />}
      {status}
    </span>
  );
}
