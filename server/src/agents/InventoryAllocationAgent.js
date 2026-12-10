import { haversineDistanceKm } from '../services/geoUtils.js';

const ITEM_LOAD_WEIGHTS = {
  waterLiters: 0.4,
  foodPacks: 1.0,
  medicalKits: 2.5,
  shelterTents: 7.5,
  powerUnits: 45,
};

/**
 * AGENT 3: Inventory & Supply Allocation Agent
 * Protects mandatory depot safety buffers, prevents stockouts, and builds
 * disaster-aware cargo bundles fitted to the selected vehicle's capacity.
 */
export function runInventoryAllocationAgent(state) {
  const now = new Date().toISOString();
  const { depots } = state;

  let lowStockAlerts = 0;
  let operationalDepots = 0;

  for (const depot of depots) {
    if (depot.status === 'Operational') operationalDepots += 1;

    const itemKeys = Object.keys(depot.inventory);
    const totalCurrent = itemKeys.reduce((sum, k) => sum + depot.inventory[k] * ITEM_LOAD_WEIGHTS[k], 0);
    const maxBaseline = 85000 * 0.4 + 24000 + 3200 * 2.5 + 1850 * 7.5 + 72 * 45;
    depot.capacityPct = Math.min(100, Math.max(5, Math.round((totalCurrent / maxBaseline) * 90)));

    for (const key of itemKeys) {
      if (depot.inventory[key] <= depot.minReserve[key] * 1.15) {
        lowStockAlerts += 1;
      }
    }
  }

  const report = {
    agentId: 'InventoryAllocationAgent',
    name: 'Inventory & Supply Allocation Agent',
    status: lowStockAlerts > 0 ? 'Alerting' : 'Active',
    confidence: 96,
    lastRunAt: now,
    summary: `Audited ${operationalDepots} operational depots. ${lowStockAlerts} item reserve warning(s) detected; safety buffers enforced.`,
    metrics: {
      operationalDepots,
      lowStockAlerts,
      reserveCompliancePct: lowStockAlerts === 0 ? 100 : Math.max(60, 100 - lowStockAlerts * 8),
    },
  };

  return {
    report,
    log: {
      id: `LOG-${Date.now()}-INV`,
      timestamp: now,
      agent: 'InventoryAllocationAgent',
      level: lowStockAlerts > 0 ? 'warning' : 'info',
      message: `Depot audit complete across ${depots.length} hubs (${lowStockAlerts} low-stock threshold alerts).`,
    },
  };
}

/**
 * Computes dispatchable cargo from the closest well-stocked depot for a target zone & vehicle.
 */
export function allocateCargoForDispatch(depots, zone, deficit, vehicleCapacityUnits) {
  // Rank depots by distance to zone + stock availability
  const rankedDepots = depots
    .filter((d) => d.status === 'Operational')
    .map((depot) => {
      const distKm = haversineDistanceKm(depot.lat, depot.lng, zone.lat, zone.lng);
      const dispatchableWater = Math.max(0, depot.inventory.waterLiters - depot.minReserve.waterLiters);
      const dispatchableMed = Math.max(0, depot.inventory.medicalKits - depot.minReserve.medicalKits);
      const stockScore = dispatchableWater * 0.01 + dispatchableMed * 2;
      return { depot, distKm, stockScore };
    })
    .filter((entry) => entry.stockScore > 10)
    .sort((a, b) => a.distKm - b.distKm);

  if (rankedDepots.length === 0) {
    return null;
  }

  const chosenDepot = rankedDepots[0].depot;

  // Determine priority weights by disaster type
  const weights =
    zone.disasterType === 'Earthquake'
      ? { medicalKits: 0.35, powerUnits: 0.2, shelterTents: 0.2, waterLiters: 0.15, foodPacks: 0.1 }
      : zone.disasterType === 'Flood'
      ? { waterLiters: 0.32, foodPacks: 0.26, medicalKits: 0.2, shelterTents: 0.15, powerUnits: 0.07 }
      : { foodPacks: 0.3, waterLiters: 0.3, medicalKits: 0.2, shelterTents: 0.1, powerUnits: 0.1 };

  const cargo = {
    waterLiters: 0,
    foodPacks: 0,
    medicalKits: 0,
    shelterTents: 0,
    powerUnits: 0,
  };

  let remainingLoad = vehicleCapacityUnits;

  for (const key of Object.keys(weights)) {
    const dispatchable = Math.max(0, chosenDepot.inventory[key] - chosenDepot.minReserve[key]);
    const needed = deficit[key] || 0;
    if (dispatchable <= 0 || needed <= 0) continue;

    const budgetLoad = vehicleCapacityUnits * weights[key];
    const maxByBudget = Math.floor(budgetLoad / ITEM_LOAD_WEIGHTS[key]);
    const qty = Math.min(needed, dispatchable, maxByBudget);

    if (qty > 0) {
      cargo[key] = qty;
      remainingLoad -= qty * ITEM_LOAD_WEIGHTS[key];
    }
  }

  // Fill any unused vehicle capacity with remaining critical deficits (medical -> water -> food)
  for (const key of ['medicalKits', 'waterLiters', 'foodPacks', 'shelterTents', 'powerUnits']) {
    if (remainingLoad < ITEM_LOAD_WEIGHTS[key]) continue;
    const dispatchable = Math.max(0, chosenDepot.inventory[key] - chosenDepot.minReserve[key] - cargo[key]);
    const stillNeeded = Math.max(0, (deficit[key] || 0) - cargo[key]);
    const extra = Math.min(stillNeeded, dispatchable, Math.floor(remainingLoad / ITEM_LOAD_WEIGHTS[key]));
    if (extra > 0) {
      cargo[key] += extra;
      remainingLoad -= extra * ITEM_LOAD_WEIGHTS[key];
    }
  }

  const totalCargoItems = Object.values(cargo).reduce((s, v) => s + v, 0);
  if (totalCargoItems === 0) return null;

  return { depot: chosenDepot, cargo };
}
