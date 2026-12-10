/**
 * Optional Backend-Only Gemini Integration Service.
 *
 * SECURITY & RELIABILITY DESIGN:
 * - Never requires an API key to operate.
 * - Never exposes GEMINI_API_KEY to the frontend.
 * - Automatically falls back to deterministic rule-based synthesis if the key
 *   is missing or if the external request fails/times out.
 */

export function getAiCapabilityStatus() {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  return {
    geminiConfigured: configured,
    activeMode: configured ? 'Gemini-Enhanced Swarm' : 'Rule-Based Autonomous Swarm',
    model: configured ? process.env.GEMINI_MODEL || 'gemini-2.0-flash' : 'Deterministic Multi-Agent Engine v1.0',
  };
}

function buildDeterministicBriefing(state, cycleSummary) {
  const now = new Date().toISOString();
  const criticalZones = state.zones
    .filter((z) => z.severity === 'Critical' && z.status !== 'Stabilized')
    .sort((a, b) => b.priorityScore - a.priorityScore);
  const activeMissions = state.missions.filter((m) => m.status === 'En Route');
  const topZone = criticalZones[0] || state.zones[0];

  const headline =
    cycleSummary.dispatchedCount > 0
      ? `Swarm Dispatched ${cycleSummary.dispatchedCount} New Relief Convoy(s); ${activeMissions.length} Active Corridors`
      : `Autonomous Swarm Monitoring ${state.zones.length} Zones (${criticalZones.length} Critical)`;

  const summary = [
    `Weather Alert: ${state.weather.floodAlertLevel} (${state.weather.rainfallMmHr} mm/hr rain, ${state.weather.windSpeedKmh} km/h wind, ${state.weather.seismicMagnitude}M tremor).`,
    topZone
      ? `Highest-priority sector is ${topZone.name} (Priority ${topZone.priorityScore}/100, ${topZone.populationAffected.toLocaleString()} affected, road access: ${topZone.roadAccess}).`
      : 'All monitored zones are currently stable.',
    `${activeMissions.length} relief vehicle(s) are currently en route, and ${cycleSummary.completedCount} mission(s) completed in this cycle.`,
  ].join(' ');

  const recommendations = [];
  if (criticalZones.length > activeMissions.length) {
    recommendations.push(
      `Stage additional amphibious or aerial capacity toward ${criticalZones[0]?.name || 'critical zones'} to close remaining supply deficits.`
    );
  }
  if (state.weather.blockedCorridors.length > 0) {
    recommendations.push(
      `Maintain ground detours around ${state.weather.blockedCorridors[0].name} until hazard clearance.`
    );
  }
  const lowDepots = state.depots.filter((d) => d.inventory.medicalKits <= d.minReserve.medicalKits * 1.3);
  if (lowDepots.length > 0) {
    recommendations.push(`Replenish medical kit buffers at ${lowDepots.map((d) => d.name).join(', ')}.`);
  } else {
    recommendations.push('All central and forward depots remain comfortably above mandatory emergency safety reserves.');
  }

  return {
    source: 'Rule-Based Swarm Synthesizer',
    generatedAt: now,
    headline,
    summary,
    recommendations,
  };
}

export async function generateExecutiveBriefing(state, cycleSummary) {
  const fallback = buildDeterministicBriefing(state, cycleSummary);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return fallback;
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const compactContext = {
    weather: {
      rainfallMmHr: state.weather.rainfallMmHr,
      windSpeedKmh: state.weather.windSpeedKmh,
      seismicMagnitude: state.weather.seismicMagnitude,
      floodAlertLevel: state.weather.floodAlertLevel,
      blockedCorridors: state.weather.blockedCorridors.map((b) => b.name),
    },
    topZones: state.zones
      .slice()
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 4)
      .map((z) => ({
        name: z.name,
        disasterType: z.disasterType,
        priorityScore: z.priorityScore,
        roadAccess: z.roadAccess,
        status: z.status,
      })),
    activeMissions: state.missions
      .filter((m) => m.status === 'En Route')
      .map((m) => ({
        vehicle: m.vehicleCallsign,
        zone: m.zoneName,
        etaMinutes: m.etaMinutes,
      })),
    cycleSummary,
  };

  const prompt = `You are the Strategic Briefing Officer for ReliefSwarm AI, an emergency disaster logistics command center.
Analyze this live operational snapshot and respond ONLY in valid JSON with keys: "headline" (string, max 16 words), "summary" (string, 2-3 concise sentences), and "recommendations" (array of 3 short actionable strings).
Snapshot: ${JSON.stringify(compactContext)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
    });
    clearTimeout(timer);

    if (!response.ok) {
      return fallback;
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;

    const parsed = JSON.parse(rawText);
    if (!parsed.headline || !parsed.summary || !Array.isArray(parsed.recommendations)) {
      return fallback;
    }

    return {
      source: `Gemini AI (${model})`,
      generatedAt: new Date().toISOString(),
      headline: parsed.headline,
      summary: parsed.summary,
      recommendations: parsed.recommendations.slice(0, 3),
    };
  } catch {
    return fallback;
  }
}
