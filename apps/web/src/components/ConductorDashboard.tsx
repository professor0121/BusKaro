import React, { useState, useEffect } from 'react';
import { Compass, ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';

interface ConductorDashboardProps {
  currentUser: { userId: string; email: string; role: string };
  buses: any[];
  addLog: (service: string, type: 'info' | 'error', msg: string, traceId?: string) => void;
}

export const ConductorDashboard: React.FC<ConductorDashboardProps> = ({ 
  currentUser, 
  buses, 
  addLog 
}) => {
  const [busId, setBusId] = useState(buses[0]?.id || 'b-101');
  const [lat, setLat] = useState(12.9716);
  const [lng, setLng] = useState(77.5946);
  const [isLiveTracking, setIsLiveTracking] = useState(false);
  const [qrCodeData, setQrCodeData] = useState('');
  const [validationResult, setValidationResult] = useState<{ success: boolean; message: string } | null>(null);

  // Simulated GPS auto emitter
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLiveTracking) {
      interval = setInterval(() => {
        const offsetLat = (Math.random() - 0.5) * 0.005;
        const offsetLng = (Math.random() - 0.5) * 0.005;
        setLat(prev => parseFloat((prev + offsetLat).toFixed(4)));
        setLng(prev => parseFloat((prev + offsetLng).toFixed(4)));
        
        addLog('tracking-service', 'info', `Kafka location update sent: Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`);
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [isLiveTracking, lat, lng]);

  const handleValidateQR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrCodeData) return;

    addLog('ticket-service', 'info', `Scanning passenger boarding pass QR code`);

    try {
      const parsed = JSON.parse(qrCodeData);
      if (parsed.ticketId && parsed.bookingId) {
        setValidationResult({
          success: true,
          message: `Ticket Verified! ID: ${parsed.ticketId}, Seats: ${parsed.seatNumber}`
        });
        addLog('ticket-service', 'info', `Ticket ${parsed.ticketId} verification successful.`);
      } else {
        throw new Error();
      }
    } catch {
      setValidationResult({
        success: false,
        message: 'Invalid QR Data. Secure validator rejected boarding access.'
      });
      addLog('ticket-service', 'error', 'Boarding pass verification failed.');
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
        <Compass className="h-5 w-5 text-purple-400" /> Transit Conductor Console
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start w-full">
        
        {/* Real-time coordinates */}
        <div className="bg-zinc-950/60 p-6 rounded-2xl border border-zinc-850 space-y-6">
          <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Live Route Telemetry</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Assigned Fleet Unit</label>
              <select 
                value={busId}
                onChange={(e) => setBusId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
              >
                {buses.map(b => (
                  <option key={b.id} value={b.id}>{b.number} ({b.route})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Latitude</label>
                <input 
                  type="number" 
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Longitude</label>
                <input 
                  type="number" 
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(parseFloat(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200 font-mono"
                />
              </div>
            </div>

            <button
              onClick={() => {
                setIsLiveTracking(!isLiveTracking);
                addLog('tracking-service', 'info', isLiveTracking ? 'Stopped live telemetry updates.' : 'Initialized GPS tracker.');
              }}
              className={`w-full font-bold py-2.5 px-4 rounded-xl text-xs transition-all ${
                isLiveTracking
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
            >
              {isLiveTracking ? 'Disconnect Telemetry Feed' : 'Broadcast Live GPS coordinates'}
            </button>
          </div>

          <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-850 flex items-center gap-3">
            <Compass className={`h-8 w-8 text-emerald-400 ${isLiveTracking ? 'animate-spin' : ''}`} />
            <div>
              <p className="text-xs font-semibold text-zinc-300">GPS Signal status: {isLiveTracking ? 'Active' : 'Offline'}</p>
              <p className="text-[10px] text-zinc-500 font-mono">Location: {lat.toFixed(4)}, {lng.toFixed(4)}</p>
            </div>
          </div>
        </div>

        {/* Boarding check scanning */}
        <div className="bg-zinc-950/60 p-6 rounded-2xl border border-zinc-850 space-y-6">
          <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Ticket Scanning Scanner</h3>

          <form onSubmit={handleValidateQR} className="space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Scan / Paste Passenger QR code payload</label>
              <textarea
                rows={4}
                placeholder='{"ticketId":"tkt-xyz", "bookingId":"bk-xyz", ...}'
                value={qrCodeData}
                onChange={(e) => setQrCodeData(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-850 rounded-xl p-3 text-xs focus:outline-none text-zinc-300 font-mono focus:border-purple-500 transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all"
            >
              Verify Boarding Pass
            </button>
          </form>

          {validationResult && (
            <div className={`p-4 rounded-xl border flex items-start gap-3 ${
              validationResult.success 
                ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400' 
                : 'bg-red-950/40 border-red-500/20 text-red-400'
            }`}>
              {validationResult.success ? (
                <ShieldCheck className="h-6 w-6 shrink-0" />
              ) : (
                <AlertTriangle className="h-6 w-6 shrink-0" />
              )}
              <div>
                <p className="text-xs font-semibold">{validationResult.success ? 'Access Cleared' : 'Access Blocked'}</p>
                <p className="text-[10px] opacity-90 mt-0.5 leading-relaxed">{validationResult.message}</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
