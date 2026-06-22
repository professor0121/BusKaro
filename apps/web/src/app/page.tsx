'use client';

import React, { useState, useEffect } from 'react';
import { Bus, LogOut, Clock, Bell } from 'lucide-react';
import { UserRole } from 'shared-types';
import { supabase } from '../utils/supabase';

// Component Imports
import { Auth } from '../components/Auth';
import { PassengerDashboard } from '../components/PassengerDashboard';
import { ConductorDashboard } from '../components/ConductorDashboard';
import { AdminDashboard } from '../components/AdminDashboard';

// Mock initial buses list
const INITIAL_BUSES = [
  { id: 'b-101', number: 'KA-01-F-2345', route: 'Bangalore ➔ Chennai', departure: '07:30 AM', arrival: '02:30 PM', price: 18.5, seatsLeft: 22, duration: '7h 0m' },
  { id: 'b-102', number: 'KA-03-A-9876', route: 'Bangalore ➔ Mumbai', departure: '09:00 PM', arrival: '11:00 AM', price: 35.0, seatsLeft: 8, duration: '14h 0m' },
  { id: 'b-103', number: 'MH-12-Q-5566', route: 'Mumbai ➔ Pune', departure: '12:00 PM', arrival: '03:15 PM', price: 12.0, seatsLeft: 34, duration: '3h 15m' },
  { id: 'b-104', number: 'TN-07-S-4400', route: 'Chennai ➔ Hyderabad', departure: '06:15 PM', arrival: '04:30 AM', price: 24.5, seatsLeft: 15, duration: '10h 15m' },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<'booking' | 'conductor' | 'admin'>('booking');
  const [currentUser, setCurrentUser] = useState<{ userId: string; email: string; role: UserRole } | null>(null);
  const [buses, setBuses] = useState(INITIAL_BUSES);
  
  // Simulation logs trace history
  const [simulationLogs, setSimulationLogs] = useState<{ id: string; service: string; type: string; msg: string; time: string; traceId: string }[]>([]);

  // System listener to load active Supabase session on startup
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const userRole = (session.user.user_metadata?.role as UserRole) || 'USER';
        setCurrentUser({
          userId: session.user.id,
          email: session.user.email || 'unknown@example.com',
          role: userRole
        });
        setActiveTab(userRole === 'ADMIN' ? 'admin' : userRole === 'CONDUCTOR' ? 'conductor' : 'booking');
        addLog('auth-service', 'info', `Restored active session for ${session.user.email} (Role: ${userRole})`);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const userRole = (session.user.user_metadata?.role as UserRole) || 'USER';
        setCurrentUser({
          userId: session.user.id,
          email: session.user.email || 'unknown@example.com',
          role: userRole
        });
      } else {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const addLog = (service: string, type: 'info' | 'error', msg: string, traceId = `tr-${Math.random().toString(36).substring(2, 9)}`) => {
    const newLog = {
      id: Math.random().toString(),
      service,
      type,
      msg,
      time: new Date().toLocaleTimeString(),
      traceId
    };
    setSimulationLogs(prev => [newLog, ...prev].slice(0, 10));
  };

  const handleAuthSuccess = (user: { userId: string; email: string; role: UserRole }) => {
    setCurrentUser(user);
    setActiveTab(user.role === 'ADMIN' ? 'admin' : user.role === 'CONDUCTOR' ? 'conductor' : 'booking');
  };

  const handleLogout = async () => {
    addLog('auth-service', 'info', `Terminating session for user: ${currentUser?.email}`);
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  const handleAddBus = (newBus: any) => {
    setBuses(prev => [...prev, newBus]);
  };

  return (
    <div className="flex-1 flex flex-col p-4 md:p-8 max-w-7xl mx-auto w-full animate-slide-up">
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 pb-6 border-b border-zinc-800 w-full">
        <div className="flex items-center gap-3 mb-4 md:mb-0">
          <div className="p-3 bg-purple-600 rounded-xl text-white shadow-lg shadow-purple-500/20 pulse-primary">
            <Bus className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 to-emerald-400 bg-clip-text text-transparent">
              BusKaro
            </h1>
            <p className="text-xs text-zinc-400">Supabase Connected Microservices Frontend</p>
          </div>
        </div>

        {currentUser && (
          <div className="flex items-center gap-4">
            <nav className="flex bg-zinc-900/60 p-1.5 rounded-xl border border-zinc-800">
              {currentUser.role === 'ADMIN' && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 'admin' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Admin Center
                </button>
              )}
              {(currentUser.role === 'ADMIN' || currentUser.role === 'CONDUCTOR') && (
                <button
                  onClick={() => setActiveTab('conductor')}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 'conductor' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Conductor Console
                </button>
              )}
              <button
                onClick={() => setActiveTab('booking')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'booking' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Passenger Dashboard
              </button>
            </nav>

            <div className="flex items-center gap-3 pl-4 border-l border-zinc-800">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-zinc-200">{currentUser.email}</p>
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold text-emerald-400">
                  {currentUser.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2.5 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 rounded-xl transition-all"
                title="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {!currentUser && (
          <div className="flex gap-2">
            <span className="text-xs text-zinc-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-600 animate-spin" /> Supabase Connection Ready
            </span>
          </div>
        )}
      </header>

      {/* Main layout grid splitting view components and logging cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start w-full">
        <main className="lg:col-span-2 glass p-6 md:p-8 rounded-3xl glass-glow flex flex-col min-h-[500px]">
          {!currentUser ? (
            <Auth onAuthSuccess={handleAuthSuccess} onAddLog={addLog} />
          ) : activeTab === 'admin' ? (
            <AdminDashboard 
              currentUser={currentUser} 
              buses={buses} 
              onAddBus={handleAddBus} 
              addLog={addLog} 
            />
          ) : activeTab === 'conductor' ? (
            <ConductorDashboard 
              currentUser={currentUser} 
              buses={buses} 
              addLog={addLog} 
            />
          ) : (
            <PassengerDashboard 
              currentUser={currentUser} 
              buses={buses} 
              addLog={addLog} 
            />
          )}
        </main>

        <aside className="glass p-6 rounded-3xl border border-zinc-800 max-h-[600px] flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-zinc-300 flex items-center gap-2">
                <Bell className="h-4.5 w-4.5 text-purple-400" /> Monorepo Stream Console
              </h3>
              <span className="text-[10px] text-zinc-500 font-mono">live_events</span>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1 scrollbar-thin">
              {simulationLogs.length === 0 ? (
                <div className="text-center py-12 text-zinc-650 text-xs">
                  Console idle. Trigger actions to populate system trace events.
                </div>
              ) : (
                simulationLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-900 text-[10px] font-mono leading-relaxed"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-purple-400 font-semibold">{log.service}</span>
                      <span className="text-zinc-600">{log.time}</span>
                    </div>
                    <p className={`text-xs ${log.type === 'error' ? 'text-red-400' : 'text-zinc-300'}`}>
                      {log.msg}
                    </p>
                    <div className="flex justify-between items-center mt-2 pt-1 border-t border-zinc-900/60 text-[9px] text-zinc-650">
                      <span>traceId: {log.traceId}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        log.type === 'error' 
                          ? 'bg-red-500/15 text-red-400' 
                          : 'bg-purple-500/15 text-purple-400'
                      }`}>
                        {log.type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800/60 text-center">
            <p className="text-[9px] text-zinc-500">
              Logs stream via Promtail ➔ Loki ➔ Grafana logs engine.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
