import { Injectable } from '@angular/core';
import { SettingsService } from './settings.service';

/*
  Sound effects made with the Web Audio API (built into every modern browser).
  Instead of playing audio files, the sounds are generated in code, so the app needs no
  sound files and there are no licensing worries.

  How Web Audio works, briefly:
  - An AudioContext is the "sound engine".
  - Sources make sound: an OscillatorNode makes a tone (sine, square, triangle, sawtooth),
    and an AudioBufferSourceNode plays raw samples (here: random noise for gunshots).
  - A GainNode controls volume. Changing its gain over time makes sounds fade out.
  - A BiquadFilterNode removes high or low frequencies (makes noise sound like a "bang").
  - Nodes are chained with connect(), ending at context.destination (the speakers).

  Docs: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
*/
@Injectable({
  providedIn: 'root',
})
export class SoundService {
  private context: AudioContext | null = null;

  constructor(private settings: SettingsService) {}

  // A live gunshot: a burst of filtered noise that fades out quickly
  bang(lit = false): void {
    this.play((ctx, now) => {
      this.noise(ctx, now, lit ? 0.7 : 0.45, lit ? 1200 : 1800, 0.9);
      this.tone(ctx, now, 'sine', 90, 40, 0.35, 0.8); // low "thump" that drops in pitch
    });
  }

  // A blank: a dry mechanical click
  click(): void {
    this.play((ctx, now) => {
      this.tone(ctx, now, 'square', 1800, 900, 0.04, 0.25);
      this.tone(ctx, now + 0.06, 'square', 1200, 700, 0.03, 0.2);
    });
  }

  // Using an item: a short rising chirp
  item(): void {
    this.play((ctx, now) => this.tone(ctx, now, 'triangle', 500, 900, 0.12, 0.3));
  }

  // Healing or being saved: a soft two-note chime
  heal(): void {
    this.play((ctx, now) => {
      this.tone(ctx, now, 'sine', 660, 660, 0.18, 0.3);
      this.tone(ctx, now + 0.14, 'sine', 880, 880, 0.25, 0.3);
    });
  }

  // Shield block: a metallic "clang"
  clang(): void {
    this.play((ctx, now) => {
      this.tone(ctx, now, 'triangle', 1400, 1300, 0.3, 0.35);
      this.tone(ctx, now, 'sine', 2100, 2000, 0.25, 0.2);
    });
  }

  // Round start: the cylinder spinning (a quick series of ticks)
  spin(): void {
    this.play((ctx, now) => {
      for (let i = 0; i < 6; i++) {
        this.tone(ctx, now + i * 0.06, 'square', 900 - i * 60, 600, 0.025, 0.12);
      }
    });
  }

  // Winning: a happy rising arpeggio
  win(): void {
    this.play((ctx, now) => {
      [523, 659, 784, 1047].forEach((freq, i) => this.tone(ctx, now + i * 0.13, 'triangle', freq, freq, 0.3, 0.3));
    });
  }

  // Settings "Test sound" button (plays even if the sound setting is off)
  test(): void {
    this.play((ctx, now) => this.tone(ctx, now, 'triangle', 660, 880, 0.2, 0.3), true);
  }

  // Runs a sound only if sound effects are on; creates the AudioContext on first use
  private play(build: (ctx: AudioContext, now: number) => void, force = false): void {
    if (!force && !this.settings.settings().sound) {
      return;
    }
    try {
      if (!this.context) {
        this.context = new AudioContext();
      }
      // Browsers pause audio until the user has tapped the page; resume() un-pauses it
      if (this.context.state === 'suspended') {
        void this.context.resume();
      }
      build(this.context, this.context.currentTime);
    } catch (error) {
      console.warn('Sound is not available.', error);
    }
  }

  // One tone that slides from startFreq to endFreq and fades out over "duration" seconds
  private tone(
    ctx: AudioContext,
    start: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration); // fade to (almost) silent
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  // A burst of random noise through a low-pass filter (sounds like a gunshot)
  private noise(ctx: AudioContext, start: number, duration: number, cutoff: number, volume: number): void {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1; // random samples between -1 and 1 = white noise
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }
}
