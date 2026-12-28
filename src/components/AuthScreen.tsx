
import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import { ArrowLeft, ShieldCheck, Smartphone } from 'lucide-react';
import { apiRequest, getDeviceId, setUserToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
}

let googleInitPromise: Promise<void> | null = null;

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess, onBack }) => {
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [googleClientId, setGoogleClientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    apiRequest<{
      googleConfigured: boolean;
      googleClientId?: string;
    }>('/api/auth/config').then(async (res) => {
      if (!active || !res.ok) return;

      const clientId = res.data.googleClientId || '';

      if (clientId && Capacitor.isNativePlatform()) {
        try {
          googleInitPromise ??= GoogleSignIn.initialize({ clientId });
          await googleInitPromise;

          if (active) setGoogleClientId(clientId);
        } catch {
          googleInitPromise = null;
          if (active) {
            setMessage({
              type: 'err',
              text: 'Google Sign-In initialization failed. Please try again.',
            });
          }
        }
      } else if (active && !clientId) {
        setMessage({
          type: 'err',
          text: 'Google Login is not configured on the server.',
        });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    const res = await apiRequest<{
      message: string;
      previewOtp?: string;
    }>('/api/auth/otp/request', {
      method: 'POST',
      body: { mobile: mobile.trim() },
    });

    setLoading(false);

    if (!res.ok) {
      setMessage({ type: 'err', text: res.error || 'Could not send OTP.' });
      return;
    }

    setPreviewOtp(res.data.previewOtp || null);
    setStep('otp');
    setMessage({ type: 'ok', text: res.data.message });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    const res = await apiRequest<{
      token: string;
      user: UserProfile;
    }>('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        mobile: mobile.trim(),
        otp: otp.trim(),
        name: name.trim() || undefined,
        deviceId: getDeviceId(),
      },
    });

    setLoading(false);

    if (!res.ok) {
      setMessage({ type: 'err', text: res.error || 'Verification failed.' });
      return;
    }

    setUserToken(res.data.token);
    onSuccess(res.data.user);
  };

  const handleGoogleLogin = async () => {
    setMessage(null);

    if (!Capacitor.isNativePlatform()) {
      setMessage({
        type: 'err',
        text: 'Google Login is currently configured for the Android app.',
      });
      return;
    }

    if (!googleClientId) {
      setMessage({
        type: 'err',
        text: 'Google Sign-In is not ready. Check server configuration and try again.',
      });
      return;
    }

    setLoading(true);

    try {
      // Clear the previous Google session so another account can be selected.
      try {
        await GoogleSignIn.signOut();
      } catch {
        // Continue if no previous Google session exists.
      }

      const result = await GoogleSignIn.signIn();

      if (!result.idToken) {
        throw new Error('Google did not return an ID token.');
      }

      const res = await apiRequest<{
        token: string;
        user: UserProfile;
      }>('/api/auth/google', {
        method: 'POST',
        body: {
          idToken: result.idToken,
          deviceId: getDeviceId(),
        },
      });

      if (!res.ok) {
        throw new Error(res.error || 'Google login verification failed.');
      }

      setUserToken(res.data.token);
      setLoading(false);
      onSuccess(res.data.user);
    } catch (error) {
      setLoading(false);

      const errorText =
        error instanceof Error ? error.message : 'Google Login failed.';

      setMessage({
        type: 'err',
        text: errorText,
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-6 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#0B1F3A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Home
      </button>

      <div className="rounded-3xl bg-white p-6 shadow-[0_10px_34px_rgba(14,165,233,0.12)] sm:p-8">
        <div className="mb-6 text-center">
          <img
            src="/src/assets/images/app_icon_om_1798293584144.jpg"
            alt="OM DEVELOPED"
            referrerPolicy="no-referrer"
            className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-sm"
          />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#0B1F3A]">
            Sign In
          </h1>
          <p className="mt-1 text-xs text-[#47607E]">
            One account per device protection enabled.
          </p>
        </div>

        {step === 'mobile' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Mobile Number
              </label>
              <div className="flex items-center rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3">
                <span className="pr-2 text-sm font-semibold text-[#47607E]">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full min-h-[44px] bg-transparent text-sm text-[#0B1F3A] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Your Name (New Accounts)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
              />
            </div>

            {message && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  message.type === 'ok'
                    ? 'bg-[#E0F2FE] text-[#0B1F3A]'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || mobile.length !== 10}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60"
            >
              <Smartphone className="h-4 w-4" />
              {loading ? 'Sending OTP…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {previewOtp && (
              <div className="rounded-xl bg-[#E0F2FE] px-4 py-3 text-center">
                <div className="text-[11px] font-medium text-[#47607E]">
                  Preview OTP
                </div>
                <div className="mt-0.5 font-mono text-2xl font-bold tracking-widest text-[#0B1F3A]">
                  {previewOtp}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Enter 6-Digit OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full min-h-[48px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-4 text-center font-mono text-xl tracking-widest text-[#0B1F3A] outline-none focus:border-[#0EA5E9]"
              />
            </div>

            {message && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  message.type === 'ok'
                    ? 'bg-[#E0F2FE] text-[#0B1F3A]'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="min-h-[48px] w-full rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60"
            >
              {loading ? 'Verifying…' : 'Verify & Continue'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('mobile');
                setOtp('');
                setPreviewOtp(null);
              }}
              className="w-full min-h-[40px] text-xs font-semibold text-[#47607E] hover:text-[#0B1F3A]"
            >
              Change mobile number
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E0F2FE]" />
          <span className="text-xs text-[#47607E]">or</span>
          <div className="h-px flex-1 bg-[#E0F2FE]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#BAE6FD] bg-white text-sm font-semibold text-[#0B1F3A] hover:bg-[#F7FCFF] disabled:opacity-60"
        >
          {loading ? 'Please wait…' : 'Continue with Google'}
        </button>

        {message && step === 'mobile' && (
          <div className="mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium bg-red-50 text-red-700">
            {message.text}
          </div>
        )}

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#47607E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0284C7]" />
          We never ask for Google passwords or recovery codes.
        </p>
      </div>
    </div>
  );
};
