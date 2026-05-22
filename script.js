class MobileSnakeGamePWA {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game dimensions
        this.width = 20;
        this.height = 20;
        this.gridSize = this.canvas.width / this.width;
        
        // Game state variables
        this.gameOver = false;
        this.x = Math.floor(this.width / 2);
        this.y = Math.floor(this.height / 2);
        this.fruitX = 0;
        this.fruitY = 0;
        this.score = 0;
        this.level = 1;
        this.nTail = 0;
        this.tailX = [];
        this.tailY = [];
        
        // Direction constants
        this.STOP = 0;
        this.LEFT = 1;
        this.RIGHT = 2;
        this.UP = 3;
        this.DOWN = 4;
        this.dir = this.STOP;
        
        // Game state
        this.gameRunning = false;
        this.gamePaused = false;
        
        // Difficulty settings
        this.difficulties = {
            easy: { 
                baseSpeed: 400, 
                speedDecrease: 15, 
                levelThreshold: 50,
                minSpeed: 150 
            },
            medium: { 
                baseSpeed: 300, 
                speedDecrease: 20, 
                levelThreshold: 40,
                minSpeed: 100 
            },
            hard: { 
                baseSpeed: 200, 
                speedDecrease: 25, 
                levelThreshold: 30,
                minSpeed: 80 
            }
        };
        
        this.currentDifficulty = 'easy';
        this.gameSpeed = this.difficulties[this.currentDifficulty].baseSpeed;
        
        // High score and stats
        this.highScore = localStorage.getItem('snakeGameHighScore') || 0;
        this.gamesPlayed = localStorage.getItem('snakeGamesPlayed') || 0;
        this.totalScore = localStorage.getItem('snakeTotalScore') || 0;
        
        // Touch controls
        this.touchStartX = 0;
        this.touchStartY = 0;
        
        // PWA features
        this.deferredPrompt = null;
        this.isInstalled = false;
        
        this.initializeApp();
    }
    
    async initializeApp() {
        // Show loading screen
        this.showLoadingScreen();
        
        // Initialize elements and setup
        await this.delay(1000); // Simulate loading
        this.initializeElements();
        this.setupEventListeners();
        this.setupPWAFeatures();
        this.setup();
        this.updateDisplay();
        
        // Hide loading screen
        this.hideLoadingScreen();
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    showLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.display = 'flex';
    }
    
    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 500);
    }
    
    setupPWAFeatures() {
        // Register service worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then((registration) => {
                    console.log('SW registered: ', registration);
                })
                .catch((registrationError) => {
                    console.log('SW registration failed: ', registrationError);
                });
        }
        
        // Handle install prompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallPrompt();
        });
        
        // Check if already installed
        window.addEventListener('appinstalled', () => {
            this.isInstalled = true;
            this.hideInstallPrompt();
        });
        
        // Handle install button
        const installBtn = document.getElementById('installBtn');
        const dismissBtn = document.getElementById('dismissBtn');
        
        if (installBtn) {
            installBtn.addEventListener('click', () => {
                this.installApp();
            });
        }
        
        if (dismissBtn) {
            dismissBtn.addEventListener('click', () => {
                this.hideInstallPrompt();
            });
        }
    }
    
    showInstallPrompt() {
        const installPrompt = document.getElementById('installPrompt');
        if (installPrompt && !this.isInstalled) {
            installPrompt.style.display = 'block';
        }
    }
    
    hideInstallPrompt() {
        const installPrompt = document.getElementById('installPrompt');
        if (installPrompt) {
            installPrompt.style.display = 'none';
        }
    }
    
    async installApp() {
        if (this.deferredPrompt) {
            this.deferredPrompt.prompt();
            const { outcome } = await this.deferredPrompt.userChoice;
            
            if (outcome === 'accepted') {
                this.isInstalled = true;
            }
            
            this.deferredPrompt = null;
            this.hideInstallPrompt();
        }
    }
    
    initializeElements() {
        // Game elements
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        this.levelElement = document.getElementById('level');
        this.speedElement = document.getElementById('speed');
        this.gameStatusText = document.getElementById('gameStatusText');
        
        // Control buttons
        this.startBtn = document.getElementById('startBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        
        // Modal elements
        this.gameOverModal = document.getElementById('gameOverModal');
        this.finalScoreElement = document.getElementById('finalScore');
        this.finalLevelElement = document.getElementById('finalLevel');
        this.finalDifficultyElement = document.getElementById('finalDifficulty');
        this.newHighScoreElement = document.getElementById('newHighScore');
        this.playAgainBtn = document.getElementById('playAgainBtn');
        this.shareScoreBtn = document.getElementById('shareScoreBtn');
        
        // Mobile controls
        this.upBtn = document.getElementById('upBtn');
        this.downBtn = document.getElementById('downBtn');
        this.leftBtn = document.getElementById('leftBtn');
        this.rightBtn = document.getElementById('rightBtn');
        
        // Difficulty buttons
        this.difficultyBtns = document.querySelectorAll('.diff-btn');
    }
    
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Mobile button controls
        this.setupMobileControls();
        
        // Game control buttons
        this.startBtn.addEventListener('click', () => this.startGame());
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.playAgainBtn.addEventListener('click', () => this.playAgain());
        this.shareScoreBtn.addEventListener('click', () => this.shareScore());
        
        // Difficulty selection
        this.difficultyBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.changeDifficulty(e.target.dataset.difficulty));
        });
        
        // Touch swipe controls
        this.setupTouchControls();
        
        // Prevent context menu and zoom
        this.preventDefaultBehaviors();
    }
    
    setupMobileControls() {
        // Touch events for better mobile experience
        const controls = [
            { btn: this.upBtn, dir: this.UP },
            { btn: this.downBtn, dir: this.DOWN },
            { btn: this.leftBtn, dir: this.LEFT },
            { btn: this.rightBtn, dir: this.RIGHT }
        ];
        
        controls.forEach(({ btn, dir }) => {
            // Touch events
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.changeDirection(dir);
                btn.style.transform = 'scale(0.95)';
            });
            
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                btn.style.transform = 'scale(1)';
            });
            
            // Click events for non-touch devices
            btn.addEventListener('click', () => this.changeDirection(dir));
        });
        
        // Pause button
        this.pauseBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.togglePause();
        });
        this.pauseBtn.addEventListener('click', () => this.togglePause());
    }
    
    setupTouchControls() {
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
    }
    
    preventDefaultBehaviors() {
        // Prevent zoom and scroll
        document.addEventListener('touchmove', (e) => {
            if (e.target.closest('.game-container')) {
                e.preventDefault();
            }
        }, { passive: false });
        
        // Prevent context menu
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        
        // Prevent double-tap zoom
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = (new Date()).getTime();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
    }
    
    // Game logic methods (enhanced from original C++ code)
    setup() {
        this.gameOver = false;
        this.dir = this.STOP;
        this.x = Math.floor(this.width / 2);
        this.y = Math.floor(this.height / 2);
        this.score = 0;
        this.level = 1;
        this.nTail = 0;
        this.tailX = [];
        this.tailY = [];
        this.gameSpeed = this.difficulties[this.currentDifficulty].baseSpeed;
        
        this.generateFruit();
        this.updateGameStatus('Press Start to Begin!');
        this.draw();
    }
    
    generateFruit() {
        do {
            this.fruitX = Math.floor(Math.random() * this.width);
            this.fruitY = Math.floor(Math.random() * this.height);
        } while (this.isFruitOnSnake());
    }
    
    isFruitOnSnake() {
        if (this.fruitX === this.x && this.fruitY === this.y) return true;
        
        for (let i = 0; i < this.nTail; i++) {
            if (this.tailX[i] === this.fruitX && this.tailY[i] === this.fruitY) {
                return true;
            }
        }
        return false;
    }
    
    handleKeyPress(e) {
        if (!this.gameRunning || this.gamePaused) return;
        
        const key = e.key.toLowerCase();
        
        switch(key) {
            case 'a':
            case 'arrowleft':
                this.changeDirection(this.LEFT);
                break;
            case 'd':
            case 'arrowright':
                this.changeDirection(this.RIGHT);
                break;
            case 'w':
            case 'arrowup':
                this.changeDirection(this.UP);
                break;
            case 's':
            case 'arrowdown':
                this.changeDirection(this.DOWN);
                break;
            case ' ':
                e.preventDefault();
                this.togglePause();
                break;
            case 'escape':
                this.endGame();
                break;
        }
    }
    
    changeDirection(newDir) {
        if (!this.gameRunning || this.gamePaused) return;
        
        // Prevent reverse direction
        const opposites = {
            [this.LEFT]: this.RIGHT,
            [this.RIGHT]: this.LEFT,
            [this.UP]: this.DOWN,
            [this.DOWN]: this.UP
        };
        
        if (this.dir !== opposites[newDir]) {
            this.dir = newDir;
        }
    }
    
    handleTouchStart(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        this.touchStartX = touch.clientX - rect.left;
        this.touchStartY = touch.clientY - rect.top;
    }
    
    handleTouchEnd(e) {
        e.preventDefault();
        if (!this.gameRunning || this.gamePaused) return;
        
        const touch = e.changedTouches[0];
        const rect = this.canvas.getBoundingClientRect();
        const touchEndX = touch.clientX - rect.left;
        const touchEndY = touch.clientY - rect.top;
        
        const deltaX = touchEndX - this.touchStartX;
        const deltaY = touchEndY - this.touchStartY;
        const minSwipeDistance = 30;
        
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            if (Math.abs(deltaX) > minSwipeDistance) {
                this.changeDirection(deltaX > 0 ? this.RIGHT : this.LEFT);
            }
        } else {
            if (Math.abs(deltaY) > minSwipeDistance) {
                this.changeDirection(deltaY > 0 ? this.DOWN : this.UP);
            }
        }
    }
    
    logic() {
        // Move tail
        if (this.nTail > 0) {
            // Store previous positions
            const prevPositions = [];
            for (let i = 0; i < this.nTail; i++) {
                prevPositions[i] = { x: this.tailX[i], y: this.tailY[i] };
            }
            
            // Move tail segments
            this.tailX[0] = this.x;
            this.tailY[0] = this.y;
            
            for (let i = 1; i < this.nTail; i++) {
                this.tailX[i] = prevPositions[i - 1].x;
                this.tailY[i] = prevPositions[i - 1].y;
            }
        }
        
        // Move head
        switch (this.dir) {
            case this.LEFT: this.x--; break;
            case this.RIGHT: this.x++; break;
            case this.UP: this.y--; break;
            case this.DOWN: this.y++; break;
        }
        
        // Wall collision with wrapping
        if (this.x >= this.width) this.x = 0;
        else if (this.x < 0) this.x = this.width - 1;
        
        if (this.y >= this.height) this.y = 0;
        else if (this.y < 0) this.y = this.height - 1;
        
        // Self collision
        for (let i = 0; i < this.nTail; i++) {
            if (this.tailX[i] === this.x && this.tailY[i] === this.y) {
                this.gameOver = true;
                return;
            }
        }
        
        // Fruit collision
        if (this.x === this.fruitX && this.y === this.fruitY) {
            this.score += 10;
            this.nTail++;
            this.generateFruit();
            this.checkLevelUp();
            this.updateDisplay();
            this.updateGameStatus(`Score: ${this.score} - Level: ${this.level}`);
            
            // Haptic feedback on mobile
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
        }
    }
    
    checkLevelUp() {
        const difficulty = this.difficulties[this.currentDifficulty];
        const newLevel = Math.floor(this.score / difficulty.levelThreshold) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            this.gameSpeed = Math.max(
                difficulty.minSpeed,
                difficulty.baseSpeed - (this.level - 1) * difficulty.speedDecrease
            );
            
            // Level up feedback
            if (navigator.vibrate) {
                navigator.vibrate([100, 50, 100]);
            }
        }
    }
    
    draw() {
        // Clear canvas with gradient
        const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= this.width; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
        }
        for (let i = 0; i <= this.height; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
        
        // Draw snake head with glow effect
        this.ctx.shadowColor = '#4ecdc4';
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = '#4ecdc4';
        this.ctx.fillRect(
            this.x * this.gridSize + 2,
            this.y * this.gridSize + 2,
            this.gridSize - 4,
            this.gridSize - 4
        );
        
        // Draw snake tail
        this.ctx.shadowBlur = 5;
        this.ctx.fillStyle = '#45b7aa';
        for (let i = 0; i < this.nTail; i++) {
            const alpha = 1 - (i * 0.1);
            this.ctx.fillStyle = `rgba(69, 183, 170, ${Math.max(alpha, 0.3)})`;
            this.ctx.fillRect(
                this.tailX[i] * this.gridSize + 2,
                this.tailY[i] * this.gridSize + 2,
                this.gridSize - 4,
                this.gridSize - 4
            );
        }
        
        // Draw fruit with pulsing effect
        this.ctx.shadowColor = '#ff6b6b';
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = '#ff6b6b';
        
        const pulseSize = 2 + Math.sin(Date.now() * 0.01) * 2;
        this.ctx.beginPath();
        this.ctx.arc(
            this.fruitX * this.gridSize + this.gridSize / 2,
            this.fruitY * this.gridSize + this.gridSize / 2,
            this.gridSize / 2 - pulseSize,
            0,
            2 * Math.PI
        );
        this.ctx.fill();
        
        // Reset shadow
        this.ctx.shadowBlur = 0;
    }
    
    startGame() {
        if (this.gameRunning) return;
        
        this.gameRunning = true;
        this.gamePaused = false;
        this.startBtn.disabled = true;
        this.startBtn.textContent = '🎮 Playing...';
        
        // Start moving right
        this.dir = this.RIGHT;
        this.updateGameStatus('Game Started! Good Luck!');
        
        // Update stats
        this.gamesPlayed++;
        localStorage.setItem('snakeGamesPlayed', this.gamesPlayed);
        
        this.gameLoop();
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        this.pauseBtn.textContent = this.gamePaused ? '▶' : '⏸';
        
        if (this.gamePaused) {
            this.updateGameStatus('Game Paused - Tap to Resume');
        } else {
            this.updateGameStatus(`Playing - Level ${this.level}`);
            this.gameLoop();
        }
    }
    
    resetGame() {
        this.gameRunning = false;
        this.gamePaused = false;
        this.startBtn.disabled = false;
        this.startBtn.textContent = '🚀 Start Game';
        this.pauseBtn.textContent = '⏸';
        this.setup();
        this.updateDisplay();
    }
    
    playAgain() {
        this.gameOverModal.style.display = 'none';
        this.resetGame();
    }
    
    changeDifficulty(difficulty) {
        this.currentDifficulty = difficulty;
        
        this.difficultyBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.difficulty === difficulty) {
                btn.classList.add('active');
            }
        });
        
        this.resetGame();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        setTimeout(() => {
            this.logic();
            this.draw();
            
            if (this.gameOver) {
                this.endGame();
            } else {
                this.gameLoop();
            }
        }, this.gameSpeed);
    }
    
    endGame() {
        this.gameRunning = false;
        
        // Update statistics
        this.totalScore += this.score;
        localStorage.setItem('snakeTotalScore', this.totalScore);
        
        const isNewHighScore = this.score > this.highScore;
        if (isNewHighScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeGameHighScore', this.highScore);
        }
        
        // Show game over modal
        this.finalScoreElement.textContent = this.score;
        this.finalLevelElement.textContent = this.level;
        this.finalDifficultyElement.textContent = 
            this.currentDifficulty.charAt(0).toUpperCase() + this.currentDifficulty.slice(1);
        
        if (isNewHighScore) {
            this.newHighScoreElement.style.display = 'block';
            // Celebration vibration
            if (navigator.vibrate) {
                navigator.vibrate([200, 100, 200, 100, 200]);
            }
        } else {
            this.newHighScoreElement.style.display = 'none';
        }
        
        this.gameOverModal.style.display = 'block';
        
        // Reset button states
        this.startBtn.disabled = false;
        this.startBtn.textContent = '🚀 Start Game';
        this.pauseBtn.textContent = '⏸';
        
        this.updateDisplay();
        this.updateGameStatus('Game Over - Try Again!');
    }
    
    shareScore() {
        const shareData = {
            title: 'Snake Game Pro',
            text: `I just scored ${this.score} points and reached level ${this.level} in Snake Game Pro! Can you beat my score?`,
            url: window.location.href
        };
        
        if (navigator.share) {
            navigator.share(shareData);
        } else {
            // Fallback for browsers without Web Share API
            const text = `I just scored ${this.score} points and reached level ${this.level} in Snake Game Pro! Can you beat my score? ${window.location.href}`;
            
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(() => {
                    alert('Score copied to clipboard!');
                });
            } else {
                // Final fallback
                const textArea = document.createElement('textarea');
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                alert('Score copied to clipboard!');
            }
        }
    }
    
    updateDisplay() {
        this.scoreElement.textContent = this.score;
        this.highScoreElement.textContent = this.highScore;
        this.levelElement.textContent = this.level;
        
        const difficulty = this.difficulties[this.currentDifficulty];
        const speedLevel = Math.round((difficulty.baseSpeed - this.gameSpeed) / difficulty.speedDecrease) + 1;
        this.speedElement.textContent = Math.max(1, speedLevel);
    }
    
    updateGameStatus(message) {
        if (this.gameStatusText) {
            this.gameStatusText.textContent = message;
        }
    }
}

// Initialize the game when page loads
window.addEventListener('load', () => {
    new MobileSnakeGamePWA();
});

// Handle app lifecycle
document.addEventListener('visibilitychange', () => {
    if (document.hidden && window.game && window.game.gameRunning && !window.game.gamePaused) {
        window.game.togglePause();
    }
});
