# Speech-Enabled Smart Recipe Recommendation System

A professional full-stack web application featuring intelligent recipe recommendations, multilingual support (English & Tamil), voice interaction, text-to-speech, and health-based food suggestions.

## 🚀 Features

### Core Functionality
- **User Authentication**: Secure login/registration with password hashing
- **Smart Recipe Search**: Search by name, ingredients, or get automatic recommendations
- **Voice Search**: Hands-free recipe search using Speech Recognition API
- **Text-to-Speech**: Listen to recipe instructions with pause/resume controls
- **Multilingual Support**: Full English ↔ Tamil translation for recipes
- **Saved Recipes**: Bookmark and access your favorite recipes
- **Health Recommendations**: Get recipes based on health goals (weight loss, muscle gain, etc.)
- **Skin-Type Based Foods**: Personalized food suggestions for your skin type
- **YouTube Integration**: Watch cooking videos directly in the app
- **Theme Switcher**: Beautiful light/dark mode

### Technical Features
- Full-stack architecture (Frontend + Backend + Database)
- Responsive design (Mobile & Desktop)
- Modern UI with smooth animations
- RESTful API integration
- SQLite database
- Browser-based speech technologies

## 📋 Prerequisites

- Python 3.8 or higher
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection (for API calls)

## 🔧 Installation

### 1. Clone or Download the Project
```bash
# Navigate to project directory
cd recipe_system
```

### 2. Install Python Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure API Keys (Optional but Recommended)

Open `app.py` and add your API keys:

```python
# For YouTube video integration
YOUTUBE_API_KEY = "your_youtube_api_key_here"

# For enhanced recipe data (optional)
SPOONACULAR_API_KEY = "your_spoonacular_api_key_here"
```

**Getting API Keys:**
- **YouTube Data API**: https://developers.google.com/youtube/v3/getting-started
- **Spoonacular API**: https://spoonacular.com/food-api (Free tier available)

**Note**: The app works without API keys but with limited YouTube functionality.

## 🚀 Running the Application

### 1. Start the Flask Server
```bash
python app.py
```

### 2. Access the Application
Open your browser and navigate to:
```
http://localhost:5000
```

### 3. Create an Account
- Click "Create Account" on the login page
- Enter username (min 3 characters) and password (min 6 characters)
- Click "Sign Up"

### 4. Start Exploring!
- Login with your credentials
- Browse recommended recipes
- Search by name or ingredients
- Use voice search (click microphone icon)
- Save your favorite recipes
- Explore health and skin-type recommendations

## 📱 Using the Application

### Home Page
- **Search Bar**: Type recipe names or click mic for voice search
- **Servings Selector**: Adjust recipe quantities
- **Ingredient Search**: Find recipes based on available ingredients
- **Refresh Button**: Get new random recommendations

### Recipe Detail View
- **Ingredients Tab**: View all ingredients with measurements
- **Instructions Tab**: 
  - Read step-by-step instructions
  - Click "Read Aloud" for text-to-speech
  - Use Pause/Resume controls
  - Translate to Tamil
- **Videos Tab**: Watch cooking tutorials (English & Tamil)

### Saved Recipes
- Click bookmark icon on any recipe card
- Access all saved recipes from the menu

### Health & Dietary
- Select your health goal
- Get personalized recipe recommendations

### Skin-Type Foods
- Choose your skin type
- Discover foods that benefit your skin

### Theme Toggle
- Click sun/moon icon in navbar
- Switch between light and dark modes

## 🎨 Design Features

### Professional UI Elements
- Modern gradient backgrounds
- Smooth animations and transitions
- Card-based layout
- Responsive grid system
- Professional typography (Newsreader + Inter fonts)
- Bootstrap & Flaticon icons

### Color Scheme
**Light Mode:**
- Primary: Teal/Green (#2D5F5D)
- Accent: Coral (#E87461)
- Background: Warm White (#FAF9F6)

**Dark Mode:**
- Primary: Light Teal (#4A9B96)
- Accent: Light Coral (#FF9580)
- Background: Dark Blue-Gray (#0F1419)

## 🔊 Voice Features

### Voice Search
1. Click microphone icon in search bar
2. Speak recipe name clearly
3. Results appear automatically

### Text-to-Speech
1. Open any recipe
2. Go to Instructions tab
3. Click "Read Aloud"
4. Use Pause/Resume as needed
5. Click Stop to end playback

**Note**: Voice features require browser support (Chrome, Edge recommended)

## 🌐 Translation

### Tamil Translation
1. Open recipe instructions
2. Click "Translate to Tamil"
3. Wait for translation
4. Click again to revert to English

**Translation API**: Uses MyMemory free translation service

## 📊 Database Structure

### Users Table
- id (Primary Key)
- username (Unique)
- password (Hashed)
- created_at (Timestamp)

### Saved Recipes Table
- id (Primary Key)
- user_id (Foreign Key)
- recipe_id
- recipe_name
- recipe_image
- recipe_data
- saved_at (Timestamp)

## 🔌 API Integration

### TheMealDB API
- **Base URL**: https://www.themealdb.com/api/json/v1/1/
- **Endpoints Used**:
  - Search: `/search.php?s={query}`
  - Filter by Ingredient: `/filter.php?i={ingredient}`
  - Filter by Area: `/filter.php?a=Indian`
  - Lookup by ID: `/lookup.php?i={id}`
  - Random: `/random.php`

### YouTube Data API
- Video search for recipes
- English and Tamil language support
- In-app video embedding

### Translation API
- MyMemory Translation API
- English ↔ Tamil translation
- Free tier with caching

## 🎯 Project Structure

```
recipe_system/
├── app.py                  # Flask backend
├── requirements.txt        # Python dependencies
├── database/
│   └── recipes.db         # SQLite database (auto-created)
├── static/
│   ├── css/
│   │   └── style.css      # Comprehensive styling
│   ├── js/
│   │   ├── auth.js        # Authentication logic
│   │   └── app.js         # Main application logic
│   └── images/            # Static images (optional)
└── templates/
    ├── login.html         # Login/Register page
    └── home.html          # Main application page
```

## 🔒 Security Features

- Password hashing using Werkzeug
- Session management
- SQL injection prevention
- Secure cookie handling
- CSRF protection ready

## 🎓 Academic Highlights

This project demonstrates:

1. **Full-Stack Development**
   - Frontend: HTML5, CSS3, Vanilla JavaScript
   - Backend: Python Flask
   - Database: SQLite with proper schema design

2. **API Integration**
   - Multiple REST APIs
   - Async operations
   - Error handling
   - Rate limiting consideration

3. **Modern Web Technologies**
   - Speech Recognition API
   - Speech Synthesis API
   - Responsive Design
   - Local Storage
   - Session Management

4. **User Experience**
   - Intuitive navigation
   - Smooth animations
   - Accessibility features
   - Mobile-first design

5. **Database Management**
   - Relational database design
   - CRUD operations
   - Data persistence
   - Query optimization

## 🐛 Troubleshooting

### Database Issues
If database errors occur:
```bash
# Delete existing database
rm database/recipes.db

# Restart application (database will be recreated)
python app.py
```

### API Key Issues
- Check API key validity
- Verify rate limits not exceeded
- Ensure internet connection is active

### Voice Features Not Working
- Use Chrome or Edge browser
- Allow microphone permissions
- Check browser console for errors

### Translation Not Working
- Check internet connection
- API may have rate limits
- Try again after a few minutes

## 📈 Future Enhancements

- Nutritional information display
- Shopping list generation
- Meal planning calendar
- User recipe uploads
- Social sharing features
- Advanced filters (vegetarian, vegan, etc.)
- Cooking timers
- Portion calculator
- Allergy alerts

## 📝 API Configuration Notes

### Free Tier Limitations
- TheMealDB: Unlimited (free tier)
- MyMemory Translation: 500 requests/day
- YouTube Data API: 10,000 units/day

### Without API Keys
The application works without YouTube API key but:
- Videos show YouTube search link instead of embedded videos
- All other features work perfectly

## 🎨 Customization

### Changing Colors
Edit `static/css/style.css`:
```css
:root {
    --color-primary: #YourColor;
    --color-accent: #YourColor;
}
```

### Adding New Features
1. Backend: Add routes in `app.py`
2. Frontend: Add UI in `templates/home.html`
3. Logic: Add functions in `static/js/app.js`
4. Styling: Add CSS in `static/css/style.css`

## 📄 License

This project is created for academic purposes as a final year project.

## 👨‍💻 Developer Notes

### Code Quality
- Well-commented code
- Modular structure
- Error handling throughout
- Consistent naming conventions

### Testing Checklist
- [ ] User registration and login
- [ ] Recipe search (name and ingredients)
- [ ] Voice search functionality
- [ ] Text-to-speech with controls
- [ ] Tamil translation
- [ ] YouTube video loading
- [ ] Save/unsave recipes
- [ ] Health recommendations
- [ ] Skin-type recommendations
- [ ] Theme switching
- [ ] Responsive design on mobile
- [ ] All API integrations

## 🎯 Presentation Tips

1. **Demo Flow**:
   - Show registration/login
   - Demonstrate voice search
   - Open recipe with TTS
   - Translate to Tamil
   - Save recipe
   - Switch to saved recipes
   - Show health recommendations
   - Toggle theme

2. **Technical Highlights**:
   - Full-stack architecture
   - Multiple API integrations
   - Browser APIs (Speech Recognition, TTS)
   - Responsive design
   - Database management

3. **Innovation Points**:
   - Voice-enabled cooking assistant
   - Bilingual support
   - Health-based recommendations
   - Skin-type based foods
   - Professional UI/UX

## 📞 Support

For issues or questions:
1. Check browser console for errors
2. Review troubleshooting section
3. Verify all dependencies installed
4. Check API key configuration

---

**Built with ❤️ for Final Year Project**

### Technologies Used:
- Python (Flask)
- HTML5, CSS3
- Vanilla JavaScript
- SQLite
- Bootstrap Icons & Flaticons
- TheMealDB API
- YouTube Data API
- MyMemory Translation API
- Web Speech API