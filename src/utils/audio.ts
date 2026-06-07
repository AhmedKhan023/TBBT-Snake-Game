import { CharacterId } from "../types";

class AudioService {
  private ctx: AudioContext | null = null;
  private soundEnabled: boolean = true;
  private voiceEnabled: boolean = true;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleSound(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  toggleVoice(enabled: boolean) {
    this.voiceEnabled = enabled;
  }

  isSoundEnabled() {
    return this.soundEnabled;
  }

  isVoiceEnabled() {
    return this.voiceEnabled;
  }

  playPop() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  playCrash() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * 0.4; // 0.4 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(600, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start();
  }

  playBazingaSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Bazinga sound is a high-speed arcade double beep
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(300, now);
    osc1.frequency.setValueAtTime(600, now + 0.08);
    gain1.gain.setValueAtTime(0.2, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc1.start(now);
    osc1.stop(now + 0.2);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    osc2.type = "sawtooth";
    osc2.frequency.setValueAtTime(500, now + 0.15);
    osc2.frequency.exponentialRampToValueAtTime(1200, now + 0.35);
    gain2.gain.setValueAtTime(0.12, now + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    osc2.start(now + 0.15);
    osc2.stop(now + 0.35);
  }

  playAsthmaSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Asthma inhaler: Ssshhhh-phoo
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(1200, now);
    bandpass.frequency.exponentialRampToValueAtTime(400, now + 0.5);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    noise.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  playHowardSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Astronaut engine start / mechanical servo sound
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.linearRampToValueAtTime(600, now + 0.15);
    osc.frequency.linearRampToValueAtTime(100, now + 0.4);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

    osc.start(now);
    osc.stop(now + 0.4);
  }

  playRajSound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Cocktail glass clink and phase wind noise
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(2500, now);
    osc.frequency.exponentialRampToValueAtTime(2300, now + 0.3);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  playPennySound() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Bubbly wine pour or cheerful synth chord
    const notes = [440, 554, 659]; // A major
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.08, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.05 + 0.3);

      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.4);
    });
  }

  playPowerSound(charId: CharacterId) {
    switch (charId) {
      case CharacterId.SHELDON:
        this.playBazingaSound();
        break;
      case CharacterId.LEONARD:
        this.playAsthmaSound();
        break;
      case CharacterId.HOWARD:
        this.playHowardSound();
        break;
      case CharacterId.RAJ:
        this.playRajSound();
        break;
      case CharacterId.PENNY:
        this.playPennySound();
        break;
    }
  }

  // Uses Web Speech Synthesis API to shout dialogues!
  speakDialogue(dialogue: string, charId: CharacterId) {
    if (!this.voiceEnabled) return;

    // Check if speechSynthesis is available in browser
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Cancel current speaking
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(dialogue);

      // Seek appropriate voice parameters based on character attributes
      utterance.volume = 1;
      
      switch (charId) {
        case CharacterId.SHELDON:
          utterance.pitch = 1.3;  // High pitch, robotic & pedantic
          utterance.rate = 1.25;  // Fast talking Sheldon
          break;
        case CharacterId.LEONARD:
          utterance.pitch = 1.0;  // Standard pitch
          utterance.rate = 1.0;   // Nervous average pace
          break;
        case CharacterId.HOWARD:
          utterance.pitch = 0.95; // Try to make it a bit raspy or smooth
          utterance.rate = 1.1;   // Confident creep speed
          break;
        case CharacterId.RAJ:
          utterance.pitch = 1.15; // Slightly higher Indian accent pitch
          utterance.rate = 1.05;  // Expressive pace
          break;
        case CharacterId.PENNY:
          utterance.pitch = 1.35; // Joyful high pitch
          utterance.rate = 1.1;   // Cheerful average speed
          break;
      }

      window.speechSynthesis.speak(utterance);
    }
  }
}

export const audio = new AudioService();
export default audio;
