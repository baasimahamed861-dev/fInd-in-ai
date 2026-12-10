import { haversineDistanceKm } from '../services/geoUtils.js';

/**
 * AGENT 1: Weather & Hazard Intelligence Agent
 * Monitors simulated atmospheric, hydrological, and seismic telemetry,
 * computes corridor risk factors, and flags endangered relief zones.
 */
export function runWeatherHazardAgent(state) {
  const now = new Date().toISOString();
  const { weather, zones } = state;

  // Compute composite weather severity index (0 - 100)
  const rainScore = Math.min(100, (weather.rainfallMmHr / 120) * 100);
  const windScore = Math.min(100, (weather.windSpeedKmh / 110) * 100);
  const seismicScore = Math.min(100, (weather.seismicMagnitude / 7.5) * 100);
  const visPenalty = weather.visibilityKm < 2 ? 25 : weather.visibilityKm < 5 ? 12 : 0;

  const severityIndex = Math.round(
    Math.min(100, rainScore * 0.45 + windScore * 0.25 + seismicScore * 0.2 + visPenalty)
  );

  let floodAlertLevel = 'NORMAL';
  if (severityIndex >= 82 || weather.rainfallMmHr >= 95) floodAlertLevel = 'EXTREME';
  else if (severityIndex >= 62 || weather.rainfallMmHr >= 60) floodAlertLevel = 'SEVERE';
  else if (severityIndex >= 40) floodAlertLevel = 'ELEVATED';

  weather.floodAlertLevel = floodAlertLevel;
  weather.updatedAt = now;

  // Evaluate each zone's proximity to active storm/hazard cells
  const zoneHazardMap = {};
  let exposedZones = 0;

  for (const zone of zones) {
    let localMultiplier = 1 + severityIndex / 250;
    const nearbyCells = [];

    for (const cell of weather.cells) {
      const distKm = haversineDistanceKm(zone.lat, zone.lng, cell.lat, cell.lng);
      if (distKm <= cell.radiusMeters / 1000) {
        localMultiplier = Math.max(localMultiplier, cell.roadRiskFactor);
        nearbyCells.push(cell.name);
      }
    }

    if (nearbyCells.length > 0) exposedZones += 1;
    zoneHazardMap[zone.id] = {
      riskMultiplier: Number(localMultiplier.toFixed(2)),
      nearbyCells,
    };
  }

  // Compute total fulfilled percentage across all zones for telemetry chart
  const totals = zones.reduce(
    (acc, z) => {
      acc.needed +=
        z.needs.waterLiters + z.needs.foodPacks + z.needs.medicalKits + z.needs.shelterTents + z.needs.powerUnits;
      acc.fulfilled +=
        z.fulfilled.waterLiters +
        z.fulfilled.foodPacks +
        z.fulfilled.medicalKits +
        z.fulfilled.shelterTents +
        z.fulfilled.powerUnits;
      return acc;
    },
    { needed: 0, fulfilled: 0 }
  );
  const fulfilledPct = totals.needed > 0 ? Math.min(100, Math.round((totals.fulfilled / totals.needed) * 100)) : 100;

  // Append telemetry history point (keep latest 12 entries)
  const label = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  weather.telemetryHistory.push({
    time: label,
    rainfall: Math.round(weather.rainfallMmHr),
    wind: Math.round(weather.windSpeedKmh),
    severityIndex,
    demandFulfilledPct: fulfilledPct,
  });
  if (weather.telemetryHistory.length > 12) {
    weather.telemetryHistory = weather.telemetryHistory.slice(-12);
  }

  const aerialRestricted = weather.windSpeedKmh > 88 || weather.visibilityKm < 1.2;

  const report = {
    agentId: 'WeatherHazardAgent',
    name: 'Weather & Hazard Intelligence Agent',
    status: floodAlertLevel === 'EXTREME' || floodAlertLevel === 'SEVERE' ? 'Alerting' : 'Active',
    confidence: 94,
    lastRunAt: now,
    summary: `Alert ${floodAlertLevel} (Index ${severityIndex}/100): ${weather.rainfallMmHr} mm/hr rain, ${weather.windSpeedKmh} km/h winds; ${exposedZones} zone(s) inside active hazard cells.`,
    metrics: {
      severityIndex,
      activeStormCells: weather.cells.length,
      blockedCorridors: weather.blockedCorridors.length,
      aerialRestricted,
    },
  };

  return {
    report,
    context: {
      severityIndex,
      floodAlertLevel,
      zoneHazardMap,
      aerialRestricted,
    },
    log: {
      id: `LOG-${Date.now()}-WX`,
      timestamp: now,
      agent: 'WeatherHazardAgent',
      level: floodAlertLevel === 'EXTREME' ? 'critical' : floodAlertLevel === 'SEVERE' ? 'warning' : 'info',
      message: `Hazard scan complete: ${floodAlertLevel} level (${severityIndex}/100). ${weather.blockedCorridors.length} road corridor(s) flagged.`,
    },
  };
}
