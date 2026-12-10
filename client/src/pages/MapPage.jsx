import React from 'react';
import { Navigation, ShieldAlert } from 'lucide-react';
import { TacticalMap } from '../components/TacticalMap';
import { StatusBadge } from '../components/StatusBadge';

export function MapPage({ data }) {
  const { zones, depots, vehicles, missions, weather } = data;
  const activeMissions = missions.filter((m) => m.status === 'En Route');
  const topZones = zones.slice().sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
      <div className="xl:col-span-3">
        <TacticalMap
          zones={zones}
          depots={depots}
          vehicles={vehicles}
          missions={missions}
          weather={weather}
          heightClass="h-[620px]"
        />
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-sky-500/15 bg-navy-900/90 p-4 shadow-lg">
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Navigation className="h-4 w-4" /> Active Relief Corridors ({activeMissions.length})
          </h3>

          {activeMissions.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              No convoys currently en route. Click &ldquo;Run Swarm Cycle&rdquo; to dispatch.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {activeMissions.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-sky-500/15 bg-navy-950/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sky-300">{m.vehicleCallsign}</span>
                    <span className="font-mono text-emerald-300">ETA {m.etaMinutes}m</span>
                  </div>
                  <div className="mt-1 font-medium text-white">{m.zoneName}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{m.routeNotes}</div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${m.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-sky-500/15 bg-navy-900/90 p-4 shadow-lg">
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
            <ShieldAlert className="h-4 w-4" /> Priority Triage Queue
          </h3>
          <div className="mt-3 space-y-2.5">
            {topZones.map((zone) => (
              <div
                key={zone.id}
                className="flex items-center justify-between rounded-xl border border-sky-500/10 bg-navy-950/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate font-semibold text-slate-200">{zone.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {zone.disasterType} • {zone.roadAccess}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-sky-300">{zone.priorityScore}</div>
                  <StatusBadge status={zone.severity} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
