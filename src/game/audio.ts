class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect() {
    this.playTone(460, 0.06, 'triangle', 0.06, 580);
  }

  public playPlaceOrder() {
    this.playTone(390, 0.07, 'sine', 0.06, 510);
  }

  public playMeleeHit() {
    this.playTone(180, 0.09, 'triangle', 0.08, 85);
    this.playTone(260, 0.05, 'square', 0.035, 130, 0.01);
  }

  public playSurvivorHurt() {
    this.playTone(190, 0.14, 'sawtooth', 0.07, 95);
  }

  public playSurvivorRetreat() {
    this.playTone(310, 0.16, 'triangle', 0.08, 175);
    this.playTone(220, 0.24, 'sawtooth', 0.06, 120, 0.12);
  }

  public playNoiseAmbush() {
    this.playTone(145, 0.18, 'sawtooth', 0.08, 90);
    this.playTone(195, 0.16, 'square', 0.05, 110, 0.08);
    this.playTone(130, 0.24, 'sawtooth', 0.07, 75, 0.18);
  }

  public playHordeWarning() {
    this.playTone(105, 0.28, 'sawtooth', 0.08, 72);
    this.playTone(155, 0.22, 'triangle', 0.07, 110, 0.18);
    this.playTone(95, 0.34, 'sawtooth', 0.085, 62, 0.36);
    this.playTone(220, 0.2, 'triangle', 0.06, 165, 0.55);
  }

  public playScavengeFound() {
    this.playTone(490, 0.08, 'sine', 0.06, 650);
    this.playTone(650, 0.11, 'triangle', 0.06, 780, 0.06);
  }

  public playWireSnap() {
    this.playTone(580, 0.08, 'triangle', 0.07, 840);
  }

  public playTimingHit() {
    this.playTone(510, 0.1, 'square', 0.05, 760);
  }

  public playTimingMiss() {
    this.playTone(210, 0.14, 'sawtooth', 0.05, 145);
  }

  public playBuildSuccess() {
    this.playTone(480, 0.1, 'triangle', 0.07);
    this.playTone(600, 0.1, 'triangle', 0.07, undefined, 0.08);
    this.playTone(720, 0.16, 'triangle', 0.08, undefined, 0.16);
  }

  public playBuildRough() {
    this.playTone(250, 0.12, 'sawtooth', 0.06, 190);
    this.playTone(200, 0.18, 'triangle', 0.07, 155, 0.09);
  }

  public playShoot() {
    this.playTone(320, 0.08, 'sine', 0.055, 150);
  }

  public playZombieHit() {
    this.playTone(175, 0.06, 'square', 0.035, 105);
  }

  public playZombieDefeat() {
    this.playTone(280, 0.1, 'sine', 0.06, 420);
  }

  public playCollectScrap() {
    this.playTone(640, 0.07, 'sine', 0.07, 860);
    this.playTone(860, 0.12, 'sine', 0.07, 1080, 0.05);
  }

  public playHouseHit() {
    this.playTone(115, 0.12, 'sawtooth', 0.065, 75);
  }

  public playDismantle() {
    this.playTone(380, 0.08, 'triangle', 0.06, 250);
  }

  public playGameOver() {
    this.playTone(310, 0.22, 'triangle', 0.08);
    this.playTone(260, 0.22, 'triangle', 0.08, undefined, 0.18);
    this.playTone(210, 0.42, 'sawtooth', 0.07, 140, 0.36);
  }
}

export const gameAudio = new GameAudioEngine();
