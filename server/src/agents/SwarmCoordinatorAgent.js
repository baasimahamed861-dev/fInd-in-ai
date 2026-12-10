import { runWeatherHazardAgent } from './WeatherHazardAgent.js';
import { runDamageAssessmentAgent } from './DamageAssessmentAgent.js';
import { runInventoryAllocationAgent } from './InventoryAllocationAgent.js';
import { runFleetRoutingAgent } from './FleetRoutingAgent.js';
import { generateExecutiveBriefing, getAiCapabilityStatus } from '../services/geminiService.js';

/**
 * AGENT 5: Swarm Coordinator & Dispatch Agent
 * Orchestrates the 4 specialist agents in a deterministic consensus pipeline,
 * logs multi-agent handoffs, and generates an executive briefing (rule-based or Gemini).
 */
export async function runSwarmCoordinationCycle(state, options = {}) {
  const now = new Date().toISOString();
  const maxDispatches = options.maxDispatches ?? 2;

  // 1. Weather & Hazard Agent
  const weatherResult = runWeatherHazardAgent(state);

  // 2. Damage & Needs Assessment Agent
  const damageResult = runDamageAssessmentAgent(state, weatherResult.context);

  // 3. Inventory & Supply Allocation Agent
  const inventoryResult = runInventoryAllocationAgent(state);

  // 4. Fleet & Route Optimization Agent (advances active missions + dispatches new ones)
  const fleetResult = runFleetRoutingAgent(
    state,
    weatherResult.context,
    damageResult.context,
    maxDispatches
  );

  // Re-run Damage Assessment lightly if deliveries completed so UI scores reflect delivered cargo
  let finalDamageReport = damageResult.report;
  if (fleetResult.summary.completedCount > 0) {
    finalDamageReport = runDamageAssessmentAgent(state, weatherResult.context).report;
  }

  state.meta.simulationTick += 1;
  state.meta.lastSwarmRunAt = now;

  const aiStatus = getAiCapabilityStatus();
  const pendingZones = state.zones.filter((z) => z.status === 'Awaiting Dispatch').length;

  const coordinatorReport = {
    agentId: 'SwarmCoordinatorAgent',
    name: 'Swarm Coordinator & Dispatch Agent',
    status: 'Coordinating',
    confidence: 95,
    lastRunAt: now,
    summary: `Cycle #${state.meta.simulationTick} complete: ${fleetResult.summary.dispatchedCount} dispatched, ${fleetResult.summary.completedCount} delivered, ${pendingZones} awaiting dispatch.`,
    metrics: {
      cycleCount: state.meta.simulationTick,
      mode: aiStatus.activeMode,
      pendingDispatches: pendingZones,
    },
  };

  state.agentReports = [
    weatherResult.report,
    finalDamageReport,
    inventoryResult.report,
    fleetResult.report,
    coordinatorReport,
  ];

  const cycleLogs = [
    {
      id: `LOG-${Date.now()}-COORD`,
      timestamp: now,
      agent: 'SwarmCoordinatorAgent',
      level: 'info',
      message: `Swarm Cycle #${state.meta.simulationTick} consensus reached (${fleetResult.summary.dispatchedCount} new dispatches, ${fleetResult.summary.completedCount} completed).`,
    },
    ...fleetResult.logs,
    inventoryResult.log,
    damageResult.log,
    weatherResult.log,
  ];

  // Prepend newest logs and retain latest 40
  state.swarmLogs = [...cycleLogs, ...(state.swarmLogs || [])].slice(0, 40);

  // Keep latest 25 missions
  state.missions = state.missions.slice(0, 25);

  // 5. Generate Executive Situation Briefing (optional Gemini or deterministic fallback)
  state.latestBriefing = await generateExecutiveBriefing(state, fleetResult.summary);

  return {
    state,
    cycleSummary: {
      tick: state.meta.simulationTick,
      ...fleetResult.summary,
      pendingZones,
    },
  };
}
