import React, { useMemo } from 'react';
import {
  Activity,
  AlertOctagon,
  Bot,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  PackageCheck,
  Sparkles,
  Truck,
  Users,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusBadge } from '../components/StatusBadge';
import { TacticalMap } from '../components/TacticalMap';

const PIE_COLORS = ['#f43f5e', '#f59e0b', '#38bdf8', '#10b981'];

export function OverviewPage({ data, onNavigate }) {
  const { kpis, weather, zones, depots, vehicles, missions, agentReports, swarmLogs, latestBriefing } = data;

  const supplyVsDemandData = useMemo(() => {
    const totals = {
      water: { stock: 0, deficit: 0 },
      food: { stock: 0, deficit: 0 },
      med: { stock: 0, deficit: 0 },
      shelter: { stock: 0, deficit: 0 },
    };
    for (const d of depots) {
      totals.water.stock += Math.round(d.inventory.waterLiters / 100);
      totals.food.stock += Math.round(d.inventory.foodPacks / 20);
      totals.med.stock += d.inventory.medicalKits;
      totals.shelter.stock += d.inventory.shelterTents;
    }
    for (const z of zones) {
      totals.water.deficit += Math.round(Math.max(0, z.needs.waterLiters - z.fulfilled.waterLiters) / 100);
      totals.food.deficit += Math.round(Math.max(0, z.needs.foodPacks - z.fulfilled.foodPacks) / 20);
      totals.med.deficit += Math.max(0, z.needs.medicalKits - z.fulfilled.medicalKits);
      totals.shelter.deficit += Math.max(0, z.needs.shelterTents - z.fulfilled.shelterTents);
    }
    return [
      { category: 'Water (x100L)', Available: totals.water.stock, Deficit: totals.water.deficit },
      { category: 'Food (x20)', Available: totals.food.stock, Deficit: totals.food.deficit },
      { category: 'Med Kits', Available: totals.med.stock, Deficit: totals.med.deficit },
      { category: 'Shelters', Available: totals.shelter.stock, Deficit: totals.shelter.deficit },
    ];
  }, [depots, zones]);

  const severityBreakdown = useMemo(() => {
    const counts = { Critical: 0, High: 0, Moderate: 0, Low: 0 };
    for (const z of zones) counts[z.severity] = (counts[z.severity] || 0) + 1;
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [zones]);

  const metricCards = [
    {
      label: 'Affected Population',
      value: kpis.totalAffected.toLocaleString(),
      sub: `${kpis.criticalZones} critical priority zones`,
      icon: Users,
      accent: 'text-rose-400 bg-rose-500/15 border-rose-500/25',
    },
    {
      label: 'Active Fleet Missions',
      value: `${kpis.activeMissionsCount} / ${kpis.totalVehiclesCount}`,
      sub: `${kpis.availableVehiclesCount} vehicles ready`,
      icon: Truck,
      accent: 'text-sky-400 bg-sky-500/15 border-sky-500/25',
    },
    {
      label: 'Demand Fulfilled',
      value: `${kpis.fulfillmentPct}%`,
      sub: `${kpis.completedMissionsCount} deliveries completed`,
      icon: PackageCheck,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
    },
    {
      label: 'Avg Convoy ETA',
      value: kpis.avgEtaMinutes > 0 ? `${kpis.avgEtaMinutes} min` : 'Standby',
      sub: `Wind ${weather.windSpeedKmh} km/h • Rain ${weather.rainfallMmHr} mm/hr`,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-lg transition hover:border-sky-400/35"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold text-white">{card.value}</p>
                  <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
                </div>
                <div className={`rounded-xl border p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Executive AI Briefing + Live Weather Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-sky-500/25 bg-gradient-to-br from-navy-900 via-navy-900 to-sky-950/40 p-5 shadow-lg lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-sky-300">
                Swarm Executive Situation Briefing
              </h2>
            </div>
            <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11px] text-sky-300">
              {latestBriefing?.source || 'Rule-Based Swarm Synthesizer'}
            </span>
          </div>

          <h3 className="mt-3 text-base font-semibold text-white">{latestBriefing?.headline}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{latestBriefing?.summary}</p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(latestBriefing?.recommendations || []).map((rec, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-sky-500/15 bg-navy-950/65 p-2.5 text-xs text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Atmospheric & Seismic Snapshot */}
        <div className="flex flex-col justify-between rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Weather & Hazard Telemetry
            </h2>
            <StatusBadge status={weather.floodAlertLevel} />
          </div>

          <div className="my-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-sky-500/10 bg-navy-950/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <CloudRain className="h-3.5 w-3.5 text-sky-400" /> Rainfall
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {weather.rainfallMmHr} <span className="text-xs font-normal text-slate-400">mm/hr</span>
              </div>
            </div>
            <div className="rounded-xl border border-sky-500/10 bg-navy-950/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Wind className="h-3.5 w-3.5 text-cyan-400" /> Wind Speed
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {weather.windSpeedKmh} <span className="text-xs font-normal text-slate-400">km/h</span>
              </div>
            </div>
            <div className="rounded-xl border border-sky-500/10 bg-navy-950/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Activity className="h-3.5 w-3.5 text-amber-400" /> Seismic
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {weather.seismicMagnitude} <span className="text-xs font-normal text-slate-400">M</span>
              </div>
            </div>
            <div className="rounded-xl border border-sky-500/10 bg-navy-950/70 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <AlertOctagon className="h-3.5 w-3.5 text-rose-400" /> Blocked Roads
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {weather.blockedCorridors.length}{' '}
                <span className="text-xs font-normal text-slate-400">links</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('swarm')}
            className="w-full rounded-xl border border-sky-500/25 bg-navy-800/70 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/15"
          >
            Adjust Simulated Weather & Inspect Swarm →
          </button>
        </div>
      </div>

      {/* Tactical Map + Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-200">
              <Compass className="h-4 w-4 text-sky-400" />
              Live Operations Theater (OpenStreetMap)
            </h2>
            <button
              onClick={() => onNavigate('map')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              Expand Full Map →
            </button>
          </div>
          <TacticalMap
            zones={zones}
            depots={depots}
            vehicles={vehicles}
            missions={missions}
            weather={weather}
            heightClass="h-[380px]"
          />
        </div>

        {/* Agent Activity & Severity Breakdown */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-4 shadow-lg">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Zone Severity Distribution
              </h3>
              <span className="font-mono text-xs text-slate-400">{zones.length} Zones</span>
            </div>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={60}
                    paddingAngle={4}
                  >
                    {severityBreakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d1832',
                      borderColor: 'rgba(56,189,248,0.25)',
                      borderRadius: '0.75rem',
                      color: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-3 text-[11px] text-slate-300">
              {severityBreakdown.map((item, idx) => (
                <span key={item.name} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}: <b>{item.value}</b>
                </span>
              ))}
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-sky-500/15 bg-navy-900/85 p-4 shadow-lg">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Bot className="h-4 w-4 text-sky-400" /> 5-Agent Swarm Status
              </h3>
              <button
                onClick={() => onNavigate('swarm')}
                className="text-[11px] font-medium text-sky-400 hover:underline"
              >
                Inspect
              </button>
            </div>
            <div className="space-y-2">
              {agentReports.map((agent) => (
                <div
                  key={agent.agentId}
                  className="flex items-center justify-between rounded-xl border border-sky-500/10 bg-navy-950/60 px-3 py-2"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-semibold text-slate-200">{agent.name}</div>
                    <div className="truncate text-[11px] text-slate-400">{agent.summary}</div>
                  </div>
                  <StatusBadge status={agent.status} className="shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weather Severity vs Fulfillment */}
        <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Hazard Severity vs. Relief Fulfillment
              </h3>
              <p className="text-xs text-slate-400">
                Live telemetry across simulation cycles
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weather.telemetryHistory}>
                <defs>
                  <linearGradient id="sevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fulGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1832',
                    borderColor: 'rgba(56,189,248,0.25)',
                    borderRadius: '0.75rem',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="severityIndex"
                  name="Hazard Index"
                  stroke="#f43f5e"
                  fill="url(#sevGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="demandFulfilledPct"
                  name="Fulfilled %"
                  stroke="#38bdf8"
                  fill="url(#fulGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Depot Stock vs Zone Deficit */}
        <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-lg">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">
              Depot Supply Capacity vs. Unmet Zone Deficit
            </h3>
            <p className="text-xs text-slate-400">
              Aggregated inventory compared against remaining zone requirements
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplyVsDemandData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="category" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1832',
                    borderColor: 'rgba(56,189,248,0.25)',
                    borderRadius: '0.75rem',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Available" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Deficit" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Swarm Log Stream */}
      <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Recent Autonomous Swarm Decisions</h3>
          <button
            onClick={() => onNavigate('swarm')}
            className="text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            View All Logs →
          </button>
        </div>
        <div className="space-y-2">
          {swarmLogs.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/10 bg-navy-950/60 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    log.level === 'critical'
                      ? 'bg-rose-400'
                      : log.level === 'warning'
                      ? 'bg-amber-400'
                      : log.level === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-sky-400'
                  }`}
                />
                <span className="font-mono font-semibold text-sky-300">{log.agent}</span>
                <span className="text-slate-300">{log.message}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
