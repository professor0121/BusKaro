import React, { useState } from 'react';
import { supabase } from '../utils/supabase';
import { User as UserIcon, Lock, ShieldCheck, RefreshCw, AlertTriangle } from 'lucide-react';
import { UserRole } from 'shared-types';

interface AuthProps {
  onAuthSuccess: (user: { userId: string; email: string; role: UserRole }) => void;
  onAddLog: (service: string, type: 'info' | 'error', msg: string) => void;
}

export const Auth: React.FC<AuthProps> = ({ onAuthSuccess, onAddLog }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('All fields are required.');
      return;
    }
    setErrorMsg('');
    setLoading(true);

    const logPrefix = isRegister ? 'Register' : 'Login';
    onAddLog('auth-service', 'info', `Attempting Supabase auth: ${logPrefix} for ${email}`);

    try {
      if (isRegister) {
        // Sign up with custom role stored in metadata
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { role }
          }
        });

        if (error) throw error;

        // If email confirmation is enabled, user might not have a session immediately
        if (data.user) {
          const userRole = (data.user.user_metadata?.role as UserRole) || 'USER';
          onAddLog('auth-service', 'info', `Supabase Registration Successful. User ID: ${data.user.id}`);
          onAuthSuccess({
            userId: data.user.id,
            email: data.user.email || email,
            role: userRole
          });
        }
      } else {
        // Log in
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        if (data.user) {
          const userRole = (data.user.user_metadata?.role as UserRole) || 'USER';
          onAddLog('auth-service', 'info', `Supabase Login Successful. Issued session for role: ${userRole}`);
          onAuthSuccess({
            userId: data.user.id,
            email: data.user.email || email,
            role: userRole
          });
        }
      }
    } catch (err: any) {
      const errMsg = err.message || 'Authentication failed.';
      setErrorMsg(errMsg);
      onAddLog('auth-service', 'error', `Supabase auth failed: ${errMsg}`);
      
      // FALLBACK MOCK LOGIN (In case Supabase env keys are not set, user can still test)
      if (email && password && (supabase.auth as any).url?.includes('mock-project-id')) {
        onAddLog('auth-service', 'info', 'Missing Supabase Config. Proceeding with offline Mock authentication.');
        let finalRole = role;
        if (email.startsWith('admin')) finalRole = 'ADMIN';
        else if (email.startsWith('conductor')) finalRole = 'CONDUCTOR';

        onAuthSuccess({
          userId: `usr_mock_${Math.random().toString(36).substring(2, 6)}`,
          email,
          role: finalRole
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="my-auto max-w-md mx-auto w-full py-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">
          {isRegister ? 'Create BusKaro Account' : 'Welcome to BusKaro'}
        </h2>
        <p className="text-sm text-zinc-400">
          {isRegister 
            ? 'Sign up to secure seats and view live bus coordinates.' 
            : 'Sign in to book tickets, manage operations, or access metrics dashboards.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Email Address</label>
          <div className="relative">
            <UserIcon className="absolute left-3 top-3 h-4.5 w-4.5 text-zinc-600" />
            <input
              id="auth-email-input"
              type="email"
              required
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 transition-all text-zinc-100"
            />
          </div>
          <span className="text-[10px] text-zinc-500 mt-1 block">
            Tip: In offline mock mode, prefixing email with <strong>admin</strong> or <strong>conductor</strong> auto-assigns roles.
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4.5 w-4.5 text-zinc-600" />
            <input
              id="auth-password-input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 transition-all text-zinc-100"
            />
          </div>
        </div>

        {isRegister && (
          <div className="bg-zinc-900/40 p-3.5 border border-zinc-800/80 rounded-xl text-center">
            <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Passenger Account (USER)</span>
            <p className="text-[11px] text-zinc-500 mt-1">Conductor and administrator profiles must be created directly by system admins.</p>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-red-400 flex items-center gap-1.5 bg-red-950/20 border border-red-500/10 p-3 rounded-xl">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
          </p>
        )}

        <button
          id="auth-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg shadow-purple-500/10 mt-6 flex justify-center items-center gap-2"
        >
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" /> Authorization In Progress...
            </>
          ) : (
            isRegister ? 'Register Account' : 'Sign In to Platform'
          )}
        </button>

        <div className="text-center pt-4">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg('');
            }}
            className="text-xs text-purple-400 hover:underline"
          >
            {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </button>
        </div>
      </form>
    </div>
  );
};
