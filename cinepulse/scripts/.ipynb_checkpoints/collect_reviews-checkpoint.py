import sqlite3
import requests
import time
import pandas as pd

# --- CONFIGURATION ---
DB_PATH = 'data/cinepulse.db'
API_KEY = 'PASTE_YOUR_TMDB_API_KEY_HERE'
API_KEY = '547def14f67b7f08a692ad1bec2d7a1d'

def fetch_reviews(movie_id):
    """Fetches a single page of reviews for a given movie ID from TMDB."""
    url = f"https://api.themoviedb.org/3/movie/{movie_id}/reviews?api_key={API_KEY}&language=en-US&page=1"
    
    try:
        response = requests.get(url)
        if response.status_code == 200:
            return response.json().get('results', [])
        else:
            print(f"⚠️ Error fetching ID {movie_id}: HTTP {response.status_code}")
            return []
    except Exception as e:
        print(f"⚠️ Request failed for ID {movie_id}: {e}")
        return []

def main():
    print(f"Connecting to database at {DB_PATH}...")
    conn = sqlite3.connect(DB_PATH)
    
    # 1. Get the list of movie IDs we already have
    try:
        films_df = pd.read_sql("SELECT id, title FROM films", conn)
        print(f"Found {len(films_df)} movies in the database.")
    except Exception as e:
        print("❌ Error reading 'films' table. Did you run Step 4 successfully?")
        return

    all_reviews = []
    
    # 2. Loop through each movie and fetch reviews
    print("Starting review collection. This will take a moment (rate limiting applied)...")
    
    for index, row in films_df.iterrows():
        movie_id = row['id']
        title = row['title']
        
        reviews = fetch_reviews(movie_id)
        
        # Attach the movie_id to each review so we can link them later
        for review in reviews:
            review['movie_id'] = movie_id
            all_reviews.append(review)
            
        # Print a progress update every 50 movies
        if (index + 1) % 50 == 0:
            print(f"Processed {index + 1}/{len(films_df)} movies...")
            
        # RATE LIMITING: Sleep for 0.25 seconds to avoid making TMDB angry
        time.sleep(0.25)

    print(f"✅ Collection complete! Gathered {len(all_reviews)} total reviews.")

    # 3. Save to a new table in SQLite
    if all_reviews:
        reviews_df = pd.DataFrame(all_reviews)
        
        # Keep only the columns we actually care about for Sentiment Analysis
        columns_to_keep = ['id', 'movie_id', 'author', 'content', 'created_at']
        # Only keep columns that actually exist in the dataframe
        existing_columns = [col for col in columns_to_keep if col in reviews_df.columns]
        reviews_df = reviews_df[existing_columns]
        
        reviews_df.to_sql('reviews', conn, if_exists='replace', index=False)
        print("💾 Successfully saved reviews to the 'reviews' table in cinepulse.db.")
    else:
        print("⚠️ No reviews were found for any of the movies.")

    conn.close()

if __name__ == '__main__':
    main()