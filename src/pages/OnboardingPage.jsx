import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useStore } from '../lib/store';
import { Check, Search, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { API_BASE_URL } from '../lib/utils';

// ❌ mockData.js is gone forever!

const savePreferences = async (preferences) => {
  try {
    const response = await fetch(`${API_BASE_URL}/user/1/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences)
    });
    const data = await response.json();
    console.log("Successfully saved to SQLite:", data);
  } catch (error) {
    console.error("Backend connection failed:", error);
  }
};

gsap.registerPlugin();

const LANGUAGES = ['Tamil', 'Telugu', 'Malayalam', 'Kannada'];
const GENRES = ['Action', 'Rural Drama', 'Masala', 'Neo-Noir', 'Thriller', 'Romance', 'Folk-Horror', 'Epic'];

// Maps the onboarding display name → TMDB ISO 639-1 language code stored in the DB
const LANGUAGE_CODE_MAP = {
  Tamil:     'ta',
  Telugu:    'te',
  Malayalam: 'ml',
  Kannada:   'kn',
};

export default function OnboardingPage({ onComplete }) {
  const [step, setStep] = useState(1);
  const containerRef = useRef(null);
  const shatterTextRef = useRef(null);

  // 🔥 NEW: Store the real database films here
  const [availableMovies, setAvailableMovies] = useState([]);

  const {
    userName, setIdentity,
    languages, toggleLanguage,
    genres, toggleGenre,
    foundations, addFoundation, removeFoundation,
    initDeck
  } = useStore();

  // 🔥 NEW: Fetch real movies when the component loads
  useEffect(() => {
    fetch(`${API_BASE_URL}/films`)
      .then(res => res.json())
      .then(data => setAvailableMovies(data))
      .catch(err => console.error("Failed to load catalog:", err));
  }, []);

  // Sort movies so the user's preferred-language films always appear first.
  // Within the preferred group, sort by vote_average (desc) so the best
  // Kannada/Telugu/etc. movies surface at the top of the grid.
  const sortedMovies = useMemo(() => {
    if (!availableMovies.length) return [];

    // Convert selected display-names to ISO codes (e.g. 'Kannada' → 'kn')
    const preferredCodes = new Set(
      languages.map(lang => LANGUAGE_CODE_MAP[lang]).filter(Boolean)
    );

    if (preferredCodes.size === 0) return availableMovies; // No preference yet → original order

    const preferred = [];
    const rest      = [];

    for (const movie of availableMovies) {
      if (preferredCodes.has(movie.language)) {
        preferred.push(movie);
      } else {
        rest.push(movie);
      }
    }

    // Secondary sort: highest-rated preferred films first
    preferred.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));
    // Secondary sort for the rest as well so overall quality is preserved
    rest.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));

    return [...preferred, ...rest];
  }, [availableMovies, languages]);

  const handleNext = () => setStep(s => s + 1);

  useGSAP(() => {
    if (step === 5) {
      const checkInterval = setInterval(() => {
        if (shatterTextRef.current) {
          clearInterval(checkInterval);
          const tl = gsap.timeline({
            onComplete: () => {
              initDeck();
              onComplete();
            }
          });

          tl.fromTo(shatterTextRef.current, { opacity: 0, scale: 0.9, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power3.out' })
            .to(shatterTextRef.current, { opacity: 0, scale: 1.1, filter: 'blur(20px)', duration: 1.5, delay: 1, ease: 'power2.in' });
        }
      }, 50);
      return () => clearInterval(checkInterval);
    }
  }, { scope: containerRef, dependencies: [step] });

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col items-center justify-center p-4 md:p-6 text-text-primary">
      <AnimatePresence mode="wait">

        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center w-full max-w-2xl text-center">
            <h1 className="font-display font-bold text-3xl md:text-5xl tracking-tighter mb-8 md:mb-12 mt-8 md:mt-0 px-2">WHAT SHOULD THE GALLERY CALL YOU?</h1>
            <input
              autoFocus
              className="w-full text-center bg-transparent border-b-2 border-border text-3xl font-display font-medium focus:outline-none focus:border-[#D4AF37] pb-4 transition-colors placeholder:text-text-muted"
              placeholder="Enter Name"
              value={userName}
              onChange={(e) => setIdentity(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && userName && handleNext()}
            />
            <button disabled={!userName} onClick={handleNext} className="mt-12 w-14 h-14 rounded-full bg-[#1A1A1A] text-[#F9F9F9] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:scale-105">
              <ChevronRight size={24} />
            </button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center w-full max-w-3xl text-center">
            <p className="font-display text-[10px] tracking-widest uppercase text-text-muted mb-4">Phase 02 / Foundations</p>
            <h1 className="font-display font-bold text-3xl md:text-4xl tracking-tighter mb-8 md:mb-12 mt-4 md:mt-0">SELECT DIALECTS</h1>
            <div className="flex flex-wrap gap-4 justify-center">
              {LANGUAGES.map(lang => (
                <button key={lang} onClick={() => toggleLanguage(lang)} className={cn("px-8 py-4 rounded-full font-display tracking-widest uppercase text-sm border transition-all duration-300", languages.includes(lang) ? "bg-[#1A1A1A] border-[#1A1A1A] text-[#FFFFFF]" : "bg-transparent border-border text-text-primary hover:border-[#1A1A1A]")}>
                  {lang}
                </button>
              ))}
            </div>
            <button disabled={languages.length === 0} onClick={handleNext} className="mt-16 w-14 h-14 rounded-full bg-[#D4AF37] text-[#1A1A1A] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:scale-105">
              <ChevronRight size={24} />
            </button>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center w-full max-w-4xl text-center">
            <p className="font-display text-[10px] tracking-widest uppercase text-text-muted mb-4">Phase 03 / Resonance</p>
            <h1 className="font-display font-bold text-3xl md:text-4xl tracking-tighter mb-8 md:mb-12 mt-4 md:mt-0">TACTILE TAGS</h1>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
              {GENRES.map(genre => (
                <button key={genre} onClick={() => toggleGenre(genre)} className={cn("aspect-square p-6 flex items-center justify-center rounded-2xl border transition-all duration-300", genres.includes(genre) ? "bg-[#1A1A1A] border-[#1A1A1A] text-[#F9F9F9] shadow-elevated scale-105" : "bg-surface border-border text-text-primary hover:shadow-premium hover:-translate-y-1")}>
                  <span className="font-display font-medium text-lg text-center leading-tight tracking-tight">{genre}</span>
                </button>
              ))}
            </div>
            <button disabled={genres.length === 0} onClick={handleNext} className="mt-12 w-14 h-14 rounded-full bg-[#1A1A1A] text-[#FFFFFF] flex items-center justify-center disabled:opacity-30 transition-all hover:scale-105">
              <ChevronRight size={24} />
            </button>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="s4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center w-full h-full max-w-6xl text-center pb-12">
            <h1 className="font-display font-medium text-2xl md:text-3xl tracking-tighter mb-2 md:mb-4 mt-8 md:mt-0">SELECT 5 ANCHOR MOVIES</h1>
            <p className="text-xs md:text-sm text-text-muted mb-4 md:mb-8 max-w-md px-4">These 5 films form the core of your Taste DNA. The Cinetrii network will map outward from these anchors.</p>

            <div className="flex items-center gap-4 mb-8">
              {[...Array(5)].map((_, i) => (
                <div key={i} className={cn("w-12 h-16 rounded border-2 transition-colors", foundations[i] ? "border-[#D4AF37] bg-gray-100" : "border-dashed border-border")}>
                  {foundations[i] && (
                    <img src={foundations[i].poster} alt="" className="w-full h-full object-cover rounded-[2px]" />
                  )}
                </div>
              ))}
            </div>

            <div className="w-full flex-1 overflow-y-auto pr-4 custom-scrollbar">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 p-2 pb-32">
                {/* 🔥 NEW: Loop through the real API data instead of the fake mock array! */}
                {sortedMovies.map(movie => {
                  const isSelected = foundations.find(f => f.id === movie.id);
                  return (
                    <button key={movie.id} onClick={() => isSelected ? removeFoundation(movie.id) : addFoundation(movie)} className={cn("relative aspect-[2/3] rounded-xl overflow-hidden group transition-all duration-300", isSelected ? "ring-2 ring-[#D4AF37] ring-offset-2 scale-95 opacity-50" : "hover:-translate-y-2 hover:shadow-card-hover")}>
                      <img src={movie.poster} alt={movie.title} className="w-full h-full object-cover bg-gray-100" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-[#D4AF37]/20 flex items-center justify-center">
                          <Check size={32} className="text-[#D4AF37]" strokeWidth={3} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button disabled={foundations.length !== 5} onClick={handleNext} className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 w-11/12 max-w-md py-4 rounded-full bg-[#1A1A1A] font-display font-medium tracking-widest uppercase text-[10px] md:text-xs text-[#FFFFFF] shadow-2xl disabled:opacity-30 disabled:scale-95 transition-all hover:scale-105">
              Synthesize DNA
            </button>
          </motion.div>
        )}

        {step === 5 && (
          <motion.div key="s5" className="fixed inset-0 bg-[#F9F9F9] z-50 flex items-center justify-center">
            <h1 ref={shatterTextRef} className="font-display font-bold text-5xl md:text-7xl tracking-tighter text-[#1A1A1A] text-center max-w-4xl px-8 leading-tight">
              BUILDING YOUR<br /><span className="text-[#D4AF37] block mt-2 md:mt-0">TASTE DNA...</span>
            </h1>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}