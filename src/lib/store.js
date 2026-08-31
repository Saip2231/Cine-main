import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const API_BASE_URL = "https://cinepulse-80ty.onrender.com";

export const useStore = create(
  persist(
    (set, get) => ({
      userName: '',
      languages: [],
      genres: [],
      foundations: [], 
      currentDeck: [],
      recommendationPool: [],
      watchedList: [],
      // Persistent like/skip history for smarter recommendations
      likedMovies: [],
      skippedMovies: [],
      // Tracks which anchor index to use next (rotates through foundations)
      anchorCursor: 0,
      
      setIdentity: (name) => set({ userName: name }),
      toggleLanguage: (lang) => set(state => ({
        languages: state.languages.includes(lang) 
          ? state.languages.filter(l => l !== lang)
          : [...state.languages, lang]
      })),
      toggleGenre: (genre) => set(state => ({
        genres: state.genres.includes(genre)
          ? state.genres.filter(g => g !== genre)
          : [...state.genres, genre]
      })),
      addFoundation: (movie) => set(state => {
        if (state.foundations.length >= 5 || state.foundations.find(f => f.id === movie.id)) return state;
        return { foundations: [...state.foundations, movie] };
      }),
      removeFoundation: (id) => set(state => ({
        foundations: state.foundations.filter(f => f.id !== id)
      })),

      // Record a liked movie
      likeMovie: (movie) => set(state => {
        if (state.likedMovies.find(m => m.id === movie.id)) return state;
        return { likedMovies: [...state.likedMovies, { ...movie, likedAt: Date.now() }] };
      }),

      // Record a skipped movie
      skipMovie: (movie) => set(state => {
        if (state.skippedMovies.find(m => m.id === movie.id)) return state;
        return { skippedMovies: [...state.skippedMovies, { ...movie, skippedAt: Date.now() }] };
      }),
      
      // Smarter initDeck: rotates through anchor movies and excludes already-seen films
      initDeck: async () => {
        const state = get();
        const fIds = state.foundations.map(f => f.id);
        if (fIds.length === 0) return;

        // Rotate through different anchors each time
        const cursor = state.anchorCursor % fIds.length;
        const targetAnchorId = fIds[cursor];

        // Build exclusion set from already-seen movies
        const seenIds = new Set([
          ...state.likedMovies.map(m => m.id),
          ...state.skippedMovies.map(m => m.id),
          ...fIds,
        ]);

        try {
          const response = await fetch(`${API_BASE_URL}/recommendations/1?anchor_id=${targetAnchorId}&k=40`);
          
          if (!response.ok) throw new Error("API call failed");
          const recommendations = await response.json(); 

          // Filter out already-seen movies
          let recommendedMovies = [];
          recommendations.forEach(rec => {
            if (!seenIds.has(rec.id)) {
              recommendedMovies.push({
                ...rec,
                similarityScore: rec.score, 
                yOffset: (Math.random() - 0.5) * 45,
              });
            }
          });

          set({ 
            currentDeck: recommendedMovies.slice(0, 10),
            recommendationPool: recommendedMovies.slice(10),
            anchorCursor: cursor + 1,
          });
        } catch (error) {
          console.error("Failed to load AI recommendations.", error);
        }
      },
      
      discardMovie: (movie, type) => set(state => {
        const nextMovie = state.recommendationPool.length > 0 ? state.recommendationPool[0] : null;
        const newDeck = state.currentDeck.filter(d => d.id !== movie.id);
        
        if (nextMovie) newDeck.push(nextMovie);
        
        return {
          watchedList: type === 'seen' ? [...state.watchedList, { movie, date: Date.now() }] : state.watchedList,
          currentDeck: newDeck,
          recommendationPool: state.recommendationPool.slice(1)
        };
      }),
      
      resetProfile: () => set({ 
        userName: '', languages: [], genres: [], foundations: [], 
        currentDeck: [], recommendationPool: [], watchedList: [],
        likedMovies: [], skippedMovies: [], anchorCursor: 0,
      })
    }),
    {
      name: 'cinePulseProfile',
    }
  )
);