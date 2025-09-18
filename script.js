class Game {
    constructor() {
        this.currentRound = 1;
        this.totalRounds = 8;
        this.teams = {
            team1: {
                name: 'Команда 1',
                score: 0
            },
            team2: {
                name: 'Команда 2',
                score: 0
            }
        };
        this.questions = [];
        this.questionsGirls = [];
        this.questionsBoys = [];
        this.rounds = [];
        this.usedQuestions = [];
        this.usedQuestionsGirls = [];
        this.usedQuestionsBoys = [];
        this.currentQuestion = null;
        this.currentRoundData = null;
        this.winningTeam = null;
        this.bonusScore = 1000;
        this.exactBonusScore = 2000;
        try {
            this.audioManager = new AudioManager();
        } catch (error) {
            console.warn('AudioManager не завантажився:', error);
            this.audioManager = {
                playClickSound: () => {},
                playDrumroll: () => null,
                playSuccessSound: () => {}
            };
        }
        this.drumrollSource = null;
        this.timerInterval = null;
        this.timerPaused = false;
        this.timerFinished = false;
        this.originalTimerMinutes = 0;
        this.remainingTime = 0;
        this.team1ButtonLocked = false; // Окремий захист для кнопки команди 1
        this.team2ButtonLocked = false; // Окремий захист для кнопки команди 2
        
        this.initializeGame();
        this.loadData();
    }

    async loadData() {
        await Promise.all([
            this.loadQuestions(),
            this.loadQuestionsGirls(),
            this.loadQuestionsBoys(),
            this.loadRounds()
        ]);
        this.updateRoundInfo();
    }

    async loadQuestions() {
        try {
            const response = await fetch('questions.json');
            this.questions = await response.json();
        } catch (error) {
            console.error('Помилка завантаження питань:', error);
            // Резервні питання на випадок помилки
            this.questions = [
                {
                    "id": 1,
                    "question": "Скільки відсотків людей співають під душем?",
                    "correctAnswer": 74,
                    "margin": 5
                }
            ];
        }
    }

    async loadQuestionsGirls() {
        try {
            const response = await fetch('questions_girls.json');
            this.questionsGirls = await response.json();
        } catch (error) {
            console.error('Помилка завантаження питань для дівчат:', error);
            this.questionsGirls = [];
        }
    }

    async loadQuestionsBoys() {
        try {
            const response = await fetch('questions_boys.json');
            this.questionsBoys = await response.json();
        } catch (error) {
            console.error('Помилка завантаження питань для хлопців:', error);
            this.questionsBoys = [];
        }
    }

    async loadRounds() {
        try {
            const response = await fetch('rounds.json');
            this.rounds = await response.json();
        } catch (error) {
            console.error('Помилка завантаження раундів:', error);
            // Резервні дані для раундів
            this.rounds = [
                { "round": 1, "title": "Перший раунд", "points": 1000, "description": "Початок гри", "timerMinutes": 3 },
                { "round": 2, "title": "Другий раунд", "points": 2000, "description": "Продовжуємо", "timerMinutes": 3 },
                { "round": 3, "title": "Третій раунд", "points": 3000, "description": "Середина гри", "timerMinutes": 3 },
                { "round": 4, "title": "Четвертий раунд", "points": 4000, "description": "Наближаємось до фіналу", "timerMinutes": 3 },
                { "round": 5, "title": "П'ятий раунд", "points": 5000, "description": "Передфінальний", "timerMinutes": 3 },
                { "round": 6, "title": "Шостий раунд", "points": 6000, "description": "Передостанній", "timerMinutes": 3 },
                { "round": 7, "title": "Фінальний раунд", "points": 10000, "description": "Фінал!", "timerMinutes": 3 }
            ];
        }
    }

    initializeGame() {
        this.bindEvents();
        this.updateDisplay();
    }

    bindEvents() {
        // Початок гри
        document.getElementById('start-game-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.startGame();
        });

        // Почати раунд
        document.getElementById('start-round-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.startRound();
        });

        // Пропустити таймер
        document.getElementById('skip-timer-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.skipTimer();
        });

        // Пауза таймера
        document.getElementById('pause-timer-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.pauseTimer();
        });

        // Перезапуск таймера
        document.getElementById('restart-timer-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.restartTimer();
        });

        // Вибір переможця раунду з захистом від подвійного кліку
        document.getElementById('team1-win').addEventListener('click', (e) => {
            console.log('Кнопка team1-win натиснута, заблокована:', this.team1ButtonLocked);
            if (this.team1ButtonLocked) {
                console.log('Кнопка team1-win заблокована - вихід');
                return;
            }
            this.team1ButtonLocked = true;
            console.log('Кнопка team1-win заблокована, викликаємо roundWin');
            this.audioManager.playClickSound();
            this.roundWin('team1');
            setTimeout(() => { 
                this.team1ButtonLocked = false; 
                console.log('Кнопка team1-win розблокована');
            }, 1000);
        });

        document.getElementById('team2-win').addEventListener('click', (e) => {
            console.log('Кнопка team2-win натиснута, заблокована:', this.team2ButtonLocked);
            if (this.team2ButtonLocked) {
                console.log('Кнопка team2-win заблокована - вихід');
                return;
            }
            this.team2ButtonLocked = true;
            console.log('Кнопка team2-win заблокована, викликаємо roundWin');
            this.audioManager.playClickSound();
            this.roundWin('team2');
            setTimeout(() => { 
                this.team2ButtonLocked = false; 
                console.log('Кнопка team2-win розблокована');
            }, 1000);
        });

        // Відповідь на бонусне питання
        document.getElementById('submit-answer').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.submitBonusAnswer();
        });

        // Наступний раунд
        document.getElementById('next-round-btn').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.nextRound();
        });

        // Перезапуск гри
        document.getElementById('restart-game').addEventListener('click', () => {
            this.audioManager.playClickSound();
            this.restartGame();
        });

        // Enter для відповіді
        document.getElementById('team-answer').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.audioManager.playClickSound();
                this.submitBonusAnswer();
            }
        });
    }

    startGame() {
        // Отримуємо назви команд
        const team1Name = document.getElementById('team1-name').value.trim() || 'Команда 1';
        const team2Name = document.getElementById('team2-name').value.trim() || 'Команда 2';
        
        this.teams.team1.name = team1Name;
        this.teams.team2.name = team2Name;
        
        // Розблоковуємо кнопки на початку гри
        this.team1ButtonLocked = false;
        this.team2ButtonLocked = false;
        
        this.updateDisplay();
        this.showScreen('round-start-screen');
    }

    startRound() {
        console.log('startRound викликано');
        this.showScreen('timer-screen');
        this.timerPaused = false;
        this.timerFinished = false;
        
        // Розблоковуємо кнопки команд на початку раунду
        this.team1ButtonLocked = false;
        this.team2ButtonLocked = false;
        console.log('Кнопки команд розблоковано на початку раунду');
        
        this.updateTimerButtons();
        this.startTimer();
    }

    startTimer() {
        // Отримуємо час для поточного раунду з JSON
        const currentRoundData = this.rounds.find(r => r.round === this.currentRound);
        const timerMinutes = currentRoundData ? currentRoundData.timerMinutes : 3;
        
        if (!this.timerPaused) {
            // Новий таймер
            this.originalTimerMinutes = timerMinutes;
            this.remainingTime = timerMinutes * 60; // Конвертуємо в секунди
        }
        // Якщо на паузі, використовуємо remainingTime
        
        this.timerPaused = false;
        this.timerFinished = false;
        this.updateTimerButtons();
        
        const timerDisplay = document.getElementById('timer-display');
        timerDisplay.classList.remove('warning');
        
        // Встановлюємо початковий час на дисплеї
        this.updateTimerDisplay();
        
        this.timerInterval = setInterval(() => {
            this.remainingTime--;
            this.updateTimerDisplay();
            
            // Додаємо стиль попередження, коли залишається менше 30 секунд
            if (this.remainingTime <= 30) {
                timerDisplay.classList.add('warning');
            }
            
            if (this.remainingTime < 0) {
                clearInterval(this.timerInterval);
                this.timerInterval = null;
                this.timerFinished = true;
                this.updateTimerButtons();
                this.updateTimerDisplay();
                
                // НЕ переходимо автоматично - чекаємо натискання кнопки "Далі"
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const timerDisplay = document.getElementById('timer-display');
        const timerText = document.querySelector('.timer-text');
        
        if (this.remainingTime < 0) {
            timerDisplay.textContent = "Час вийшов!";
            timerDisplay.classList.add('warning');
            timerText.textContent = "Усі учасники завершили виконання завдання";
            timerText.style.color = '#ff4444';
        } else {
            const minutes = Math.floor(this.remainingTime / 60);
            const seconds = this.remainingTime % 60;
            timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            timerText.textContent = "Час на виконання завдання";
            timerText.style.color = '#ffd700';
        }
    }

    pauseTimer() {
        // Якщо таймер закінчився, не дозволяємо паузу
        if (this.timerFinished) {
            return;
        }
        
        if (this.timerInterval && !this.timerPaused) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
            this.timerPaused = true;
            this.updateTimerButtons();
        } else if (this.timerPaused) {
            // Якщо на паузі, продовжити
            this.startTimer();
        }
    }

    restartTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.timerPaused = false;
        this.timerFinished = false;
        this.startTimer();
    }

    updateTimerButtons() {
        const pauseBtn = document.getElementById('pause-timer-btn');
        const restartBtn = document.getElementById('restart-timer-btn');
        const skipBtn = document.getElementById('skip-timer-btn');
        
        if (this.timerFinished) {
            // Коли таймер закінчився - показуємо всі кнопки для максимального контролю
            pauseBtn.textContent = 'Пауза';
            pauseBtn.style.display = 'inline-block';
            pauseBtn.disabled = true; // Деактивуємо паузу, але залишаємо видимою
            restartBtn.style.display = 'inline-block';
            skipBtn.textContent = 'Вибрати переможця →';
            skipBtn.style.fontSize = '1.2em';
            skipBtn.style.fontWeight = 'bold';
        } else if (this.timerPaused) {
            // Коли на паузі
            pauseBtn.textContent = 'Продовжити';
            pauseBtn.style.display = 'inline-block';
            pauseBtn.disabled = false;
            restartBtn.style.display = 'inline-block';
            skipBtn.textContent = 'Пропустити час';
            skipBtn.style.fontSize = '';
            skipBtn.style.fontWeight = '';
        } else {
            // Коли таймер активно працює
            pauseBtn.textContent = 'Пауза';
            pauseBtn.style.display = 'inline-block';
            pauseBtn.disabled = false;
            restartBtn.style.display = 'none';
            skipBtn.textContent = 'Пропустити час';
            skipBtn.style.fontSize = '';
            skipBtn.style.fontWeight = '';
        }
    }

    skipTimer() {
        if (this.timerFinished) {
            // Якщо таймер закінчився, переходимо до вибору переможця
            this.showRoundWinner();
        } else {
            // Якщо таймер активний, зупиняємо його але НЕ переходимо до вибору переможця
            if (this.timerInterval) {
                clearInterval(this.timerInterval);
                this.timerInterval = null;
            }
            
            // Встановлюємо час як закінчений
            this.remainingTime = -1;
            this.timerFinished = true;
            
            // Оновлюємо відображення та кнопки
            this.updateTimerDisplay();
            this.updateTimerButtons();
        }
    }

    showRoundWinner() {
        console.log('showRoundWinner викликано');
        console.log('Стан кнопок до розблокування: team1ButtonLocked =', this.team1ButtonLocked, ', team2ButtonLocked =', this.team2ButtonLocked);
        
        // Очищуємо стиль попередження з таймера
        const timerDisplay = document.getElementById('timer-display');
        timerDisplay.classList.remove('warning');
        
        // Розблоковуємо кнопки для нового раунду
        this.team1ButtonLocked = false;
        this.team2ButtonLocked = false;
        
        console.log('Стан кнопок після розблокування: team1ButtonLocked =', this.team1ButtonLocked, ', team2ButtonLocked =', this.team2ButtonLocked);
        
        // Показуємо екран вибору переможця після закінчення таймера
        this.showScreen('round-screen');
        console.log('Перейшли до екрану round-screen');
    }

    roundWin(teamKey) {
        console.log('roundWin викликано для команди:', teamKey);
        console.log(`Команда ${this.teams[teamKey].name} перемогла в раунді ${this.currentRound}`);
        this.winningTeam = teamKey;
        this.currentRoundData = this.rounds.find(r => r.round === this.currentRound) || { points: 5000 };
        this.teams[teamKey].score += this.currentRoundData.points;
        
        // Блокуємо обидві кнопки після вибору переможця
        this.team1ButtonLocked = true;
        this.team2ButtonLocked = true;
        
        console.log('Оновлюємо дисплей та переходимо до бонусного питання');
        this.updateDisplay();
        this.showBonusQuestion();
    }

    showBonusQuestion() {
        console.log('showBonusQuestion викликано');
        // Визначаємо яке питання показати на основі назви команди-переможця
        let questionPool, usedPool;
        const winningTeamName = this.teams[this.winningTeam].name.toLowerCase();
        console.log('Переможна команда:', winningTeamName);
        
        if (winningTeamName.includes('дівчат') || winningTeamName.includes('жінк') || winningTeamName.includes('дівча')) {
            questionPool = this.questionsGirls;
            usedPool = this.usedQuestionsGirls;
            console.log('Використовуємо питання для дівчат, кількість:', questionPool.length);
        } else if (winningTeamName.includes('хлопц') || winningTeamName.includes('чолов') || winningTeamName.includes('хлоп')) {
            questionPool = this.questionsBoys;
            usedPool = this.usedQuestionsBoys;
            console.log('Використовуємо питання для хлопців, кількість:', questionPool.length);
        } else {
            // Якщо не можемо визначити, використовуємо загальні питання
            questionPool = this.questions;
            usedPool = this.usedQuestions;
            console.log('Використовуємо загальні питання, кількість:', questionPool.length);
        }
        
        // Вибираємо випадкове питання, яке ще не використовувалось
        const availableQuestions = questionPool.filter(q => 
            !usedPool.includes(q.id)
        );
        
        if (availableQuestions.length === 0) {
            // Якщо всі питання використані, скидаємо список
            if (questionPool === this.questionsGirls) {
                this.usedQuestionsGirls = [];
            } else if (questionPool === this.questionsBoys) {
                this.usedQuestionsBoys = [];
            } else {
                this.usedQuestions = [];
            }
        }
        
        const finalQuestions = availableQuestions.length > 0 ? availableQuestions : questionPool;
        
        // Якщо немає питань взагалі, використовуємо запасне питання
        if (finalQuestions.length === 0) {
            console.log('Немає доступних питань, використовуємо запасне');
            this.currentQuestion = {
                "id": 999,
                "question": "Скільки відсотків людей люблять грати в ігри?",
                "correctAnswer": 75,
                "margin": 5
            };
        } else {
            const randomIndex = Math.floor(Math.random() * finalQuestions.length);
            this.currentQuestion = finalQuestions[randomIndex];
            
            // Додаємо в використані
            if (questionPool === this.questionsGirls) {
                this.usedQuestionsGirls.push(this.currentQuestion.id);
            } else if (questionPool === this.questionsBoys) {
                this.usedQuestionsBoys.push(this.currentQuestion.id);
            } else {
                this.usedQuestions.push(this.currentQuestion.id);
            }
        }
        
        document.getElementById('question-text').textContent = this.currentQuestion.question;
        document.getElementById('team-answer').value = '';
        document.getElementById('team-answer').focus();
        
        console.log('Переходимо до екрану бонусного питання');
        this.showScreen('bonus-screen');
    }

    submitBonusAnswer() {
        const answerInput = document.getElementById('team-answer');
        const userAnswer = parseInt(answerInput.value);
        
        if (isNaN(userAnswer) || userAnswer < 1 || userAnswer > 100) {
            alert('Будь ласка, введіть число від 1 до 100');
            return;
        }
        
        this.showAnimationResult(userAnswer);
    }

    showAnimationResult(userAnswer) {
        const correctAnswer = this.currentQuestion.correctAnswer;
        const margin = this.currentQuestion.margin;
        const minRange = Math.max(1, correctAnswer - margin);
        const maxRange = Math.min(100, correctAnswer + margin);
        
        // Показуємо екран анімації
        this.showScreen('animation-screen');
        
        // Запускаємо барабанну дріб
        this.drumrollSource = this.audioManager.playDrumroll();
        
        // Налаштовуємо позиції на шкалі
        const correctRange = document.getElementById('correct-range');
        const userAnswerElement = document.getElementById('user-answer');
        const rangeLabel = document.getElementById('range-label');
        const answerLabel = document.getElementById('answer-label');
        
        // Розраховуємо позиції (в відсотках від ширини шкали)
        const rangeStart = (minRange - 1) / 99 * 100;
        const rangeWidth = (maxRange - minRange) / 99 * 100;
        const answerPosition = (userAnswer - 1) / 99 * 100;
        
        // Встановлюємо позиції
        correctRange.style.left = `${rangeStart}%`;
        correctRange.style.width = `${rangeWidth}%`;
        userAnswerElement.style.left = `${answerPosition}%`;
        
        // Встановлюємо текст
        rangeLabel.textContent = `${minRange}% - ${maxRange}%`;
        answerLabel.textContent = `${userAnswer}%`;
        
        // Перевіряємо, чи влучив користувач
        const resultText = document.getElementById('result-text');
        
        setTimeout(() => {
            // Зупиняємо барабанну дріб
            if (this.drumrollSource) {
                try {
                    this.drumrollSource.stop();
                } catch (e) {
                    // Ігноруємо помилку, якщо звук вже зупинився
                }
            }
            
            // Перевіряємо точне попадання
            const isExact = userAnswer === correctAnswer;
            const isInRange = userAnswer >= minRange && userAnswer <= maxRange;
            
            if (isExact) {
                this.teams[this.winningTeam].score += this.exactBonusScore;
                resultText.textContent = `Неймовірно! Точне попадання! Ви отримали ${this.exactBonusScore} очок!`;
                resultText.className = 'result-text success';
                this.audioManager.playSuccessSound();
            } else if (isInRange) {
                this.teams[this.winningTeam].score += this.bonusScore;
                resultText.textContent = `Відмінно! Ви влучили в проміжок і отримали ${this.bonusScore} очок!`;
                resultText.className = 'result-text success';
                this.audioManager.playSuccessSound();
            } else {
                resultText.textContent = `На жаль, ви не влучили в проміжок. Правильна відповідь: ${correctAnswer}%`;
                resultText.className = 'result-text failure';
            }
            this.updateDisplay();
        }, 3000);
    }

    nextRound() {
        console.log('nextRound викликано, поточний раунд:', this.currentRound);
        console.log(`Закінчуємо раунд ${this.currentRound}`);
        this.currentRound++;
        console.log('Переходимо до раунду:', this.currentRound);
        
        if (this.currentRound > this.totalRounds) {
            console.log('Гра закінчена, показуємо фінальні результати');
            console.log('Гра закінчена!');
            this.showFinalResults();
        } else {
            console.log('Продовжуємо гру, показуємо екран початку раунду');
            console.log(`Переходимо до раунду ${this.currentRound}`);
            this.updateDisplay();
            this.showScreen('round-start-screen');
        }
    }

    showFinalResults() {
        document.getElementById('final-team1-name').textContent = this.teams.team1.name;
        document.getElementById('final-team2-name').textContent = this.teams.team2.name;
        document.getElementById('final-team1-score').textContent = this.teams.team1.score.toLocaleString();
        document.getElementById('final-team2-score').textContent = this.teams.team2.score.toLocaleString();
        
        const winnerAnnouncement = document.getElementById('winner-announcement');
        if (this.teams.team1.score > this.teams.team2.score) {
            winnerAnnouncement.textContent = `🎉 Переможець: ${this.teams.team1.name}! 🎉`;
        } else if (this.teams.team2.score > this.teams.team1.score) {
            winnerAnnouncement.textContent = `🎉 Переможець: ${this.teams.team2.name}! 🎉`;
        } else {
            winnerAnnouncement.textContent = '🤝 Нічия! Обидві команди зіграли чудово! 🤝';
        }
        
        this.showScreen('final-screen');
    }

    restartGame() {
        this.currentRound = 1;
        this.teams.team1.score = 0;
        this.teams.team2.score = 0;
        this.usedQuestions = [];
        this.usedQuestionsGirls = [];
        this.usedQuestionsBoys = [];
        this.currentQuestion = null;
        this.currentRoundData = null;
        this.winningTeam = null;
        this.team1ButtonLocked = false;
        this.team2ButtonLocked = false;
        
        // Очищуємо таймер якщо він працює
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        // Очищуємо стиль попередження з таймера
        const timerDisplay = document.getElementById('timer-display');
        timerDisplay.classList.remove('warning');
        
        if (this.drumrollSource) {
            try {
                this.drumrollSource.stop();
            } catch (e) {
                // Ігноруємо помилку
            }
            this.drumrollSource = null;
        }
        
        this.updateDisplay();
        this.updateRoundInfo();
        this.showScreen('start-screen');
    }

    updateRoundInfo() {
        const roundData = this.rounds.find(r => r.round === this.currentRound) || {
            title: `Раунд ${this.currentRound}`,
            description: 'Опис раунду',
            points: 5000,
            timerMinutes: 3
        };
        
        // Оновлюємо інформацію для екрану початку раунду
        document.getElementById('round-start-subtitle').textContent = roundData.title;
        document.getElementById('round-start-description').textContent = roundData.description + ` (${roundData.timerMinutes} хв)`;
        document.getElementById('round-start-points').textContent = roundData.points.toLocaleString();
        
        // Оновлюємо інформацію для екрану вибору переможця
        document.getElementById('round-subtitle').textContent = roundData.title;
        document.getElementById('round-description').textContent = roundData.description;
        document.getElementById('round-points').textContent = roundData.points.toLocaleString();
    }

    updateDisplay() {
        // Оновлюємо інформацію про раунд
        document.getElementById('current-round').textContent = `Раунд ${this.currentRound} з ${this.totalRounds}`;
        document.getElementById('round-title').textContent = `Раунд ${this.currentRound}`;
        document.getElementById('round-start-title').textContent = `Раунд ${this.currentRound}`;
        document.getElementById('timer-round-title').textContent = `Раунд ${this.currentRound}`;
        
        // Оновлюємо інформацію про поточний раунд
        this.updateRoundInfo();
        
        // Оновлюємо назви команд на кнопках
        document.getElementById('team1-win').textContent = this.teams.team1.name;
        document.getElementById('team2-win').textContent = this.teams.team2.name;
        
        // Оновлюємо табло
        document.getElementById('team1-name-display').textContent = this.teams.team1.name;
        document.getElementById('team2-name-display').textContent = this.teams.team2.name;
        document.getElementById('team1-score').textContent = this.teams.team1.score.toLocaleString();
        document.getElementById('team2-score').textContent = this.teams.team2.score.toLocaleString();
    }

    showScreen(screenId) {
        // Сховуємо всі екрани
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        
        // Показуємо потрібний екран
        document.getElementById(screenId).classList.add('active');
    }
}

// Ініціалізуємо гру після завантаження сторінки
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
