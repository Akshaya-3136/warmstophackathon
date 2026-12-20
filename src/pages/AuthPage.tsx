import { useState } from 'react';
import { apiRequest, saveAuthSession } from '../lib/api.ts';
import type { AuthUser } from '../types.ts';

interface AuthPageProps {
  onSignedIn: (user: AuthUser) => void;
}

export function AuthPage({ onSignedIn }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'citizen' | 'host'>('citizen');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, password, role };
      const res = await apiRequest<{ token: string; user: AuthUser }>(path, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      saveAuthSession(res.token, res.user);
      onSignedIn(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="frost-panel rounded-2xl p-7 sm:p-8">
        <div className="flex items-center gap-2 rounded-lg bg-[#DCEEFF]/70 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-medium transition-colors ${
              mode === 'login' ? 'bg-white text-[#183451] shadow-sm' : 'text-[#34495E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-medium transition-colors ${
              mode === 'register' ? 'bg-white text-[#183451] shadow-sm' : 'text-[#34495E]'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="font-display mt-6 text-3xl font-semibold text-[#183451]">
          {mode === 'login' ? 'Welcome back' : 'Join WarmStop'}
        </h1>
        <p className="mt-1 text-xs text-[#34495E]">
          Track requests, manage approved shelter capacity, or verify sources.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#183451]">Full name</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#183451]">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#183451]">Password</label>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#183451]">Account role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'citizen' | 'host')}
                className="h-11 w-full rounded-lg border border-[#DCE3EA] bg-white px-3 text-sm"
              >
                <option value="citizen">Community member (find support & track requests)</option>
                <option value="host">Organisation operator (pending admin approval)</option>
              </select>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-[#F5E5D0] px-3 py-2 text-xs text-[#183451]">{error}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="winter-cta w-full cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo Evaluation Accounts */}
        <div className="mt-6 border-t border-[#DCE3EA] pt-5">
          <p className="text-xs font-medium text-[#183451]">Quick demo sign-in presets</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemo('citizen@warmstop.org', 'warmstop-citizen')}
              className="cursor-pointer rounded-lg border border-[#DCE3EA] bg-white px-3 py-1.5 text-xs text-[#34495E] hover:bg-[#DCEEFF]"
            >
              Citizen
            </button>
            <button
              type="button"
              onClick={() => fillDemo('operator@warmstop.org', 'warmstop-host')}
              className="cursor-pointer rounded-lg border border-[#DCE3EA] bg-white px-3 py-1.5 text-xs text-[#34495E] hover:bg-[#DCEEFF]"
            >
              Organisation Host
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@warmstop.org', 'warmstop-admin')}
              className="cursor-pointer rounded-lg border border-[#DCE3EA] bg-white px-3 py-1.5 text-xs text-[#34495E] hover:bg-[#DCEEFF]"
            >
              Administrator
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
