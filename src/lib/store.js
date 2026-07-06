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
      recommendationPool: [], // 🔥 Save the extra cards here for when the user swipes!
      watchedList: [],
      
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
      
      initDeck: async () => {
        const state = get();
        const fIds = state.foundations.map(f => f.id);
        if (fIds.length === 0) return;

        try {
          // Send the REAL TMDB anchor id to the Python API
          const targetAnchorId = fIds[0]; 
          const response = await fetch(`${API_BASE_URL}/recommendations/1?anchor_id=${targetAnchorId}&k=20`);
          
          if (!response.ok) throw new Error("API call failed");
          const recommendations = await response.json(); 

          let recommendedMovies = [];
          recommendations.forEach(rec => {
            if (!fIds.includes(rec.id)) {
              recommendedMovies.push({
                ...rec,
                similarityScore: rec.score, 
                yOffset: (Math.random() - 0.5) * 45,
              });
            }
          });

          set({ 
            currentDeck: recommendedMovies.slice(0, 10),
            recommendationPool: recommendedMovies.slice(10)
          });
        } catch (error) {
          console.error("Failed to load AI recommendations.", error);
        }
      },
      
      discardMovie: (movie, type) => set(state => {
        // 🔥 Pull the next movie off the top of our reserve pool!
        const nextMovie = state.recommendationPool.length > 0 ? state.recommendationPool[0] : null;
        const newDeck = state.currentDeck.filter(d => d.id !== movie.id);
        
        if (nextMovie) newDeck.push(nextMovie);
        
        return {
          watchedList: type === 'seen' ? [...state.watchedList, { movie, date: Date.now() }] : state.watchedList,
          currentDeck: newDeck,
          recommendationPool: state.recommendationPool.slice(1) // Remove the drawn card
        };
      }),
      
      resetProfile: () => set({ userName: '', languages: [], genres: [], foundations: [], currentDeck: [], recommendationPool: [], watchedList: [] })
    }),
    {
      name: 'cinePulseProfile',
    }
  )
);