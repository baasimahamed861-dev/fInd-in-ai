import React from 'react';
import {
  AlertTriangle,
  Menu,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Waves,
  Zap,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function TopBar({
  meta,
  weather,
  runningSwarm,
  autoSim,
  onToggleAutoSim,
  onRunSwarm,
  onTriggerScenario,
  onOpenMobileMenu,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-sky-500/15 bg-navy-950/85 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Theater & Active Scenario */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="rounded-lg border border-sky-500/20 bg-navy-900 p-2 text-slate-300 hover:text-white lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-400">
                {meta?.missionName || 'OPERATION DECCAN SHIELD'}
              </span>
              <span className="hidden text-slate-600 sm:inline">•</span>
              <span className="hidden text-xs text-slate-400 sm:inline">{meta?.theater}</span>
              <StatusBadge status={weather?.floodAlertLevel || 'SEVERE'} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Scenario:</span>
              <span className="font-medium text-slate-200">{meta?.activeScenario}</span>
              <span className="rounded bg-navy-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                TICK #{meta?.simulationTick ?? 1}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Scenarios & Swarm Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Scenario Quick Triggers */}
          <div className="hidden items-center gap-1 rounded-xl border border-sky-500/15 bg-navy-900/90 p-1 xl:flex">
            <button
              onClick={() => onTriggerScenario('flood')}
              disabled={runningSwarm}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/15 disabled:opacity-50"
              title="Simulate severe flash flood surge"
            >
              <Waves className="h-3.5 w-3.5" />
              Flash Flood
            </button>
            <button
              onClick={() => onTriggerScenario('earthquake')}
              disabled={runningSwarm}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/15 disabled:opacity-50"
              title="Simulate magnitude 6.8 earthquake"
            >
              <Zap className="h-3.5 w-3.5" />
              6.8M Quake
            </button>
            <button
              onClick={() => onTriggerScenario('disruption')}
              disabled={runningSwarm}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
              title="Simulate major highway supply blockade"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Blockade
            </button>
            <button
              onClick={() => onTriggerScenario('reset')}
              disabled={runningSwarm}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-navy-800 hover:text-slate-200 disabled:opacity-50"
              title="Reset baseline seed data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* Auto Simulation Toggle */}
          <button
            onClick={onToggleAutoSim}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              autoSim
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-sm shadow-emerald-500/10'
                : 'border-sky-500/20 bg-navy-900 text-slate-300 hover:border-sky-400/40 hover:text-white'
            }`}
            title="Automatically advance AI swarm cycle every 8 seconds"
          >
            {autoSim ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoSim ? 'Auto-Sim ON' : 'Auto-Sim'}
          </button>

          {/* Primary Swarm Cycle CTA */}
          <button
            onClick={onRunSwarm}
            disabled={runningSwarm}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:from-sky-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {runningSwarm ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {runningSwarm ? 'Coordinating...' : 'Run Swarm Cycle'}
          </button>
        </div>
      </div>
    </header>
  );
}
