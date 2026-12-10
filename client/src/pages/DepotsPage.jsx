import React, { useMemo, useState } from 'react';
import { AlertTriangle, PackagePlus, Warehouse, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusBadge } from '../components/StatusBadge';

const ITEM_LABELS = [
  { key: 'waterLiters', label: 'Potable Water (L)' },
  { key: 'foodPacks', label: 'Food Rations (Packs)' },
  { key: 'medicalKits', label: 'Trauma & Med Kits' },
  { key: 'shelterTents', label: 'Shelter Kits' },
  { key: 'powerUnits', label: 'Solar Power Units' },
];

export function DepotsPage({ depots, onRestockDepot }) {
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockForm, setRestockForm] = useState({
    waterLiters: 10000,
    foodPacks: 2500,
    medicalKits: 350,
    shelterTents: 150,
    powerUnits: 10,
  });
  const [submitting, setSubmitting] = useState(false);

  const chartData = useMemo(
    () =>
      depots.map((d) => ({
        name: d.name.split(' ').slice(0, 2).join(' '),
        Water_x100L: Math.round(d.inventory.waterLiters / 100),
        Food_x20: Math.round(d.inventory.foodPacks / 20),
        MedKits: d.inventory.medicalKits,
      })),
    [depots]
  );

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockTarget) return;
    setSubmitting(true);
    try {
      await onRestockDepot(restockTarget.id, restockForm);
      setRestockTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Depot Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {depots.map((depot) => {
          const lowItems = ITEM_LABELS.filter(
            (i) => depot.inventory[i.key] <= depot.minReserve[i.key] * 1.15
          );
          return (
            <div
              key={depot.id}
              className="flex flex-col justify-between rounded-2xl border border-sky-500/20 bg-navy-900/90 p-5 shadow-xl"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-sky-400">{depot.type}</div>
                    <h3 className="mt-0.5 text-base font-bold text-white">{depot.name}</h3>
                  </div>
                  <StatusBadge status={depot.status} />
                </div>

                {lowItems.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Low buffer warning: {lowItems.map((i) => i.label).join(', ')}
                  </div>
                )}

                <div className="mt-4 space-y-3">
                  {ITEM_LABELS.map((item) => {
                    const current = depot.inventory[item.key];
                    const reserve = depot.minReserve[item.key];
                    const ratio = Math.min(100, Math.round((current / (reserve * 5)) * 100));
                    const isLow = current <= reserve * 1.15;
                    return (
                      <div key={item.key}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">{item.label}</span>
                          <span className="font-mono text-white">
                            {current.toLocaleString()}{' '}
                            <span className="text-[10px] text-slate-500">
                              (min {reserve.toLocaleString()})
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-navy-950">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isLow ? 'bg-amber-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${Math.max(8, ratio)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-sky-500/15 pt-4">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Warehouse className="h-3.5 w-3.5 text-sky-400" />
                  Load: <b className="text-slate-200">{depot.capacityPct}%</b>
                </span>
                <button
                  onClick={() => setRestockTarget(depot)}
                  className="flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
                >
                  <PackagePlus className="h-3.5 w-3.5" /> Restock
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inventory Comparison Chart */}
      <div className="rounded-2xl border border-sky-500/15 bg-navy-900/85 p-5 shadow-xl">
        <h3 className="text-sm font-bold text-white">Cross-Depot Stock Distribution</h3>
        <p className="mb-4 text-xs text-slate-400">
          Comparative inventory readiness across command and forward hubs
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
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
              <Bar dataKey="Water_x100L" name="Water (x100L)" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Food_x20" name="Food (x20)" fill="#818cf8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="MedKits" name="Medical Kits" fill="#34d399" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Restock Modal */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-sky-500/30 bg-navy-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Restock {restockTarget.name}</h3>
              <button
                onClick={() => setRestockTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRestockSubmit} className="mt-4 space-y-3 text-xs">
              {ITEM_LABELS.map((item) => (
                <div key={item.key}>
                  <label className="mb-1 block text-slate-400">Add {item.label}</label>
                  <input
                    type="number"
                    min="0"
                    value={restockForm[item.key]}
                    onChange={(e) =>
                      setRestockForm({ ...restockForm, [item.key]: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-sky-500/20 bg-navy-950 px-3 py-2 text-white"
                  />
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-slate-300 hover:bg-navy-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-500 px-4 py-2 font-semibold text-white hover:bg-sky-400"
                >
                  {submitting ? 'Updating...' : 'Confirm Restock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
