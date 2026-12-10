import React, { useState } from 'react';
import { Calculator, Navigation, Plus, Send, Truck, Wrench, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { TacticalMap } from '../components/TacticalMap';

export function FleetPage({
  data,
  onCalculateRoute,
  onDispatchMission,
  onAddVehicle,
  onToggleVehicleStatus,
}) {
  const { vehicles, depots, zones, missions, weather } = data;

  const [selectedDepot, setSelectedDepot] = useState(depots[0]?.id || '');
  const [selectedZone, setSelectedZone] = useState(zones[0]?.id || '');
  const [selectedVehicle, setSelectedVehicle] = useState(
    vehicles.find((v) => v.status === 'Available')?.id || vehicles[0]?.id || ''
  );
  const [routeResult, setRouteResult] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [vehicleModal, setVehicleModal] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    callsign: '',
    type: 'Amphibious Carrier',
    homeDepotId: depots[0]?.id || 'DEPOT-HYD',
    capacityUnits: 8500,
  });

  const handleCalculate = async () => {
    setCalcLoading(true);
    try {
      const res = await onCalculateRoute({
        depotId: selectedDepot,
        zoneId: selectedZone,
        vehicleId: selectedVehicle,
      });
      setRouteResult(res);
    } finally {
      setCalcLoading(false);
    }
  };

  const handleDispatch = async () => {
    setDispatching(true);
    try {
      await onDispatchMission({
        depotId: selectedDepot,
        zoneId: selectedZone,
        vehicleId: selectedVehicle,
      });
      setRouteResult(null);
    } finally {
      setDispatching(false);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    await onAddVehicle(newVehicle);
    setVehicleModal(false);
    setNewVehicle({ ...newVehicle, callsign: '' });
  };

  return (
    <div className="space-y-6">
      {/* Interactive Route Calculator + Preview Map */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-sky-500/20 bg-navy-900/90 p-5 shadow-xl">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-300">
              AI Route & Dispatch Planner
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Evaluate obstacle avoidance, weather penalties, and vehicle suitability before dispatch.
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-slate-400">Origin Supply Depot</label>
              <select
                value={selectedDepot}
                onChange={(e) => setSelectedDepot(e.target.value)}
                className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
              >
                {depots.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Target Disaster Zone</label>
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} (Priority {z.priorityScore} • {z.roadAccess})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Emergency Vehicle</label>
              <select
                value={selectedVehicle}
                onChange={(e) => setSelectedVehicle(e.target.value)}
                className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.callsign} — {v.type} ({v.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCalculate}
                disabled={calcLoading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 py-2.5 font-semibold text-sky-200 transition hover:bg-sky-500/25"
              >
                <Navigation className="h-3.5 w-3.5" />
                {calcLoading ? 'Calculating...' : 'Calculate Route'}
              </button>
              <button
                onClick={handleDispatch}
                disabled={dispatching || (routeResult && !routeResult.evaluation?.eligible)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {dispatching ? 'Launching...' : 'Dispatch'}
              </button>
            </div>
          </div>

          {routeResult && (
            <div
              className={`mt-4 rounded-xl border p-3.5 text-xs ${
                routeResult.evaluation.eligible
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : 'border-rose-500/35 bg-rose-500/10'
              }`}
            >
              {routeResult.evaluation.eligible ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-bold text-emerald-300">
                    <span>Route Viable (Score {routeResult.evaluation.suitability})</span>
                    <span className="font-mono">
                      {routeResult.evaluation.distanceKm} km • {routeResult.evaluation.etaMinutes} min
                    </span>
                  </div>
                  <p className="text-slate-200">{routeResult.evaluation.routeNotes}</p>
                  <div className="text-[11px] text-slate-400">
                    Weather Multiplier: {routeResult.evaluation.weatherPenaltyFactor}x
                  </div>
                </div>
              ) : (
                <div className="text-rose-200">
                  <b>Incompatible Assignment:</b> {routeResult.evaluation.reason}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="xl:col-span-2">
          <TacticalMap
            zones={zones}
            depots={depots}
            vehicles={vehicles}
            missions={missions}
            weather={weather}
            heightClass="h-[395px]"
            previewRoute={routeResult?.evaluation?.eligible ? routeResult.evaluation : null}
          />
        </div>
      </div>

      {/* Fleet Registry Table */}
      <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/15 px-5 py-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Truck className="h-4 w-4 text-sky-400" /> Emergency Response Fleet ({vehicles.length})
            </h3>
            <p className="text-xs text-slate-400">
              Multi-modal trucks, amphibious carriers, medical vans, helicopters, and drones
            </p>
          </div>
          <button
            onClick={() => setVehicleModal(true)}
            className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400"
          >
            <Plus className="h-3.5 w-3.5" /> Commission Vehicle
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-500/15 bg-navy-950/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Callsign</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Capabilities</th>
                <th className="px-4 py-3">Fuel / Speed</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-navy-800/35">
                  <td className="px-4 py-3 font-mono font-bold text-sky-300">{v.callsign}</td>
                  <td className="px-4 py-3 text-slate-200">{v.type}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {v.floodCapable && (
                        <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] text-cyan-300">
                          Flood-Capable
                        </span>
                      )}
                      {v.aerial && (
                        <span className="rounded bg-purple-500/15 px-2 py-0.5 text-[10px] text-purple-300">
                          Aerial
                        </span>
                      )}
                      {v.allTerrain && (
                        <span className="rounded bg-slate-700/60 px-2 py-0.5 text-[10px] text-slate-300">
                          All-Terrain
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">
                    {v.fuelPct}% • {v.maxSpeedKmh} km/h
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={v.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {v.status !== 'En Route' ? (
                      <button
                        onClick={() =>
                          onToggleVehicleStatus(
                            v.id,
                            v.status === 'Available' ? 'Maintenance' : 'Available'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/20 bg-navy-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-sky-400/40 hover:text-white"
                      >
                        <Wrench className="h-3 w-3" />
                        {v.status === 'Available' ? 'Set Maintenance' : 'Mark Available'}
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] text-sky-400">
                        Mission {v.assignedMissionId}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Vehicle Modal */}
      {vehicleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-sky-500/30 bg-navy-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Commission New Fleet Unit</h3>
              <button
                onClick={() => setVehicleModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddVehicle} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Vehicle Callsign</label>
                <input
                  required
                  value={newVehicle.callsign}
                  onChange={(e) => setNewVehicle({ ...newVehicle, callsign: e.target.value })}
                  placeholder="e.g. AERO-CHOPPER-08"
                  className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Vehicle Class</label>
                <select
                  value={newVehicle.type}
                  onChange={(e) => setNewVehicle({ ...newVehicle, type: e.target.value })}
                  className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                >
                  <option value="Amphibious Carrier">Amphibious Carrier</option>
                  <option value="Relief Helicopter">Relief Helicopter</option>
                  <option value="Autonomous Cargo Drone">Autonomous Cargo Drone</option>
                  <option value="ICU Mobile Ambulance">ICU Mobile Ambulance</option>
                  <option value="Heavy Relief Truck">Heavy Relief Truck</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Home Staging Depot</label>
                <select
                  value={newVehicle.homeDepotId}
                  onChange={(e) => setNewVehicle({ ...newVehicle, homeDepotId: e.target.value })}
                  className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                >
                  {depots.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setVehicleModal(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 px-4 py-2 font-semibold text-white hover:bg-sky-400"
                >
                  Add to Fleet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
