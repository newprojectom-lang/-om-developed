import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiRequest, getDeviceId, setUserToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
}

let googleInitPromise: Promise<void> | null = null;

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess, onBack }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ googleConfigured: boolean; googleClientId?: string }>('/api/auth/config')
      .then(async (res) => {
        if (!active || !res.ok) return;
        const clientId = res.data.googleClientId || '';
        if (clientId && Capacitor.isNativePlatform()) {
          try {
            googleInitPromise ??= GoogleSignIn.initialize({ clientId });
            await googleInitPromise;
            if (active) setGoogleClientId(clientId);
          } catch {
            googleInitPromise = null;
            if (active) setMessage({ type: 'err', text: 'Google Sign-In initialization failed. Please try again.' });
          }
        } else if (active && !clientId) {
          setMessage({ type: 'err', text: 'Google Login is not configured on the server yet.' });
        }
      })
      .catch(() => {
        if (active) setMessage({ type: 'err', text: 'Could not load login settings. Please try again.' });
      });
    return () => { active = false; };
  }, []);

  const finishLogin = (data: { token: string; user: UserProfile }) => {
    setUserToken(data.token);
    onSuccess(data.user);
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    const path = mode === 'signup' ? '/api/auth/password/signup' : '/api/auth/password/login';
    const body = mode === 'signup'
      ? { name: name.trim(), email: email.trim().toLowerCase(), password, deviceId: getDeviceId() }
      : { email: email.trim().toLowerCase(), password, deviceId: getDeviceId() };
    const res = await apiRequest<{ token: string; user: UserProfile }>(path, {
      method: 'POST',
      body,
    });
    setLoading(false);
    if (!res.ok) {
      setMessage({ type: 'err', text: res.error || 'Could not sign in.' });
      return;
    }
    finishLogin(res.data);
  };

  const handleGoogleLogin = async () => {
    setMessage(null);
    if (!Capacitor.isNativePlatform()) {
      setMessage({ type: 'err', text: 'Google Login is available in the Android app.' });
      return;
    }
    if (!googleClientId) {
      setMessage({ type: 'err', text: 'Google Sign-In is not configured on the server yet.' });
      return;
    }
    setLoading(true);
    try {
      try { await GoogleSignIn.signOut(); } catch { /* no previous session */ }
      const result = await GoogleSignIn.signIn();
      if (!result.idToken) throw new Error('Google did not return an ID token.');
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/google', {
        method: 'POST',
        body: { idToken: result.idToken, deviceId: getDeviceId() },
      });
      if (!res.ok) throw new Error(res.error || 'Google login verification failed.');
      finishLogin(res.data);
    } catch (error) {
      setMessage({
        type: 'err',
        text: error instanceof Error ? error.message : 'Google Login failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-6 animate-fade-up">
      <button type="button" onClick={onBack} className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#0B1F3A]">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>

      <div className="rounded-3xl bg-white p-6 shadow-[0_10px_34px_rgba(14,165,233,0.12)] sm:p-8">
        <div className="mb-6 text-center">
          <img src="/src/assets/images/app_icon_om_1798293584144.jpg" alt="OM EARNS" className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-sm" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#0B1F3A]">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="mt-1 text-xs text-[#47607E]">One account per device protection enabled.</p>
        </div>

        <form onSubmit={handlePasswordAuth} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Full Name</label>
              <input required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" className="w-full min-h-[46px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Email Address</label>
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full min-h-[46px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Password</label>
            <input required type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'signup' ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'Create a strong password' : 'Enter your password'} className="w-full min-h-[46px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]" />
            {mode === 'signup' && <p className="mt-1 text-[10px] text-[#64748B]">8+ characters, uppercase, lowercase, number and symbol.</p>}
          </div>

          {message && (
            <div className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${message.type === 'ok' ? 'bg-[#E0F2FE] text-[#0B1F3A]' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </div>
          )}

          <button type="submit" disabled={loading || !email.trim() || !password || (mode === 'signup' && name.trim().length < 2)} className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60">
            {loading ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E0F2FE]" />
          <span className="text-xs text-[#47607E]">or</span>
          <div className="h-px flex-1 bg-[#E0F2FE]" />
        </div>

        <button type="button" onClick={handleGoogleLogin} disabled={loading} className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#BAE6FD] bg-white text-sm font-semibold text-[#0B1F3A] hover:bg-[#F7FCFF] disabled:opacity-60">
          {loading ? 'Please wait…' : 'Continue with Google'}
        </button>

        <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(null); }} className="mt-4 min-h-[42px] w-full text-xs font-semibold text-[#0369A1]">
          {mode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
        </button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#47607E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0284C7]" />
          One account per device. Multiple-account abuse is restricted.
        </p>
      </div>
    </div>
  );
};
