import argparse
import sqlite3
import pandas as pd
import json
import os
import glob

def main():
    # 1. Set up command-line arguments to match your instructions
    parser = argparse.ArgumentParser(description="Load TMDB JSON data into SQLite database.")
    parser.add_argument('--input', required=True, help="Directory containing raw JSON files")
    parser.add_argument('--db', required=True, help="Path to the SQLite database file")
    args = parser.parse_args()

    input_dir = args.input
    db_path = args.db

    print(f"Reading JSON files from: {input_dir}")
    
    # 2. Read all JSON files in the input directory
    all_movies = []
    json_pattern = os.path.join(input_dir, '*.json')
    file_list = glob.glob(json_pattern)
    
    if not file_list:
        print(f"❌ No JSON files found in {input_dir}. Please check Step 2.")
        return

    for file_path in file_list:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            # Handle both single JSON objects and lists of JSON objects
            if isinstance(data, list):
                all_movies.extend(data)
            else:
                all_movies.append(data)

    # 3. Load into a Pandas DataFrame for easy manipulation
    df = pd.DataFrame(all_movies)
    
    # 4. Deduplicate by TMDB id
    if 'id' in df.columns:
        initial_count = len(df)
        # Keep the first occurrence, drop the rest based on 'id'
        df = df.drop_duplicates(subset=['id'], keep='first')
        print(f"🧹 Deduplication complete: Removed {initial_count - len(df)} duplicate rows.")
    else:
        print("⚠️ Warning: 'id' column not found. Could not deduplicate.")

    # 5. Flatten/Clean data (Convert lists/dicts to strings for SQLite)
    # Using the same trick we used in the Jupyter Notebook!
    # Note: Use df.applymap if you are on an older version of pandas
    try:
        df = df.map(lambda x: str(x) if isinstance(x, (list, dict)) else x)
    except AttributeError:
        df = df.applymap(lambda x: str(x) if isinstance(x, (list, dict)) else x)

    # 6. Insert into SQLite Database
    print(f"Connecting to database at {db_path}...")
    
    # Ensure the target directory for the DB exists
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    
    conn = sqlite3.connect(db_path)
    
    # Write to a table named 'films' as per the schema instructions
    df.to_sql('films', conn, if_exists='replace', index=False)
    
    print(f"✅ Success! Loaded {len(df)} unique movies into the 'films' table.")
    
    conn.close()

if __name__ == '__main__':
    main()