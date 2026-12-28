import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Gamepad2,
  LogIn,
  LogOut,
  Mail,
  MoreVertical,
  Smartphone,
  User,
  Wallet,
} from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
import { DailyCheckInScreen } from './components/DailyCheckInScreen';
import { AgentsScreen } from './components/AgentsScreen';
import { ReferScreen } from './components/ReferScreen';
import { BotTasksScreen } from './components/BotTasksScreen';
import { PlayAndEarnScreen } from './components/PlayAndEarnScreen';
import { WalletScreen } from './components/WalletScreen';
import { HistoryScreen, ProfileScreen } from './components/ProfileHistoryScreens';
import { GmailProductivityScreen } from './components/GmailProductivityScreen';
import { AuthScreen } from './components/AuthScreen';
import { AdminPanel } from './components/AdminPanel';
import { setUserToken } from './lib/api';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { RouteView, UserProfile } from './types';

function readInitialView(): RouteView {
  if (typeof window === 'undefined') return 'home';
  const p = window.location.pathname.toLowerCase();
  const h = window.location.hash.toLowerCase();
  if (p === '/admin' || h === '#/admin') return 'admin';
  return 'home';
}

export default function App() {
  const [view, setView] = useState<RouteView>(readInitialView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    setWelcomeOpen(true);
    const timer = window.setTimeout(() => setWelcomeOpen(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onPop = () => setView(readInitialView());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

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
    setView(next);
    if (next === 'home' && (window.location.pathname === '/admin' || window.location.hash === '#/admin')) {
      window.history.replaceState({}, '', '/');
    }
  };

  const handleLogout = () => {
    setUserToken(null);
    setUser(null);
    setMenuOpen(false);
    setView('home');
  };

  const handlePointsUpdated = (newPoints: number) => {
    setUser((prev) => (prev ? { ...prev, gamePointsBalance: newPoints } : prev));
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
    <div className="min-h-screen bg-[#EDF7FF] text-[#0B1F3A]">
      {/* Clean single-row top bar: Brand wordmark + three-dot menu (⋮) */}
      <header className="app-header sticky top-0 z-30 border-b border-[#D6EEFF] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            <img src="/om-developed-logo.png" alt="OM DEVELOPED" className="h-10 w-10 rounded-xl object-contain" />
            <span>OM DEVELOPED</span>
          </button>

          {/* Three-dot menu (⋮) holding Profile, History, Play and Earn, Wallet, Gmail, Install, Export, Sign In */}
          {view !== 'admin' && (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#0B1F3A] transition-colors hover:bg-[#E0F2FE] focus-visible:outline-2 focus-visible:outline-[#0EA5E9]"
              >
                <MoreVertical className="h-5 w-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl bg-white py-1.5 shadow-[0_14px_38px_rgba(11,31,58,0.16)] border border-[#E0F2FE]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('profile')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <User className="h-4 w-4 text-[#0284C7]" />
                    Profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('history')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <Clock className="h-4 w-4 text-[#0284C7]" />
                    History
                  </button>
                  <div className="my-1 h-px bg-[#E0F2FE]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('play')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <Gamepad2 className="h-4 w-4 text-[#0284C7]" />
                    Play and Earn
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('wallet')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <Wallet className="h-4 w-4 text-[#0284C7]" />
                    Wallet
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigate('gmail')}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <Mail className="h-4 w-4 text-[#0284C7]" />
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
                      className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                    >
                      <Smartphone className="h-4 w-4 text-[#0284C7]" />
                      Install App
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadZip}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-medium text-[#0B1F3A] hover:bg-[#EDF7FF]"
                  >
                    <Download className="h-4 w-4 text-[#0284C7]" />
                    Download Project ZIP
                  </button>
                  <div className="my-1 h-px bg-[#E0F2FE]" />
                  {user ? (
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
                      className="flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-sm font-semibold text-[#0B1F3A] hover:bg-[#EDF7FF]"
                    >
                      <LogIn className="h-4 w-4 text-[#0284C7]" />
                      Sign In
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="pb-28">
        {view === 'home' && <HomeScreen onNavigate={navigate} />}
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
        {view === 'tasks' && (
          <BotTasksScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'play' && (
          <PlayAndEarnScreen
            user={user}
            onRequireAuth={() => navigate('auth')}
            onPointsUpdated={handlePointsUpdated}
            onBack={() => navigate('home')}
          />
        )}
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
              navigate('home');
            }}
            onBack={() => navigate('home')}
          />
        )}
        {view === 'admin' && <AdminPanel onExit={() => navigate('home')} />}
      </main>

      {view !== 'admin' && view !== 'auth' && (
        <nav id="OM_BOTTOM_NAV" className="fixed inset-x-0 bottom-0 z-40 border-t border-sky-100 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(15,50,90,0.08)] backdrop-blur">
          <div className="mx-auto flex h-16 max-w-xl items-center justify-around">
            <button onClick={() => navigate('home')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'home' ? 'text-blue-700' : 'text-slate-400'}`}><span className="text-lg">⌂</span>Home</button>
            <div className="flex flex-col items-center gap-1 text-[10px] font-bold text-slate-300"><span className="text-lg">◷</span>Ongoing</div>
            <div className="flex flex-col items-center gap-1 text-[10px] font-bold text-slate-300"><span className="text-lg">🏆</span>Leaderboard</div>
            <button onClick={() => navigate('wallet')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'wallet' ? 'text-blue-700' : 'text-slate-400'}`}><span className="text-lg">▣</span>Wallet</button>
            <button onClick={() => navigate('refer')} className={`flex flex-col items-center gap-1 text-[10px] font-bold ${view === 'refer' ? 'text-blue-700' : 'text-slate-400'}`}><span className="text-lg">♧</span>Refer</button>
          </div>
        </nav>
      )}

      {welcomeOpen && view === 'home' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#071A35]/55 px-5 backdrop-blur-sm" onClick={() => setWelcomeOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Welcome to OM DEVELOPED" className="relative w-full max-w-sm overflow-hidden rounded-[30px] bg-white p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button aria-label="Close welcome" onClick={() => setWelcomeOpen(false)} className="absolute right-4 top-4 rounded-full bg-slate-100 px-3 py-1 text-slate-500">×</button>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 text-4xl shadow-lg">🎁</div>
            <h2 className="mt-5 text-2xl font-black text-[#102D59]">Welcome Back!</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Glad to see you again! Explore the app, play games and enjoy your experience with OM DEVELOPED.</p>
            <button onClick={() => setWelcomeOpen(false)} className="mt-6 w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 font-extrabold text-white shadow-lg">Got it</button>
            <p className="mt-3 text-[10px] text-slate-400">OM DEVELOPED</p>
          </div>
        </div>
      )}
    </div>
  );
}
