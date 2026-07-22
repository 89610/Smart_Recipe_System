from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os
import secrets
import requests
from datetime import datetime
import json

app = Flask(__name__)
app.secret_key = secrets.token_hex(16)

# Database setup
DATABASE = 'database/recipes.db'

def get_db():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row
    return db

def init_db():
    """Initialize the database with required tables"""
    if not os.path.exists('database'):
        os.makedirs('database')
    
    db = get_db()
    cursor = db.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Saved recipes table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS saved_recipes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            recipe_id TEXT NOT NULL,
            recipe_name TEXT NOT NULL,
            recipe_image TEXT,
            recipe_data TEXT,
            saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id),
            UNIQUE(user_id, recipe_id)
        )
    ''')
    
    db.commit()
    db.close()

# Initialize database on startup
init_db()

# API Keys and Endpoints
SPOONACULAR_API_KEY = "your_spoonacular_api_key_here"  # Free tier available
YOUTUBE_API_KEY = "your_youtube_api_key_here"

# Routes
@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('home'))
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data = request.json
        username = data.get('username')
        password = data.get('password')
        
        db = get_db()
        user = db.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
        db.close()
        
        if user and check_password_hash(user['password'], password):
            session['user_id'] = user['id']
            session['username'] = user['username']
            return jsonify({'success': True, 'message': 'Login successful'})
        else:
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
    
    return render_template('login.html')

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': 'Username and password required'}), 400
    
    hashed_password = generate_password_hash(password)
    
    db = get_db()
    try:
        db.execute('INSERT INTO users (username, password) VALUES (?, ?)', 
                   (username, hashed_password))
        db.commit()
        db.close()
        return jsonify({'success': True, 'message': 'Registration successful'})
    except sqlite3.IntegrityError:
        db.close()
        return jsonify({'success': False, 'message': 'Username already exists'}), 400

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.route('/home')
def home():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('home.html', username=session.get('username'))

@app.route('/api/recipes/search')
def search_recipes():
    """Search recipes from TheMealDB"""
    query = request.args.get('query', '')
    members = request.args.get('members', '4',)  # Default to 5 members if not provided
    
    if query:
        # Search by name
        url = f"https://www.themealdb.com/api/json/v1/1/search.php?s={query}"
        url += f"&members={members}"
        
    else:
        # Random recipes
        url = "https://www.themealdb.com/api/json/v1/1/search.php?s="
    
    try:
        response = requests.get(url, timeout=5)
        data = response.json()
        
        if data.get('meals'):
            # Adjust ingredient quantities based on members
            for meal in data['meals']:
                meal['members'] = members
            
            return jsonify({'success': True, 'recipes': data['meals']})
        else:
            return jsonify({'success': False, 'message': 'No recipes found'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recipes/by-ingredients')
def search_by_ingredients():
    ingredients = request.args.get('ingredients', '').strip().lower()

    if not ingredients:
        return jsonify({'success': False, 'message': 'No ingredients provided'}), 400

    try:
        ingredient_list = [i.strip() for i in ingredients.split(",") if i.strip()]
        
        all_results = []

        for ingredient in ingredient_list:
            url = f"https://www.themealdb.com/api/json/v1/1/filter.php?i={ingredient}"
            response = requests.get(url, timeout=10)
            data = response.json()

            if data.get("meals"):
                all_results.append(data["meals"])

        if not all_results:
            return jsonify({'success': False, 'message': 'No recipes found'})

        # Find common recipes between ingredients
        common_meals = set(tuple(meal.items()) for meal in all_results[0])

        for meals in all_results[1:]:
            common_meals &= set(tuple(meal.items()) for meal in meals)

        final_meals = [dict(meal) for meal in common_meals]

        if final_meals:
            return jsonify({'success': True, 'recipes': final_meals})
        else:
            # If no common meals, return recipes from first ingredient
            return jsonify({'success': True, 'recipes': all_results[0]})

    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/recipes/random')
def random_recipes():
    """Get random recipes"""
    try:
        recipes = []
        for _ in range(9): # Get 9 random recipes
            url = "https://www.themealdb.com/api/json/v1/1/random.php"
            response = requests.get(url, timeout=10)
            data = response.json()
            if data.get('meals'):
                recipes.extend(data['meals'])
        
        return jsonify({'success': True, 'recipes': recipes})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recipes/indian')
def indian_recipes():
    """Get Indian recipes"""
    try:
        url = "https://www.themealdb.com/api/json/v1/1/filter.php?a=Indian"
        response = requests.get(url, timeout=10)
        data = response.json()
        
        if data.get('meals'):
            return jsonify({'success': True, 'recipes': data['meals']})
        else:
            return jsonify({'success': False, 'message': 'No recipes found'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recipes/detail/<recipe_id>')
def recipe_detail(recipe_id):
    """Get detailed recipe information"""
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/lookup.php?i={recipe_id}"
        response = requests.get(url, timeout=5)
        data = response.json()
        
        if data.get('meals'):
            return jsonify({'success': True, 'recipe': data['meals'][0]})
        else:
            return jsonify({'success': False, 'message': 'Recipe not found'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/youtube/search')
def youtube_search():
    """Search YouTube videos for recipe"""
    recipe_name = request.args.get('recipe', '')
    language = request.args.get('language', 'english')
    
    if not recipe_name:
        return jsonify({'success': False, 'message': 'Recipe name required'}), 400
    
    try:
        # Construct search query
        search_query = f"{recipe_name} recipe"
        if language == 'tamil':
            search_query += " tamil"
        
        # YouTube API call
        url = "https://www.googleapis.com/youtube/v3/search"
        params = {
            'part': 'snippet',
            'q': search_query,
            'type': 'video',
            'maxResults': 3,
            'key': YOUTUBE_API_KEY
        }
        
        response = requests.get(url, params=params, timeout=10)
        data = response.json()
        
        if 'items' in data:
            videos = []
            for item in data['items']:
                videos.append({
                    'video_id': item['id']['videoId'],
                    'title': item['snippet']['title'],
                    'thumbnail': item['snippet']['thumbnails']['high']['url'],
                    'url': f"https://www.youtube.com/watch?v={item['id']['videoId']}"
                })
            
            return jsonify({'success': True, 'videos': videos})
        else:
            return jsonify({'success': False, 'message': 'No videos found'})
    except Exception as e:
        # Fallback: return YouTube search link
        search_url = f"https://www.youtube.com/results?search_query={recipe_name.replace(' ', '+')}+recipe"
        return jsonify({'success': True, 'videos': [], 'search_url': search_url})

@app.route('/api/health-recommendations')
def health_recommendations():
    """Get health-based recipe recommendations"""
    diet_type = request.args.get('diet', 'balanced')
    health_goal = request.args.get('goal', 'general')
    
    try:
        # Map health goals to TheMealDB categories
        category_map = {
            'weight_loss': 'Vegetarian',
            'muscle_gain': 'Beef',
            'heart_health': 'Seafood',
            'diabetes': 'Chicken',
            'general': 'Miscellaneous'
        }
        
        category = category_map.get(health_goal, 'Miscellaneous')
        url = f"https://www.themealdb.com/api/json/v1/1/filter.php?c={category}"
        
        response = requests.get(url, timeout=10)
        data = response.json()
        
        if data.get('meals'):
            return jsonify({'success': True, 'recipes': data['meals'][:9]})
        else:
            return jsonify({'success': False, 'message': 'No recipes found'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/skin-recommendations')
def skin_recommendations():
    """Get skin-type based food recommendations"""
    skin_type = request.args.get('skin_type', 'normal')
    
    # Skin type to ingredient mapping
    skin_ingredient_map = {
        'dry': ['salmon', 'avocado', 'nuts'],
        'oily': ['chicken', 'cucumber', 'lemon'],
        'combination': ['fish', 'spinach', 'berries'],
        'sensitive': ['chicken', 'rice', 'banana'],
        'normal': ['vegetarian', 'chicken', 'seafood']
    }
    
    ingredients = skin_ingredient_map.get(skin_type, ['chicken'])
    
    try:
        all_recipes = []
        for ingredient in ingredients:
            url = f"https://www.themealdb.com/api/json/v1/1/filter.php?i={ingredient}"
            response = requests.get(url, timeout=10)
            data = response.json()
            if data.get('meals'):
                all_recipes.extend(data['meals'][:3])
        
        return jsonify({'success': True, 'recipes': all_recipes})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/saved-recipes', methods=['GET', 'POST', 'DELETE'])
def saved_recipes():
    """Manage saved recipes"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    user_id = session['user_id']
    db = get_db()
    
    if request.method == 'GET':
        # Get all saved recipes
        recipes = db.execute(
            'SELECT * FROM saved_recipes WHERE user_id = ? ORDER BY saved_at DESC',
            (user_id,)
        ).fetchall()
        
        recipe_list = [dict(recipe) for recipe in recipes]
        db.close()
        return jsonify({'success': True, 'recipes': recipe_list})
    
    elif request.method == 'POST':
        # Save a recipe
        data = request.json
        recipe_id = data.get('recipe_id')
        recipe_name = data.get('recipe_name')
        recipe_image = data.get('recipe_image')
        recipe_data = data.get('recipe_data', '{}')
        
        try:
            db.execute(
                'INSERT INTO saved_recipes (user_id, recipe_id, recipe_name, recipe_image, recipe_data) VALUES (?, ?, ?, ?, ?)',
                (user_id, recipe_id, recipe_name, recipe_image, recipe_data)
            )
            db.commit()
            db.close()
            return jsonify({'success': True, 'message': 'Recipe saved'})
        except sqlite3.IntegrityError:
            db.close()
            return jsonify({'success': False, 'message': 'Recipe already saved'})
    
    elif request.method == 'DELETE':
        # Delete a saved recipe
        recipe_id = request.args.get('recipe_id')
        db.execute(
            'DELETE FROM saved_recipes WHERE user_id = ? AND recipe_id = ?',
            (user_id, recipe_id)
        )
        db.commit()
        db.close()
        return jsonify({'success': True, 'message': 'Recipe removed'})

# # Tamil recipes

# @app.route('/api/tamil-recipes')
# def get_tamil_recipes():
#     try:
#         with open('database/tamil_recipes.json', 'r') as file:
#             data = json.load(file)

#         return jsonify({
#             "success": True,
#             "recipes": data
#         })

#     except Exception as e:
#         return jsonify({
#             "success": False,
#             "message": str(e)
#         }), 500





# @app.route('/api/tamil-recipes/search')
# def search_tamil_by_ingredients():
#     ingredients = request.args.get('ingredients', '').lower().strip()

#     if not ingredients:
#         return jsonify({"success": False, "message": "No ingredients provided"}), 400

#     user_ingredients = [i.strip() for i in ingredients.split(",")]

#     try:
#         with open('database/tamil_recipes.json', 'r') as file:
#             recipes = json.load(file)

#         matched = []

#         for recipe in recipes:
#             match_count = len(set(user_ingredients) & set([i.lower() for i in recipe["ingredients"]]))

#             if match_count > 0:
#                 matched.append((recipe, match_count))

#         matched.sort(key=lambda x: x[1], reverse=True)

#         final = [r[0] for r in matched]

#         return jsonify({"success": True, "recipes": final})

#     except Exception as e:
#         return jsonify({"success": False, "message": str(e)}), 500

import webbrowser

if __name__ == '__main__':
    webbrowser.open('http://127.0.0.1:5000')
    app.run(host='0.0.0.0', port=5000)

