import { NOCTURNAL_ORDER_WORKS, getCycledTrackIndex } from '../game/inspirations';
import { AudioTelemetryFrame, computeAudioTelemetryBands } from './mirrorVisualizer';

export interface MusicTrackInfo {
  id: string;
  title: string;
  composer: string;
  source: 'media' | 'custom';
  isVideo?: boolean;
  chapterHint?: number;
  url?: string;
  videoUrl?: string;
  audioUrl?: string;
  coverUrl?: string;
  subtitle?: string;
}

export const DEFAULT_NOCTURNAL_TRACK_ID = NOCTURNAL_ORDER_WORKS[0].id;

export const BUILTIN_TRACKS: MusicTrackInfo[] = NOCTURNAL_ORDER_WORKS.map((work, idx) => ({
  id: work.id,
  title: work.title,
  composer: 'The Nocturnal Order · Banda Original',
  subtitle: `${work.subtitle} · ${work.chapterMatch}`,
  source: 'media' as const,
  isVideo: true,
  chapterHint: idx,
  url: work.mediaUrl,
  videoUrl: work.videoUrl,
  audioUrl: work.audioUrl,
  coverUrl: work.coverUrl,
}));

class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;

  private isPlayingMusic = false;
  private userPaused = false;
  private awaitingUserGesture = false;
  private isMuted = false;
  private volume = 0.68;
  private tension = 0; // 0..1 based on enemy proximity

  private tracks: MusicTrackInfo[] = [...BUILTIN_TRACKS];
  private activeTrackId = DEFAULT_NOCTURNAL_TRACK_ID;
  private userPinnedTrack = false;

  // Single reusable media element preserves browser autoplay blessing across track changes
  private mediaEl: HTMLAudioElement | null = null;
  private loadedMediaUrl = '';
  private fallbackTriedIds = new Set<string>();
  private audioError: string | null = null;
  private videoMirrorActive = false;
  private mediaRoutedToWebAudio = false;
  private mediaSourceNode: MediaElementAudioSourceNode | null = null;
  private onTrackChangeCb: ((track: MusicTrackInfo) => void) | null = null;
  private onStateChangeCb:
    | ((isPlaying: boolean, awaitingGesture: boolean, error: string | null) => void)
    | null = null;
  private errorSkipTimer: number | null = null;
  private unlockListenersBound = false;

  setOnTrackChange(cb: ((track: MusicTrackInfo) => void) | null) {
    this.onTrackChangeCb = cb;
  }

  setOnStateChange(
    cb: ((isPlaying: boolean, awaitingGesture: boolean, error: string | null) => void) | null,
  ) {
    this.onStateChangeCb = cb;
  }

  private emitState() {
    this.onStateChangeCb?.(this.isPlayingMusic, this.awaitingUserGesture, this.audioError);
  }

  private bindGestureUnlockListeners() {
    if (typeof window === 'undefined' || this.unlockListenersBound) return;
    this.unlockListenersBound = true;
    const unlock = () => {
      this.resumeAfterGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    window.addEventListener('keydown', unlock, { passive: true, capture: true });
    window.addEventListener('touchstart', unlock, { passive: true, capture: true });
  }

  private resumeAfterGesture() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (
      !this.videoMirrorActive &&
      this.isPlayingMusic &&
      !this.userPaused &&
      this.mediaEl &&
      this.mediaEl.paused
    ) {
      this.tryPlayMediaElement(this.mediaEl);
    }
  }

  private ensureContext(allowCreate = true): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindGestureUnlockListeners();
    const hasActivation =
      (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation
        ?.hasBeenActive ?? true;
    if (!hasActivation && !this.ctx) return null;

    if (!this.ctx && allowCreate) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.analyser.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended' && hasActivation) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureMediaElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    this.bindGestureUnlockListeners();
    if (this.mediaEl) return this.mediaEl;

    const audio = new Audio();
    audio.loop = false;
    audio.preload = 'auto';
    audio.setAttribute('playsinline', 'true');
    audio.setAttribute('aria-hidden', 'true');
    audio.style.display = 'none';
    if (document.body && !audio.isConnected) {
      document.body.appendChild(audio);
    }

    audio.addEventListener('playing', () => {
      if (this.mediaEl !== audio) return;
      this.awaitingUserGesture = false;
      this.audioError = null;
      this.isPlayingMusic = true;
      this.emitState();
    });

    audio.addEventListener('ended', () => {
      if (this.mediaEl !== audio || !this.isPlayingMusic || this.userPaused) return;
      if (this.tracks.length <= 1) {
        try {
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        this.tryPlayMediaElement(audio);
        return;
      }
      this.cycleTrack(1, false);
    });

    audio.addEventListener('error', () => {
      if (this.mediaEl !== audio) return;
      const track = this.getActiveTrack();
      console.warn('[GothicAudio] Audio error on', audio.src, audio.error?.code, audio.error?.message);

      // Immediately fall back from MP3 to original MP4 with embedded audio
      if (
        track &&
        track.audioUrl &&
        track.url &&
        track.url !== track.audioUrl &&
        !this.fallbackTriedIds.has(track.id) &&
        this.loadedMediaUrl === track.audioUrl
      ) {
        this.fallbackTriedIds.add(track.id);
        this.loadedMediaUrl = track.url;
        this.audioError = null;
        audio.src = track.url;
        if (this.isPlayingMusic && !this.userPaused) {
          this.tryPlayMediaElement(audio);
        }
        return;
      }

      this.audioError = 'No se pudo cargar el audio de esta pista.';
      this.emitState();

      if (!this.isPlayingMusic || this.userPaused || this.tracks.length <= 1) return;
      if (this.errorSkipTimer !== null) window.clearTimeout(this.errorSkipTimer);
      this.errorSkipTimer = window.setTimeout(() => {
        this.errorSkipTimer = null;
        if (this.mediaEl === audio && this.isPlayingMusic && !this.userPaused && audio.error) {
          this.cycleTrack(1, false);
        }
      }, 3200);
    });

    this.mediaEl = audio;
    this.applyVolumes();
    return audio;
  }

  private tryAttachWebAudioAnalyser(_audio: HTMLAudioElement) {
    // Keep HTMLAudioElement playing natively without routing through AudioContext.
    // Routing 48kHz MP4/AAC streams (e.g., The Ascent) via createMediaElementSource
    // can silence or stall playback in Chromium/Brave when sample rates mismatch.
    this.mediaRoutedToWebAudio = false;
  }

  private tryPlayMediaElement(audio: HTMLAudioElement) {
    this.applyVolumes();
    const expectedSrc = this.loadedMediaUrl;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.loadedMediaUrl !== expectedSrc) return;
          this.awaitingUserGesture = false;
          this.audioError = null;
          this.isPlayingMusic = true;
          this.emitState();
        })
        .catch((err: unknown) => {
          if (this.loadedMediaUrl !== expectedSrc) return;
          const name = (err as { name?: string } | null)?.name || '';
          if (name === 'AbortError') {
            // Superseded by a new src/play call — do not flag as blocked
            return;
          }
          if (name === 'NotAllowedError') {
            // Autoplay blocked prior to gesture: stay armed so next click/key resumes immediately
            this.awaitingUserGesture = true;
            this.isPlayingMusic = true;
            this.emitState();
            return;
          }
          // Try MP4 fallback if play failed with NotSupportedError or similar
          const track = this.getActiveTrack();
          if (
            track &&
            track.audioUrl &&
            track.url &&
            track.url !== track.audioUrl &&
            !this.fallbackTriedIds.has(track.id) &&
            this.loadedMediaUrl === track.audioUrl
          ) {
            this.fallbackTriedIds.add(track.id);
            this.loadedMediaUrl = track.url;
            audio.src = track.url;
            this.tryPlayMediaElement(audio);
            return;
          }
          console.warn('[GothicAudio] play() failed:', err);
          this.audioError = 'Error al reproducir el audio.';
          this.emitState();
        });
    }
  }

  private applyVolumes() {
    const effective = this.isMuted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.04);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0.68, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(0.75, this.ctx.currentTime, 0.05);
    }
    if (this.mediaEl) {
      this.mediaEl.muted = this.isMuted;
      this.mediaEl.volume = this.mediaRoutedToWebAudio ? 1 : effective;
    }
  }

  getTracks(): MusicTrackInfo[] {
    return this.tracks;
  }

  getActiveTrackId(): string {
    return this.activeTrackId;
  }

  getActiveTrack(): MusicTrackInfo | undefined {
    return this.tracks.find((t) => t.id === this.activeTrackId);
  }

  getState() {
    return {
      isPlaying: this.isPlayingMusic,
      awaitingGesture: this.awaitingUserGesture,
      audioError: this.audioError,
      isMuted: this.isMuted,
      volume: this.volume,
      activeTrackId: this.activeTrackId,
      tracks: this.tracks,
    };
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    this.applyVolumes();
  }

  toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  setTension(value: number) {
    this.tension = Math.max(0, Math.min(1, value));
  }

  getPlaybackTime(): number {
    return this.mediaEl?.currentTime || 0;
  }

  getPlaybackDuration(): number {
    const d = this.mediaEl?.duration;
    return typeof d === 'number' && Number.isFinite(d) ? d : 0;
  }

  seekTo(seconds: number) {
    if (!this.mediaEl) return;
    const dur = this.getPlaybackDuration();
    this.mediaEl.currentTime =
      dur > 0 ? Math.max(0, Math.min(dur, seconds)) : Math.max(0, seconds);
  }

  addCustomTrack(file: File): MusicTrackInfo {
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|ogv)$/i.test(file.name);
    const track: MusicTrackInfo = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanName || 'Tema Subido',
      composer: 'Tema Agregado por el Jugador',
      subtitle: isVideo ? 'Video Personalizado en Espejo Gótico' : 'Audio Personalizado',
      source: 'custom',
      isVideo,
      url,
      coverUrl: '/assets/aistudio/nocturnal_d68d8281.PNG',
    };
    this.tracks = [...this.tracks, track];
    this.selectTrack(track.id, true, true);
    return track;
  }

  removeCustomTrack(trackId: string) {
    const target = this.tracks.find((t) => t.id === trackId);
    if (!target || target.source !== 'custom') return;
    if (target.url) URL.revokeObjectURL(target.url);
    this.tracks = this.tracks.filter((t) => t.id !== trackId);
    if (this.activeTrackId === trackId) {
      this.userPinnedTrack = false;
      this.selectTrack(BUILTIN_TRACKS[0].id, this.isPlayingMusic, false);
    }
  }

  selectTrack(trackId: string, autoPlay = true, pinManual = true) {
    const exists = this.tracks.some((t) => t.id === trackId);
    if (!exists) return;
    this.activeTrackId = trackId;
    if (pinManual) {
      this.userPinnedTrack = true;
    }
    if (autoPlay) {
      this.userPaused = false;
      this.startMusic(true);
    }
  }

  cycleTrack(direction: 1 | -1 = 1, pinManual = true): MusicTrackInfo | undefined {
    const idx = this.tracks.findIndex((t) => t.id === this.activeTrackId);
    const nextIdx = getCycledTrackIndex(Math.max(0, idx), this.tracks.length, direction);
    const next = this.tracks[nextIdx];
    if (next) {
      this.selectTrack(next.id, true, pinManual);
      this.onTrackChangeCb?.(next);
    }
    return next;
  }

  syncChapterTrack(chapterIndex: number) {
    const active = this.tracks.find((t) => t.id === this.activeTrackId);
    // Respect custom files or explicitly pinned user track
    if (active && active.source === 'custom') return;
    if (this.userPinnedTrack) return;

    const targetHint =
      ((Math.floor(chapterIndex) % BUILTIN_TRACKS.length) + BUILTIN_TRACKS.length) %
      BUILTIN_TRACKS.length;
    const match = BUILTIN_TRACKS.find((t) => t.chapterHint === targetHint) || BUILTIN_TRACKS[0];
    if (match && match.id !== this.activeTrackId) {
      this.activeTrackId = match.id;
      if (this.isPlayingMusic && !this.userPaused) {
        this.startMusic(true);
      }
    }
  }

  getAudioTelemetry(elapsedSec = 0): AudioTelemetryFrame {
    if (this.analyser && this.freqBins && this.isPlayingMusic && this.mediaRoutedToWebAudio) {
      try {
        this.analyser.getByteFrequencyData(this.freqBins);
      } catch {
        // ignore if analyser inactive
      }
    }
    return computeAudioTelemetryBands(
      this.mediaRoutedToWebAudio ? this.freqBins : null,
      this.isPlayingMusic && !this.awaitingUserGesture,
      elapsedSec,
      18,
    );
  }

  pauseForVideoHandoff(): number {
    this.videoMirrorActive = true;
    const t = this.mediaEl?.currentTime || 0;
    if (this.mediaEl && !this.mediaEl.paused) {
      this.mediaEl.pause();
    }
    return Number.isFinite(t) ? t : 0;
  }

  resumeFromVideoHandoff(resumeAtSec = 0) {
    this.videoMirrorActive = false;
    if (!this.isPlayingMusic || this.userPaused) return;
    const track = this.tracks.find((t) => t.id === this.activeTrackId) || this.tracks[0];
    const playSrc = track?.audioUrl || track?.url;
    if (!track || !playSrc) return;

    const audio = this.ensureMediaElement();
    if (!audio) return;

    const sameTrackLoaded =
      this.loadedMediaUrl === playSrc ||
      (track.url && this.loadedMediaUrl === track.url && this.fallbackTriedIds.has(track.id));

    if (!sameTrackLoaded || !audio.src || Boolean(audio.error)) {
      this.fallbackTriedIds.delete(track.id);
      this.loadedMediaUrl = playSrc;
      audio.src = playSrc;
    }

    const seekTarget = Number.isFinite(resumeAtSec) && resumeAtSec > 0.25 ? resumeAtSec : 0;
    if (seekTarget > 0) {
      const applySeek = () => {
        try {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = Math.min(seekTarget, Math.max(0, audio.duration - 0.5));
          } else {
            audio.currentTime = seekTarget;
          }
        } catch {
          // ignore if not seekable yet
        }
      };
      if (audio.readyState >= 1) {
        applySeek();
      } else {
        audio.addEventListener('loadedmetadata', applySeek, { once: true });
      }
    }

    this.tryPlayMediaElement(audio);
  }

  syncStateFromVideo(playing: boolean, awaitingGesture: boolean, error: string | null) {
    this.isPlayingMusic = playing;
    this.awaitingUserGesture = awaitingGesture;
    this.audioError = error;
    this.emitState();
  }

  ensureAutoPlayDuringGame() {
    if (this.userPaused || this.videoMirrorActive) return;
    if (!this.isPlayingMusic || !this.mediaEl || this.mediaEl.paused) {
      this.startMusic(false);
    }
  }

  startMusic(forceReload = false) {
    const track = this.tracks.find((t) => t.id === this.activeTrackId) || this.tracks[0];
    const playSrc = track?.audioUrl || track?.url;
    if (!track || !playSrc) return;

    this.userPaused = false;
    this.isPlayingMusic = true;
    this.audioError = null;
    this.ensureContext(true);

    if (this.errorSkipTimer !== null) {
      window.clearTimeout(this.errorSkipTimer);
      this.errorSkipTimer = null;
    }

    // When the Gothic Mirror video is actively visible, let the visible <video> element
    // play both video and audio directly without echoing a second hidden <audio> element.
    if (this.videoMirrorActive) {
      if (this.mediaEl && !this.mediaEl.paused) {
        this.mediaEl.pause();
      }
      this.emitState();
      return;
    }

    const audio = this.ensureMediaElement();
    if (!audio) return;

    const sameTrackLoaded =
      this.loadedMediaUrl === playSrc ||
      (track.url && this.loadedMediaUrl === track.url && this.fallbackTriedIds.has(track.id));

    if (!sameTrackLoaded || !audio.src || Boolean(audio.error)) {
      this.fallbackTriedIds.delete(track.id);
      this.loadedMediaUrl = playSrc;
      audio.src = playSrc;
    } else if (forceReload && audio.readyState >= 1) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek before ready
      }
    } else if (audio.ended && audio.readyState >= 1) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek before ready
      }
    }

    this.tryPlayMediaElement(audio);
  }

  stopMusic() {
    this.userPaused = true;
    this.isPlayingMusic = false;
    this.awaitingUserGesture = false;
    if (this.errorSkipTimer !== null) {
      window.clearTimeout(this.errorSkipTimer);
      this.errorSkipTimer = null;
    }
    if (this.mediaEl) {
      this.mediaEl.pause();
    }
    this.emitState();
  }

  toggleMusic(): boolean {
    if (this.videoMirrorActive) {
      if (this.isPlayingMusic && !this.awaitingUserGesture) {
        this.stopMusic();
      } else {
        this.startMusic(false);
      }
      return this.isPlayingMusic;
    }
    if (this.isPlayingMusic && !this.awaitingUserGesture && this.mediaEl && !this.mediaEl.paused) {
      this.stopMusic();
    } else {
      this.startMusic(false);
    }
    return this.isPlayingMusic;
  }


  playFootstep(crouching: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const pitchJitter = 0.92 + Math.random() * 0.16;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((crouching ? 85 : 115) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
    g.gain.setValueAtTime(crouching ? 0.05 : 0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playLanternToggle(on: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 520 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 780 : 210, now + 0.09);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playClueOpen() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.12, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.38);
    });
  }

  playPulse() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.42);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  playHurt() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playAltarActivate() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [220, 329.63, 440, 659.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.14, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.5);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.55);
    });
  }

  playSwordSlash(finisher: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(finisher ? 520 : 410, now);
    osc.frequency.exponentialRampToValueAtTime(finisher ? 110 : 140, now + (finisher ? 0.19 : 0.13));
    g.gain.setValueAtTime(finisher ? 0.22 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (finisher ? 0.2 : 0.14));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playCrossbowShot() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(860, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playDodgeRoll() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playDrawerOpen() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playChestOpen(tier: 'common' | 'special' | 'legendary') {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes =
      tier === 'legendary'
        ? [293.66, 369.99, 440, 587.33, 739.99]
        : tier === 'special'
          ? [293.66, 349.23, 440, 587.33]
          : [261.63, 329.63, 392];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tier === 'legendary' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.065);
      g.gain.setValueAtTime(0.14, now + idx * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.45);
    });
  }

  playSecretDoor() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.55);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  playCoffinCreak() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.72);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  playPianoChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [293.66, 349.23, 440, 523.25, 440, 349.23].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.13);
      g.gain.setValueAtTime(0.15, now + idx * 0.13);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.6);
    });
  }

  playMirrorApparition() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [622.25, 587.33, 466.16].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      osc.frequency.exponentialRampToValueAtTime(f * 0.82, now + idx * 0.08 + 0.5);
      g.gain.setValueAtTime(0.13, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.52);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.55);
    });
  }

  playClockChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [196, 146.83].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.28);
      g.gain.setValueAtTime(0.2, now + idx * 0.28);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.28 + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.28);
      osc.stop(now + idx * 0.28 + 0.7);
    });
  }

  playStakeFinisher() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playPotionDrink() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.13, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  playLevelUp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [293.66, 369.99, 440, 587.33, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.16, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.48);
    });
  }

  playTrapTrigger() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }
}

export const gothicAudio = new GothicAudioEngine();
