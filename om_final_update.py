from pathlib import Path
import shutil

root = Path(".")
home = root / "src/components/HomeScreen.tsx"
app = root / "src/App.tsx"
backup = root / "om-design-backup"
backup.mkdir(exist_ok=True)

if not (backup / "App.tsx").exists():
    shutil.copy2(app, backup / "App.tsx")
if not (backup / "HomeScreen.tsx").exists():
    shutil.copy2(home, backup / "HomeScreen.tsx")

home.write_text(r'''import React from 'react';
import {
  Bot, ChevronRight, Gift, Users, Wallet,
  Gamepad2, Sparkles, CircleHelp, Star, Zap
} from 'lucide-react';
import type { RouteView } from '../types';

interface HomeScreenProps {
  onNavigate: (view: RouteView) => void;
}

const quickActions = [
  { title: 'Play Games', subtitle: 'Play and earn points', Icon: Gamepad2, color: 'from-violet-500 to-indigo-600', route: 'play' as RouteView },
  { title: 'Daily Bonus', subtitle: 'Explore rewards', Icon: Gift, color: 'from-orange-400 to-pink-500', route: 'play' as RouteView },
  { title: 'Bonus Missions', subtitle: 'Complete tasks', Icon: Zap, color: 'from-cyan-500 to-blue-600', route: 'tasks' as RouteView },
];

const mainActions = [
  { title: 'Agent Buy / Sell', subtitle: 'Explore agent services', Icon: Users, color: 'bg-blue-50 text-blue-700', route: 'agents' as RouteView },
  { title: 'Refer & Earn', subtitle: 'Invite friends', Icon: Gift, color: 'bg-pink-50 text-pink-600', route: 'refer' as RouteView },
  { title: 'Bot Tasks', subtitle: 'Explore available tasks', Icon: Bot, color: 'bg-violet-50 text-violet-700', route: 'tasks' as RouteView },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => (
  <section aria-label="Home" className="mx-auto w-full max-w-xl space-y-6 px-4 pb-8 pt-5 sm:max-w-3xl">
    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#102D59] via-[#1556A5] to-[#6036B8] p-6 text-white shadow-xl">
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="max-w-[65%]">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5" /> WELCOME TO OM DEVELOPED
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight">Play. Earn. Win.</h1>
          <p className="mt-2 text-sm leading-6 text-blue-100">Explore activities, complete tasks and enjoy your app experience.</p>
          <button onClick={() => onNavigate('play')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#164B91] shadow-lg active:scale-95">
            Start Now <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[28px] bg-white/15">
          <Gift className="h-16 w-16 text-yellow-300" />
        </div>
      </div>
      <div className="relative z-10 mt-5 flex items-center gap-2 text-xs font-semibold text-blue-100">
        <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" />
        Discover features and rewards in one place
      </div>
    </div>

    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-[#102D59]">Quick Actions</h2>
        <span className="text-xs font-semibold text-slate-400">Explore now</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {quickActions.map(({title,subtitle,Icon,color,route}) => (
          <button key={title} onClick={() => onNavigate(route)} className="flex min-h-32 flex-col items-start rounded-2xl bg-white p-3 text-left shadow-[0_5px_22px_rgba(20,70,120,0.08)] active:scale-95">
            <span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-extrabold text-[#102D59]">{title}</span>
            <span className="mt-1 text-[10px] leading-4 text-slate-500">{subtitle}</span>
          </button>
        ))}
      </div>
    </div>

    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-[#102D59]">Top Offers for You</h2>
        <Sparkles className="h-5 w-5 text-orange-400" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate('refer')} className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 p-4 text-left text-white shadow-lg">
          <Users className="mb-3 h-8 w-8" />
          <div className="font-extrabold">Refer & Earn</div>
          <div className="mt-1 text-xs text-white/80">Invite your friends</div>
        </button>
        <button onClick={() => onNavigate('tasks')} className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 p-4 text-left text-white shadow-lg">
          <Zap className="mb-3 h-8 w-8" />
          <div className="font-extrabold">Bot Tasks</div>
          <div className="mt-1 text-xs text-white/80">Explore tasks</div>
        </button>
      </div>
    </div>

    <div>
      <h2 className="mb-3 text-lg font-extrabold text-[#102D59]">Explore More</h2>
      <div className="space-y-3">
        {mainActions.map(({title,subtitle,Icon,color,route}) => (
          <button key={title} onClick={() => onNavigate(route)} className="flex min-h-[82px] w-full items-center justify-between rounded-2xl bg-white p-4 text-left shadow-[0_5px_22px_rgba(20,70,120,0.07)]">
            <span className="flex items-center gap-4">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}><Icon className="h-6 w-6" /></span>
              <span><span className="block font-extrabold text-[#102D59]">{title}</span><span className="mt-1 block text-xs text-slate-500">{subtitle}</span></span>
            </span>
            <ChevronRight className="h-5 w-5 text-slate-400" />
          </button>
        ))}
        <div className="flex min-h-[82px] items-center justify-between rounded-2xl border border-dashed border-violet-200 bg-violet-50 p-4">
          <span className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><CircleHelp className="h-6 w-6" /></span>
            <span><span className="block font-extrabold text-[#102D59]">Play Quiz</span><span className="mt-1 block text-xs text-slate-500">Coming Soon</span></span>
          </span>
          <span className="rounded-full bg-violet-100 px-2 py-1 text-[10px] font-bold text-violet-700">SOON</span>
        </div>
      </div>
    </div>

    <button onClick={() => onNavigate('wallet')} className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-r from-[#5B35B5] to-[#8749D6] p-5 text-left text-white shadow-lg">
      <span>
        <span className="block text-lg font-black">Withdrawal</span>
        <span className="mt-1 block text-xs text-white/80">Wallet features are being prepared</span>
        <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold">COMING SOON</span>
      </span>
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15"><Wallet className="h-9 w-9 text-yellow-200" /></span>
    </button>

    <div className="rounded-2xl bg-white px-4 py-4 text-center shadow-sm">
      <p className="text-sm font-bold text-[#102D59]">OM DEVELOPED</p>
      <p className="mt-1 text-xs text-slate-400">Thanks for being with us!</p>
    </div>
  </section>
);
''', encoding="utf-8")

source = app.read_text(encoding="utf-8")

if "const [welcomeOpen, setWelcomeOpen]" not in source:
    old = "  const [user, setUser] = useState<UserProfile | null>(null);"
    if old not in source:
        raise SystemExit("ERROR: user state not found; App.tsx unchanged.")
    source = source.replace(old, old + "\n  const [welcomeOpen, setWelcomeOpen] = useState(false);")

if "setWelcomeOpen(true)" not in source:
    anchor = "  useEffect(() => {\n    const onPop = () => setView(readInitialView());"
    if anchor not in source:
        raise SystemExit("ERROR: App effect anchor not found.")
    source = source.replace(anchor, """  useEffect(() => {
    setWelcomeOpen(true);
    const timer = window.setTimeout(() => setWelcomeOpen(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);

""" + anchor)

source = source.replace(
    'src="/src/assets/images/om-developed-logo.png"',
    'src="/om-developed-logo.png"'
)

if "OM_BOTTOM_NAV" not in source:
    source = source.replace('      <main className="pb-12">', '      <main className="pb-28">')

    ending = """      </main>
    </div>
  );
}"""

    replacement = """      </main>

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
}"""

    if ending not in source:
        raise SystemExit("ERROR: App.tsx ending did not match. Restore from backup if needed.")
    source = source.replace(ending, replacement)

app.write_text(source, encoding="utf-8")

logo = root / "src/assets/images/om-developed-logo.png"
if logo.exists():
    public = root / "public"
    public.mkdir(exist_ok=True)
    shutil.copy2(logo, public / "om-developed-logo.png")
else:
    print("WARNING: Header logo source PNG not found.")

print("DESIGN FILES UPDATED")
