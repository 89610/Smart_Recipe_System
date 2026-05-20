// ============================================
// AUTHENTICATION SCRIPT
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const authForm = document.getElementById('auth-form');
    const formTitle = document.getElementById('form-title');
    const formSubtitle = document.getElementById('form-subtitle');
    const submitBtn = document.getElementById('submit-btn');
    const toggleBtn = document.getElementById('toggle-btn');
    const toggleText = document.getElementById('toggle-text');
    const alertMessage = document.getElementById('alert-message');
    
    let isLoginMode = true;
    
    // Image Slideshow
    let currentSlide = 0;
    const slides = document.querySelectorAll('.slide');
    
    function showNextSlide() {
        slides[currentSlide].classList.remove('active');
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add('active');
    }
    
    // Change slide every 5 seconds
    setInterval(showNextSlide, 5000);
    
    // Toggle between Login and Register
    toggleBtn.addEventListener('click', () => {
        isLoginMode = !isLoginMode;
        
        if (isLoginMode) {
            formTitle.textContent = 'Welcome Back';
            formSubtitle.textContent = 'Sign in to access your personalized recipes';
            submitBtn.querySelector('span').textContent = 'Log In';
            toggleText.textContent = "Don't have an account?";
            toggleBtn.textContent = 'Create Account';
        } else {
            formTitle.textContent = 'Create Account';
            formSubtitle.textContent = 'Join us to explore amazing recipes';
            submitBtn.querySelector('span').textContent = 'Sign Up';
            toggleText.textContent = 'Already have an account?';
            toggleBtn.textContent = 'Log In';
        }
        
        // Clear form and alerts
        authForm.reset();
        hideAlert();
    });
    
    // Form submission
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        // Validation
        if (username.length < 3) {
            showAlert('Username must be at least 3 characters', 'error');
            return;
        }
        
        if (password.length < 6) {
            showAlert('Password must be at least 6 characters', 'error');
            return;
        }
        
        // Disable button
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="bi bi-arrow-repeat spin"></i> Processing...';
        
        try {
            const endpoint = isLoginMode ? '/login' : '/register';
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showAlert(data.message, 'success');
                
                if (isLoginMode) {
                    // Redirect to home after successful login
                    setTimeout(() => {
                        window.location.href = '/home';
                    }, 1000);
                } else {
                    // Switch to login mode after successful registration
                    setTimeout(() => {
                        toggleBtn.click();
                        showAlert('Account created! Please sign in.', 'success');
                    }, 1500);
                }
            } else {
                showAlert(data.message, 'error');
            }
        } catch (error) {
            showAlert('An error occurred. Please try again.', 'error');
            console.error('Auth error:', error);
        } finally {
            // Re-enable button
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>${isLoginMode ? 'Log In' : 'Sign Up'}</span><i class="bi bi-arrow-right"></i>`;
        }
    });
    
    // Alert functions
    function showAlert(message, type) {
        alertMessage.textContent = message;
        alertMessage.className = `alert-message ${type}`;
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (type === 'error') {
                hideAlert();
            }
        }, 5000);
    }
    
    function hideAlert() {
        alertMessage.className = 'alert-message';
    }
    
    // Input animations
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            if (!this.value) {
                this.parentElement.classList.remove('focused');
            }
        });
    });
});