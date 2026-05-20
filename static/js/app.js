// ============================================
// MAIN APPLICATION SCRIPT
// ============================================

// Global variables
let currentSection = 'home';
let currentRecipeId = null;
let currentLanguage = 'english';
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;
let isPaused = false;
let savedRecipes = new Set();

// Translation cache
const translationCache = {};

// Tamil recipe name mappings (basic examples)
const tamilNames = {
    'Chicken': 'கோழி',
    'Rice': 'சாதம்',
    'Biryani': 'பிரியாணி',
    'Curry': 'கறி',
    'Masala': 'மசாலா',
    'Tandoori': 'தந்தூரி',
    'Paneer': 'பனீர்',
    'Dal': 'தால்',
    'Naan': 'நான்',
    'Samosa': 'சமோசா'
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadSavedRecipes();
    loadRandomRecipes();
});

// ============================================
// INITIALIZATION
// ============================================

function initializeApp() {
    // Set theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    // Check for speech synthesis support
    if (!('speechSynthesis' in window)) {
        console.warn('Speech synthesis not supported');
    }
    
    // Check for speech recognition support
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        console.warn('Speech recognition not supported');
        document.getElementById('voice-search-btn').style.display = 'none';
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Navigation
    document.getElementById('menu-toggle').addEventListener('click', toggleMenu);
    document.getElementById('close-menu').addEventListener('click', toggleMenu);
    document.getElementById('menu-overlay').addEventListener('click', toggleMenu);
    
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    
    // Menu items
    document.querySelectorAll('.menu-item a').forEach(link => {
        link.addEventListener('click', (e) => {
            if (!e.target.closest('.logout-item')) {
                e.preventDefault();
                const section = link.dataset.section;
                switchSection(section);
                toggleMenu();
            }
        });
    });
    
    // Search
    document.getElementById('recipe-search').addEventListener('input', debounce(searchRecipes, 500));
    document.getElementById('voice-search-btn').addEventListener('click', startVoiceSearch);
    document.getElementById('refresh-recipes').addEventListener('click', loadRandomRecipes);
    
    // Ingredient search
    document.getElementById('ingredient-search-toggle').addEventListener('click', toggleIngredientPanel);
    document.getElementById('search-ingredients-btn').addEventListener('click', searchByIngredients);
    
    // Health recommendations
    document.getElementById('apply-health-filter').addEventListener('click', applyHealthFilter);
    
    // Skin type selection
    document.querySelectorAll('.skin-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.skin-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadSkinRecommendations(btn.dataset.skin);
        });
    });
    
    // Modal
    document.getElementById('close-modal').addEventListener('click', closeModal);
    document.getElementById('recipe-modal').addEventListener('click', (e) => {
        if (e.target.id === 'recipe-modal') closeModal();
    });
}

// ============================================
// NAVIGATION & MENU
// ============================================

function toggleMenu() {
    const menu = document.getElementById('side-menu');
    const overlay = document.getElementById('menu-overlay');
    
    menu.classList.toggle('active');
    overlay.classList.toggle('active');
}

function switchSection(section) {
    // Update menu active state
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.querySelector(`[data-section="${section}"]`)) {
            item.classList.add('active');
        }
    });
    
    // Switch content sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    
    document.getElementById(`${section}-section`).classList.add('active');
    currentSection = section;
    
    // Load section-specific content
    if (section === 'saved') {
        loadSavedRecipesDisplay();
    } else if (section === 'health') {
        applyHealthFilter();
    } else if (section === 'skin') {
        loadSkinRecommendations('normal');
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#theme-toggle i');
    icon.className = theme === 'light' ? 'bi bi-moon-fill' : 'bi bi-sun-fill';
}

// ============================================
// RECIPE LOADING
// ============================================

async function loadRandomRecipes() {
    const grid = document.getElementById('recipe-grid');
    showLoading(grid);
    
    try {
        const response = await fetch('/api/recipes/random');
        const data = await response.json();
        
        if (data.success && data.recipes) {
            displayRecipes(data.recipes, grid);
        } else {
            showError(grid, 'Failed to load recipes');
        }
    } catch (error) {
        console.error('Error loading recipes:', error);
        showError(grid, 'Failed to load recipes');
    }
}

async function searchRecipes() {
    const query = document.getElementById('recipe-search').value.trim();
    const members = document.getElementById('members-select').value;
    const grid = document.getElementById('recipe-grid');
    
    if (!query) {
        loadRandomRecipes();
        return;
    }
    
    showLoading(grid);
    
    try {
        const response = await fetch(`/api/recipes/search?query=${encodeURIComponent(query)}&members=${members}`);
        const data = await response.json();
        
        if (data.success && data.recipes) {
            displayRecipes(data.recipes, grid);
        } else {
            showEmptyState(grid, 'No recipes found', 'Try a different search term');
        }
    } catch (error) {
        console.error('Error searching recipes:', error);
        showError(grid, 'Failed to search recipes');
    }
}

function toggleIngredientPanel() {
    const panel = document.getElementById('ingredient-search-panel');
    panel.classList.toggle('hidden');
}

async function searchByIngredients() {
    const ingredients = document.getElementById('ingredient-input').value.trim();
    const grid = document.getElementById('recipe-grid');
    
    if (!ingredients) {
        alert('Please enter ingredients');
        return;
    }
    
    showLoading(grid);
    
    try {
        const response = await fetch(`/api/recipes/by-ingredients?ingredients=${encodeURIComponent(ingredients)}`);
        const data = await response.json();
        
        if (data.success && data.recipes) {
            // Fetch full details for each recipe
            const detailedRecipes = await Promise.all(
                data.recipes.slice(0, 6).map(async (recipe) => {
                    const detailResponse = await fetch(`/api/recipes/detail/${recipe.idMeal}`);
                    const detailData = await detailResponse.json();
                    return detailData.recipe;
                })
            );
            displayRecipes(detailedRecipes, grid);
        } else {
            showEmptyState(grid, 'No recipes found', 'Try different ingredients');
        }
    } catch (error) {
        console.error('Error searching by ingredients:', error);
        showError(grid, 'Failed to search recipes');
    }
}

async function applyHealthFilter() {
    const goal = document.getElementById('health-goal-select').value;
    const grid = document.getElementById('health-recipe-grid');
    
    showLoading(grid);
    
    try {
        const response = await fetch(`/api/health-recommendations?goal=${goal}`);
        const data = await response.json();
        
        if (data.success && data.recipes) {
            // Fetch full details
            const detailedRecipes = await Promise.all(
                data.recipes.map(async (recipe) => {
                    const detailResponse = await fetch(`/api/recipes/detail/${recipe.idMeal}`);
                    const detailData = await detailResponse.json();
                    return detailData.recipe;
                })
            );
            displayRecipes(detailedRecipes, grid);
        } else {
            showEmptyState(grid, 'No recipes found', 'Try a different health goal');
        }
    } catch (error) {
        console.error('Error loading health recommendations:', error);
        showError(grid, 'Failed to load recommendations');
    }
}

async function loadSkinRecommendations(skinType) {
    const grid = document.getElementById('skin-recipe-grid');
    
    showLoading(grid);
    
    try {
        const response = await fetch(`/api/skin-recommendations?skin_type=${skinType}`);
        const data = await response.json();
        
        if (data.success && data.recipes) {
            // Fetch full details
            const detailedRecipes = await Promise.all(
                data.recipes.map(async (recipe) => {
                    const detailResponse = await fetch(`/api/recipes/detail/${recipe.idMeal}`);
                    const detailData = await detailResponse.json();
                    return detailData.recipe;
                })
            );
            displayRecipes(detailedRecipes, grid);
        } else {
            showEmptyState(grid, 'No recipes found', 'Try a different skin type');
        }
    } catch (error) {
        console.error('Error loading skin recommendations:', error);
        showError(grid, 'Failed to load recommendations');
    }
}

// ============================================
// RECIPE DISPLAY
// ============================================

function displayRecipes(recipes, container) {
    container.innerHTML = '';
    
    recipes.forEach((recipe, index) => {
        const card = createRecipeCard(recipe, index);
        container.appendChild(card);
    });
}

function createRecipeCard(recipe, index) {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.style.animationDelay = `${index * 0.1}s`;
    
    const isSaved = savedRecipes.has(recipe.idMeal);
    const tamilName = generateTamilName(recipe.strMeal);
    
    card.innerHTML = `
        <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" class="recipe-image">
        <div class="recipe-content">
            <h3 class="recipe-name">${recipe.strMeal}</h3>
            <p class="recipe-name-tamil">${tamilName}</p>
            <p class="recipe-description">${recipe.strCategory || ''} • ${recipe.strArea || ''}</p>
            <div class="recipe-actions">
                <button class="btn-view" onclick="viewRecipe('${recipe.idMeal}')">
                    <i class="bi bi-eye"></i>
                    View Recipe
                </button>
                <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveRecipe('${recipe.idMeal}', '${recipe.strMeal}', '${recipe.strMealThumb}')">
                    <i class="bi ${isSaved ? 'bi-bookmark-heart-fill' : 'bi-bookmark-heart'}"></i>
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function generateTamilName(englishName) {
    // Simple translation using word mapping
    let tamilName = englishName;
    Object.keys(tamilNames).forEach(key => {
        const regex = new RegExp(key, 'gi');
        tamilName = tamilName.replace(regex, tamilNames[key]);
    });
    return tamilName;
}

// ============================================
// RECIPE DETAIL MODAL
// ============================================

async function viewRecipe(recipeId) {
    currentRecipeId = recipeId;
    const modal = document.getElementById('recipe-modal');
    const modalBody = document.getElementById('modal-body');
    
    modal.classList.add('active');
    modalBody.innerHTML = '<div class="loading-spinner"><i class="bi bi-arrow-repeat spin"></i><p>Loading recipe...</p></div>';
    
    try {
        const response = await fetch(`/api/recipes/detail/${recipeId}`);
        const data = await response.json();
        
        if (data.success && data.recipe) {
            displayRecipeDetail(data.recipe, modalBody);
            loadYouTubeVideos(data.recipe.strMeal);
        } else {
            modalBody.innerHTML = '<p>Failed to load recipe details</p>';
        }
    } catch (error) {
        console.error('Error loading recipe detail:', error);
        modalBody.innerHTML = '<p>Failed to load recipe details</p>';
    }
}

function displayRecipeDetail(recipe, container) {
    const tamilName = generateTamilName(recipe.strMeal);
    const isSaved = savedRecipes.has(recipe.idMeal);
    
    // Extract ingredients
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        if (ingredient && ingredient.trim()) {
            ingredients.push({ ingredient, measure });
        }
    }
    
    // Split instructions into steps
    const instructions = recipe.strInstructions.split(/\r?\n/).filter(step => step.trim());
    
    container.innerHTML = `
        <div class="recipe-detail-header">
            <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" class="recipe-detail-image">
            <h2 class="recipe-detail-title">${recipe.strMeal}</h2>
            <p class="recipe-detail-title-tamil">${tamilName}</p>
            <div class="recipe-meta">
                <span class="meta-item">
                    <i class="bi bi-tag"></i>
                    ${recipe.strCategory}
                </span>
                <span class="meta-item">
                    <i class="bi bi-globe"></i>
                    ${recipe.strArea}
                </span>
                <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSaveRecipe('${recipe.idMeal}', '${recipe.strMeal}', '${recipe.strMealThumb}')">
                    <i class="bi ${isSaved ? 'bi-bookmark-heart-fill' : 'bi-bookmark-heart'}"></i>
                    ${isSaved ? 'Saved' : 'Save'}
                </button>
            </div>
        </div>
        
        <div class="recipe-tabs">
            <button class="tab-btn active" onclick="switchTab('ingredients')">
                <i class="bi bi-egg-fried"></i>
                Ingredients
            </button>
            <button class="tab-btn" onclick="switchTab('instructions')">
                <i class="bi bi-list-ol"></i>
                Instructions
            </button>
            <button class="tab-btn" onclick="switchTab('videos')">
                <i class="bi bi-play-circle"></i>
                Videos
            </button>
        </div>
        
        <div id="tab-ingredients" class="tab-content active">
            <div class="ingredients-grid">
                ${ingredients.map(item => `
                    <div class="ingredient-item">
                        <i class="bi bi-check-circle"></i>
                        <span>
                            <span class="ingredient-measure">${item.measure}</span>
                            ${item.ingredient}
                        </span>
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div id="tab-instructions" class="tab-content">
            <div class="translation-toggle">
                <button class="translate-btn" onclick="translateInstructions()">
                    <i class="bi bi-translate"></i>
                    Translate to Tamil
                </button>
            </div>
            
            <div class="tts-controls">
                <button class="tts-btn" onclick="speakInstructions()">
                    <i class="bi bi-volume-up"></i>
                    Read Aloud
                </button>
                <button class="tts-btn" onclick="pauseResumeInstructions()" id="pause-resume-btn" disabled>
                    <i class="bi bi-pause-circle"></i>
                    Pause
                </button>
                <button class="tts-btn" onclick="stopInstructions()" id="stop-btn" disabled>
                    <i class="bi bi-stop-circle"></i>
                    Stop
                </button>
            </div>
            
            <ol class="instructions-list" id="instructions-list">
                ${instructions.map(step => `
                    <li class="instruction-step">${step}</li>
                `).join('')}
            </ol>
        </div>
        
        <div id="tab-videos" class="tab-content">
            <div id="video-container" class="video-grid">
                <div class="loading-spinner"><i class="bi bi-arrow-repeat spin"></i><p>Loading videos...</p></div>
            </div>
        </div>
    `;
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.closest('.tab-btn').classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
}

function closeModal() {
    document.getElementById('recipe-modal').classList.remove('active');
    stopInstructions();
    currentRecipeId = null;
    currentLanguage = 'english';
}

// ============================================
// TEXT-TO-SPEECH
// ============================================

function speakInstructions() {
    const instructionsList = document.getElementById('instructions-list');
    const text = Array.from(instructionsList.querySelectorAll('.instruction-step'))
        .map(step => step.textContent)
        .join('. ');
    
    if (!text) return;
    
    // Stop any ongoing speech
    stopInstructions();
    
    // Create utterance
    currentUtterance = new SpeechSynthesisUtterance(text);
    
    // Select voice based on language
    const voices = speechSynthesis.getVoices();
    if (currentLanguage === 'tamil') {
        const tamilVoice = voices.find(voice => voice.lang.includes('ta'));
        if (tamilVoice) currentUtterance.voice = tamilVoice;
    } else {
        const englishVoice = voices.find(voice => voice.lang.includes('en-US') || voice.lang.includes('en-GB'));
        if (englishVoice) currentUtterance.voice = englishVoice;
    }
    
    // Settings
    currentUtterance.rate = 0.9;
    currentUtterance.pitch = 1;
    currentUtterance.volume = 1;
    
    // Event handlers
    currentUtterance.onstart = () => {
        document.getElementById('pause-resume-btn').disabled = false;
        document.getElementById('stop-btn').disabled = false;
        isPaused = false;
    };
    
    currentUtterance.onend = () => {
        document.getElementById('pause-resume-btn').disabled = true;
        document.getElementById('stop-btn').disabled = true;
        isPaused = false;
    };
    
    // Speak
    speechSynthesis.speak(currentUtterance);
}

function pauseResumeInstructions() {
    const btn = document.getElementById('pause-resume-btn');
    
    if (isPaused) {
        speechSynthesis.resume();
        btn.innerHTML = '<i class="bi bi-pause-circle"></i> Pause';
        isPaused = false;
    } else {
        speechSynthesis.pause();
        btn.innerHTML = '<i class="bi bi-play-circle"></i> Resume';
        isPaused = true;
    }
}

function stopInstructions() {
    speechSynthesis.cancel();
    document.getElementById('pause-resume-btn').disabled = true;
    document.getElementById('stop-btn').disabled = true;
    isPaused = false;
}

// ============================================
// TRANSLATION
// ============================================

async function translateInstructions() {
    const instructionsList = document.getElementById('instructions-list');
    const translateBtn = event.target.closest('.translate-btn');
    
    if (currentLanguage === 'english') {
        translateBtn.innerHTML = '<i class="bi bi-arrow-repeat spin"></i> Translating...';
        
        // Get all instruction steps
        const steps = Array.from(instructionsList.querySelectorAll('.instruction-step'));
        
        try {
            // Translate each step
            for (const step of steps) {
                const originalText = step.dataset.original || step.textContent;
                step.dataset.original = originalText;
                
                // Use Google Translate API (free tier)
                const translated = await translateText(originalText, 'ta');
                step.textContent = translated;
            }
            
            currentLanguage = 'tamil';
            translateBtn.innerHTML = '<i class="bi bi-translate"></i> Translate to English';
        } catch (error) {
            console.error('Translation error:', error);
            alert('Translation failed. Please try again.');
            translateBtn.innerHTML = '<i class="bi bi-translate"></i> Translate to Tamil';
        }
    } else {
        // Restore original English text
        const steps = Array.from(instructionsList.querySelectorAll('.instruction-step'));
        steps.forEach(step => {
            if (step.dataset.original) {
                step.textContent = step.dataset.original;
            }
        });
        
        currentLanguage = 'english';
        translateBtn.innerHTML = '<i class="bi bi-translate"></i> Translate to Tamil';
    }
}

async function translateText(text, targetLang) {
    // Check cache first
    const cacheKey = `${text}_${targetLang}`;
    if (translationCache[cacheKey]) {
        return translationCache[cacheKey];
    }
    
    try {
        // Using MyMemory Translation API (free, no key required)
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLang}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.responseData && data.responseData.translatedText) {
            const translated = data.responseData.translatedText;
            translationCache[cacheKey] = translated;
            return translated;
        }
        
        return text; // Return original if translation fails
    } catch (error) {
        console.error('Translation API error:', error);
        return text;
    }
}

// ============================================
// YOUTUBE INTEGRATION
// ============================================

async function loadYouTubeVideos(recipeName) {
    const container = document.getElementById('video-container');
    
    try {
        // Try English videos first
        const englishResponse = await fetch(`/api/youtube/search?recipe=${encodeURIComponent(recipeName)}&language=english`);
        const englishData = await englishResponse.json();
        
        // Try Tamil videos
        const tamilResponse = await fetch(`/api/youtube/search?recipe=${encodeURIComponent(recipeName)}&language=tamil`);
        const tamilData = await tamilResponse.json();
        
        const videos = [...(englishData.videos || []), ...(tamilData.videos || [])];
        
        if (videos.length > 0) {
            container.innerHTML = videos.map(video => `
                <div class="video-item">
                    <iframe 
                        src="https://www.youtube.com/embed/${video.video_id}" 
                        title="${video.title}"
                        allowfullscreen>
                    </iframe>
                    <p class="video-title">${video.title}</p>
                </div>
            `).join('');
        } else {
            // Fallback: YouTube search link
            const searchUrl = englishData.search_url || tamilData.search_url || 
                `https://www.youtube.com/results?search_query=${encodeURIComponent(recipeName + ' recipe')}`;
            container.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-youtube"></i>
                    <h3>Watch on YouTube</h3>
                    <p>Videos for this recipe</p>
                    <a href="${searchUrl}" target="_blank" class="btn-primary" style="margin-top: 1rem; display: inline-flex;">
                        <i class="bi bi-play-circle"></i>
                        Search on YouTube
                    </a>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading videos:', error);
        container.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-exclamation-circle"></i>
                <h3>Unable to load videos</h3>
                <p>Please try again later</p>
            </div>
        `;
    }
}

// ============================================
// SAVED RECIPES
// ============================================

async function loadSavedRecipes() {
    try {
        const response = await fetch('/api/saved-recipes');
        const data = await response.json();
        
        if (data.success && data.recipes) {
            savedRecipes = new Set(data.recipes.map(r => r.recipe_id));
        }
    } catch (error) {
        console.error('Error loading saved recipes:', error);
    }
}

async function loadSavedRecipesDisplay() {
    const grid = document.getElementById('saved-recipe-grid');
    
    showLoading(grid);
    
    try {
        const response = await fetch('/api/saved-recipes');
        const data = await response.json();
        
        if (data.success && data.recipes && data.recipes.length > 0) {
            // Fetch full details for each saved recipe
            const detailedRecipes = await Promise.all(
                data.recipes.map(async (saved) => {
                    const detailResponse = await fetch(`/api/recipes/detail/${saved.recipe_id}`);
                    const detailData = await detailResponse.json();
                    return detailData.recipe;
                })
            );
            displayRecipes(detailedRecipes, grid);
        } else {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-bookmark-heart"></i>
                    <h3>No Saved Recipes Yet</h3>
                    <p>Start exploring and save your favorite recipes</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading saved recipes:', error);
        showError(grid, 'Failed to load saved recipes');
    }
}

async function toggleSaveRecipe(recipeId, recipeName, recipeImage) {
    try {
        if (savedRecipes.has(recipeId)) {
            // Unsave
            const response = await fetch(`/api/saved-recipes?recipe_id=${recipeId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (data.success) {
                savedRecipes.delete(recipeId);
                updateSaveButtons(recipeId, false);
            }
        } else {
            // Save
            const response = await fetch('/api/saved-recipes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    recipe_id: recipeId,
                    recipe_name: recipeName,
                    recipe_image: recipeImage
                })
            });
            const data = await response.json();
            
            if (data.success) {
                savedRecipes.add(recipeId);
                updateSaveButtons(recipeId, true);
            }
        }
    } catch (error) {
        console.error('Error toggling save recipe:', error);
        alert('Failed to save recipe. Please try again.');
    }
}

function updateSaveButtons(recipeId, isSaved) {
    document.querySelectorAll('.btn-save').forEach(btn => {
        const onclick = btn.getAttribute('onclick');
        if (onclick && onclick.includes(recipeId)) {
            if (isSaved) {
                btn.classList.add('saved');
                btn.querySelector('i').className = 'bi bi-bookmark-heart-fill';
            } else {
                btn.classList.remove('saved');
                btn.querySelector('i').className = 'bi bi-bookmark-heart';
            }
        }
    });
}

// ============================================
// VOICE SEARCH
// ============================================

function startVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        alert('Voice search is not supported in your browser');
        return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    
    const voiceBtn = document.getElementById('voice-search-btn');
    voiceBtn.classList.add('listening');
    voiceBtn.querySelector('i').className = 'bi bi-mic-mute-fill';
    
    recognition.onresult = (event) => {
        let transcript = event.results[0][0].transcript;
        transcript = transcript.toLowerCase();
        transcript = transcript.replace(/[.,\/#!$%\^&*;:{}=\-_`~()]/g, '').trim();
        
        transcript = transcript.trim();
        document.getElementById('recipe-search').value = transcript;
        searchRecipes();
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        alert('Voice search failed. Please try again.');
    };
    
    recognition.onend = () => {
        voiceBtn.classList.remove('listening');
        voiceBtn.querySelector('i').className = 'bi bi-mic-fill';
    };
    
    recognition.start();
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showLoading(container) {
    container.innerHTML = `
        <div class="loading-spinner">
            <i class="bi bi-arrow-repeat spin"></i>
            <p>Loading...</p>
        </div>
    `;
}

function showError(container, message) {
    container.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-exclamation-circle"></i>
            <h3>Error</h3>
            <p>${message}</p>
        </div>
    `;
}

function showEmptyState(container, title, message) {
    container.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-search"></i>
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
    `;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// servings adjustment

function adjustServings(recipe, newServings) {
    const ingredientsList = document.querySelectorAll('.ingredient-item');
    const originalServings = recipe.strServings ? parseInt(recipe.strServings) : 1;
    
    ingredientsList.forEach((item, index) => {
        const measureSpan = item.querySelector('.ingredient-measure');
        const originalMeasure = measureSpan.dataset.original || measureSpan.textContent;
        const originalAmount = parseFloat(originalMeasure.split(' ')[0]);
        const newAmount = (originalAmount * newServings) / originalServings;
        measureSpan.textContent = `${newAmount.toFixed(2)} ${originalMeasure.split(' ').slice(1).join(' ')}`;
    });
}




// Make functions globally accessible
window.viewRecipe = viewRecipe;
window.switchTab = switchTab;
window.speakInstructions = speakInstructions;
window.pauseResumeInstructions = pauseResumeInstructions;
window.stopInstructions = stopInstructions;
window.translateInstructions = translateInstructions;
window.toggleSaveRecipe = toggleSaveRecipe;
window.loadYouTubeVideos = loadYouTubeVideos;