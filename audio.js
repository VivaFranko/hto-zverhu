class AudioManager {
    constructor() {
        this.audioContext = null;
        this.drumrollBuffer = null;
        this.initAudio();
    }

    async initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            await this.createDrumrollSound();
        } catch (error) {
            console.log('Audio не підтримується в цьому браузері');
        }
    }

    async createDrumrollSound() {
        // Створюємо звук барабанної дробі програмно
        const sampleRate = this.audioContext.sampleRate;
        const duration = 3; // 3 секунди
        const buffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);

        // Генеруємо звук барабанної дробі
        for (let i = 0; i < buffer.length; i++) {
            const t = i / sampleRate;
            
            // Основний ритм барабана
            const drumHit = Math.sin(t * 200) * Math.exp(-t * 10);
            
            // Додаємо тремоло для ефекту дробі
            const tremolo = 1 + 0.3 * Math.sin(t * 30);
            
            // Модулюємо гучність для створення ритму
            const rhythm = Math.abs(Math.sin(t * 8));
            
            // Додаємо шум для реалістичності
            const noise = (Math.random() - 0.5) * 0.1;
            
            data[i] = (drumHit * tremolo * rhythm + noise) * 0.3;
        }

        this.drumrollBuffer = buffer;
    }

    playDrumroll() {
        if (!this.audioContext || !this.drumrollBuffer) return;

        try {
            const source = this.audioContext.createBufferSource();
            source.buffer = this.drumrollBuffer;
            
            // Додаємо фільтр для кращого звучання
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 2000;
            
            source.connect(filter);
            filter.connect(this.audioContext.destination);
            
            source.start();
            
            return source;
        } catch (error) {
            console.log('Помилка відтворення звуку:', error);
        }
    }

    // Метод для відтворення короткого звуку кліку
    playClickSound() {
        if (!this.audioContext) return;

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'square';
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
            
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.1);
        } catch (error) {
            console.log('Помилка відтворення звуку кліку:', error);
        }
    }

    // Метод для відтворення звуку перемоги
    playSuccessSound() {
        if (!this.audioContext) return;

        try {
            const oscillator1 = this.audioContext.createOscillator();
            const oscillator2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator1.connect(gainNode);
            oscillator2.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator1.frequency.value = 523.25; // C5
            oscillator2.frequency.value = 659.25; // E5
            oscillator1.type = 'sine';
            oscillator2.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
            
            oscillator1.start();
            oscillator2.start();
            oscillator1.stop(this.audioContext.currentTime + 0.5);
            oscillator2.stop(this.audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Помилка відтворення звуку перемоги:', error);
        }
    }
}

// Експортуємо для використання в основному скрипті
window.AudioManager = AudioManager;
