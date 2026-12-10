import React, { useMemo, useState } from 'react';
import L from 'leaflet';
import { Circle, CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip } from 'react-leaflet';
import { Layers, Moon, Sun } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

function createDepotIcon() {
  return L.divIcon({
    className: 'custom-depot-icon',
    html: `<div style="width:26px;height:26px;border-radius:7px;background:linear-gradient(135deg,#0ea5e9,#1d4ed8);border:2px solid #bae6fd;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px rgba(56,189,248,0.65);color:white;font-weight:800;font-size:11px;font-family:monospace;">D</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function createVehicleIcon(vehicle) {
  const isEnRoute = vehicle.status === 'En Route';
  const color = vehicle.aerial
    ? '#a855f7'
    : vehicle.floodCapable
    ? '#06b6d4'
    : vehicle.status === 'Maintenance'
    ? '#64748b'
    : '#10b981';

  const label = vehicle.aerial ? 'AIR' : vehicle.floodCapable ? 'AMP' : 'TRK';
  const ring = isEnRoute ? '0 0 0 4px rgba(56,189,248,0.35), 0 0 14px rgba(56,189,248,0.8)' : '0 2px 8px rgba(0,0,0,0.5)';

  return L.divIcon({
    className: 'custom-vehicle-icon',
    html: `<div style="padding:2px 6px;border-radius:999px;background:${color};border:1.5px solid #f8fafc;color:#020617;font-weight:800;font-size:9px;font-family:monospace;white-space:nowrap;box-shadow:${ring};">${label}</div>`,
    iconSize: [34, 20],
    iconAnchor: [17, 10],
  });
}

function createHazardIcon() {
  return L.divIcon({
    className: 'custom-hazard-icon',
    html: `<div style="width:22px;height:22px;border-radius:50%;background:#ef4444;border:2px solid #fecaca;display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:12px;box-shadow:0 0 12px rgba(239,68,68,0.7);">!</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

const SEVERITY_COLORS = {
  Critical: '#f43f5e',
  High: '#f59e0b',
  Moderate: '#38bdf8',
  Low: '#10b981',
};

export function TacticalMap({
  zones = [],
  depots = [],
  vehicles = [],
  missions = [],
  weather = {},
  heightClass = 'h-[430px]',
  showControls = true,
  previewRoute = null,
}) {
  const [darkTiles, setDarkTiles] = useState(true);
  const [layers, setLayers] = useState({
    zones: true,
    depots: true,
    vehicles: true,
    routes: true,
    hazards: true,
  });

  const depotIcon = useMemo(() => createDepotIcon(), []);
  const hazardIcon = useMemo(() => createHazardIcon(), []);

  const activeMissions = useMemo(
    () => missions.filter((m) => m.status === 'En Route'),
    [missions]
  );

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-500/20 bg-navy-900/90 shadow-xl">
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/15 bg-navy-950/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-slate-300">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              Layers:
            </span>
            {[
              { key: 'zones', label: 'Zones' },
              { key: 'depots', label: 'Depots' },
              { key: 'routes', label: 'Routes' },
              { key: 'vehicles', label: 'Fleet' },
              { key: 'hazards', label: 'Hazards' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => toggleLayer(item.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  layers[item.key]
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                    : 'bg-navy-900 text-slate-500 border border-slate-700/40 hover:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setDarkTiles((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/20 bg-navy-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-sky-400/40 hover:text-white"
          >
            {darkTiles ? <Moon className="h-3 w-3 text-sky-400" /> : <Sun className="h-3 w-3 text-amber-400" />}
            {darkTiles ? 'Tactical Night OSM' : 'Standard OSM'}
          </button>
        </div>
      )}

      <div className={`${heightClass} w-full ${darkTiles ? 'osm-tactical-tiles' : ''}`}>
        <MapContainer
          center={[17.34, 78.68]}
          zoom={9}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Weather Storm / Seismic Hazard Cells */}
          {layers.hazards &&
            (weather.cells || []).map((cell) => (
              <Circle
                key={cell.id}
                center={[cell.lat, cell.lng]}
                radius={cell.radiusMeters}
                pathOptions={{
                  color: cell.severity === 'Critical' ? '#f43f5e' : '#f59e0b',
                  fillColor: cell.severity === 'Critical' ? '#f43f5e' : '#f59e0b',
                  fillOpacity: 0.14,
                  weight: 1.5,
                  dashArray: '5 5',
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs font-semibold">{cell.name}</div>
                  <div className="text-[11px]">
                    {cell.hazardType} • Risk {cell.roadRiskFactor}x
                  </div>
                </Tooltip>
              </Circle>
            ))}

          {/* Blocked Road Corridors */}
          {layers.hazards &&
            (weather.blockedCorridors || []).map((blk) => (
              <Marker key={blk.id} position={[blk.lat, blk.lng]} icon={hazardIcon}>
                <Popup>
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-rose-300">BLOCKED CORRIDOR</div>
                    <div className="text-sm font-semibold">{blk.name}</div>
                    <p className="text-xs text-slate-300">{blk.reason}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* Active Mission Polylines */}
          {layers.routes &&
            activeMissions.map((mission) => (
              <Polyline
                key={mission.id}
                positions={mission.waypoints}
                pathOptions={{
                  color: '#38bdf8',
                  weight: 3.5,
                  opacity: 0.9,
                  dashArray: '8 6',
                  className: 'animated-route-line',
                }}
              >
                <Tooltip sticky>
                  <div className="text-xs font-semibold">
                    {mission.vehicleCallsign} → {mission.zoneName}
                  </div>
                  <div className="text-[11px]">
                    {mission.distanceKm} km • ETA {mission.etaMinutes} min ({mission.progressPct}%)
                  </div>
                </Tooltip>
              </Polyline>
            ))}

          {/* Route Calculator Preview Polyline */}
          {previewRoute?.waypoints && (
            <Polyline
              positions={previewRoute.waypoints}
              pathOptions={{
                color: '#34d399',
                weight: 4,
                opacity: 0.95,
                dashArray: '10 6',
              }}
            />
          )}

          {/* Affected Disaster Zones */}
          {layers.zones &&
            zones.map((zone) => {
              const color = SEVERITY_COLORS[zone.severity] || '#38bdf8';
              return (
                <CircleMarker
                  key={zone.id}
                  center={[zone.lat, zone.lng]}
                  radius={zone.severity === 'Critical' ? 11 : 9}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.45,
                    weight: 2.5,
                  }}
                >
                  <Popup>
                    <div className="min-w-[200px] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-sky-300">{zone.id}</span>
                        <StatusBadge status={zone.severity} />
                      </div>
                      <div className="text-sm font-bold text-white">{zone.name}</div>
                      <div className="text-xs text-slate-300">
                        {zone.disasterType} • Priority <b>{zone.priorityScore}/100</b>
                      </div>
                      <div className="text-xs text-slate-300">
                        Affected: <b>{zone.populationAffected.toLocaleString()}</b> • Access:{' '}
                        <b>{zone.roadAccess}</b>
                      </div>
                      <div className="pt-1 text-[11px] text-sky-300">Status: {zone.status}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Supply Depots */}
          {layers.depots &&
            depots.map((depot) => (
              <Marker key={depot.id} position={[depot.lat, depot.lng]} icon={depotIcon}>
                <Popup>
                  <div className="min-w-[190px] space-y-1.5">
                    <div className="font-mono text-[10px] text-sky-300">{depot.type}</div>
                    <div className="text-sm font-bold text-white">{depot.name}</div>
                    <div className="text-xs text-slate-300">
                      Water: <b>{depot.inventory.waterLiters.toLocaleString()} L</b>
                    </div>
                    <div className="text-xs text-slate-300">
                      Food Packs: <b>{depot.inventory.foodPacks.toLocaleString()}</b>
                    </div>
                    <div className="text-xs text-slate-300">
                      Medical Kits: <b>{depot.inventory.medicalKits.toLocaleString()}</b>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* Emergency Fleet Vehicles */}
          {layers.vehicles &&
            vehicles.map((vehicle) => (
              <Marker
                key={vehicle.id}
                position={[vehicle.lat, vehicle.lng]}
                icon={createVehicleIcon(vehicle)}
              >
                <Popup>
                  <div className="min-w-[180px] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-sky-300">
                        {vehicle.callsign}
                      </span>
                      <StatusBadge status={vehicle.status} />
                    </div>
                    <div className="text-xs text-slate-200">{vehicle.type}</div>
                    <div className="text-[11px] text-slate-400">
                      Fuel: {vehicle.fuelPct}% • Max Speed: {vehicle.maxSpeedKmh} km/h
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>
      </div>

      {/* Compact Map Legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-sky-500/15 bg-navy-950/75 px-4 py-2 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Critical Zone
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> High / Storm Cell
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-sky-600 text-[9px] font-bold text-white">
            D
          </span>
          Supply Depot
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-5 border-t-2 border-dashed border-sky-400" /> Active Relief Route
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
            !
          </span>
          Blocked Corridor
        </span>
      </div>
    </div>
  );
}
