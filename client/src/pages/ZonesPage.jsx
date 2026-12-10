import React, { useMemo, useState } from 'react';
import { MapPin, Plus, Search, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

export function ZonesPage({ zones, onAddZone }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    sector: 'East Corridor',
    disasterType: 'Flood',
    lat: 17.39,
    lng: 78.79,
    populationAffected: 8500,
    medicalUrgency: 82,
    infrastructureDamage: 70,
    roadAccess: 'Restricted',
    waterLiters: 12000,
    foodPacks: 3000,
    medicalKits: 400,
  });

  const filtered = useMemo(() => {
    return zones
      .filter((z) => {
        const matchSearch =
          z.name.toLowerCase().includes(search.toLowerCase()) ||
          z.sector.toLowerCase().includes(search.toLowerCase()) ||
          z.id.toLowerCase().includes(search.toLowerCase());
        const matchType = filterType === 'All' || z.disasterType === filterType;
        return matchSearch && matchType;
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [zones, search, filterType]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onAddZone(form);
      setModalOpen(false);
      setForm((prev) => ({ ...prev, name: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/15 bg-navy-900/85 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search zone or sector..."
              className="w-64 rounded-xl border border-sky-500/20 bg-navy-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="All">All Disasters</option>
            <option value="Flood">Flood</option>
            <option value="Earthquake">Earthquake</option>
            <option value="Supply Disruption">Supply Disruption</option>
            <option value="Natural Disaster">Natural Disaster</option>
          </select>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" /> Register Disaster Zone
        </button>
      </div>

      {/* Zones Table */}
      <div className="overflow-hidden rounded-2xl border border-sky-500/15 bg-navy-900/85 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-500/15 bg-navy-950/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Zone & Sector</th>
                <th className="px-4 py-3.5">Disaster</th>
                <th className="px-4 py-3.5">AI Priority</th>
                <th className="px-4 py-3.5">Population</th>
                <th className="px-4 py-3.5">Road Access</th>
                <th className="px-4 py-3.5">Remaining Deficit</th>
                <th className="px-4 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-500/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No affected locations match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((z) => {
                  const remWater = Math.max(0, z.needs.waterLiters - z.fulfilled.waterLiters);
                  const remFood = Math.max(0, z.needs.foodPacks - z.fulfilled.foodPacks);
                  const remMed = Math.max(0, z.needs.medicalKits - z.fulfilled.medicalKits);
                  return (
                    <tr key={z.id} className="transition hover:bg-navy-800/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-sky-400" />
                          <div>
                            <div className="font-semibold text-white">{z.name}</div>
                            <div className="font-mono text-[11px] text-slate-400">
                              {z.id} • {z.sector}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-200">{z.disasterType}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-sky-300">
                            {z.priorityScore}
                          </span>
                          <StatusBadge status={z.severity} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-200">
                        {z.populationAffected.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={z.roadAccess} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-300">
                        {remWater.toLocaleString()}L water • {remFood.toLocaleString()} food • {remMed}{' '}
                        med
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={z.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Zone Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-sky-500/30 bg-navy-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Register New Disaster Zone</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-slate-400">Zone Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Ibrahimpatnam Tank Breach"
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Disaster Type</label>
                  <select
                    value={form.disasterType}
                    onChange={(e) => setForm({ ...form, disasterType: e.target.value })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  >
                    <option value="Flood">Flood</option>
                    <option value="Earthquake">Earthquake</option>
                    <option value="Supply Disruption">Supply Disruption</option>
                    <option value="Natural Disaster">Natural Disaster</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Road Access</label>
                  <select
                    value={form.roadAccess}
                    onChange={(e) => setForm({ ...form, roadAccess: e.target.value })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  >
                    <option value="Flooded">Flooded</option>
                    <option value="Damaged">Damaged</option>
                    <option value="Restricted">Restricted</option>
                    <option value="Clear">Clear</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Latitude</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Longitude</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Population Affected</label>
                  <input
                    type="number"
                    value={form.populationAffected}
                    onChange={(e) => setForm({ ...form, populationAffected: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Medical Urgency (1-100)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={form.medicalUrgency}
                    onChange={(e) => setForm({ ...form, medicalUrgency: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-slate-300 hover:bg-navy-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-500 px-4 py-2 font-semibold text-white hover:bg-sky-400 disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Add & Assess Zone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
