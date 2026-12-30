export class SoundManager {
    constructor() {
        this.context = null;
        this.volume = 0.35;
        this.enabled = true;
    }

    initialize() {
        if (!this.context) {
            const Audio = window.AudioContext || window.webkitAudioContext;
            if (Audio) this.context = new Audio();
        }

        if (this.context?.state === "suspended") {
            this.context.resume();
        }
    }

    tone(frequency, duration = 0.15, type = "sine") {
        if (!this.enabled || !this.context) return;

        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        const now = this.context.currentTime;

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        oscillator.connect(gain);
        gain.connect(this.context.destination);

        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    pickup() {
        this.tone(650, 0.12);
        setTimeout(() => this.tone(900, 0.12), 110);
    }

    unlock() {
        this.tone(450, 0.2);
        setTimeout(() => this.tone(700, 0.2), 160);
    }

    scare() {
        this.tone(70, 0.8, "sawtooth");
    }

    footstep() {
        this.tone(100, 0.05, "triangle");
    }

    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
    }

    destroy() {
        this.context?.close();
        this.context = null;
    }
}
