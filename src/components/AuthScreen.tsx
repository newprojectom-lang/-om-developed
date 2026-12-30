import React, { useEffect, useState } from 'react';
import appIcon from '../assets/images/app_icon_om_1798293584144.jpg';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import { ArrowLeft, Eye, EyeOff, Mail, LockKeyhole, ShieldCheck } from 'lucide-react';
import { apiRequest, getDeviceId, saveUserRefreshToken, setUserToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onSuccess: (user: UserProfile) => void;
  onBack?: () => void;
  onAdmin?: () => void;
}

let googleInitPromise: Promise<void> | null = null;

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess, onBack, onAdmin }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => { try { return localStorage.getItem('om_saved_email') || ''; } catch { return ''; } });
  const [rememberMe, setRememberMe] = useState(() => { try { return localStorage.getItem('om_remember_login') === '1'; } catch { return false; } });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleConfigLoading, setGoogleConfigLoading] = useState(true);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ googleConfigured: boolean; googleClientId?: string }>('/api/auth/config')
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setMessage({ type: 'err', text: res.error || 'Could not load Google login settings.' });
          return;
        }
        const clientId = res.data.googleClientId || '';
        if (!clientId) {
          setMessage({ type: 'err', text: 'Google Login is not configured on the server yet.' });
          return;
        }
        setGoogleClientId(clientId);
        if (!Capacitor.isNativePlatform()) {
          setMessage({ type: 'err', text: 'Google Login is available in the Android app.' });
          return;
        }
        try {
          googleInitPromise ??= GoogleSignIn.initialize({ clientId });
          await googleInitPromise;
        } catch (error) {
          googleInitPromise = null;
          if (active) setMessage({ type: 'err', text: error instanceof Error ? 'Google initialization failed: ' + error.message : 'Google Sign-In initialization failed.' });
        }
      })
      .catch((error) => {
        if (active) setMessage({ type: 'err', text: error instanceof Error ? 'Login settings request failed: ' + error.message : 'Could not load login settings.' });
      })
      .finally(() => {
        if (active) setGoogleConfigLoading(false);
      });
    return () => { active = false; };
  }, []);

  const finishLogin = async (data: { token: string; user: UserProfile }) => {
    setUserToken(data.token);
    // A successful credential check is not enough: persist the server session before opening the app.
    let session: Awaited<ReturnType<typeof apiRequest<{ refreshToken: string }>>> | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      session = await apiRequest<{ refreshToken: string }>('/api/auth/session/start', {
        method: 'POST',
        auth: 'user',
        body: { deviceId: getDeviceId() },
      });
      if (session.ok && session.data.refreshToken) break;
      const retryable = !session.status || session.status >= 500 || session.status === 408 || session.status === 429;
      if (attempt === 0 && retryable) {
        await new Promise((resolve) => window.setTimeout(resolve, 700));
        continue;
      }
      break;
    }
    if (!session?.ok || !session.data.refreshToken || !saveUserRefreshToken(session.data.refreshToken)) {
      setUserToken(null);
      throw new Error(session?.error || 'Secure login could not be saved on this phone. Please try again.');
    }
    onSuccess(data.user);
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setPasswordLoading(true);
    const path = mode === 'signup' ? '/api/auth/password/signup' : '/api/auth/password/login';
    const body = mode === 'signup'
      ? { name: name.trim(), email: email.trim().toLowerCase(), password, deviceId: getDeviceId() }
      : { email: email.trim().toLowerCase(), password, deviceId: getDeviceId() };
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>(path, { method: 'POST', body });
      if (!res.ok) {
        setMessage({ type: 'err', text: res.error || 'Could not sign in.' });
        return;
      }
      if (mode === 'login') { try { if (rememberMe) { localStorage.setItem('om_remember_login', '1'); localStorage.setItem('om_saved_email', email.trim().toLowerCase()); } else { localStorage.removeItem('om_remember_login'); localStorage.removeItem('om_saved_email'); } } catch {} }
      await finishLogin(res.data);
    } catch (error) {
      setMessage({ type: 'err', text: error instanceof Error ? error.message : 'Network error. Please try again.' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setMessage(null);
    if (!Capacitor.isNativePlatform()) {
      setMessage({ type: 'err', text: 'Google Login is available in the Android app.' });
      return;
    }
    if (!googleClientId) {
      setMessage({ type: 'err', text: googleConfigLoading ? 'Google login is still loading. Please wait a moment.' : 'Google Client ID was not received from the server.' });
      return;
    }
    setGoogleLoading(true);
    try {
      // Re-initialize on demand as well: a transient first initialization failure
      // must not leave the Google button calling signIn() with an uninitialized plugin.
      googleInitPromise ??= GoogleSignIn.initialize({ clientId: googleClientId });
      await googleInitPromise;
      try { await GoogleSignIn.signOut(); } catch { /* no previous session */ }
      const result = await GoogleSignIn.signIn();
      if (!result.idToken) throw new Error('Google did not return an ID token.');
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/google', {
        method: 'POST',
        body: { idToken: result.idToken, deviceId: getDeviceId() },
      });
      if (!res.ok) throw new Error(res.error || 'Google login verification failed.');
      await finishLogin(res.data);
    } catch (error) {
      setMessage({ type: 'err', text: error instanceof Error ? error.message : 'Google Login failed.' });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setMessage({
      type: 'err',
      text: 'Email password reset is not connected yet. Please contact support to recover your account.',
    });
  };

  return (
    <div className="relative isolate box-border min-h-[100dvh] overflow-x-hidden overflow-y-auto bg-[#EAF5FF] px-3 pt-[max(72px,calc(env(safe-area-inset-top,0px)+32px))] pb-6">
      {onAdmin && (
        <button type="button" onClick={onAdmin} className="absolute right-4 top-3 z-20 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 text-xs font-bold text-[#164477] shadow-sm backdrop-blur-xl">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Admin Panel
        </button>
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-8 h-72 w-72 rounded-full bg-sky-400/45 blur-[90px]" />
        <div className="absolute -right-24 top-24 h-80 w-80 rounded-full bg-emerald-400/35 blur-[100px]" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-blue-500/25 blur-[90px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/45 via-sky-100/25 to-emerald-100/45" />
      </div>

      <div className="mx-auto w-full max-w-md animate-fade-up">
        {onBack && <button type="button" onClick={onBack} className="mb-2 inline-flex min-h-[36px] items-center gap-2 rounded-full border border-white/70 bg-white/55 px-4 text-sm font-semibold text-[#164477] shadow-sm backdrop-blur-xl hover:bg-white/80">
          <ArrowLeft className="h-4 w-4" /> Home
        </button>}

        <section className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/35 p-3 shadow-[0_24px_70px_rgba(13,75,145,0.20)] backdrop-blur-2xl sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-300/35 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-blue-400/30 blur-3xl" />

          <div className="relative text-center">
            <div className="relative mx-auto mb-1 flex h-[4.2rem] w-[4.2rem] items-center justify-center rounded-full border border-cyan-200/80 bg-gradient-to-br from-[#062B73] via-[#0757B8] to-[#06316B] shadow-[0_0_0_5px_rgba(255,255,255,0.55),0_0_35px_rgba(0,153,255,0.55)]">
              <div className="absolute inset-1 rounded-full border border-cyan-300/70" />
              <img src={appIcon} alt="OM EARNS app logo" className="relative h-[3.24rem] w-[3.24rem] rounded-full object-contain" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-[#092B61] sm:text-3xl">
              OM <span className="bg-gradient-to-r from-[#0875E8] to-[#16B84C] bg-clip-text text-transparent">EARNS</span>
            </h1>
            <p className="mt-0 text-xs font-bold tracking-wide text-[#315B85]">Earn <span className="text-emerald-600">•</span> Learn <span className="text-emerald-600">•</span> Grow</p>
          </div>

          <div className="relative mt-3 rounded-2xl border border-white/90 bg-white/65 p-3 shadow-[0_8px_25px_rgba(21,91,159,0.10)] backdrop-blur-xl">
            <div className="flex items-center justify-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-600/25">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div className="text-left">
                <h2 className="text-base font-extrabold text-[#092B61]">Secure Login</h2>
                <p className="text-xs font-bold text-emerald-700">One Account Per Device</p>
                <p className="text-[11px] text-[#476582]">Your account, protected.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePasswordAuth} className="relative mt-3 space-y-2.5">
            {mode === 'signup' && (
              <label className="block">
                <span className="mb-1.5 block pl-1 text-xs font-bold text-[#153D70]">Full Name</span>
                <input required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" autoComplete="name" className="min-h-[52px] w-full rounded-2xl border border-white bg-white/80 px-4 text-sm font-medium text-[#123A6B] shadow-[0_5px_16px_rgba(26,88,153,0.08)] outline-none placeholder:text-[#6684A7] focus:border-sky-400 focus:ring-2 focus:ring-sky-200" />
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block pl-1 text-xs font-bold text-[#153D70]">Email Address</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#164B8B]" />
                <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="min-h-[48px] w-full rounded-full border border-white bg-white/85 pl-12 pr-4 text-sm font-medium text-[#123A6B] shadow-[0_5px_16px_rgba(26,88,153,0.09)] outline-none placeholder:text-[#6684A7] focus:border-sky-400 focus:ring-2 focus:ring-sky-200" />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block pl-1 text-xs font-bold text-[#153D70]">Password</span>
              <span className="relative block">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#164B8B]" />
                <input required type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'signup' ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'Create a strong password' : 'Enter your password'} className="min-h-[54px] w-full rounded-full border border-white bg-white/85 pl-12 pr-12 text-sm font-medium text-[#123A6B] shadow-[0_5px_16px_rgba(26,88,153,0.09)] outline-none placeholder:text-[#6684A7] focus:border-sky-400 focus:ring-2 focus:ring-sky-200" />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[#315B85] hover:bg-sky-100">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
              {mode === 'signup' && <span className="mt-1.5 block pl-2 text-[11px] text-[#56718F]">Use at least 8 characters with a strong mix.</span>}
            </label>

            {message && (
              <div role="alert" className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${message.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
                {message.text}
              </div>
            )}

            {mode === 'login' && <label className="flex items-center gap-2 pl-1 text-xs font-semibold text-[#315577]"><input type="checkbox" checked={rememberMe} onChange={(e) => { const checked = e.target.checked; setRememberMe(checked); try { localStorage.setItem('om_remember_login', checked ? '1' : '0'); if (!checked) localStorage.removeItem('om_saved_email'); } catch {} }} className="h-4 w-4 accent-[#0878F9]" /> Remember Me</label>}
            <button type="submit" disabled={passwordLoading || !email.trim() || !password || (mode === 'signup' && name.trim().length < 2)} className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-white/80 bg-gradient-to-r from-[#0878F9] via-[#087EEA] to-[#16C94A] text-base font-extrabold text-white shadow-[0_8px_22px_rgba(0,119,220,0.30)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60">
              {passwordLoading ? 'Please wait…' : mode === 'login' ? 'Login  →' : 'Create Account  →'}
            </button>
          </form>

          {mode === 'login' && (
            <button type="button" onClick={handleForgotPassword} className="relative mt-1 min-h-[32px] w-full text-center text-sm font-extrabold text-[#0755B8] hover:text-emerald-700">
              Forgot Password?
            </button>
          )}

          <div className="relative my-1.5 flex items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-sky-300 to-sky-200" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#355A7E]">OR</span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-sky-300 to-sky-200" />
          </div>

          <button type="button" onClick={handleGoogleLogin} disabled={googleLoading || googleConfigLoading} className="relative flex min-h-[46px] w-full items-center justify-center gap-3 rounded-full border border-white bg-white/85 text-sm font-extrabold text-[#173B67] shadow-[0_5px_16px_rgba(26,88,153,0.10)] transition hover:bg-white disabled:opacity-60">
            <span className="text-xl font-black text-[#4285F4]">G</span>
            {googleConfigLoading ? 'Loading Google…' : googleLoading ? 'Connecting…' : 'Continue with Google'}
          </button>

          <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(null); }} className="relative mt-1 min-h-[38px] w-full text-center text-sm font-semibold text-[#315577]">
            {mode === 'login' ? <>Don’t have an account? <span className="font-extrabold text-[#0755B8]">Sign Up</span></> : <>Already have an account? <span className="font-extrabold text-[#0755B8]">Login</span></>}
          </button>
          <p className="relative mt-1 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-[#55718E]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Protected sign-in for OM EARNS members
          </p>
        </section>
      </div>
    </div>
  );
};
