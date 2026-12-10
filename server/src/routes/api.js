import express from 'express';
import { getRepository } from '../repositories/index.js';
import { runSwarmCoordinationCycle } from '../agents/SwarmCoordinatorAgent.js';
import { runWeatherHazardAgent } from '../agents/WeatherHazardAgent.js';
import { runDamageAssessmentAgent } from '../agents/DamageAssessmentAgent.js';
import { allocateCargoForDispatch, runInventoryAllocationAgent } from '../agents/InventoryAllocationAgent.js';
import { evaluateVehicleRoute } from '../agents/FleetRoutingAgent.js';
import { getAiCapabilityStatus } from '../services/geminiService.js';
import { interpolateAlongWaypoints } from '../services/geoUtils.js';

const router = express.Router();
const repo = getRepository();

function computeKpis(state) {
  const totalAffected = state.zones.reduce((s, z) => s + z.populationAffected, 0);
  const criticalZones = state.zones.filter((z) => z.severity === 'Critical' && z.status !== 'Stabilized').length;
  const activeMissions = state.missions.filter((m) => m.status === 'En Route');
  const completedMissions = state.missions.filter((m) => m.status === 'Completed').length;

  const totalWater = state.depots.reduce((s, d) => s + d.inventory.waterLiters, 0);
  const totalFood = state.depots.reduce((s, d) => s + d.inventory.foodPacks, 0);
  const totalMed = state.depots.reduce((s, d) => s + d.inventory.medicalKits, 0);
  const totalShelter = state.depots.reduce((s, d) => s + d.inventory.shelterTents, 0);

  const avgEta =
    activeMissions.length > 0
      ? Math.round(activeMissions.reduce((s, m) => s + m.etaMinutes, 0) / activeMissions.length)
      : 0;

  let totalNeed = 0;
  let totalFulfilled = 0;
  for (const z of state.zones) {
    totalNeed +=
      z.needs.waterLiters + z.needs.foodPacks + z.needs.medicalKits + z.needs.shelterTents + z.needs.powerUnits;
    totalFulfilled +=
      z.fulfilled.waterLiters +
      z.fulfilled.foodPacks +
      z.fulfilled.medicalKits +
      z.fulfilled.shelterTents +
      z.fulfilled.powerUnits;
  }
  const fulfillmentPct = totalNeed > 0 ? Math.min(100, Math.round((totalFulfilled / totalNeed) * 100)) : 100;

  return {
    totalAffected,
    criticalZones,
    activeMissionsCount: activeMissions.length,
    completedMissionsCount: completedMissions,
    availableVehiclesCount: state.vehicles.filter((v) => v.status === 'Available').length,
    totalVehiclesCount: state.vehicles.length,
    avgEtaMinutes: avgEta,
    fulfillmentPct,
    stockTotals: {
      waterLiters: totalWater,
      foodPacks: totalFood,
      medicalKits: totalMed,
      shelterTents: totalShelter,
    },
  };
}

router.get('/health', async (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ReliefSwarm AI Command Backend',
    storageEngine: (process.env.STORAGE_ENGINE || 'json').toLowerCase(),
    ai: getAiCapabilityStatus(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/ai/status', (_req, res) => {
  res.json(getAiCapabilityStatus());
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const state = await repo.getState();
    res.json({
      ...state,
      kpis: computeKpis(state),
      ai: getAiCapabilityStatus(),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/swarm/run', async (req, res, next) => {
  try {
    const maxDispatches = Number(req.body?.maxDispatches) || 2;
    const current = await repo.getState();
    const { state, cycleSummary } = await runSwarmCoordinationCycle(current, { maxDispatches });
    await repo.saveState(state);

    res.json({
      cycleSummary,
      state: {
        ...state,
        kpis: computeKpis(state),
        ai: getAiCapabilityStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/scenarios/trigger', async (req, res, next) => {
  try {
    const { scenario } = req.body || {};

    if (scenario === 'reset') {
      const fresh = await repo.resetState();
      return res.json({
        message: 'Operations theater reset to baseline scenario.',
        state: { ...fresh, kpis: computeKpis(fresh), ai: getAiCapabilityStatus() },
      });
    }

    const updated = await repo.updateState(async (state) => {
      const now = new Date().toISOString();

      if (scenario === 'flood') {
        state.meta.activeScenario = 'Category-4 Flash Flood Surge';
        state.weather.rainfallMmHr = 108;
        state.weather.windSpeedKmh = 72;
        state.weather.visibilityKm = 1.9;
        state.weather.seismicMagnitude = 1.8;

        if (!state.zones.some((z) => z.id === 'ZONE-107')) {
          state.zones.unshift({
            id: 'ZONE-107',
            name: 'Musi Downstream Lowlands',
            sector: 'South-East Basin',
            disasterType: 'Flood',
            lat: 17.285,
            lng: 78.842,
            populationAffected: 18600,
            medicalUrgency: 88,
            infrastructureDamage: 81,
            roadAccess: 'Flooded',
            priorityScore: 93,
            severity: 'Critical',
            status: 'Awaiting Dispatch',
            needs: { waterLiters: 22000, foodPacks: 5400, medicalKits: 680, shelterTents: 460, powerUnits: 16 },
            fulfilled: { waterLiters: 0, foodPacks: 0, medicalKits: 0, shelterTents: 0, powerUnits: 0 },
            lastAssessedAt: now,
          });
        }
        state.swarmLogs.unshift({
          id: `LOG-${Date.now()}-SCN`,
          timestamp: now,
          agent: 'WeatherHazardAgent',
          level: 'critical',
          message: 'SCENARIO TRIGGERED: Flash Flood Surge (108 mm/hr). New breach reported at Musi Downstream Lowlands.',
        });
      } else if (scenario === 'earthquake') {
        state.meta.activeScenario = 'Magnitude 6.8 Seismic Event';
        state.weather.seismicMagnitude = 6.8;
        state.weather.rainfallMmHr = 18;
        state.weather.windSpeedKmh = 28;
        state.weather.visibilityKm = 6.4;

        if (!state.zones.some((z) => z.id === 'ZONE-108')) {
          state.zones.unshift({
            id: 'ZONE-108',
            name: 'Shadnagar Faultline Sector',
            sector: 'South Corridor',
            disasterType: 'Earthquake',
            lat: 17.071,
            lng: 78.208,
            populationAffected: 16400,
            medicalUrgency: 97,
            infrastructureDamage: 92,
            roadAccess: 'Damaged',
            priorityScore: 95,
            severity: 'Critical',
            status: 'Awaiting Dispatch',
            needs: { waterLiters: 14000, foodPacks: 3800, medicalKits: 1150, shelterTents: 540, powerUnits: 28 },
            fulfilled: { waterLiters: 0, foodPacks: 0, medicalKits: 0, shelterTents: 0, powerUnits: 0 },
            lastAssessedAt: now,
          });
        }
        state.swarmLogs.unshift({
          id: `LOG-${Date.now()}-SCN`,
          timestamp: now,
          agent: 'DamageAssessmentAgent',
          level: 'critical',
          message: 'SCENARIO TRIGGERED: 6.8M Earthquake near Shadnagar. Trauma medical demand spiked.',
        });
      } else if (scenario === 'disruption') {
        state.meta.activeScenario = 'Major Supply Chain Corridor Blockade';
        state.weather.windSpeedKmh = 64;
        state.weather.rainfallMmHr = 52;
        if (!state.weather.blockedCorridors.some((b) => b.id === 'BLK-03')) {
          state.weather.blockedCorridors.push({
            id: 'BLK-03',
            name: 'ORR Eastern Interchange Gridlock',
            lat: 17.392,
            lng: 78.618,
            reason: 'Bridge structural inspection & tanker jackknife blockage',
            severity: 'Critical',
          });
        }
        for (const zone of state.zones) {
          if (zone.status !== 'Stabilized') {
            zone.needs.foodPacks += 600;
            zone.needs.waterLiters += 2000;
          }
        }
        state.swarmLogs.unshift({
          id: `LOG-${Date.now()}-SCN`,
          timestamp: now,
          agent: 'SwarmCoordinatorAgent',
          level: 'warning',
          message: 'SCENARIO TRIGGERED: ORR Eastern Interchange blocked. Supply deficits surged across active sectors.',
        });
      }

      const { state: coordinated } = await runSwarmCoordinationCycle(state, { maxDispatches: 2 });
      return coordinated;
    });

    res.json({
      message: `Scenario "${scenario}" activated and coordinated by swarm.`,
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/weather', async (req, res, next) => {
  try {
    const { rainfallMmHr, windSpeedKmh, seismicMagnitude, visibilityKm } = req.body || {};

    const updated = await repo.updateState(async (state) => {
      if (rainfallMmHr !== undefined) state.weather.rainfallMmHr = Number(rainfallMmHr);
      if (windSpeedKmh !== undefined) state.weather.windSpeedKmh = Number(windSpeedKmh);
      if (seismicMagnitude !== undefined) state.weather.seismicMagnitude = Number(seismicMagnitude);
      if (visibilityKm !== undefined) state.weather.visibilityKm = Number(visibilityKm);

      const wx = runWeatherHazardAgent(state);
      const dmg = runDamageAssessmentAgent(state, wx.context);
      state.agentReports = state.agentReports.map((r) =>
        r.agentId === wx.report.agentId
          ? wx.report
          : r.agentId === dmg.report.agentId
          ? dmg.report
          : r
      );
      state.swarmLogs = [wx.log, ...state.swarmLogs].slice(0, 40);
      return state;
    });

    res.json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/zones', async (_req, res, next) => {
  try {
    const state = await repo.getState();
    res.json(state.zones);
  } catch (err) {
    next(err);
  }
});

router.post('/zones', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || body.lat === undefined || body.lng === undefined) {
      return res.status(400).json({ error: 'name, lat, and lng are required.' });
    }

    const updated = await repo.updateState((state) => {
      const now = new Date().toISOString();
      const newZone = {
        id: `ZONE-${Math.floor(200 + Math.random() * 799)}`,
        name: String(body.name).trim(),
        sector: body.sector || 'Custom Incident Sector',
        disasterType: body.disasterType || 'Flood',
        lat: Number(body.lat),
        lng: Number(body.lng),
        populationAffected: Number(body.populationAffected) || 5000,
        medicalUrgency: Number(body.medicalUrgency) || 75,
        infrastructureDamage: Number(body.infrastructureDamage) || 65,
        roadAccess: body.roadAccess || 'Restricted',
        priorityScore: 75,
        severity: 'High',
        status: 'Awaiting Dispatch',
        needs: {
          waterLiters: Number(body.waterLiters) || 8000,
          foodPacks: Number(body.foodPacks) || 2200,
          medicalKits: Number(body.medicalKits) || 350,
          shelterTents: Number(body.shelterTents) || 180,
          powerUnits: Number(body.powerUnits) || 8,
        },
        fulfilled: { waterLiters: 0, foodPacks: 0, medicalKits: 0, shelterTents: 0, powerUnits: 0 },
        lastAssessedAt: now,
      };

      state.zones.unshift(newZone);
      const wx = runWeatherHazardAgent(state);
      const dmg = runDamageAssessmentAgent(state, wx.context);
      state.agentReports = state.agentReports.map((r) =>
        r.agentId === dmg.report.agentId ? dmg.report : r
      );
      state.swarmLogs.unshift({
        id: `LOG-${Date.now()}-NEWZ`,
        timestamp: now,
        agent: 'DamageAssessmentAgent',
        level: 'warning',
        message: `New incident registered: ${newZone.name} (${newZone.disasterType}, ${newZone.populationAffected.toLocaleString()} affected).`,
      });
      return state;
    });

    res.status(201).json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/depots/:id/restock', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { waterLiters = 0, foodPacks = 0, medicalKits = 0, shelterTents = 0, powerUnits = 0 } = req.body || {};

    const updated = await repo.updateState((state) => {
      const depot = state.depots.find((d) => d.id === id);
      if (!depot) throw Object.assign(new Error('Depot not found'), { status: 404 });

      depot.inventory.waterLiters += Math.max(0, Number(waterLiters));
      depot.inventory.foodPacks += Math.max(0, Number(foodPacks));
      depot.inventory.medicalKits += Math.max(0, Number(medicalKits));
      depot.inventory.shelterTents += Math.max(0, Number(shelterTents));
      depot.inventory.powerUnits += Math.max(0, Number(powerUnits));

      const inv = runInventoryAllocationAgent(state);
      state.agentReports = state.agentReports.map((r) =>
        r.agentId === inv.report.agentId ? inv.report : r
      );
      state.swarmLogs.unshift({
        id: `LOG-${Date.now()}-RST`,
        timestamp: new Date().toISOString(),
        agent: 'InventoryAllocationAgent',
        level: 'success',
        message: `Restocked ${depot.name}: +${waterLiters}L water, +${foodPacks} food, +${medicalKits} med kits.`,
      });
      return state;
    });

    res.json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/vehicles', async (req, res, next) => {
  try {
    const { callsign, type, homeDepotId, capacityUnits, maxSpeedKmh } = req.body || {};
    if (!callsign || !type) {
      return res.status(400).json({ error: 'callsign and type are required.' });
    }

    const updated = await repo.updateState((state) => {
      const homeDepot = state.depots.find((d) => d.id === homeDepotId) || state.depots[0];
      const lower = type.toLowerCase();
      const vehicle = {
        id: `VEH-${Math.floor(10 + Math.random() * 89)}`,
        callsign: String(callsign).trim().toUpperCase(),
        type,
        homeDepotId: homeDepot.id,
        lat: homeDepot.lat,
        lng: homeDepot.lng,
        status: 'Available',
        fuelPct: 100,
        maxSpeedKmh: Number(maxSpeedKmh) || (lower.includes('heli') ? 190 : lower.includes('drone') ? 110 : 65),
        allTerrain: !lower.includes('heavy'),
        floodCapable: lower.includes('amphib') || lower.includes('heli') || lower.includes('drone'),
        aerial: lower.includes('heli') || lower.includes('drone'),
        capacityUnits: Number(capacityUnits) || 6000,
        assignedMissionId: null,
      };
      state.vehicles.push(vehicle);
      state.swarmLogs.unshift({
        id: `LOG-${Date.now()}-VEH`,
        timestamp: new Date().toISOString(),
        agent: 'FleetRoutingAgent',
        level: 'info',
        message: `Fleet unit ${vehicle.callsign} (${vehicle.type}) commissioned at ${homeDepot.name}.`,
      });
      return state;
    });

    res.status(201).json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/vehicles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const updated = await repo.updateState((state) => {
      const vehicle = state.vehicles.find((v) => v.id === id);
      if (!vehicle) throw Object.assign(new Error('Vehicle not found'), { status: 404 });
      if (vehicle.status === 'En Route') {
        throw Object.assign(new Error('Cannot change status of a vehicle currently En Route.'), { status: 409 });
      }
      if (status === 'Available' || status === 'Maintenance') {
        vehicle.status = status;
        if (status === 'Available') vehicle.fuelPct = 95;
      }
      return state;
    });

    res.json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/routes/calculate', async (req, res, next) => {
  try {
    const { depotId, zoneId, vehicleId } = req.body || {};
    const state = await repo.getState();

    const depot = state.depots.find((d) => d.id === depotId);
    const zone = state.zones.find((z) => z.id === zoneId);
    const vehicle = state.vehicles.find((v) => v.id === vehicleId);

    if (!depot || !zone || !vehicle) {
      return res.status(404).json({ error: 'Valid depotId, zoneId, and vehicleId are required.' });
    }

    const wx = runWeatherHazardAgent(state);
    const evaluation = evaluateVehicleRoute(vehicle, depot, zone, state.weather, wx.context);

    res.json({
      depot: { id: depot.id, name: depot.name },
      zone: { id: zone.id, name: zone.name, roadAccess: zone.roadAccess, priorityScore: zone.priorityScore },
      vehicle: { id: vehicle.id, callsign: vehicle.callsign, type: vehicle.type },
      evaluation,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/missions/dispatch', async (req, res, next) => {
  try {
    const { depotId, zoneId, vehicleId } = req.body || {};

    const updated = await repo.updateState((state) => {
      const depot = state.depots.find((d) => d.id === depotId);
      const zone = state.zones.find((z) => z.id === zoneId);
      const vehicle = state.vehicles.find((v) => v.id === vehicleId);

      if (!depot || !zone || !vehicle) {
        throw Object.assign(new Error('Invalid depot, zone, or vehicle selection.'), { status: 404 });
      }
      if (vehicle.status !== 'Available') {
        throw Object.assign(new Error(`Vehicle ${vehicle.callsign} is currently ${vehicle.status}.`), { status: 409 });
      }

      const wx = runWeatherHazardAgent(state);
      const routeEval = evaluateVehicleRoute(vehicle, depot, zone, state.weather, wx.context);
      if (!routeEval.eligible) {
        throw Object.assign(new Error(routeEval.reason), { status: 400 });
      }

      const deficit = {
        waterLiters: Math.max(500, zone.needs.waterLiters - zone.fulfilled.waterLiters),
        foodPacks: Math.max(150, zone.needs.foodPacks - zone.fulfilled.foodPacks),
        medicalKits: Math.max(40, zone.needs.medicalKits - zone.fulfilled.medicalKits),
        shelterTents: Math.max(20, zone.needs.shelterTents - zone.fulfilled.shelterTents),
        powerUnits: Math.max(1, zone.needs.powerUnits - zone.fulfilled.powerUnits),
      };

      const alloc = allocateCargoForDispatch([depot], zone, deficit, vehicle.capacityUnits);
      if (!alloc) {
        throw Object.assign(new Error(`Insufficient dispatchable stock above safety reserve at ${depot.name}.`), {
          status: 409,
        });
      }

      for (const key of Object.keys(alloc.cargo)) {
        depot.inventory[key] = Math.max(0, depot.inventory[key] - alloc.cargo[key]);
      }

      const now = new Date().toISOString();
      const missionId = `MIS-${Math.floor(300 + Math.random() * 699)}`;
      const mission = {
        id: missionId,
        zoneId: zone.id,
        zoneName: zone.name,
        depotId: depot.id,
        depotName: depot.name,
        vehicleId: vehicle.id,
        vehicleCallsign: vehicle.callsign,
        vehicleType: vehicle.type,
        status: 'En Route',
        progressPct: 10,
        distanceKm: routeEval.distanceKm,
        etaMinutes: routeEval.etaMinutes,
        weatherPenaltyFactor: routeEval.weatherPenaltyFactor,
        routeNotes: routeEval.routeNotes,
        waypoints: routeEval.waypoints,
        cargo: alloc.cargo,
        createdAt: now,
      };

      state.missions.unshift(mission);
      vehicle.status = 'En Route';
      vehicle.assignedMissionId = missionId;
      const [lat, lng] = interpolateAlongWaypoints(mission.waypoints, 10);
      vehicle.lat = lat;
      vehicle.lng = lng;
      zone.status = 'In Transit';

      state.swarmLogs.unshift({
        id: `LOG-${Date.now()}-MAN`,
        timestamp: now,
        agent: 'SwarmCoordinatorAgent',
        level: 'success',
        message: `Manual Command Dispatch: ${vehicle.callsign} launched from ${depot.name} to ${zone.name} (${routeEval.distanceKm} km, ETA ${routeEval.etaMinutes}m).`,
      });

      return state;
    });

    res.status(201).json({
      state: { ...updated, kpis: computeKpis(updated), ai: getAiCapabilityStatus() },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
