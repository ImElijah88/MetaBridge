/**
 * SoundService handles UI audio feedback using Web Audio API.
 */

class SoundService {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number) {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playClick() {
    this.playTone(800, 'sine', 0.1, 0.1);
  }

  playSuccess() {
    this.playTone(600, 'sine', 0.1, 0.1);
    setTimeout(() => this.playTone(900, 'sine', 0.2, 0.1), 50);
  }

  playError() {
    this.playTone(300, 'sawtooth', 0.1, 0.1);
    setTimeout(() => this.playTone(200, 'sawtooth', 0.2, 0.1), 50);
  }

  playAction() {
    this.playTone(1200, 'sine', 0.05, 0.05);
  }

  playToggle(on: boolean) {
    if (on) {
      this.playTone(800, 'sine', 0.1, 0.1);
      setTimeout(() => this.playTone(1000, 'sine', 0.1, 0.1), 50);
    } else {
      this.playTone(1000, 'sine', 0.1, 0.1);
      setTimeout(() => this.playTone(800, 'sine', 0.1, 0.1), 50);
    }
  }
}

export const soundService = new SoundService();
