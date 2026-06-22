import React, { useState } from 'react';
import { supabase } from '../utils/supabase';
import { ShieldCheck, TrendingUp, Users, Bus, Plus, Trash2, UserPlus, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UserRole } from 'shared-types';

interface AdminDashboardProps {
  currentUser: { userId: string; email: string; role: string };
  buses: any[];
  onAddBus: (newBus: any) => void;
  addLog: (service: string, type: 'info' | 'error', msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  currentUser, 
  buses, 
  onAddBus,
  addLog 
}) => {
  const [adminTab, setAdminTab] = useState<'overview' | 'buses' | 'conductors'>('overview');
  
  // Bus schedule states
  const [number, setNumber] = useState('');
  const [route, setRoute] = useState('');
  const [departure, setDeparture] = useState('');
  const [price, setPrice] = useState(15.0);

  // Conductor registration states
  const [condEmail, setCondEmail] = useState('');
  const [condPassword, setCondPassword] = useState('');
  const [condError, setCondError] = useState('');
  const [condSuccess, setCondSuccess] = useState('');
  const [condLoading, setCondLoading] = useState(false);

  // Mock list of system users
  const [systemUsers, setSystemUsers] = useState([
    { id: 'usr_admin1', email: 'admin@buskaro.com', role: 'ADMIN', status: 'ACTIVE' },
    { id: 'usr_cond1', email: 'conductor_north@buskaro.com', role: 'CONDUCTOR', status: 'ACTIVE' },
    { id: 'usr_cond2', email: 'conductor_south@buskaro.com', role: 'CONDUCTOR', status: 'ACTIVE' },
    { id: 'usr_pass1', email: 'passenger_rich@gmail.com', role: 'USER', status: 'ACTIVE' },
    { id: 'usr_pass2', email: 'passenger_tour@yahoo.com', role: 'USER', status: 'ACTIVE' }
  ]);

  const handleCreateBus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!number || !route || !departure) return;

    addLog('admin-service', 'info', `Deploying new route: Bus ${number} on ${route}`);

    const newBus = {
      id: `b-${Math.random().toString(36).substring(2, 5)}`,
      number,
      route,
      departure,
      arrival: 'N/A',
      price: price,
      seatsLeft: 40,
      duration: 'Flexible'
    };

    onAddBus(newBus);

    setNumber('');
    setRoute('');
    setDeparture('');
    
    addLog('admin-service', 'info', `Fleet route scheduled successfully.`);
  };

  const handleCreateConductor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!condEmail || !condPassword) {
      setCondError('All fields are required.');
      return;
    }
    setCondError('');
    setCondSuccess('');
    setCondLoading(true);

    addLog('admin-service', 'info', `Signing up new conductor profile: ${condEmail}`);

    try {
      // Attempt to register via Supabase
      const { data, error } = await supabase.auth.signUp({
        email: condEmail,
        password: condPassword,
        options: {
          data: { role: 'CONDUCTOR' }
        }
      });

      if (error) throw error;

      const newCond = {
        id: data.user?.id || `usr_mock_${Math.random().toString(36).substring(2, 6)}`,
        email: condEmail,
        role: 'CONDUCTOR',
        status: 'ACTIVE'
      };

      setSystemUsers(prev => [...prev, newCond]);
      setCondSuccess(`Conductor account created successfully! User ID: ${newCond.id}`);
      setCondEmail('');
      setCondPassword('');
      addLog('admin-service', 'info', `Conductor ${condEmail} registered successfully in Supabase.`);
    } catch (err: any) {
      const msg = err.message || 'Failed to create conductor.';
      setCondError(msg);
      addLog('admin-service', 'error', `Conductor creation error: ${msg}`);

      // Fallback offline mock registration
      if ((supabase.auth as any).url?.includes('mock-project-id')) {
        const mockCond = {
          id: `usr_mock_${Math.random().toString(36).substring(2, 6)}`,
          email: condEmail,
          role: 'CONDUCTOR',
          status: 'ACTIVE'
        };
        setSystemUsers(prev => [...prev, mockCond]);
        setCondSuccess(`[MOCK MODE] Conductor account created successfully!`);
        setCondEmail('');
        setCondPassword('');
        addLog('admin-service', 'info', `Offline Mock conductor registered.`);
      }
    } finally {
      setCondLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-purple-400" /> Admin Command Dashboard
        </h2>

        {/* Inner sub-tabs navigation */}
        <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-xl text-xs">
          <button
            onClick={() => setAdminTab('overview')}
            className={`px-3 py-1.5 font-bold rounded-lg transition-all ${
              adminTab === 'overview' ? 'bg-purple-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            System Overview
          </button>
          <button
            onClick={() => setAdminTab('buses')}
            className={`px-3 py-1.5 font-bold rounded-lg transition-all ${
              adminTab === 'buses' ? 'bg-purple-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Manage Fleet
          </button>
          <button
            onClick={() => setAdminTab('conductors')}
            className={`px-3 py-1.5 font-bold rounded-lg transition-all ${
              adminTab === 'conductors' ? 'bg-purple-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Conductors & Users
          </button>
        </div>
      </div>

      {/* --- A. SYSTEM OVERVIEW PAGE --- */}
      {adminTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Total Sales</p>
                <p className="text-lg font-black text-zinc-100">$21,300</p>
              </div>
            </div>
            <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Booked Seats</p>
                <p className="text-lg font-black text-zinc-100">1,420</p>
              </div>
            </div>
            <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800 flex items-center gap-3">
              <div className="p-2.5 bg-yellow-500/10 text-yellow-500 rounded-xl">
                <Bus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Active Units</p>
                <p className="text-lg font-black text-zinc-100">{buses.length}</p>
              </div>
            </div>
          </div>

          {/* User registration list preview */}
          <div className="bg-zinc-950/40 p-5 rounded-2xl border border-zinc-800">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">Latest System Signups</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-850 text-zinc-500">
                    <th className="py-2.5">User ID</th>
                    <th className="py-2.5">Email Address</th>
                    <th className="py-2.5">Role</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900/60 text-zinc-300">
                  {systemUsers.slice(0, 5).map(u => (
                    <tr key={u.id}>
                      <td className="py-3 font-mono text-[10px] text-zinc-450">{u.id}</td>
                      <td className="py-3 font-semibold">{u.email}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          u.role === 'ADMIN' ? 'bg-purple-950 text-purple-400 border border-purple-500/10' : 
                          u.role === 'CONDUCTOR' ? 'bg-yellow-950 text-yellow-500 border border-yellow-500/10' : 
                          'bg-zinc-900 text-zinc-400 border border-zinc-850'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 text-emerald-400 font-bold">{u.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- B. MANAGE FLEET / SCHEDULES --- */}
      {adminTab === 'buses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* List of active scheduled buses */}
          <div className="bg-zinc-950/60 p-5 rounded-2xl border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Active Bus Units ({buses.length})</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {buses.map(b => (
                <div key={b.id} className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-850 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-zinc-200">{b.number}</p>
                    <p className="text-zinc-500">{b.route}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-400">${b.price.toFixed(2)}</p>
                    <p className="text-zinc-500">{b.departure}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bus route deploy form */}
          <div className="bg-zinc-950/60 p-5 rounded-2xl border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Schedule New Bus Route</h3>
            
            <form onSubmit={handleCreateBus} className="space-y-3">
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Bus Identification Number</label>
                <input 
                  type="text" 
                  required
                  placeholder="KA-05-AB-1234"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Route Description</label>
                <input 
                  type="text" 
                  required
                  placeholder="Bangalore ➔ Goa"
                  value={route}
                  onChange={(e) => setRoute(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Departure Timings</label>
                  <input 
                    type="text" 
                    required
                    placeholder="10:00 PM"
                    value={departure}
                    onChange={(e) => setDeparture(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Ticket Cost ($)</label>
                  <input 
                    type="number" 
                    required
                    value={price}
                    onChange={(e) => setPrice(parseFloat(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md shadow-purple-500/10"
              >
                Authorize Route Deployment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- C. CONDUCTORS & USER ACCOUNT CONTROL --- */}
      {adminTab === 'conductors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* User management list */}
          <div className="bg-zinc-950/60 p-5 rounded-2xl border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">All Accounts ({systemUsers.length})</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {systemUsers.map(u => (
                <div key={u.id} className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-850 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-semibold text-zinc-200">{u.email}</p>
                    <p className="text-[10px] font-mono text-zinc-500 mt-0.5">{u.id}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                    u.role === 'ADMIN' ? 'bg-purple-950 text-purple-400 border border-purple-500/10' : 
                    u.role === 'CONDUCTOR' ? 'bg-yellow-950 text-yellow-500 border border-yellow-500/10' : 
                    'bg-zinc-900 text-zinc-400 border border-zinc-850'
                  }`}>
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Create Conductor form */}
          <div className="bg-zinc-950/60 p-5 rounded-2xl border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Register Conductor Account</h3>
            
            <form onSubmit={handleCreateConductor} className="space-y-3">
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Conductor Email</label>
                <input 
                  type="email" 
                  required
                  placeholder="conductor@buskaro.com"
                  value={condEmail}
                  onChange={(e) => setCondEmail(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Assigned Password</label>
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={condPassword}
                  onChange={(e) => setCondPassword(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-850 rounded-xl py-2 px-3 text-xs focus:outline-none text-zinc-200"
                />
              </div>

              {condError && (
                <p className="text-[11px] text-red-400 flex items-center gap-1.5 bg-red-950/15 border border-red-500/10 p-2.5 rounded-xl">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {condError}
                </p>
              )}

              {condSuccess && (
                <p className="text-[11px] text-emerald-400 flex items-center gap-1.5 bg-emerald-950/15 border border-emerald-500/10 p-2.5 rounded-xl">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {condSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={condLoading}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md shadow-purple-500/10 flex justify-center items-center gap-1.5"
              >
                {condLoading ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Provisioning profile...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" /> Deploy Conductor Account
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
