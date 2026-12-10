import {
  buildRouteWaypoints,
  calculateRouteDistanceKm,
  haversineDistanceKm,
  interpolateAlongWaypoints,
} from '../services/geoUtils.js';
import { allocateCargoForDispatch } from './InventoryAllocationAgent.js';

/**
 * Calculates suitability score and route preview for a (vehicle, depot, zone) combination.
 */
export function evaluateVehicleRoute(vehicle, originDepot, zone, weather, weatherContext) {
  // Rule 1: Standard ground trucks cannot enter Flooded zones
  if (zone.roadAccess === 'Flooded' && !vehicle.floodCapable && !vehicle.aerial) {
    return { eligible: false, reason: 'Blocked: non-amphibious ground unit cannot traverse flooded corridor.' };
  }

  // Rule 2: Non-all-terrain trucks face severe restriction on Earthquake-damaged roads
  if (zone.roadAccess === 'Damaged' && !vehicle.allTerrain && !vehicle.aerial) {
    return { eligible: false, reason: 'Blocked: standard truck cannot cross quake-damaged approaches.' };
  }

  // Rule 3: Grounding aerial drones if wind/visibility exceeds safety envelope
  if (vehicle.type === 'Autonomous Cargo Drone' && weatherContext?.aerialRestricted) {
    return { eligible: false, reason: 'Grounded: high wind/low visibility exceeds drone safety envelope.' };
  }

  const routePlan = buildRouteWaypoints(originDepot, zone, weather.blockedCorridors, vehicle.aerial);
  const distanceKm = calculateRouteDistanceKm(routePlan.waypoints);

  const zoneRisk = weatherContext?.zoneHazardMap?.[zone.id]?.riskMultiplier || 1.2;
  const weatherPenaltyFactor = vehicle.aerial
    ? Number((1 + (zoneRisk - 1) * 0.35).toFixed(2))
    : Number(zoneRisk.toFixed(2));

  const effectiveSpeedKmh = Math.max(18, vehicle.maxSpeedKmh / weatherPenaltyFactor);
  const etaMinutes = Math.max(6, Math.round((distanceKm / effectiveSpeedKmh) * 60));

  // Higher score = better match
  let suitability = 100 - etaMinutes * 0.7;
  if (zone.roadAccess === 'Flooded' && vehicle.floodCapable) suitability += 22;
  if (zone.medicalUrgency >= 88 && vehicle.aerial) suitability += 25;
  if (routePlan.detourApplied) suitability -= 4;

  const routeNotes = vehicle.aerial
    ? `Aerial corridor cleared (${distanceKm} km direct flight, bypassing ground obstructions).`
    : routePlan.detourApplied
    ? `Detour plotted around ${routePlan.avoidedHazards.join(', ')} (${distanceKm} km).`
    : `Primary corridor clear (${distanceKm} km, hazard factor ${weatherPenaltyFactor}x).`;

  return {
    eligible: true,
    distanceKm,
    etaMinutes,
    weatherPenaltyFactor,
    waypoints: routePlan.waypoints,
    detourApplied: routePlan.detourApplied,
    avoidedHazards: routePlan.avoidedHazards,
    routeNotes,
    suitability: Math.round(suitability),
  };
}

/**
 * AGENT 4: Fleet & Route Optimization Agent
 * 1. Advances in-progress deliveries along their waypoints and completes arrivals.
 * 2. Matches available vehicles to top-priority unserved zones with hazard-aware routing.
 */
export function runFleetRoutingAgent(state, weatherContext, assessmentContext, maxDispatches = 2) {
  const now = new Date().toISOString();
  const logs = [];
  let completedCount = 0;
  let dispatchedCount = 0;

  // Step A: Advance all active En Route missions
  for (const mission of state.missions) {
    if (mission.status !== 'En Route') continue;

    const vehicle = state.vehicles.find((v) => v.id === mission.vehicleId);
    const zone = state.zones.find((z) => z.id === mission.zoneId);

    // Advance progress proportional to speed (faster aircraft advance more per tick)
    const stepPct = mission.vehicleType.includes('Helicopter') || mission.vehicleType.includes('Drone') ? 34 : 24;
    mission.progressPct = Math.min(100, mission.progressPct + stepPct);
    mission.etaMinutes = Math.max(0, Math.round(mission.etaMinutes * ((100 - mission.progressPct) / 100)));

    if (vehicle) {
      const [newLat, newLng] = interpolateAlongWaypoints(mission.waypoints, mission.progressPct);
      vehicle.lat = newLat;
      vehicle.lng = newLng;
      vehicle.fuelPct = Math.max(20, vehicle.fuelPct - 4);
    }

    if (mission.progressPct >= 100) {
      mission.status = 'Completed';
      mission.completedAt = now;
      completedCount += 1;

      if (zone) {
        for (const key of Object.keys(mission.cargo)) {
          zone.fulfilled[key] = (zone.fulfilled[key] || 0) + (mission.cargo[key] || 0);
        }
      }

      if (vehicle) {
        vehicle.status = 'Available';
        vehicle.assignedMissionId = null;
        // Return vehicle coordinates to home depot after unloading
        const homeDepot = state.depots.find((d) => d.id === vehicle.homeDepotId) || state.depots[0];
        if (homeDepot) {
          vehicle.lat = homeDepot.lat;
          vehicle.lng = homeDepot.lng;
        }
        vehicle.fuelPct = 92;
      }

      logs.push({
        id: `LOG-${Date.now()}-CMP-${mission.id}`,
        timestamp: now,
        agent: 'FleetRoutingAgent',
        level: 'success',
        message: `${mission.vehicleCallsign} completed delivery to ${mission.zoneName} (${mission.cargo.waterLiters}L water, ${mission.cargo.medicalKits} med kits).`,
      });
    }
  }

  // Step B: Dispatch available vehicles to top-priority zones without an active mission
  const candidateZones = assessmentContext.prioritizedZones.filter(
    (z) => !assessmentContext.zoneDeficits[z.id]?.hasActiveMission
  );

  for (const zone of candidateZones) {
    if (dispatchedCount >= maxDispatches) break;

    const availableVehicles = state.vehicles.filter((v) => v.status === 'Available');
    if (availableVehicles.length === 0) break;

    const deficit = assessmentContext.zoneDeficits[zone.id].deficit;

    // Evaluate all available vehicles and pick best eligible candidate
    let bestOption = null;
    for (const vehicle of availableVehicles) {
      const homeDepot = state.depots.find((d) => d.id === vehicle.homeDepotId) || state.depots[0];
      const alloc = allocateCargoForDispatch(state.depots, zone, deficit, vehicle.capacityUnits);
      if (!alloc) continue;

      const routeEval = evaluateVehicleRoute(vehicle, alloc.depot, zone, state.weather, weatherContext);
      if (!routeEval.eligible) continue;

      // Factor distance from vehicle's current depot to cargo depot
      const stagingDist = haversineDistanceKm(homeDepot.lat, homeDepot.lng, alloc.depot.lat, alloc.depot.lng);
      const score = routeEval.suitability - stagingDist * 0.2;

      if (!bestOption || score > bestOption.score) {
        bestOption = { vehicle, depot: alloc.depot, cargo: alloc.cargo, routeEval, score };
      }
    }

    if (!bestOption) {
      logs.push({
        id: `LOG-${Date.now()}-BLK-${zone.id}`,
        timestamp: now,
        agent: 'FleetRoutingAgent',
        level: 'warning',
        message: `No compatible idle vehicle available for ${zone.name} (${zone.roadAccess} road access).`,
      });
      continue;
    }

    // Deduct allocated cargo from depot
    for (const key of Object.keys(bestOption.cargo)) {
      bestOption.depot.inventory[key] = Math.max(
        0,
        bestOption.depot.inventory[key] - bestOption.cargo[key]
      );
    }

    const missionId = `MIS-${Math.floor(300 + Math.random() * 699)}`;
    const newMission = {
      id: missionId,
      zoneId: zone.id,
      zoneName: zone.name,
      depotId: bestOption.depot.id,
      depotName: bestOption.depot.name,
      vehicleId: bestOption.vehicle.id,
      vehicleCallsign: bestOption.vehicle.callsign,
      vehicleType: bestOption.vehicle.type,
      status: 'En Route',
      progressPct: 12,
      distanceKm: bestOption.routeEval.distanceKm,
      etaMinutes: bestOption.routeEval.etaMinutes,
      weatherPenaltyFactor: bestOption.routeEval.weatherPenaltyFactor,
      routeNotes: bestOption.routeEval.routeNotes,
      waypoints: bestOption.routeEval.waypoints,
      cargo: bestOption.cargo,
      createdAt: now,
    };

    state.missions.unshift(newMission);
    bestOption.vehicle.status = 'En Route';
    bestOption.vehicle.assignedMissionId = missionId;
    const [initLat, initLng] = interpolateAlongWaypoints(newMission.waypoints, 12);
    bestOption.vehicle.lat = initLat;
    bestOption.vehicle.lng = initLng;
    zone.status = 'In Transit';
    dispatchedCount += 1;

    logs.push({
      id: `LOG-${Date.now()}-DSP-${missionId}`,
      timestamp: now,
      agent: 'FleetRoutingAgent',
      level: 'info',
      message: `Dispatched ${bestOption.vehicle.callsign} from ${bestOption.depot.name} -> ${zone.name} (${bestOption.routeEval.distanceKm} km, ETA ${bestOption.routeEval.etaMinutes}m).`,
    });
  }

  const activeMissions = state.missions.filter((m) => m.status === 'En Route');
  const availableCount = state.vehicles.filter((v) => v.status === 'Available').length;
  const avgEta =
    activeMissions.length > 0
      ? Math.round(activeMissions.reduce((s, m) => s + m.etaMinutes, 0) / activeMissions.length)
      : 0;

  const report = {
    agentId: 'FleetRoutingAgent',
    name: 'Fleet & Route Optimization Agent',
    status: activeMissions.length > 0 ? 'Active' : 'Standby',
    confidence: 90,
    lastRunAt: now,
    summary: `Managing ${activeMissions.length} active corridor(s); ${dispatchedCount} dispatched & ${completedCount} completed this cycle. Avg ETA: ${avgEta}m.`,
    metrics: {
      activeMissions: activeMissions.length,
      availableVehicles: availableCount,
      averageEtaMinutes: avgEta,
    },
  };

  return {
    report,
    logs,
    summary: {
      dispatchedCount,
      completedCount,
      activeMissionsCount: activeMissions.length,
    },
  };
}
