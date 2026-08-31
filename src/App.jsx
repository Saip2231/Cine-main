import { useEffect, useState, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Disc3, LogOut } from 'lucide-react';
import { gsap } from 'gsap';
import OnboardingPage from './pages/OnboardingPage';
import FullCanvas from './components/FullCanvas';
import MoviePack from './components/MoviePack';
import { useStore } from './lib/store';

gsap.registerPlugin();

// ─── Mechanical "Initialize Profile" Button ───────────────────────────────────
function InitButton({ onClick }) {
  const btnRef = useRef(null);
  const [pressed, setPressed] = useState(false);

  const handleClick = () => {
    setPressed(true);
    setTimeout(() => {
      setPressed(false);
      onClick();
    }, 350);
  };

  return (
    <button
      ref={btnRef}
      onClick={handleClick}
      id="init-profile-btn"
      className="relative group focus:outline-none"
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      {/* Outer mechanical housing */}
      <div
        className="relative overflow-hidden transition-all duration-150"
        style={{
          width: 520,
          height: 108,
          background: pressed
            ? 'linear-gradient(180deg, #888 0%, #555 100%)'
            : 'linear-gradient(180deg, #c8c8c8 0%, #888 40%, #555 100%)',
          borderRadius: 6,
          border: '3px solid #3a3a3a',
          boxShadow: pressed
            ? 'inset 0 4px 12px rgba(0,0,0,0.7), 0 2px 4px rgba(0,0,0,0.4)'
            : 'inset 0 1px 2px rgba(255,255,255,0.3), 0 8px 24px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.4)',
          transform: pressed ? 'translateY(3px)' : 'translateY(0)',
        }}
      >
        {/* Corner bolts */}
        {[
          { top: 8, left: 8 }, { top: 8, right: 8 },
          { bottom: 8, left: 8 }, { bottom: 8, right: 8 }
        ].map((pos, i) => (
          <div key={i} style={{
            position: 'absolute', width: 10, height: 10, borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #aaa 0%, #555 60%, #333 100%)',
            border: '1px solid #222', ...pos
          }} />
        ))}

        {/* Side ribs */}
        <div style={{
          position: 'absolute', left: 26, top: '50%', transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', gap: 4
        }}>
          {[0,1,2].map(i => (
            <div key={i} style={{ width: 8, height: 2, background: '#444', borderRadius: 1 }} />
          ))}
        </div>
        <div style={{
          position: 'absolute', right: 26, top: '50%', transform: 'translateY(-50%)',
          display: 'flex', flexDirection: 'column', gap: 4
        }}>
          {[0,1,2].map(i => (
            <div key={i} style={{ width: 8, height: 2, background: '#444', borderRadius: 1 }} />
          ))}
        </div>

        {/* Inner label plate */}
        <div style={{
          position: 'absolute', inset: '12px 36px',
          background: 'linear-gradient(180deg, #b8b8b8 0%, #919191 100%)',
          borderRadius: 3,
          border: '1.5px solid #606060',
          boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.4), inset 0 -1px 2px rgba(255,255,255,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <span style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            fontSize: 22,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#1a1a1a',
            textShadow: '0 1px 0 rgba(255,255,255,0.3)',
            userSelect: 'none',
          }}>
            INITIALIZE PROFILE
          </span>
        </div>
      </div>

      {/* Hover glow */}
      <div className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ boxShadow: '0 0 40px rgba(180,180,180,0.15)', pointerEvents: 'none' }} />
    </button>
  );
}

// ─── Blinking cursor for system text ─────────────────────────────────────────
function BlinkCursor() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setInterval(() => setOn(p => !p), 530);
    return () => clearInterval(t);
  }, []);
  return <span style={{ opacity: on ? 1 : 0 }}>█</span>;
}

// ─── Landing Page (No Profile) ────────────────────────────────────────────────
function LandingGateway({ onInit }) {
  const [coords, setCoords] = useState({ x: -37.733, y: -26.638, n: 226.99 });
  const [serial] = useState(() => Math.floor(Math.random() * 9000000 + 1000000));

  useEffect(() => {
    const t = setInterval(() => {
      setCoords(c => ({
        x: parseFloat((c.x + (Math.random() - 0.5) * 0.001).toFixed(3)),
        y: parseFloat((c.y + (Math.random() - 0.5) * 0.001).toFixed(4)),
        n: parseFloat((c.n + (Math.random() - 0.5) * 0.01).toFixed(2)),
      }));
    }, 800);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      key="landing"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 bg-white flex flex-col"
      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
    >
      {/* Nav */}
      <header className="flex items-start justify-between px-8 pt-6">
        <h1 style={{
          fontWeight: 900, fontSize: 'clamp(52px, 8vw, 88px)',
          lineHeight: 0.9, letterSpacing: '-0.02em', color: '#0a0a0a',
          textTransform: 'uppercase',
        }}>
          CINEPULSE<br />SOUTH
        </h1>
        <nav style={{ display: 'flex', gap: 40, paddingTop: 12 }}>
          {['GALLERY', 'LINEAGE', 'ARCHIVE'].map(lbl => (
            <span key={lbl} style={{
              fontWeight: 700, fontSize: 13, letterSpacing: '0.12em',
              color: '#0a0a0a', cursor: 'default',
              borderBottom: lbl === 'GALLERY' ? '2px solid #0a0a0a' : 'none',
              paddingBottom: 2,
            }}>{lbl}</span>
          ))}
        </nav>
      </header>

      {/* Body */}
      <div className="flex-1 flex flex-col justify-center px-8" style={{ paddingBottom: '8vh' }}>
        {/* Description */}
        <div style={{ marginBottom: 40 }}>
          <p style={{ fontWeight: 700, fontSize: 16, letterSpacing: '0.05em', color: '#0a0a0a', textTransform: 'uppercase', marginBottom: 6 }}>
            SOUTH INDIAN CINEMATIC ARCHIVE // TECHNICAL BRUTALISM INITIALIZED
          </p>
          <p style={{ fontWeight: 400, fontSize: 12, letterSpacing: '0.12em', color: '#555', textTransform: 'uppercase' }}>
            SYSTEM STATUS: READY&nbsp;&nbsp;<BlinkCursor />
          </p>
        </div>

        {/* Serial# tag */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 40 }}>
          <div>
            {/* Serial floating above button */}
            <div style={{ marginBottom: 16, textAlign: 'right', paddingRight: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.15em', color: '#888' }}>
                /# {serial}
              </span>
            </div>

            <InitButton onClick={onInit} />

            {/* Coordinate readout */}
            <div style={{ marginTop: 16, fontFamily: 'monospace', fontSize: 11, color: '#666', lineHeight: 1.7 }}>
              <div>COORDINATES: EEA20</div>
              <div>X. - {coords.x}, {coords.y}</div>
              <div>N: - {(coords.n * 0.154).toFixed(3)}, {coords.n}</div>
            </div>
          </div>

          {/* Right-side status */}
          <div style={{ alignSelf: 'flex-end', paddingBottom: 8 }}>
            <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#888', letterSpacing: '0.1em' }}>
              SYSTEM STATUS: READ
            </span>
          </div>
        </div>
      </div>

      {/* Bottom corner cross */}
      <div style={{ position: 'absolute', bottom: 28, right: 28, fontSize: 28, fontWeight: 300, color: '#0a0a0a', lineHeight: 1 }}>
        +
      </div>
    </motion.div>
  );
}

// ─── Top Header (Main App) ────────────────────────────────────────────────────
function TopHeader({ active, setPage, userName, resetProfile }) {
  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 flex items-center justify-between px-8 bg-[#0d0d0d] border-b border-zinc-800">
      <div className="flex items-center gap-3 cursor-pointer">
        <Disc3 size={20} className="text-[#D4AF37]" strokeWidth={2} />
        <span className="font-display font-bold text-base tracking-tight text-white">
          CinePulse <span className="text-white/30 font-normal text-[10px] ml-1 tracking-[0.3em] uppercase">Alabaster</span>
        </span>
      </div>

      <nav className="flex items-center gap-10 font-display text-[10px] tracking-[0.2em] uppercase font-semibold text-white/40">
        {['Gallery', 'Pack Opening', 'Lineage', 'Archive'].map((lbl) => {
          const id = lbl.toLowerCase().replace(' ', '-');
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => setPage(id)}
              className="relative py-2 hover:text-white transition-colors"
              style={{ color: isActive ? '#ffffff' : undefined }}
            >
              {lbl}
              {isActive && (
                <motion.div layoutId="nav-line" className="absolute -bottom-[1px] left-0 right-0 h-[2px] bg-[#D4AF37]" />
              )}
            </button>
          );
        })}
      </nav>

      {userName && (
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="font-display text-[8px] tracking-widest uppercase text-white/30">Profile</span>
            <span className="font-display text-xs tracking-wider uppercase text-[#D4AF37] font-semibold">{userName}</span>
          </div>
          <button
            onClick={resetProfile}
            className="w-8 h-8 rounded-full border border-zinc-700 flex items-center justify-center text-white/40 hover:text-red-400 hover:border-red-400/40 transition-all"
            title="Reset Profile"
          >
            <LogOut size={13} />
          </button>
        </div>
      )}
      {!userName && <div className="w-24" />}
    </header>
  );
}

// ─── Fade variants ────────────────────────────────────────────────────────────
const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
  exit:    { opacity: 0, transition: { duration: 0.6 } },
};

// ─── Root App ────────────────────────────────────────────────────────────────
export default function App() {
  const [booted, setBooted] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const userName = useStore(state => state.userName);
  const currentDeck = useStore(state => state.currentDeck);
  const resetProfile = useStore(state => state.resetProfile);

  // Boot delay for aesthetics
  useEffect(() => {
    setTimeout(() => setBooted(true), 600);
  }, []);

  if (!booted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Disc3 size={22} className="text-[#D4AF37] animate-spin" strokeWidth={1.5} style={{ opacity: 0.4 }} />
      </div>
    );
  }

  const hasProfile = !!userName && currentDeck.length > 0;

  // No profile and not in onboarding → show landing
  if (!hasProfile && !showOnboarding) {
    return (
      <AnimatePresence mode="wait">
        <LandingGateway key="landing" onInit={() => setShowOnboarding(true)} />
      </AnimatePresence>
    );
  }

  // Onboarding flow
  if (!hasProfile && showOnboarding) {
    return (
      <AnimatePresence mode="wait">
        <motion.div key="onboarding" {...fade} className="min-h-screen bg-white">
          <OnboardingPage onComplete={() => setShowOnboarding(false)} />
        </motion.div>
      </AnimatePresence>
    );
  }

  // Main app (Only Movie Pack Studio now)
  return (
    <div className="relative min-h-screen text-white overflow-hidden" style={{ background: '#0d0d0d' }}>
      <header className="fixed top-0 inset-x-0 z-50 h-16 flex items-center justify-between px-8 bg-[#0d0d0d] border-b border-zinc-800">
        <div className="flex items-center gap-3 cursor-pointer">
          <Disc3 size={20} className="text-[#D4AF37]" strokeWidth={2} />
          <span className="font-display font-bold text-base tracking-tight text-white">
            CinePulse <span className="text-white/30 font-normal text-[10px] ml-1 tracking-[0.3em] uppercase">Alabaster</span>
          </span>
        </div>

        <nav className="flex items-center gap-10 font-display text-[10px] tracking-[0.2em] uppercase font-semibold text-white/40">
          <span className="relative py-2 text-white">
            PACK OPENING
            <motion.div layoutId="nav-line" className="absolute -bottom-[1px] left-0 right-0 h-[2px] bg-[#D4AF37]" />
          </span>
        </nav>

        {userName && (
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="font-display text-[8px] tracking-widest uppercase text-white/30">Profile</span>
              <span className="font-display text-xs tracking-wider uppercase text-[#D4AF37] font-semibold">{userName}</span>
            </div>
            <button
              onClick={resetProfile}
              className="w-8 h-8 rounded-full border border-zinc-700 flex items-center justify-center text-white/40 hover:text-red-400 hover:border-red-400/40 transition-all"
              title="Reset Profile"
            >
              <LogOut size={13} />
            </button>
          </div>
        )}
      </header>

      <main className="w-full h-screen relative pt-16">
        <AnimatePresence mode="wait">
          <motion.div key="pack" {...fade} className="absolute inset-0 pt-16">
            <MoviePack />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
