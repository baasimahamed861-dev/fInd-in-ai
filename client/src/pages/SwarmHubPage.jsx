import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, CloudLightning, Cpu, Sliders, Sparkles } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

export function SwarmHubPage({ data, onUpdateWeather, onRunSwarm, runningSwarm }) {
  const { agentReports, weather, swarmLogs, ai } = data;

  const [wxDraft, setWxDraft] = useState({
    rainfallMmHr: weather.rainfallMmHr,
    windSpeedKmh: weather.windSpeedKmh,
    seismicMagnitude: weather.seismicMagnitude,
    visibilityKm: weather.visibilityKm,
  });

  useEffect(() => {
    setWxDraft({
      rainfallMmHr: weather.rainfallMmHr,
      windSpeedKmh: weather.windSpeedKmh,
      seismicMagnitude: weather.seismicMagnitude,
      visibilityKm: weather.visibilityKm,
    });
  }, [weather.updatedAt, weather.rainfallMmHr, weather.windSpeedKmh, weather.seismicMagnitude, weather.visibilityKm]);
  const [savingWx, setSavingWx] = useState(false);

  const handleApplyWeather = async (e) => {
    e.preventDefault();
    setSavingWx(true);
    try {
      await onUpdateWeather(wxDraft);
    } finally {
      setSavingWx(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture Banner + Pipeline */}
      <div className="rounded-2xl border border-sky-500/25 bg-gradient-to-r from-navy-900 via-navy-900 to-indigo-950/60 p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Cpu className="h-4 w-4" /> Multi-Agent Coordination Pipeline
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">
              Five Specialized Autonomous Relief Agents
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Engine Mode: <b className="text-sky-300">{ai?.activeMode}</b> ({ai?.model}) • Zero
              external API keys required
            </p>
          </div>

          <button
            onClick={onRunSwarm}
            disabled={runningSwarm}
            className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/25 hover:bg-sky-400 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {runningSwarm ? 'Running Swarm Consensus...' : 'Execute Full 5-Agent Cycle'}
          </button>
        </div>

        {/* Visual Pipeline Steps */}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-5">
          {agentReports.map((agent, index) => (
            <div key={agent.agentId} className="flex items-center gap-2">
              <div className="flex-1 rounded-xl border border-sky-500/20 bg-navy-950/75 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-sky-400">
                    STAGE 0{index + 1}
                  </span>
                  <StatusBadge status={agent.status} />
                </div>
                <div className="mt-1.5 text-xs font-bold text-white">{agent.name}</div>
                <div className="mt-1 font-mono text-[11px] text-emerald-300">
                  Confidence {agent.confidence}%
                </div>
              </div>
              {index < agentReports.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-sky-500/60 sm:block" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Agent Cards + Weather Simulator */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {agentReports.map((agent) => (
            <div
              key={agent.agentId}
              className="rounded-2xl border border-sky-500/15 bg-navy-900/90 p-5 shadow-lg"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{agent.name}</h3>
                    <div className="font-mono text-[11px] text-slate-400">{agent.agentId}</div>
                  </div>
                </div>
                <StatusBadge status={agent.status} />
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-300">{agent.summary}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(agent.metrics || {}).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-lg border border-sky-500/15 bg-navy-950/75 px-3 py-1.5 font-mono text-[11px]"
                  >
                    <span className="text-slate-400">{k}: </span>
                    <span className="font-semibold text-sky-300">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Live Weather & Hazard Simulator */}
        <div className="space-y-4">
          <form
            onSubmit={handleApplyWeather}
            className="rounded-2xl border border-sky-500/20 bg-navy-900/90 p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Sliders className="h-4 w-4 text-sky-400" /> Weather & Hazard Simulator
              </h3>
              <CloudLightning className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Adjust environmental parameters to test how the Weather & Routing agents adapt.
            </p>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-300">Rainfall Intensity</span>
                  <span className="font-mono font-bold text-sky-300">
                    {wxDraft.rainfallMmHr} mm/hr
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="140"
                  value={wxDraft.rainfallMmHr}
                  onChange={(e) => setWxDraft({ ...wxDraft, rainfallMmHr: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-300">Wind Gust Speed</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {wxDraft.windSpeedKmh} km/h
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={wxDraft.windSpeedKmh}
                  onChange={(e) => setWxDraft({ ...wxDraft, windSpeedKmh: Number(e.target.value) })}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-300">Seismic Activity</span>
                  <span className="font-mono font-bold text-amber-300">
                    {wxDraft.seismicMagnitude} M
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="8"
                  step="0.1"
                  value={wxDraft.seismicMagnitude}
                  onChange={(e) =>
                    setWxDraft({ ...wxDraft, seismicMagnitude: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-300">Corridor Visibility</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {wxDraft.visibilityKm} km
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.1"
                  value={wxDraft.visibilityKm}
                  onChange={(e) => setWxDraft({ ...wxDraft, visibilityKm: Number(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <button
                type="submit"
                disabled={savingWx}
                className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-white transition hover:bg-sky-400 disabled:opacity-50"
              >
                {savingWx ? 'Re-evaluating Hazards...' : 'Apply Weather Conditions'}
              </button>
            </div>
          </form>

          {/* Swarm Audit Log */}
          <div className="rounded-2xl border border-sky-500/15 bg-navy-900/90 p-5 shadow-lg">
            <h3 className="mb-3 text-sm font-bold text-white">Swarm Decision Audit Log</h3>
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {swarmLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-sky-500/10 bg-navy-950/75 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-sky-300">{log.agent}</span>
                    <span className="text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
