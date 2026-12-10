const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance between two lat/lng coordinates in kilometers.
 */
export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Computes minimum distance from point P to line segment AB in approximate km.
 * Used by FleetRoutingAgent to check if a direct route crosses a blocked corridor.
 */
function pointToSegmentDistanceKm(pLat, pLng, aLat, aLng, bLat, bLng) {
  const abLat = bLat - aLat;
  const abLng = bLng - aLng;
  const lenSq = abLat * abLat + abLng * abLng;
  if (lenSq === 0) return haversineDistanceKm(pLat, pLng, aLat, aLng);

  const t = Math.max(
    0,
    Math.min(1, ((pLat - aLat) * abLat + (pLng - aLng) * abLng) / lenSq)
  );
  const projLat = aLat + t * abLat;
  const projLng = aLng + t * abLng;
  return haversineDistanceKm(pLat, pLng, projLat, projLng);
}

/**
 * Builds realistic waypoints between origin and destination.
 * If a ground vehicle's straight path passes within 8 km of a blocked corridor,
 * it injects an obstacle-avoidance detour waypoint.
 */
export function buildRouteWaypoints(origin, destination, blockedCorridors = [], isAerial = false) {
  const start = [origin.lat, origin.lng];
  const end = [destination.lat, destination.lng];

  if (isAerial || blockedCorridors.length === 0) {
    const midLat = Number(((origin.lat + destination.lat) / 2).toFixed(4));
    const midLng = Number(((origin.lng + destination.lng) / 2).toFixed(4));
    return {
      waypoints: [start, [midLat, midLng], end],
      detourApplied: false,
      avoidedHazards: [],
    };
  }

  const nearHazards = blockedCorridors.filter(
    (blk) =>
      pointToSegmentDistanceKm(
        blk.lat,
        blk.lng,
        origin.lat,
        origin.lng,
        destination.lat,
        destination.lng
      ) < 9.5
  );

  if (nearHazards.length === 0) {
    const midLat = Number(((origin.lat + destination.lat) / 2 + 0.012).toFixed(4));
    const midLng = Number(((origin.lng + destination.lng) / 2 - 0.01).toFixed(4));
    return {
      waypoints: [start, [midLat, midLng], end],
      detourApplied: false,
      avoidedHazards: [],
    };
  }

  // Offset perpendicular to origin->destination vector away from the first hazard
  const hazard = nearHazards[0];
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const norm = Math.hypot(dLat, dLng) || 1;
  const perpLat = -dLng / norm;
  const perpLng = dLat / norm;

  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;

  // Choose sign that moves away from the hazard
  const optA = [midLat + perpLat * 0.085, midLng + perpLng * 0.085];
  const optB = [midLat - perpLat * 0.085, midLng - perpLng * 0.085];
  const distA = haversineDistanceKm(optA[0], optA[1], hazard.lat, hazard.lng);
  const distB = haversineDistanceKm(optB[0], optB[1], hazard.lat, hazard.lng);
  const chosen = distA >= distB ? optA : optB;

  return {
    waypoints: [
      start,
      [Number(chosen[0].toFixed(4)), Number(chosen[1].toFixed(4))],
      end,
    ],
    detourApplied: true,
    avoidedHazards: nearHazards.map((h) => h.name),
  };
}

/**
 * Computes total polyline distance in km across waypoints.
 */
export function calculateRouteDistanceKm(waypoints) {
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    total += haversineDistanceKm(
      waypoints[i][0],
      waypoints[i][1],
      waypoints[i + 1][0],
      waypoints[i + 1][1]
    );
  }
  return Number(total.toFixed(2));
}

/**
 * Interpolates a coordinate along a polyline given progress percentage (0-100).
 */
export function interpolateAlongWaypoints(waypoints, progressPct) {
  if (!waypoints || waypoints.length === 0) return [17.385, 78.486];
  if (waypoints.length === 1 || progressPct <= 0) return waypoints[0];
  if (progressPct >= 100) return waypoints[waypoints.length - 1];

  const totalDist = calculateRouteDistanceKm(waypoints);
  if (totalDist === 0) return waypoints[0];

  const targetDist = (progressPct / 100) * totalDist;
  let covered = 0;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const segDist = haversineDistanceKm(
      waypoints[i][0],
      waypoints[i][1],
      waypoints[i + 1][0],
      waypoints[i + 1][1]
    );
    if (covered + segDist >= targetDist && segDist > 0) {
      const ratio = (targetDist - covered) / segDist;
      const lat = waypoints[i][0] + (waypoints[i + 1][0] - waypoints[i][0]) * ratio;
      const lng = waypoints[i][1] + (waypoints[i + 1][1] - waypoints[i][1]) * ratio;
      return [Number(lat.toFixed(4)), Number(lng.toFixed(4))];
    }
    covered += segDist;
  }

  return waypoints[waypoints.length - 1];
}
