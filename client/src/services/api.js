const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export const api = {
  getDashboard: () => request('/dashboard'),
  runSwarmCycle: (maxDispatches = 2) =>
    request('/swarm/run', {
      method: 'POST',
      body: JSON.stringify({ maxDispatches }),
    }),
  triggerScenario: (scenario) =>
    request('/scenarios/trigger', {
      method: 'POST',
      body: JSON.stringify({ scenario }),
    }),
  updateWeather: (payload) =>
    request('/weather', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addZone: (zonePayload) =>
    request('/zones', {
      method: 'POST',
      body: JSON.stringify(zonePayload),
    }),
  restockDepot: (depotId, items) =>
    request(`/depots/${depotId}/restock`, {
      method: 'POST',
      body: JSON.stringify(items),
    }),
  addVehicle: (vehiclePayload) =>
    request('/vehicles', {
      method: 'POST',
      body: JSON.stringify(vehiclePayload),
    }),
  updateVehicleStatus: (vehicleId, status) =>
    request(`/vehicles/${vehicleId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  calculateRoute: (payload) =>
    request('/routes/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  dispatchMission: (payload) =>
    request('/missions/dispatch', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
