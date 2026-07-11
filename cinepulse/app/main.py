from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import numpy as np
import faiss
import json
import sqlite3
import os
import requests

app = FastAPI(title="Cinepulse Similar Films API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PreferenceVector(BaseModel):
    story_vs_stardom: int = Field(default=5, ge=0, le=10, description="0 = Pure Story, 10 = Pure Stardom")
    pacing: int = Field(default=5, ge=0, le=10, description="0 = Slow Burn, 10 = Fast Paced")
    tone: int = Field(default=5, ge=0, le=10, description="0 = Dark/Gritty, 10 = Light/Fun")
    recency_bias: int = Field(default=5, ge=0, le=10, description="0 = Classic Films, 10 = Brand New Films")
    director_loyalty: int = Field(default=5, ge=0, le=10, description="0 = Don't Care, 10 = Must Match Director")

global_edges_cache = []

print("Loading embeddings, FAISS index, and mappings...")
try:
    embeddings = np.load('data/film_embeddings.npy')
    index = faiss.read_index('data/film_index.faiss')
    
    with open('data/film_id_mapping.json', 'r') as f:
        raw_mapping = json.load(f)
        
    row_to_id = {int(k): int(v) for k, v in raw_mapping.items()}
    id_to_row = {v: k for k, v in row_to_id.items()}
    
    conn = sqlite3.connect('data/cinepulse.db')
    conn.row_factory = sqlite3.Row  
    cursor = conn.cursor()
    
    conn.execute('''
        CREATE TABLE IF NOT EXISTS preferences (
            user_id INTEGER PRIMARY KEY,
            story_vs_stardom INTEGER,
            pacing INTEGER,
            tone INTEGER,
            recency_bias INTEGER,
            director_loyalty INTEGER
        )
    ''')
    conn.commit()
    
    cursor.execute("SELECT * FROM films")
    id_to_meta = {row['id']: dict(row) for row in cursor.fetchall()}
    conn.close()
    
    print("Pre-computing global network edges for Enthusiast Mode...")
    for i, vec in enumerate(embeddings):
        scores, idxs = index.search(vec.reshape(1, -1), 8)
        for s, j in zip(scores[0], idxs[0]):
            if s >= 0.6 and i < j:  
                global_edges_cache.append({
                    'source': row_to_id[i],
                    'target': row_to_id[j],
                    'weight': float(s)
                })
    print(f"✅ Cached {len(global_edges_cache)} edges.")
    print("✅ Startup complete! API is ready.")
except Exception as e:
    print(f"❌ Error during startup: {e}")


# --- HELPER FUNCTIONS ---
def get_poster_url(meta_dict):
    raw_path = meta_dict.get('poster_path') or meta_dict.get('poster') or ""
    if str(raw_path).startswith('http'):
        return str(raw_path)
    if raw_path:
        if not str(raw_path).startswith('/'):
            raw_path = '/' + str(raw_path)
        return f"https://image.tmdb.org/t/p/w500{raw_path}"
    return ""

def get_safe_genres(meta_dict):
    raw = meta_dict.get('genres', "Action")
    if isinstance(raw, str):
        if raw.startswith('[') and raw.endswith(']'):
            try:
                return json.loads(raw)
            except:
                return [raw]
        return [g.strip() for g in raw.split(',') if g.strip()]
    if isinstance(raw, list):
        return raw
    return ["Action"]

def explain(content_score, pref_score, sentiment_score, top_aspect, star_inflation):
    return (f"Matches your taste profile on plot and style "
            f"(content {content_score:.2f}); scored well on {top_aspect} "
            f"and has low star-inflation ({star_inflation:.2f}).")

# --- STEP 28: LLM PROMPT ENGINEERING ---
def build_cinematic_summary_prompt(movie_title, genres, user_prefs, absa_data):
    system_prompt = """You are an expert cinematic AI assistant for Cinepulse. 
Your exact purpose is to analyze a user's numerical preferences alongside AI-generated sentiment scores for a specific movie, and explain exactly why the user should watch it.

CRITICAL INSTRUCTION: You must respond ONLY with a valid, raw JSON object. Do not include markdown code blocks, backticks, or conversational text. 
The JSON must have exactly one key: "cinematic_summary"."""

    genres_str = ", ".join(genres) if isinstance(genres, list) else genres
    
    user_prompt = f"""
Analyze the following data and write a 2-3 sentence Cinematic Summary.
Keep the tone punchy, engaging, and professional. Directly reference the user's preferences and the movie's strengths based on the AI sentiment scores. Do not sound like a robot reading a spreadsheet.

USER PREFERENCES (0-10 Scale):
- Story vs Stardom: {user_prefs.get('story_vs_stardom', 5)} (0=Pure Story, 10=Pure Stardom)
- Pacing: {user_prefs.get('pacing', 5)} (0=Slow Burn, 10=Fast Paced)
- Tone: {user_prefs.get('tone', 5)} (0=Dark/Gritty, 10=Light/Fun)

MOVIE DATA:
- Title: {movie_title}
- Genres: {genres_str}

AI SENTIMENT SCORES (0.0 = Negative, 1.0 = Positive):
- Screenplay: {absa_data.get('screenplay', 0.5)}
- Direction: {absa_data.get('direction', 0.5)}
- Performances: {absa_data.get('performances', 0.5)}
- Technical: {absa_data.get('technical', 0.5)}

OUTPUT FORMAT:
{{
  "cinematic_summary": "Your highly personalized 2-3 sentence explanation here."
}}
"""
    return system_prompt, user_prompt


# --- API ENDPOINTS ---
@app.get('/films/similar/{film_id}')
def similar(film_id: int, k: int = 10):
    if film_id not in id_to_row:
        raise HTTPException(status_code=404, detail=f"Film ID {film_id} not found.")
        
    row_index = id_to_row[film_id]
    vec = embeddings[row_index].reshape(1, -1)
    scores, idxs = index.search(vec, k + 1)
    
    results = []
    for s, i in zip(scores[0], idxs[0]):
        match_id = row_to_id[i]
        if match_id != film_id:
            meta = id_to_meta.get(match_id, {})
            full_poster = get_poster_url(meta)
            results.append({
                'id': match_id,           
                'film_id': match_id,
                'title': meta.get('title', "Unknown Title"),
                'genres': get_safe_genres(meta),
                'poster': full_poster,    
                'poster_url': full_poster, 
                'poster_path': full_poster,
                'score': float(s)
            })
    return results[:k]

@app.get('/user/{user_id}/preferences')
def get_preferences(user_id: int):
    conn = sqlite3.connect('data/cinepulse.db')
    cursor = conn.cursor()
    cursor.execute("SELECT story_vs_stardom, pacing, tone, recency_bias, director_loyalty FROM preferences WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        return {"story_vs_stardom": 5, "pacing": 5, "tone": 5, "recency_bias": 5, "director_loyalty": 5}
        
    return {
        "story_vs_stardom": row[0],
        "pacing": row[1],
        "tone": row[2],
        "recency_bias": row[3],
        "director_loyalty": row[4]
    }

@app.put('/user/{user_id}/preferences')
def set_preferences(user_id: int, prefs: PreferenceVector):
    conn = sqlite3.connect('data/cinepulse.db')
    conn.execute('''
        INSERT OR REPLACE INTO preferences 
        (user_id, story_vs_stardom, pacing, tone, recency_bias, director_loyalty)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (user_id, prefs.story_vs_stardom, prefs.pacing, prefs.tone, prefs.recency_bias, prefs.director_loyalty))
    conn.commit()
    conn.close()
    return {"message": "Preferences saved successfully", "user_id": user_id, "preferences": prefs}

@app.get('/network/graph/{film_id}')
def get_network_graph(film_id: int):
    if film_id not in id_to_row:
        raise HTTPException(status_code=404, detail=f"Film ID {film_id} not found.")
        
    row_index = id_to_row[film_id]
    vec = embeddings[row_index].reshape(1, -1)
    scores, idxs = index.search(vec, 16)
    
    nodes = []
    links = []
    
    center_meta = id_to_meta.get(film_id, {})
    full_center_poster = get_poster_url(center_meta)
    
    nodes.append({
        "id": film_id, 
        "title": center_meta.get('title', "Unknown Title"), 
        "genres": get_safe_genres(center_meta),
        "poster": full_center_poster,        
        "poster_url": full_center_poster, 
        "isCenter": True, 
        "r": 50 
    })
    
    for s, i in zip(scores[0][1:], idxs[0][1:]): 
        match_id = row_to_id[i]
        strength = float(s) * 100
        meta = id_to_meta.get(match_id, {})
        full_poster = get_poster_url(meta)
        
        nodes.append({
            "id": match_id,
            "title": meta.get('title', "Unknown Title"),
            "genres": get_safe_genres(meta),
            "poster": full_poster,           
            "poster_url": full_poster, 
            "isCenter": False,
            "r": 20 + (strength - 60) * 0.4,
            "strength": strength
        })
        
        shared = []
        if strength > 85: shared.append('Director')
        if strength > 80: shared.append('Cinematography')
        if strength > 75: shared.append('Theme')
        
        links.append({
            "source": film_id,
            "target": match_id,
            "value": strength,
            "shared": shared
        })
    return {"nodes": nodes, "links": links}

@app.get('/recommendations/{user_id}')
def get_recommendations(user_id: int, anchor_id: int, k: int = 10, w1: float = 0.6, w2: float = 0.2, w3: float = 0.2):
    conn = sqlite3.connect('data/cinepulse.db')
    cursor = conn.cursor()
    cursor.execute("SELECT story_vs_stardom FROM preferences WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    
    story_val = row[0] if row else 5
    pref_weight = (10 - story_val) / 10.0
    
    if anchor_id not in id_to_row:
        raise HTTPException(status_code=404, detail=f"Anchor ID {anchor_id} not found.")
        
    row_index = id_to_row[anchor_id]
    vec = embeddings[row_index].reshape(1, -1)
    scores, idxs = index.search(vec, 50) 
    
    results = []
    for s, i in zip(scores[0], idxs[0]):
        match_id = row_to_id[i]
        if match_id != anchor_id:
            meta = id_to_meta.get(match_id, {})
            
            absa_data = {"screenplay": 0.5, "direction": 0.5, "performances": 0.5, "technical": 0.5, "confidence": 0.5}
            sentiment_score = 0.5
            absa_raw = meta.get('absa_highlights')
            if absa_raw:
                try:
                    parsed = json.loads(absa_raw)
                    if isinstance(parsed, dict):
                        absa_data = parsed
                        aspects = ['screenplay', 'direction', 'performances', 'technical']
                        sentiment_score = sum(absa_data.get(a, 0.5) for a in aspects) / 4.0
                except:
                    pass
            
            content_score = float(s)
            inflation = meta.get('star_inflation_index', 1.0)
            if inflation is None: inflation = 1.0
            pref_score = 1.0 - (pref_weight * inflation)
            
            final_score = (w1 * content_score) + (w2 * pref_score) + (w3 * sentiment_score)
            full_poster = get_poster_url(meta)

            top_aspect = "screenplay"
            if absa_data:
                valid_aspects = {k: v for k, v in absa_data.items() if k in ['screenplay', 'direction', 'performances', 'technical']}
                if valid_aspects:
                    top_aspect = max(valid_aspects, key=valid_aspects.get)
                    
            explanation_text = explain(content_score, pref_score, sentiment_score, top_aspect, inflation)
            
            results.append({
                'id': match_id,
                'film_id': match_id,
                'title': meta.get('title', "Unknown Title"),
                'director': meta.get('director', "Unknown"), 
                'genres': get_safe_genres(meta),      
                'poster': full_poster,
                'poster_url': full_poster,
                'poster_path': full_poster,
                'score': final_score,
                'sentiment_score': round(sentiment_score, 2),
                'absa_highlights': absa_data,
                
                # WIRED UP!
                'explanation': explanation_text 
            })
            
    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:k]

@app.get('/films/edges')
def get_edges(threshold: float = 0.6):
    if threshold == 0.6 and global_edges_cache:
        return global_edges_cache
        
    pairs = []
    for i, vec in enumerate(embeddings):
        scores, idxs = index.search(vec.reshape(1, -1), 8)
        for s, j in zip(scores[0], idxs[0]):
            if s >= threshold and i < j:
                pairs.append({
                    'source': row_to_id[i],
                    'target': row_to_id[j],
                    'weight': float(s)
                })
    return pairs

@app.get('/films')
def get_all_films():
    catalog = []
    for match_id, meta in id_to_meta.items():
        full_poster = get_poster_url(meta)
        catalog.append({
            'id': match_id,
            'title': meta.get('title', "Unknown Title"),
            'genres': get_safe_genres(meta),
            'poster': full_poster,
            'language': meta.get('language', ''),          # ISO 639-1 code, e.g. "ta", "te", "kn", "ml"
            'vote_average': meta.get('vote_average', 0.0), # For secondary sort
            'popularity': meta.get('popularity', 0.0),     # For secondary sort
        })
    return catalog

# --- STEP 29: BULLETPROOF CASCADE REST API GENERATIVE LAYER ---
# --- STEP 29: GROQ LLM GENERATIVE LAYER (THE PIVOT) ---
@app.get('/films/{film_id}/summary')
def get_cinematic_summary(film_id: int, user_id: int = 1):
    conn = sqlite3.connect('data/cinepulse.db')
    cursor = conn.cursor()
    cursor.execute("SELECT story_vs_stardom, pacing, tone FROM preferences WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    
    user_prefs = {
        'story_vs_stardom': row[0] if row else 5,
        'pacing': row[1] if row else 5,
        'tone': row[2] if row else 5
    }
    
    if film_id not in id_to_meta:
        raise HTTPException(status_code=404, detail="Film not found")
        
    meta = id_to_meta[film_id]
    title = meta.get('title', 'Unknown Title')
    genres = get_safe_genres(meta)
    
    absa_data = {"screenplay": 0.5, "direction": 0.5, "performances": 0.5, "technical": 0.5}
    absa_raw = meta.get('absa_highlights')
    if absa_raw:
        try:
            parsed = json.loads(absa_raw)
            if isinstance(parsed, dict):
                absa_data = parsed
        except:
            pass
            
    system_prompt, user_prompt = build_cinematic_summary_prompt(title, genres, user_prefs, absa_data)
    fallback_summary = f"{title} is a {', '.join(genres)} film. Based on our AI metrics, it closely matches your foundational preferences."
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return {"cinematic_summary": fallback_summary, "error": "No API key configured."}
        
    try:
        # Hit Groq's lightning-fast API using Llama-3
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "llama-3.1-8b-instant",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "response_format": {"type": "json_object"}
        }
        
        response = requests.post(url, headers=headers, json=payload)
        
        if response.status_code != 200:
            print(f"❌ Groq API Error: {response.text}")
            return {"cinematic_summary": fallback_summary}
            
        data = response.json()
        raw_text = data['choices'][0]['message']['content']
        
        # Parse the JSON
        summary_data = json.loads(raw_text)
        final_summary = summary_data.get("cinematic_summary", fallback_summary)
        
        return {"cinematic_summary": final_summary}
        
    except Exception as e:
        print(f"❌ LLM REST Generation Error: {e}")
        return {"cinematic_summary": fallback_summary}