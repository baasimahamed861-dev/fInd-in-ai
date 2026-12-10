import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { api } from './services/api';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewPage } from './pages/OverviewPage';
import { MapPage } from './pages/MapPage';
import { ZonesPage } from './pages/ZonesPage';
import { DepotsPage } from './pages/DepotsPage';
import { FleetPage } from './pages/FleetPage';
import { SwarmHubPage } from './pages/SwarmHubPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [runningSwarm, setRunningSwarm] = useState(false);
  const [autoSim, setAutoSim] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to reach ReliefSwarm AI backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleRunSwarm = useCallback(async () => {
    setRunningSwarm(true);
    try {
      const res = await api.runSwarmCycle(2);
      setData(res.state);
      showToast(
        `Swarm Cycle #${res.cycleSummary.tick}: ${res.cycleSummary.dispatchedCount} dispatched, ${res.cycleSummary.completedCount} delivered.`
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRunningSwarm(false);
    }
  }, [showToast]);

  // Optional live auto-simulation loop
  useEffect(() => {
    if (!autoSim) return;
    const timer = setInterval(() => {
      if (!runningSwarm) {
        handleRunSwarm();
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [autoSim, runningSwarm, handleRunSwarm]);

  const handleTriggerScenario = async (scenario) => {
    setRunningSwarm(true);
    try {
      const res = await api.triggerScenario(scenario);
      setData(res.state);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRunningSwarm(false);
    }
  };

  const handleUpdateWeather = async (payload) => {
    try {
      const res = await api.updateWeather(payload);
      setData(res.state);
      showToast('Simulated weather & hazard risks updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddZone = async (payload) => {
    try {
      const res = await api.addZone(payload);
      setData(res.state);
      showToast('New disaster zone assessed and queued.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRestockDepot = async (depotId, items) => {
    try {
      const res = await api.restockDepot(depotId, items);
      setData(res.state);
      showToast('Depot inventory restocked and audited.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddVehicle = async (payload) => {
    try {
      const res = await api.addVehicle(payload);
      setData(res.state);
      showToast('Emergency vehicle commissioned to fleet.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleVehicleStatus = async (vehicleId, status) => {
    try {
      const res = await api.updateVehicleStatus(vehicleId, status);
      setData(res.state);
      showToast(`Vehicle status updated to ${status}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDispatchMission = async (payload) => {
    try {
      const res = await api.dispatchMission(payload);
      setData(res.state);
      showToast('Relief convoy dispatched on calculated route.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 text-slate-200">
        <Loader2 className="h-10 w-10 animate-spin text-sky-400" />
        <p className="mt-4 font-mono text-sm text-sky-300">
          Initializing ReliefSwarm AI Command Center...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 p-6 text-center">
        <div className="max-w-md rounded-2xl border border-rose-500/30 bg-navy-900 p-6 shadow-2xl">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h2 className="mt-3 text-lg font-bold text-white">Command Backend Unreachable</h2>
          <p className="mt-2 text-xs text-slate-400">{error}</p>
          <button
            onClick={fetchDashboard}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        aiStatus={data.ai}
        kpis={data.kpis}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          meta={data.meta}
          weather={data.weather}
          runningSwarm={runningSwarm}
          autoSim={autoSim}
          onToggleAutoSim={() => setAutoSim((v) => !v)}
          onRunSwarm={handleRunSwarm}
          onTriggerScenario={handleTriggerScenario}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6">
          {activeTab === 'overview' && <OverviewPage data={data} onNavigate={setActiveTab} />}
          {activeTab === 'map' && <MapPage data={data} />}
          {activeTab === 'zones' && <ZonesPage zones={data.zones} onAddZone={handleAddZone} />}
          {activeTab === 'depots' && (
            <DepotsPage depots={data.depots} onRestockDepot={handleRestockDepot} />
          )}
          {activeTab === 'fleet' && (
            <FleetPage
              data={data}
              onCalculateRoute={api.calculateRoute}
              onDispatchMission={handleDispatchMission}
              onAddVehicle={handleAddVehicle}
              onToggleVehicleStatus={handleToggleVehicleStatus}
            />
          )}
          {activeTab === 'swarm' && (
            <SwarmHubPage
              data={data}
              onUpdateWeather={handleUpdateWeather}
              onRunSwarm={handleRunSwarm}
              runningSwarm={runningSwarm}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-xl ${
            toast.type === 'error'
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
              : 'border-sky-400/40 bg-navy-900/95 text-sky-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
