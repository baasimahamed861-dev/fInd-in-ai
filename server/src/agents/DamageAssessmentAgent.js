/**
 * AGENT 2: Damage & Needs Assessment Agent
 * Evaluates unfulfilled supply deficits, medical urgency, population impacted,
 * and weather exposure to rank affected locations on a 0-100 triage scale.
 */
export function runDamageAssessmentAgent(state, weatherContext) {
  const now = new Date().toISOString();
  const { zones, missions } = state;

  const activeZoneIds = new Set(
    missions.filter((m) => m.status === 'En Route').map((m) => m.zoneId)
  );

  let totalAffectedPopulation = 0;
  let criticalZones = 0;
  const zoneDeficits = {};

  for (const zone of zones) {
    totalAffectedPopulation += zone.populationAffected;

    const deficit = {
      waterLiters: Math.max(0, zone.needs.waterLiters - zone.fulfilled.waterLiters),
      foodPacks: Math.max(0, zone.needs.foodPacks - zone.fulfilled.foodPacks),
      medicalKits: Math.max(0, zone.needs.medicalKits - zone.fulfilled.medicalKits),
      shelterTents: Math.max(0, zone.needs.shelterTents - zone.fulfilled.shelterTents),
      powerUnits: Math.max(0, zone.needs.powerUnits - zone.fulfilled.powerUnits),
    };

    const totalNeed =
      zone.needs.waterLiters +
      zone.needs.foodPacks * 2 +
      zone.needs.medicalKits * 5 +
      zone.needs.shelterTents * 8 +
      zone.needs.powerUnits * 40;

    const totalRemaining =
      deficit.waterLiters +
      deficit.foodPacks * 2 +
      deficit.medicalKits * 5 +
      deficit.shelterTents * 8 +
      deficit.powerUnits * 40;

    const deficitRatio = totalNeed > 0 ? totalRemaining / totalNeed : 0;
    const popNormalized = Math.min(1, zone.populationAffected / 25000);
    const hazardExposure = weatherContext.zoneHazardMap[zone.id]?.riskMultiplier || 1;
    const accessPenalty =
      zone.roadAccess === 'Flooded' ? 10 : zone.roadAccess === 'Damaged' ? 8 : zone.roadAccess === 'Restricted' ? 4 : 0;

    const rawScore =
      deficitRatio * 36 +
      (zone.medicalUrgency / 100) * 26 +
      popNormalized * 18 +
      (zone.infrastructureDamage / 100) * 12 +
      Math.min(10, (hazardExposure - 1) * 12 + accessPenalty * 0.6);

    const priorityScore = deficitRatio <= 0.04 ? 12 : Math.round(Math.min(99, Math.max(15, rawScore)));
    zone.priorityScore = priorityScore;
    zone.lastAssessedAt = now;

    if (deficitRatio <= 0.05) {
      zone.severity = 'Low';
      zone.status = 'Stabilized';
    } else if (priorityScore >= 80) {
      zone.severity = 'Critical';
      criticalZones += 1;
    } else if (priorityScore >= 60) {
      zone.severity = 'High';
    } else {
      zone.severity = 'Moderate';
    }

    if (zone.status !== 'Stabilized') {
      zone.status = activeZoneIds.has(zone.id)
        ? 'In Transit'
        : deficitRatio < 0.35
        ? 'Stabilizing'
        : 'Awaiting Dispatch';
    }

    zoneDeficits[zone.id] = {
      deficit,
      deficitRatio: Number(deficitRatio.toFixed(2)),
      hasActiveMission: activeZoneIds.has(zone.id),
    };
  }

  const prioritizedZones = zones
    .filter((z) => z.status !== 'Stabilized' && zoneDeficits[z.id].deficitRatio > 0.05)
    .slice()
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const topZone = prioritizedZones[0];

  const report = {
    agentId: 'DamageAssessmentAgent',
    name: 'Damage & Needs Assessment Agent',
    status: criticalZones > 0 ? 'Active' : 'Monitoring',
    confidence: 92,
    lastRunAt: now,
    summary: topZone
      ? `Assessed ${zones.length} zones (${criticalZones} critical). Top triage target: ${topZone.name} (Score ${topZone.priorityScore}/100).`
      : `All ${zones.length} zones are currently stabilized with supply deficits resolved.`,
    metrics: {
      criticalZones,
      totalAffectedPopulation,
      topPriorityZone: topZone ? topZone.id : 'NONE',
    },
  };

  return {
    report,
    context: {
      prioritizedZones,
      zoneDeficits,
      criticalZones,
    },
    log: {
      id: `LOG-${Date.now()}-DMG`,
      timestamp: now,
      agent: 'DamageAssessmentAgent',
      level: criticalZones > 0 ? 'warning' : 'success',
      message: topZone
        ? `Triage queue updated: ${topZone.name} leads at priority ${topZone.priorityScore}/100 (${zoneDeficits[topZone.id].deficit.medicalKits} med kits needed).`
        : 'All affected locations stabilized.',
    },
  };
}
