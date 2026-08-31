import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useStore } from '../lib/store';
import { ChevronRight, Settings, Zap, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { API_BASE_URL } from '../lib/utils';

gsap.registerPlugin();

const savePreferences = async (preferences) => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/1/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences),
    });
    const data = await response.json();
    console.log('Saved to backend:', data);
  } catch (error) {
    console.error('Backend connection failed:', error);
  }
};

const LANGUAGES = ['Tamil', 'Telugu', 'Malayalam', 'Kannada'];
const GENRES = ['Action', 'Rural Drama', 'Masala', 'Neo-Noir', 'Thriller', 'Romance', 'Folk-Horror', 'Epic'];

// ─── Brutalist Step Label ─────────────────────────────────────────────────────
function StepBadge({ step, total }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div style={{
        fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.15em',
        color: '#888', textTransform: 'uppercase',
      }}>
        PHASE {String(step).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </div>
      <div style={{ flex: 1, height: 1, background: '#e5e5e5' }}>
        <div style={{ height: 1, background: '#1a1a1a', width: `${(step / total) * 100}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}

// ─── Masonry Anchor Grid ──────────────────────────────────────────────────────
function MasonryAnchorGrid({ movies, foundations, onSelect, onRemove }) {
  // 5 column masonry layout — distribute movies by column
  const COLS = 5;
  const columns = Array.from({ length: COLS }, () => []);
  movies.forEach((m, i) => columns[i % COLS].push(m));

  return (
    <div style={{ display: 'flex', gap: 12, width: '100%', alignItems: 'flex-start' }}>
      {columns.map((col, ci) => (
        <div key={ci} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {col.map((movie, mi) => {
            const isSelected = !!foundations.find(f => f.id === movie.id);
            // Vary heights for masonry feel
            const heights = [190, 230, 170, 210, 185, 220];
            const h = heights[(mi + ci * 2) % heights.length];

            return (
              <motion.div
                key={movie.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (mi + ci * 0.5) * 0.04, type: 'spring', stiffness: 400, damping: 30 }}
                style={{
                  position: 'relative', height: h, overflow: 'hidden',
                  border: isSelected ? '2px solid #1a1a1a' : '1px solid #d1d5db',
                  borderRadius: 4,
                  cursor: isSelected ? 'default' : 'pointer',
                  filter: isSelected ? 'brightness(0.5)' : 'none',
                  transition: 'filter 0.3s, border 0.3s',
                }}
                whileHover={{ scale: 1.02 }}
                onClick={() => {
                  if (isSelected) return;
                  if (foundations.length < 5) onSelect(movie);
                }}
              >
                {/* Poster */}
                <img
                  src={movie.poster || movie.poster_url}
                  alt={movie.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onError={e => {
                    e.target.style.display = 'none';
                    e.target.parentElement.style.background = 'linear-gradient(135deg, #1a1a1a, #333)';
                  }}
                />

                {/* Overlay gradient */}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 30%, transparent 70%)',
                }}/>

                {/* Bottom labels */}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 10px' }}>
                  <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#aaa', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 2 }}>
                    {movie.language} · {movie.year}
                  </div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em', marginBottom: 6, lineHeight: 1.1 }}>
                    {movie.title}
                  </div>
                  {!isSelected && (
                    <button
                      onClick={e => { e.stopPropagation(); if (foundations.length < 5) onSelect(movie); }}
                      disabled={foundations.length >= 5}
                      style={{
                        fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
                        fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase',
                        background: '#1a90ff', color: '#fff', border: 'none',
                        padding: '4px 10px', borderRadius: 2, cursor: 'pointer',
                        opacity: foundations.length >= 5 ? 0.4 : 1,
                      }}
                    >
                      SELECT
                    </button>
                  )}
                </div>

                {/* Selected X badge */}
                {isSelected && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    onClick={e => { e.stopPropagation(); onRemove(movie.id); }}
                    style={{
                      position: 'absolute', top: 6, right: 6,
                      width: 22, height: 22, borderRadius: '50%',
                      background: '#fff', border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <X size={12} color="#1a1a1a" />
                  </motion.button>
                )}
              </motion.div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── DNA Dock at bottom ───────────────────────────────────────────────────────
function DNADock({ foundations, onRemove }) {
  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100,
        background: 'rgba(15,15,15,0.97)',
        borderTop: '1px solid #333',
        padding: '12px 40px',
        display: 'flex', alignItems: 'center', gap: 16,
      }}
    >
      {/* Label */}
      <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#888', letterSpacing: '0.12em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
        DNA SEQUENCE:<br />SELECTED FRAGMENTS
      </div>

      {/* 5 slots */}
      <div style={{ display: 'flex', gap: 10, flex: 1 }}>
        {[...Array(5)].map((_, i) => {
          const movie = foundations[i];
          return (
            <motion.div
              key={i}
              layoutId={movie ? `dock-slot-${movie.id}` : `empty-slot-${i}`}
              style={{
                flex: 1, height: 68,
                border: movie ? '2px solid #D4AF37' : '1.5px dashed #444',
                borderRadius: 4,
                overflow: 'hidden',
                position: 'relative',
                background: movie ? 'transparent' : 'rgba(255,255,255,0.03)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {movie ? (
                <>
                  <img src={movie.poster || movie.poster_url} alt={movie.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {/* Gold corner accent */}
                  <div style={{
                    position: 'absolute', top: 0, left: 0,
                    width: 6, height: 6,
                    borderTop: '2px solid #D4AF37', borderLeft: '2px solid #D4AF37',
                  }} />
                  <button
                    onClick={() => onRemove(movie.id)}
                    style={{
                      position: 'absolute', top: 3, right: 3,
                      width: 16, height: 16, borderRadius: '50%',
                      background: 'rgba(0,0,0,0.7)', border: 'none',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <X size={9} color="#fff" />
                  </button>
                </>
              ) : (
                <span style={{ fontFamily: 'monospace', fontSize: 9, color: '#555', letterSpacing: '0.1em' }}>
                  SLOT {String(i + 1).padStart(2, '0')}:<br />AVAILABLE
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Analyze button */}
      <button
        disabled={foundations.length !== 5}
        style={{
          fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
          fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase',
          padding: '12px 24px', whiteSpace: 'nowrap',
          background: foundations.length === 5
            ? 'linear-gradient(135deg, #c8a800, #a07800)'
            : '#2a2a2a',
          color: foundations.length === 5 ? '#0d0d0d' : '#555',
          border: 'none', borderRadius: 4, cursor: foundations.length === 5 ? 'pointer' : 'not-allowed',
          transition: 'all 0.3s',
          boxShadow: foundations.length === 5 ? '0 0 20px rgba(212,175,55,0.3)' : 'none',
        }}
      >
        ANALYZE<br />DNA SEQUENCE
      </button>
    </motion.div>
  );
}

// ─── Main Onboarding Component ────────────────────────────────────────────────
export default function OnboardingPage({ onComplete }) {
  const [step, setStep] = useState(1);
  const containerRef = useRef(null);
  const shatterTextRef = useRef(null);
  const [availableMovies, setAvailableMovies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterGenre, setFilterGenre] = useState('');

  const {
    userName, setIdentity,
    languages, toggleLanguage,
    genres, toggleGenre,
    foundations, addFoundation, removeFoundation,
    initDeck,
  } = useStore();

  useEffect(() => {
    fetch(`${API_BASE_URL}/films`)
      .then(res => res.json())
      .then(data => setAvailableMovies(data))
      .catch(() => {
        // Fallback to mock data if API fails
        import('../data/mockData.js').then(m => setAvailableMovies(m.MOVIES));
      });
  }, []);

  const handleNext = () => setStep(s => s + 1);

  // Step 4: trigger submit when 5 anchors selected and user hits "Analyze" 
  const handleAnalyze = () => {
    if (foundations.length === 5) handleNext();
  };

  useGSAP(() => {
    if (step === 5) {
      const id = setInterval(() => {
        if (shatterTextRef.current) {
          clearInterval(id);
          const tl = gsap.timeline({
            onComplete: () => { initDeck(); onComplete(); }
          });
          tl.fromTo(shatterTextRef.current,
            { opacity: 0, scale: 0.9, filter: 'blur(10px)' },
            { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power3.out' }
          ).to(shatterTextRef.current,
            { opacity: 0, scale: 1.1, filter: 'blur(20px)', duration: 1.5, delay: 1, ease: 'power2.in' }
          );
        }
      }, 50);
      return () => clearInterval(id);
    }
  }, { scope: containerRef, dependencies: [step] });

  // Filter movies
  const filteredMovies = availableMovies.filter(m => {
    if (searchQuery && !m.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterLang && m.language !== filterLang) return false;
    if (filterGenre && !m.genres?.includes(filterGenre)) return false;
    return true;
  });

  // Step-specific styles
  const isStep4 = step === 4;

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: '100vh', background: '#fff',
        fontFamily: "'Space Grotesk', sans-serif",
        paddingBottom: isStep4 ? 120 : 0,
      }}
    >
      <AnimatePresence mode="wait">

        {/* ── Step 1: Name ── */}
        {step === 1 && (
          <motion.div
            key="s1"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}
          >
            <div style={{ width: '100%', maxWidth: 560, textAlign: 'center' }}>
              <StepBadge step={1} total={4} />
              <h1 style={{ fontWeight: 900, fontSize: 'clamp(28px, 5vw, 48px)', letterSpacing: '-0.02em', textTransform: 'uppercase', color: '#0a0a0a', marginBottom: 40, lineHeight: 1.1 }}>
                WHAT SHOULD THE<br />GALLERY CALL YOU?
              </h1>
              <input
                autoFocus
                style={{
                  width: '100%', textAlign: 'center', background: 'transparent',
                  borderBottom: '2px solid #1a1a1a', fontSize: 28,
                  fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600,
                  outline: 'none', paddingBottom: 12, color: '#0a0a0a',
                }}
                placeholder="Enter Name"
                value={userName}
                onChange={e => setIdentity(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && userName && handleNext()}
              />
              <button
                disabled={!userName}
                onClick={handleNext}
                style={{
                  marginTop: 40, width: 52, height: 52, borderRadius: '50%',
                  background: '#1a1a1a', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  opacity: userName ? 1 : 0.3, transition: 'all 0.2s',
                }}
              >
                <ChevronRight size={22} color="#fff" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 2: Dialects ── */}
        {step === 2 && (
          <motion.div
            key="s2"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}
          >
            <div style={{ width: '100%', maxWidth: 640, textAlign: 'center' }}>
              <StepBadge step={2} total={4} />
              <h1 style={{ fontWeight: 900, fontSize: 'clamp(28px, 5vw, 48px)', letterSpacing: '-0.02em', textTransform: 'uppercase', color: '#0a0a0a', marginBottom: 40 }}>
                SELECT DIALECTS
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center' }}>
                {LANGUAGES.map(lang => (
                  <button
                    key={lang}
                    onClick={() => toggleLanguage(lang)}
                    style={{
                      padding: '14px 32px', borderRadius: 32,
                      fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
                      fontSize: 13, letterSpacing: '0.15em', textTransform: 'uppercase',
                      border: languages.includes(lang) ? '2px solid #1a1a1a' : '1.5px solid #d1d5db',
                      background: languages.includes(lang) ? '#1a1a1a' : 'transparent',
                      color: languages.includes(lang) ? '#fff' : '#0a0a0a',
                      cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  >
                    {lang}
                  </button>
                ))}
              </div>
              <button
                disabled={languages.length === 0}
                onClick={handleNext}
                style={{
                  marginTop: 48, width: 52, height: 52, borderRadius: '50%',
                  background: '#D4AF37', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '48px auto 0', opacity: languages.length ? 1 : 0.3, transition: 'all 0.2s',
                }}
              >
                <ChevronRight size={22} color="#1a1a1a" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Tactile Tags ── */}
        {step === 3 && (
          <motion.div
            key="s3"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}
          >
            <div style={{ width: '100%', maxWidth: 800, textAlign: 'center' }}>
              <StepBadge step={3} total={4} />
              <h1 style={{ fontWeight: 900, fontSize: 'clamp(28px, 5vw, 48px)', letterSpacing: '-0.02em', textTransform: 'uppercase', color: '#0a0a0a', marginBottom: 40 }}>
                TACTILE TAGS
              </h1>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                {GENRES.map(genre => (
                  <button
                    key={genre}
                    onClick={() => toggleGenre(genre)}
                    style={{
                      aspectRatio: '1', padding: 20,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: genres.includes(genre) ? '2px solid #1a1a1a' : '1.5px solid #e5e7eb',
                      borderRadius: 12,
                      background: genres.includes(genre) ? '#1a1a1a' : '#fafafa',
                      color: genres.includes(genre) ? '#fff' : '#0a0a0a',
                      fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600,
                      fontSize: 14, textAlign: 'center',
                      cursor: 'pointer', transition: 'all 0.25s',
                      transform: genres.includes(genre) ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    {genre}
                  </button>
                ))}
              </div>
              <button
                disabled={genres.length === 0}
                onClick={handleNext}
                style={{
                  marginTop: 40, width: 52, height: 52, borderRadius: '50%',
                  background: '#1a1a1a', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '40px auto 0', opacity: genres.length ? 1 : 0.3, transition: 'all 0.2s',
                }}
              >
                <ChevronRight size={22} color="#fff" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 4: Anchor Movie Masonry Grid ── */}
        {step === 4 && (
          <motion.div
            key="s4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ minHeight: '100vh', background: '#1a1a1a', padding: '24px 32px 140px' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <Settings size={18} color="#fff" />
              <span style={{ fontWeight: 900, fontSize: 22, color: '#fff', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                ANCHOR CINEMA
              </span>
            </div>
            <p style={{ fontFamily: 'monospace', fontSize: 11, color: '#888', letterSpacing: '0.1em', marginBottom: 20 }}>
              SOUTH INDIAN DNA SELECTION — SELECT 5 ANCHOR MOVIES
            </p>

            {/* Filters */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
              <input 
                placeholder="SEARCH MOVIES..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ background: '#222', border: '1px solid #333', color: '#fff', padding: '8px 16px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11, outline: 'none' }}
              />
              <select 
                value={filterLang} 
                onChange={e => setFilterLang(e.target.value)}
                style={{ background: '#222', border: '1px solid #333', color: '#fff', padding: '8px 16px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11, outline: 'none', cursor: 'pointer' }}
              >
                <option value="">ALL DIALECTS</option>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <select 
                value={filterGenre} 
                onChange={e => setFilterGenre(e.target.value)}
                style={{ background: '#222', border: '1px solid #333', color: '#fff', padding: '8px 16px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11, outline: 'none', cursor: 'pointer' }}
              >
                <option value="">ALL GENRES</option>
                {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            {/* Masonry Grid */}
            {filteredMovies.length > 0 ? (
              <MasonryAnchorGrid
                movies={filteredMovies}
                foundations={foundations}
                onSelect={addFoundation}
                onRemove={removeFoundation}
              />
            ) : availableMovies.length === 0 ? (
              <div style={{ color: '#666', textAlign: 'center', padding: '60px 0', fontFamily: 'monospace' }}>
                LOADING CATALOG...
              </div>
            ) : (
              <div style={{ color: '#666', textAlign: 'center', padding: '60px 0', fontFamily: 'monospace' }}>
                NO MOVIES FOUND...
              </div>
            )}

            {/* DNA Dock — fixed to bottom */}
            <DNADock
              foundations={foundations}
              onRemove={removeFoundation}
            />

            {/* Analyze trigger (also in dock, but a standalone one for when ready) */}
            {foundations.length === 5 && (
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleAnalyze}
                style={{
                  position: 'fixed', bottom: 20, right: 40, zIndex: 200,
                  fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
                  fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase',
                  padding: '14px 32px',
                  background: 'linear-gradient(135deg, #c8a800, #a07800)',
                  color: '#0d0d0d', border: 'none', borderRadius: 4,
                  cursor: 'pointer',
                  boxShadow: '0 0 24px rgba(212,175,55,0.4)',
                }}
              >
                ANALYZE DNA SEQUENCE →
              </motion.button>
            )}
          </motion.div>
        )}

        {/* ── Step 5: Building DNA animation ── */}
        {step === 5 && (
          <motion.div key="s5" style={{
            position: 'fixed', inset: 0, zIndex: 1000, background: '#0a0a0a',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontFamily: 'monospace',
          }}>
            <div ref={shatterTextRef} style={{ width: '100%', maxWidth: 400, padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, color: '#D4AF37' }}>
                <Zap size={24} className="animate-pulse" />
                <span style={{ fontSize: 14, letterSpacing: '0.2em' }}>SYSTEM INITIATED</span>
              </div>
              <h1 style={{
                fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900,
                fontSize: 32, letterSpacing: '-0.02em', color: '#fff', textTransform: 'uppercase',
                marginBottom: 32, lineHeight: 1.1,
              }}>
                SYNTHESIZING<br />CINEMATIC DNA
              </h1>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  'Extracting foundational parameters...',
                  'Cross-referencing dialect preferences...',
                  'Aligning tactile metadata...',
                  'Generating initial pack sequence...'
                ].map((text, i) => (
                  <motion.div key={i} 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.4 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: '#888' }}
                  >
                    <span style={{ color: '#D4AF37' }}>{'>'}</span>
                    {text}
                  </motion.div>
                ))}
              </div>

              <div style={{ marginTop: 40, width: '100%', height: 2, background: '#222', position: 'relative', overflow: 'hidden' }}>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.5, ease: 'linear' }}
                  style={{ position: 'absolute', top: 0, left: 0, bottom: 0, background: '#D4AF37' }}
                />
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}