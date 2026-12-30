import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import {
  Clock,
  Download,
  LogIn,
  LogOut,
  Mail,
  Headset,
  MoreVertical,
  PlayCircle,
  Smartphone,
  User,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
const ExploreScreen = lazy(() => import('./components/ExploreScreen').then((m) => ({ default: m.ExploreScreen })));
const CampaignScreen = lazy(() => import('./components/CampaignScreen').then((m) => ({ default: m.CampaignScreen })));
const OngoingScreen = lazy(() => import('./components/OngoingScreen').then((m) => ({ default: m.OngoingScreen })));
const LeaderboardScreen = lazy(() => import('./components/LeaderboardScreen').then((m) => ({ default: m.LeaderboardScreen })));
const DailyCheckInScreen = lazy(() => import('./components/DailyCheckInScreen').then((m) => ({ default: m.DailyCheckInScreen })));
const AgentsScreen = lazy(() => import('./components/AgentsScreen').then((m) => ({ default: m.AgentsScreen })));
const ReferScreen = lazy(() => import('./components/ReferScreen').then((m) => ({ default: m.ReferScreen })));
const BotTasksScreen = lazy(() => import('./components/BotTasksScreen').then((m) => ({ default: m.BotTasksScreen })));
const MyTasksScreen = lazy(() => import('./components/MyTasksScreen').then((m) => ({ default: m.MyTasksScreen })));
const WatchAndEarnScreen = lazy(() => import('./components/WatchAndEarnScreen').then((m) => ({ default: m.WatchAndEarnScreen })));
const WalletScreen = lazy(() => import('./components/WalletScreen').then((m) => ({ default: m.WalletScreen })));
const HistoryScreen = lazy(() => import('./components/ProfileHistoryScreens').then((m) => ({ default: m.HistoryScreen })));
const ProfileScreen = lazy(() => import('./components/ProfileHistoryScreens').then((m) => ({ default: m.ProfileScreen })));
const GmailProductivityScreen = lazy(() => import('./components/GmailProductivityScreen').then((m) => ({ default: m.GmailProductivityScreen })));
const AuthScreen = lazy(() => import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
import { apiRequest, clearSavedUserRefreshToken, getDeviceId, getSavedUserRefreshToken, saveUserRefreshToken, setUserToken } from './lib/api';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { RouteView, UserProfile } from './types';

const PREVIEW_MODE = import.meta.env.VITE_PREVIEW_MODE === 'true';

function readInitialView(): RouteView {
  if (typeof window === 'undefined') return 'home';
  const p = window.location.pathname.toLowerCase();
  const h = window.location.hash.toLowerCase();
  if (p === '/admin' || h === '#/admin') return 'admin';
  return 'home';
}

export default function App() {
  const [view, setView] = useState<RouteView>(() => PREVIEW_MODE ? 'home' : (readInitialView() === 'admin' ? 'admin' : 'auth'));
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(PREVIEW_MODE ? {
    id: 'preview-user',
    name: 'Preview User',
    mobile: '',
    email: 'preview@om-earns.local',
    authMethod: 'password',
    referralCode: 'PREVIEW01',
    referredByCode: null,
    verifiedReferralsCount: 0,
    referralRewardBatchesClaimed: 0,
    agentsBalance: 0,
    walletBalanceInr: 0,
    gamePointsBalance: 0,
    createdAt: Date.now(),
  } : null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [authRestoring, setAuthRestoring] = useState(!PREVIEW_MODE);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    if (PREVIEW_MODE) { setAuthRestoring(false); return; }
    // Complete any logout revocation that could not reach the server before the app closed.
    try {
      const pendingRevocation = window.localStorage.getItem('om_user_pending_revoke');
      if (pendingRevocation) {
        void apiRequest('/api/auth/session/revoke', { method: 'POST', body: { refreshToken: pendingRevocation } }).then((result) => {
          if (result.ok) window.localStorage.removeItem('om_user_pending_revoke');
        });
      }
    } catch { /* storage may be unavailable on restricted WebViews */ }
    if (readInitialView() === 'admin') { setAuthRestoring(false); return; }
    let active = true;
    let restoring = false;
    let sessionRestored = false;
    let retryTimer: number | undefined;
    let retryDelay = 1500;

    const restoreSession = async () => {
      if (!active || restoring) return;
      const savedRefreshToken = getSavedUserRefreshToken();
      if (!savedRefreshToken) {
        setAuthRestoring(false);
        return;
      }
      restoring = true;
      setAuthRestoring(true);
      try {
        const refreshed = await apiRequest<{ token: string; refreshToken: string; user: UserProfile }>(
          '/api/auth/session/refresh',
          { method: 'POST', body: { refreshToken: savedRefreshToken, deviceId: getDeviceId() } }
        );
        if (!active) return;
        if (!refreshed.ok) {
          // A server rejection means the saved session is genuinely invalid. Network
          // and server failures are temporary: keep the token and retry automatically.
          if (refreshed.status === 400 || refreshed.status === 401 || refreshed.status === 403) {
            clearSavedUserRefreshToken();
            setUserToken(null);
            setAuthRestoring(false);
            return;
          }
          retryTimer = window.setTimeout(() => { void restoreSession(); }, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
          return;
        }
        if (!refreshed.data.token || !refreshed.data.refreshToken || !refreshed.data.user) {
          retryTimer = window.setTimeout(() => { void restoreSession(); }, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
          return;
        }
        if (!saveUserRefreshToken(refreshed.data.refreshToken)) {
          retryTimer = window.setTimeout(() => { void restoreSession(); }, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
          return;
        }
        retryDelay = 1500;
        sessionRestored = true;
        setUserToken(refreshed.data.token);
        setUser(refreshed.data.user);
        setView((current) => current === 'admin' ? 'admin' : 'home');
        setAuthRestoring(false);
      } catch {
        if (active) {
          retryTimer = window.setTimeout(() => { void restoreSession(); }, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
        }
      } finally {
        restoring = false;
      }
    };

    const retryRestore = () => {
      if (!active || sessionRestored || !getSavedUserRefreshToken()) return;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      retryTimer = undefined;
      retryDelay = 1500;
      void restoreSession();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') retryRestore();
    };

    void restoreSession();
    window.addEventListener('online', retryRestore);
    window.addEventListener('focus', retryRestore);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      window.removeEventListener('online', retryRestore);
      window.removeEventListener('focus', retryRestore);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Register FCM only after a real authenticated native-app session exists.
  useEffect(() => {
    if (!user || PREVIEW_MODE || !Capacitor.isNativePlatform()) return;
    let active = true;
    let registrationListener: { remove: () => Promise<void> } | undefined;
    let errorListener: { remove: () => Promise<void> } | undefined;
    const setupPush = async () => {
      try {
        registrationListener = await PushNotifications.addListener('registration', (token) => {
          if (!active) return;
          void apiRequest('/api/push/register', {
            method: 'POST', auth: 'user', body: { token: token.value, platform: Capacitor.getPlatform() },
          });
        });
        errorListener = await PushNotifications.addListener('registrationError', (error) => {
          console.warn('Push registration failed:', error.error);
        });
        let permission = await PushNotifications.checkPermissions();
        if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
          permission = await PushNotifications.requestPermissions();
        }
        if (permission.receive === 'granted' && active) await PushNotifications.register();
      } catch (error) {
        console.warn('Push setup unavailable:', error);
      }
    };
    void setupPush();
    return () => {
      active = false;
      void registrationListener?.remove();
      void errorListener?.remove();
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || user.referredByCode) return;
    const inviteCode = new URLSearchParams(window.location.search).get('invite');
    if (!inviteCode) return;
    apiRequest<{ message: string; user: UserProfile }>('/api/referrals/apply', {
      method: 'POST', auth: 'user', body: { code: inviteCode.trim().toUpperCase() },
    }).then((res) => {
      if (res.ok) setUser(res.data.user);
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    });
  }, [user]);

  useEffect(() => {
    setWelcomeOpen(true);
    const timer = window.setTimeout(() => setWelcomeOpen(false), 900);
    return () => window.clearTimeout(timer);
  }, []);

useEffect(() => {
    const onPop = () => setView(!user ? 'auth' : readInitialView());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, [user]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [menuOpen]);

  const navigate = (next: RouteView) => {
    setMenuOpen(false);
    if (next === 'admin') setAuthRestoring(false);
    if (!user && next !== 'auth' && next !== 'admin') {
      setView('auth');
      return;
    }
    setView(next);
    if (next === 'home' && (window.location.pathname === '/admin' || window.location.hash === '#/admin')) {
      window.history.replaceState({}, '', '/');
    }
  };

  const handleLogout = () => {
    const refreshToken = getSavedUserRefreshToken();
    if (refreshToken) {
      // Queue revocation locally first, then remove it only after the server confirms.
      // This prevents a lost network request from silently leaving a live refresh session.
      try { window.localStorage.setItem('om_user_pending_revoke', refreshToken); } catch { /* best effort */ }
      void apiRequest('/api/auth/session/revoke', { method: 'POST', body: { refreshToken } }).then((result) => {
        if (result.ok) {
          try { window.localStorage.removeItem('om_user_pending_revoke'); } catch { /* best effort */ }
        }
      });
    }
    clearSavedUserRefreshToken();
    setUserToken(null);
    setUser(null);
    setMenuOpen(false);
    setView('auth');
  };

  const handleDownloadZip = () => {
    setMenuOpen(false);
    const link = document.createElement('a');
    link.href = '/api/project/download-zip';
    link.download = 'om-developed-project.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="app-shell-bg min-h-screen text-[#092B61]">
      {welcomeOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#092B61] via-[#0878F9] to-[#16C94A] px-6">
          <div className="w-full max-w-sm text-center text-white">
            <div className="relative mx-auto mb-6 flex h-40 w-40 items-center justify-center">
              <div className="absolute inset-2 rounded-full bg-cyan-300/10 blur-2xl" />
              <img src="/om-earns-logo.svg" alt="OM EARNS" className="relative h-36 w-36 object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.22)]" />
            </div>
            <h2 className="text-3xl font-black tracking-tight">OM EARNS</h2>
            <p className="mt-2 text-sm font-semibold text-blue-100">India’s First Multitasking App</p>
            <div className="mx-auto mt-7 h-1.5 w-48 overflow-hidden rounded-full bg-white/20"><div className="h-full w-1/2 rounded-full bg-cyan-300 animate-[om-loading_1.2s_ease-in-out_infinite]" /></div>
            <p className="mt-3 text-xs font-medium tracking-[0.25em] text-white/70">LOADING EXPERIENCE</p>
          </div>
        </div>
      )}

      {/* Clean single-row top bar: Brand wordmark + three-dot menu (⋮) */}
      <header className={`app-header sticky top-0 z-30 border-b border-[#B9DCFF] bg-white/90 backdrop-blur-md ${view === 'auth' ? 'hidden' : ''}`}>
        <div className="relative mx-auto flex h-14 max-w-4xl items-center justify-center px-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center justify-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#092B61] whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B9DCFF] bg-white px-4 py-2 text-sm font-extrabold tracking-wide text-[#0755B8] shadow-sm">
              <span aria-hidden="true" className="text-base">🇮🇳</span>
              <span>Made in India</span>
            </span>
          </button>

          {/* Three-dot menu (⋮) holding Profile, History, Watch & Earn, Wallet, Gmail, Install, Export, Sign In */}
          {view !== 'admin' && view !== 'auth' && (
            <div ref={menuRef} className="absolute right-4 top-1/2 -translate-y-1/2">
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#092B61] transition-colors hover:bg-[#DCEEFF] focus-visible:outline-2 focus-visible:outline-[#0878F9]"
              >
                <MoreVertical className="h-5 w-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl bg-white py-1.5 shadow-[0_14px_38px_rgba(11,31,58,0.16)] border border-[#DCEEFF]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('profile')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <User className="h-4 w-4 text-[#0878F9]" />
                    Profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      window.location.href = 'https://wa.me/918979466257?text=' + encodeURIComponent('Hello OM EARNS Support, I need help.');
                    }}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <Headset className="h-4 w-4 text-[#16A34A]" />
                    Help &amp; Support
                  </button>
                  <div className="my-1 h-px bg-[#DCEEFF]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('history')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <Clock className="h-4 w-4 text-[#0878F9]" />
                    History
                  </button>
                  <div className="my-1 h-px bg-[#DCEEFF]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('watchEarn')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <PlayCircle className="h-4 w-4 text-blue-600" />
                    Watch Ads & Earn
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('wallet')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <Wallet className="h-4 w-4 text-[#0878F9]" />
                    Wallet
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('gmail')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <Mail className="h-4 w-4 text-[#0878F9]" />
                    Gmail Productivity
                  </button>
                  <div className="my-1 h-px bg-[#E0F2FE]" />
                  {isInstallable && !isInstalled && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={async () => {
                        setMenuOpen(false);
                        await install();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                    >
                      <Smartphone className="h-4 w-4 text-[#0878F9]" />
                      Install App
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadZip}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <Download className="h-4 w-4 text-[#0878F9]" />
                    Download Project ZIP
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('admin')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#092B61] hover:bg-[#EFF7FF]"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Admin Panel
                  </button>
                  <div className="my-1 h-px bg-[#E0F2FE]" />
                  {PREVIEW_MODE ? (
                    <div className="px-4 py-3 text-xs font-bold text-amber-700 bg-amber-50">
                      PREVIEW MODE · Payments and changes disabled
                    </div>
                  ) : user ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigate('auth')}
                      className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#092B61] hover:bg-[#EFF7FF]"
                    >
                      <LogIn className="h-4 w-4 text-[#0878F9]" />
                      Sign In
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {PREVIEW_MODE && (
        <div className="sticky top-14 z-20 bg-amber-100 px-3 py-2 text-center text-xs font-bold text-amber-900">
          TESTING APK · Preview account · Payments and data changes are disabled
        </div>
      )}

      <main className="pb-28">
        {authRestoring ? (
          <div className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 text-sm font-semibold text-[#47607E]">
            Restoring your secure session… Please keep the app open while connection is restored.
          </div>
        ) : null}
        {!authRestoring && <Suspense fallback={<div className="mx-auto flex min-h-[45vh] max-w-xl items-center justify-center px-4 text-sm font-semibold text-[#47607E]">Loading…</div>}>
        {view === 'home' && <HomeScreen onNavigate={navigate} user={user} />}
        {view === 'explore' && <ExploreScreen onNavigate={navigate} onBack={() => navigate('home')} user={user} />}
        {view === 'quickExplore' && <ExploreScreen onNavigate={navigate} onBack={() => navigate('home')} user={user} quickOnly />}
        {view === 'campaign' && <CampaignScreen onBack={() => navigate('home')} user={user} onRequireAuth={() => navigate('auth')} />}
        {view === 'agents' && (
          <AgentsScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onUserUpdated={setUser}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'refer' && (
          <ReferScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onUserUpdated={setUser}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'myTasks' && <MyTasksScreen userId={user?.id || 'preview-user'} onBack={() => navigate('home')} />}
        {view === 'watchEarn' && <WatchAndEarnScreen onBack={() => navigate('home')} />}
        {view === 'tasks' && (
          <BotTasksScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'ongoing' && <OngoingScreen onBack={() => navigate('home')} />}
        {view === 'leaderboard' && <LeaderboardScreen onBack={() => navigate('home')} />}
        {view === 'dailyBonus' && (
          <DailyCheckInScreen onBack={() => navigate('home')} />
        )}
        {view === 'wallet' && (
          <WalletScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'profile' && (
          <ProfileScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onUserUpdated={setUser}
            onLogout={handleLogout}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'history' && (
          <HistoryScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'gmail' && (
          <GmailProductivityScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'auth' && (
          <AuthScreen
            onSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              setView('home');
            }}
            onAdmin={() => navigate('admin')}
          />
        )}
        {view === 'admin' && <AdminPanel onExit={() => navigate('home')} />}
        </Suspense>}
      </main>

      {view !== 'admin' && view !== 'auth' && (
        <nav id="OM_BOTTOM_NAV" className="fixed inset-x-0 bottom-0 z-40 border-t border-sky-100 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(15,50,90,0.08)] backdrop-blur">
          <div className="mx-auto flex h-16 max-w-xl items-center justify-around">
            <button onClick={() => navigate('home')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'home' ? 'text-[#0755B8]' : 'text-slate-400'}`}><span className="text-lg">⌂</span>Home</button>
            <button onClick={() => navigate('ongoing')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'ongoing' ? 'text-[#10A83D]' : 'text-slate-400'}`}><span className="text-lg">◷</span>Ongoing</button>
            <button onClick={() => navigate("leaderboard")} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === "leaderboard" ? "text-blue-700" : "text-slate-400"}`}><span className="text-lg">🏆</span>Leaderboard</button>
            <button onClick={() => navigate('wallet')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'wallet' ? 'text-blue-700' : 'text-slate-400'}`}><span className="text-lg">▣</span>Wallet</button>
            <button onClick={() => navigate('refer')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'refer' ? 'text-blue-700' : 'text-slate-400'}`}><span className="text-lg">♧</span>Refer</button>
          </div>
        </nav>
      )}

    </div>
  );
}
