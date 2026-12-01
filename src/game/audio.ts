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
    this.playTone(520, 0.07, 'triangle', 0.07, 680);
  }

  public playPlaceOrder() {
    this.playTone(440, 0.08, 'sine', 0.07, 587);
    this.playTone(587, 0.09, 'sine', 0.06, 740, 0.06);
  }

  public playMeleeHit() {
    this.playTone(210, 0.08, 'triangle', 0.09, 95);
    this.playTone(340, 0.05, 'square', 0.04, 150, 0.01);
  }

  public playScavengeFound() {
    this.playTone(560, 0.08, 'sine', 0.07, 740);
    this.playTone(740, 0.12, 'triangle', 0.07, 920, 0.06);
  }

  public playWireSnap() {
    this.playTone(620, 0.09, 'triangle', 0.08, 920);
  }

  public playTimingHit() {
    this.playTone(540, 0.1, 'square', 0.05, 810);
  }

  public playTimingMiss() {
    this.playTone(230, 0.14, 'sawtooth', 0.05, 160);
  }

  public playBuildSuccess() {
    this.playTone(523.25, 0.1, 'triangle', 0.08);
    this.playTone(659.25, 0.1, 'triangle', 0.08, undefined, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.09, undefined, 0.16);
  }

  public playBuildRough() {
    this.playTone(280, 0.12, 'sawtooth', 0.06, 210);
    this.playTone(220, 0.18, 'triangle', 0.07, 170, 0.09);
  }

  public playShoot() {
    this.playTone(360, 0.09, 'sine', 0.06, 170);
  }

  public playZombieHit() {
    this.playTone(190, 0.06, 'square', 0.035, 110);
  }

  public playZombieDefeat() {
    this.playTone(320, 0.1, 'sine', 0.07, 520);
    this.playTone(480, 0.12, 'triangle', 0.06, 660, 0.06);
  }

  public playCollectScrap() {
    this.playTone(740, 0.08, 'sine', 0.08, 988);
    this.playTone(988, 0.14, 'sine', 0.08, 1318, 0.06);
  }

  public playHouseHit() {
    this.playTone(130, 0.12, 'sawtooth', 0.06, 85);
  }

  public playDismantle() {
    this.playTone(420, 0.08, 'triangle', 0.06, 280);
  }

  public playGameOver() {
    this.playTone(349.23, 0.22, 'triangle', 0.09);
    this.playTone(311.13, 0.22, 'triangle', 0.09, undefined, 0.18);
    this.playTone(261.63, 0.4, 'sawtooth', 0.07, 180, 0.36);
  }
}

export const gameAudio = new GameAudioEngine();
