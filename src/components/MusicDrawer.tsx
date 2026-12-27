import React, { useEffect, useRef, useState } from 'react';
import {
  Film,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Send,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { MusicTrackInfo, gothicAudio } from '../audio/gothicAudio';
import { BAND_DEDICATION, sanitizeTributeNote } from '../game/inspirations';
import {
  MIRROR_SCENE_OPTIONS,
  MirrorSceneTheme,
  suggestMirrorThemeForTrack,
} from '../audio/mirrorVisualizer';
import { GothicMirrorCanvas } from './GothicMirrorCanvas';

interface MusicDrawerProps {
  open: boolean;
  tracks: MusicTrackInfo[];
  activeTrackId: string;
  isPlaying: boolean;
  awaitingGesture?: boolean;
  audioError?: string | null;
  isMuted: boolean;
  volume: number;
  applauseCount: number;
  tributeNotes: string[];
  onClose: () => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onSelectTrack: (id: string) => void;
  onAddCustomFiles: (files: FileList) => void;
  onRemoveTrack: (id: string) => void;
  onApplause: () => void;
  onSubmitTribute: (note: string) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const MusicDrawer: React.FC<MusicDrawerProps> = ({
  open,
  tracks,
  activeTrackId,
  isPlaying,
  awaitingGesture = false,
  audioError = null,
  isMuted,
  volume,
  applauseCount,
  tributeNotes,
  onClose,
  onTogglePlay,
  onNextTrack,
  onToggleMute,
  onVolumeChange,
  onSelectTrack,
  onAddCustomFiles,
  onRemoveTrack,
  onApplause,
  onSubmitTribute,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [mirrorExpanded, setMirrorExpanded] = useState(false);
  const [dragHover, setDragHover] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [preferScene, setPreferScene] = useState(false);
  const [selectedScene, setSelectedScene] = useState<MirrorSceneTheme | null>(null);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) || tracks[0];
  const mirrorVideoSrc = activeTrack?.videoUrl || activeTrack?.url || '';
  const isMediaVideo = Boolean(
    mirrorVideoSrc &&
      (activeTrack?.isVideo || /\.(mp4|webm|mov|m4v|mkv|ogv)(\?|$)/i.test(mirrorVideoSrc)),
  );
  const showAnimatedScene = !isMediaVideo || preferScene;
  const activeSceneTheme: MirrorSceneTheme =
    selectedScene ||
    suggestMirrorThemeForTrack(activeTrack?.id || '', activeTrack?.title || '');

  const videoOwnsAudio = open && !showAnimatedScene && isMediaVideo && Boolean(mirrorVideoSrc);
  const lastVideoTimeRef = useRef(0);
  const pendingResumeSeekRef = useRef<number | null>(null);

  const playVideoElement = (vid: HTMLVideoElement) => {
    vid.muted = isMuted;
    vid.volume = Math.max(0, Math.min(1, volume));
    const p = vid.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        gothicAudio.syncStateFromVideo(true, false, null);
      }).catch((err: unknown) => {
        const name = (err as { name?: string } | null)?.name || '';
        if (name === 'AbortError') return;
        if (name === 'NotAllowedError') {
          gothicAudio.syncStateFromVideo(true, true, null);
          return;
        }
        gothicAudio.syncStateFromVideo(true, false, 'No se pudo reproducir el video con audio.');
      });
    }
  };

  // Hand off audio ownership between background <audio> and visible <video>
  useEffect(() => {
    if (!videoOwnsAudio) return;
    const handoffTime = gothicAudio.pauseForVideoHandoff();
    pendingResumeSeekRef.current = handoffTime > 0.5 ? handoffTime : null;
    lastVideoTimeRef.current = handoffTime > 0.5 ? handoffTime : 0;

    return () => {
      const resumeAt = lastVideoTimeRef.current;
      gothicAudio.resumeFromVideoHandoff(resumeAt);
    };
  }, [videoOwnsAudio]);

  // Keep visible <video> volume and mute state synchronized with controls
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !videoOwnsAudio) return;
    vid.muted = isMuted;
    vid.volume = Math.max(0, Math.min(1, volume));
  }, [isMuted, volume, videoOwnsAudio, activeTrackId]);

  // Play / pause visible <video> when state or track changes
  useEffect(() => {
    const vid = videoRef.current;
    if (!videoOwnsAudio || !vid) return;

    if (isPlaying) {
      if (vid.paused) {
        playVideoElement(vid);
      }
    } else {
      vid.pause();
    }
  }, [videoOwnsAudio, isPlaying, activeTrackId]);

  // Reset resume seek when the user manually switches to a different track
  useEffect(() => {
    lastVideoTimeRef.current = 0;
  }, [activeTrackId]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => {
      const vid = videoRef.current;
      if (videoOwnsAudio && vid) {
        const t = vid.currentTime || 0;
        const d = Number.isFinite(vid.duration) ? vid.duration : 0;
        lastVideoTimeRef.current = t;
        setProgressSec(t);
        setDurationSec(d);
      } else {
        const aTime = gothicAudio.getPlaybackTime();
        const aDur = gothicAudio.getPlaybackDuration();
        setProgressSec(aTime || 0);
        setDurationSec(aDur || 0);
      }
    }, 400);
    return () => clearInterval(timer);
  }, [open, videoOwnsAudio]);

  const handleTogglePlayClick = () => {
    const vid = videoRef.current;
    if (videoOwnsAudio && vid) {
      const shouldStart = !isPlaying || awaitingGesture || vid.paused;
      if (shouldStart) {
        gothicAudio.syncStateFromVideo(true, false, null);
        playVideoElement(vid);
        return;
      }
      vid.pause();
      gothicAudio.stopMusic();
      return;
    }
    onTogglePlay();
  };

  if (!open) return null;

  const activeIdx = Math.max(
    0,
    tracks.findIndex((t) => t.id === activeTrackId),
  );
  const prevTrack = tracks[(activeIdx - 1 + tracks.length) % Math.max(1, tracks.length)];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Espejo Musical de The Nocturnal Order"
    >
      <div
        className={`flex max-h-[94vh] w-full flex-col overflow-hidden rounded-lg border border-[#d4af72]/60 bg-[#0d0e14] text-[#e6dfd5] shadow-2xl ${
          mirrorExpanded ? 'max-w-5xl' : 'max-w-3xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#d4af72]/25 bg-[#12131c] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-widest text-[#e5c17d]">
              <Sparkles className="h-3.5 w-3.5 text-[#f5cf87]" />
              <span>Banda Original de la Música · Colección Oficial</span>
            </div>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold text-[#f5efe6]">
              Espejo Gótico de {BAND_DEDICATION.bandName}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={mirrorExpanded ? 'Reducir espejo' : 'Ampliar espejo'}
              title={mirrorExpanded ? 'Vista normal' : 'Ampliar Espejo'}
              onClick={() => setMirrorExpanded((v) => !v)}
              className="rounded border border-[#d4af72]/35 bg-[#181924] p-1.5 text-[#e5c17d] hover:bg-[#242636]"
            >
              {mirrorExpanded ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              aria-label="Cerrar Espejo Musical"
              onClick={onClose}
              className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="gothic-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Ornate Sculpted Gothic Mirror Stage */}
          <div
            data-testid="gothic-music-mirror"
            className="relative overflow-hidden rounded-xl border border-[#b08d57]/55 bg-[#090a10] p-4 sm:p-5 shadow-2xl"
          >
            {/* Subtle corner baroque filigree SVGs */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-2 h-8 w-8 text-[#d4af72]/50"
              viewBox="0 0 32 32"
              fill="none"
            >
              <path d="M2 24V6C2 3.8 3.8 2 6 2h18" stroke="currentColor" strokeWidth="2" />
              <circle cx="7" cy="7" r="2.2" fill="currentColor" />
            </svg>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-2 h-8 w-8 text-[#d4af72]/50"
              viewBox="0 0 32 32"
              fill="none"
            >
              <path d="M30 24V6c0-2.2-1.8-4-4-4H8" stroke="currentColor" strokeWidth="2" />
              <circle cx="25" cy="7" r="2.2" fill="currentColor" />
            </svg>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-12 items-center">
              {/* Sculpted Cathedral Mirror Frame */}
              <div
                className={
                  mirrorExpanded ? 'md:col-span-7 flex flex-col items-center' : 'md:col-span-6 flex flex-col items-center'
                }
              >
                {/* Mirror Crown Finial */}
                <div className="mb-1 flex items-center gap-2 text-[#f5cf87]">
                  <svg width="110" height="22" viewBox="0 0 110 22" fill="none" aria-hidden="true">
                    <path
                      d="M4 20 Q28 18 55 3 Q82 18 106 20"
                      stroke="#d4af72"
                      strokeWidth="1.8"
                      fill="none"
                    />
                    <circle cx="55" cy="6" r="3.5" fill="#d94848" stroke="#f5cf87" strokeWidth="1.4" />
                    <circle cx="28" cy="14" r="2" fill="#f5cf87" />
                    <circle cx="82" cy="14" r="2" fill="#f5cf87" />
                  </svg>
                </div>

                {/* Double-beveled Gilded & Obsidian Arched Mirror Glass */}
                <div
                  className="relative w-full overflow-hidden rounded-t-[90px] rounded-b-xl border-[5px] border-[#b8924f] bg-[#05060a] p-1.5"
                  style={{
                    boxShadow: isPlaying
                      ? '0 0 36px rgba(212, 175, 114, 0.28), inset 0 0 28px rgba(108, 200, 255, 0.24)'
                      : '0 0 20px rgba(0, 0, 0, 0.85), inset 0 0 18px rgba(176, 141, 87, 0.16)',
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={
                      isPlaying ? 'Pausar tema en el espejo' : 'Reproducir tema en el espejo'
                    }
                    onClick={handleTogglePlayClick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTogglePlayClick();
                      }
                    }}
                    className="relative overflow-hidden rounded-t-[82px] rounded-b-lg border border-[#f5cf87]/45 bg-black cursor-pointer group"
                  >
                    {!showAnimatedScene && isMediaVideo && mirrorVideoSrc ? (
                      <>
                        <video
                          ref={videoRef}
                          key={mirrorVideoSrc}
                          src={mirrorVideoSrc}
                          poster={activeTrack?.coverUrl || BAND_DEDICATION.artworkPath}
                          preload="auto"
                          muted={isMuted}
                          playsInline
                          autoPlay={isPlaying}
                          onLoadedMetadata={(e) => {
                            const vid = e.currentTarget;
                            vid.muted = isMuted;
                            vid.volume = Math.max(0, Math.min(1, volume));
                            const seekAt = pendingResumeSeekRef.current;
                            pendingResumeSeekRef.current = null;
                            if (
                              seekAt &&
                              seekAt > 0.5 &&
                              Number.isFinite(vid.duration) &&
                              seekAt < vid.duration - 1
                            ) {
                              try {
                                vid.currentTime = seekAt;
                              } catch {
                                // ignore if not seekable yet
                              }
                            }
                          }}
                          onPlaying={() => {
                            gothicAudio.syncStateFromVideo(true, false, null);
                          }}
                          onEnded={() => {
                            lastVideoTimeRef.current = 0;
                            if (tracks.length > 1) {
                              onNextTrack();
                            } else if (videoRef.current) {
                              videoRef.current.currentTime = 0;
                              playVideoElement(videoRef.current);
                            }
                          }}
                          onError={(e) => {
                            const vid = e.currentTarget;
                            if (activeTrack?.url && vid.getAttribute('src') !== activeTrack.url) {
                              vid.src = activeTrack.url;
                              if (isPlaying) playVideoElement(vid);
                            } else {
                              gothicAudio.syncStateFromVideo(
                                isPlaying,
                                false,
                                'No se pudo cargar el video con audio.',
                              );
                            }
                          }}
                          onCanPlay={(e) => {
                            if (isPlaying && e.currentTarget.paused) {
                              playVideoElement(e.currentTarget);
                            }
                          }}
                          className={`w-full bg-black object-contain transition-all ${
                            mirrorExpanded ? 'h-72 sm:h-80' : 'h-56 sm:h-64'
                          }`}
                        />
                        {!isPlaying && progressSec < 0.25 && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                            <img
                              src={activeTrack.coverUrl || BAND_DEDICATION.artworkPath}
                              alt=""
                              className="absolute inset-0 h-full w-full object-cover opacity-55 transition-opacity group-hover:opacity-70"
                            />
                            <div className="relative z-10 flex flex-col items-center gap-1.5 rounded-full border border-[#f5cf87]/70 bg-black/75 px-4 py-2.5 text-[#f5cf87] shadow-xl">
                              <Play className="h-5 w-5 fill-[#f5cf87] text-[#f5cf87]" />
                              <span className="text-[10px] font-mono-tabular uppercase tracking-widest">
                                Reflejar Video
                              </span>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <GothicMirrorCanvas
                        theme={activeSceneTheme}
                        isPlaying={isPlaying}
                        coverUrl={activeTrack?.coverUrl || BAND_DEDICATION.artworkPath}
                        expanded={mirrorExpanded}
                      />
                    )}

                    {/* Subtle Mirror Specular Sheen & Rim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(128deg, rgba(255,255,255,0.09) 0%, transparent 28%, transparent 74%, rgba(160,210,255,0.07) 100%)',
                        boxShadow: 'inset 0 0 26px rgba(0, 0, 0, 0.72)',
                      }}
                    />

                    {/* Mirror Plaque Overlay Tag */}
                    <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between rounded bg-black/75 px-2.5 py-1 text-[10px] font-mono-tabular text-[#f5cf87] border border-[#d4af72]/35">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {showAnimatedScene ? (
                          <Wand2 className="h-3 w-3 shrink-0 text-[#f5cf87]" />
                        ) : (
                          <Film className="h-3 w-3 shrink-0 text-[#72d4ff]" />
                        )}
                        <span className="truncate">{activeTrack?.title}</span>
                      </span>
                      <span className="shrink-0 text-[#9ee0ff]">
                        {audioError
                          ? 'Sin audio'
                          : awaitingGesture
                            ? 'Toca para activar audio'
                            : isPlaying
                              ? showAnimatedScene
                                ? '● Escena Viva'
                                : '● En vivo'
                              : 'En pausa'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Free Animated Mirror Scene Bar */}
                <div className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-1.5">
                  {isMediaVideo && (
                    <button
                      type="button"
                      data-testid="toggle-mirror-scene-btn"
                      onClick={() => setPreferScene((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        showAnimatedScene
                          ? 'border-[#f5cf87] bg-[#2a1f14] text-[#ffe5b4]'
                          : 'border-[#5cc4ff]/45 bg-[#121c2a] text-[#bfe7ff] hover:bg-[#1a293d]'
                      }`}
                    >
                      <Wand2 className="h-3 w-3" />
                      <span>{showAnimatedScene ? 'Ver Videoclip' : 'Escena Viva 3D'}</span>
                    </button>
                  )}

                  {showAnimatedScene && (
                    <div
                      className="flex flex-wrap items-center gap-1"
                      data-testid="mirror-scene-selector"
                    >
                      {MIRROR_SCENE_OPTIONS.map((opt) => {
                        const selected = opt.id === activeSceneTheme;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.description}
                            onClick={() => setSelectedScene(opt.id)}
                            className={`rounded border px-2 py-1 text-[11px] transition-colors ${
                              selected
                                ? 'border-[#f5cf87] bg-[#2c191c] text-[#ffe8ba]'
                                : 'border-white/15 bg-[#141620] text-[#b8c2d1] hover:border-[#d4af72]/60'
                            }`}
                          >
                            {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Track Details, Progress Scrubber, Controls & Band Applause */}
              <div
                className={
                  mirrorExpanded
                    ? 'md:col-span-5 flex flex-col justify-between space-y-3'
                    : 'md:col-span-6 flex flex-col justify-between space-y-3'
                }
              >
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#e5c17d]">
                    {activeTrack?.composer}
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-[#f7f1e8]">
                    {activeTrack?.title}
                  </h3>
                  {activeTrack?.subtitle && (
                    <p className="mt-0.5 text-xs text-[#9eb6cf]">{activeTrack.subtitle}</p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-[#cfd8e3]">
                    Música y videos originales de{' '}
                    <strong className="text-[#f5cf87]">{BAND_DEDICATION.bandName}</strong>, banda
                    sonora oficial del juego. El espejo refleja cada tema mientras recorres los
                    salones del castillo.
                  </p>
                </div>

                {/* Time Scrubber */}
                <div className="space-y-1 rounded border border-white/10 bg-[#131520] px-3 py-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#a9b4c4]">
                    <span>{formatClock(progressSec)}</span>
                    <span>{durationSec > 0 ? formatClock(durationSec) : 'Video MP4'}</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Progreso del tema"
                    min={0}
                    max={Math.max(1, Math.round(durationSec || 100))}
                    step={1}
                    value={Math.min(Math.round(progressSec), Math.round(durationSec || 100))}
                    onChange={(e) => {
                      const targetSec = Number(e.target.value);
                      lastVideoTimeRef.current = targetSec;
                      if (videoOwnsAudio && videoRef.current) {
                        videoRef.current.currentTime = targetSec;
                      } else {
                        gothicAudio.seekTo(targetSec);
                      }
                      setProgressSec(targetSec);
                    }}
                    className="w-full accent-[#d4af72]"
                  />
                </div>

                {/* Mirror Transport Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-label="Tema anterior"
                    onClick={() => prevTrack && onSelectTrack(prevTrack.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#161925] text-[#e6dfd5] hover:bg-[#222738]"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlayClick}
                    className="inline-flex items-center gap-2 rounded border border-[#d4af72]/70 bg-[#7a2026] px-4 py-2 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830]"
                  >
                    {isPlaying && !awaitingGesture ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {awaitingGesture
                        ? 'Activar audio'
                        : isPlaying
                          ? 'Pausar'
                          : 'Reproducir'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onNextTrack}
                    className="inline-flex items-center gap-1.5 rounded border border-[#5cc4ff]/45 bg-[#121d2b] px-3 py-2 text-xs font-semibold text-[#bfe7ff] hover:bg-[#1a293d]"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>Siguiente [N]</span>
                  </button>

                  <button
                    type="button"
                    aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                    onClick={onToggleMute}
                    className="inline-flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#101218] text-[#e6dfd5] hover:bg-white/10"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4 text-[#eb6a5e]" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-[#d4af72]" />
                    )}
                  </button>
                </div>

                {/* Volume & Band Applause */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="flex items-center gap-2 text-xs text-[#cfc6b8]">
                    <span>Volumen</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(e) => onVolumeChange(Number(e.target.value))}
                      className="w-24 accent-[#c99e52]"
                    />
                  </label>

                  <button
                    type="button"
                    data-testid="applaud-artist-btn"
                    onClick={onApplause}
                    className="inline-flex items-center gap-1.5 rounded border border-[#f5cf87]/65 bg-[#331a1c] px-3 py-1.5 text-xs font-semibold text-[#ffe5c4] transition-colors hover:bg-[#4a2326]"
                  >
                    <Heart className="h-3.5 w-3.5 text-[#ff6f78] fill-[#ff6f78]" />
                    <span>Aplaudir a The Nocturnal Order ({applauseCount})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Dedicated Upload Space for More Songs / Videos */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragHover(true);
            }}
            onDragLeave={() => setDragHover(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragHover(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                onAddCustomFiles(e.dataTransfer.files);
              }
            }}
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-lg border-2 border-dashed px-4 py-3 transition-colors ${
              dragHover
                ? 'border-[#72d4ff] bg-[#142236]'
                : 'border-[#c99e52]/55 bg-[#151319] hover:border-[#f5cf87]/80'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onAddCustomFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <div className="space-y-0.5 text-center sm:text-left">
              <div className="text-xs font-semibold text-[#f5cf87]">
                Sube tu Propio Audio o Video para Escuchar Mientras Juegas
              </div>
              <p className="text-[11px] text-[#b8c2d1]">
                Arrastra o elige cualquier archivo de <strong>audio o video</strong> (.mp3, .wav,
                .ogg, .mp4, .webm, .mov, etc.). Se sumará a la lista automática.
              </p>
            </div>
            <button
              type="button"
              data-testid="upload-music-btn"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded border border-[#f5cf87]/75 bg-[#2a1f14] px-4 py-2 text-xs font-semibold text-[#ffe8ba] hover:bg-[#3b2b1b] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Subir Audio / Video</span>
            </button>
          </div>

          {/* Track List (Exclusively the 4 Official Videos + Uploaded Tracks) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#c99e52]">
                Espejo Gótico · {tracks.length} {tracks.length === 1 ? 'pista' : 'pistas'}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#8f9db3]">
                4 videos oficiales + tus audios/videos subidos
              </span>
            </div>

            <div className="space-y-1.5" data-testid="music-track-list">
              {tracks.map((track, idx) => {
                const active = track.id === activeTrackId;
                return (
                  <div
                    key={track.id}
                    className={`flex items-center justify-between gap-3 rounded border px-3 py-2 text-xs transition-colors ${
                      active
                        ? 'border-[#f5cf87]/85 bg-[#1b1720]'
                        : 'border-[#d4af72]/25 bg-[#14151d] hover:border-[#d4af72]/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(track.id)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span className="font-mono-tabular text-[11px] text-[#c99e52] w-5 shrink-0">
                        0{idx + 1}
                      </span>
                      {track.coverUrl && (
                        <img
                          src={track.coverUrl}
                          alt={track.title}
                          className="h-9 w-7 shrink-0 rounded-t-full border border-[#d4af72]/50 object-cover"
                        />
                      )}
                      <div className="flex flex-col items-start">
                        <span className="font-semibold text-[#f2ebe0]">
                          {track.source === 'media' ? '★ ' : ''}
                          {track.title}
                        </span>
                        <span className="text-[11px] text-[#9eb0c4]">
                          {track.subtitle || track.composer}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular text-[11px] text-[#72d4ff]">
                        {active ? (isPlaying ? 'En el Espejo' : 'En Espera') : 'Elegir'}
                      </span>
                      {track.source === 'custom' && (
                        <button
                          type="button"
                          aria-label={`Eliminar ${track.title}`}
                          onClick={() => onRemoveTrack(track.id)}
                          className="rounded p-1 text-[#b5ada0] hover:bg-white/10 hover:text-[#eb6a5e]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Tribute Wall */}
          <div className="rounded border border-[#b08d57]/35 bg-[#141319] p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[#f5cf87]">
              Muro de Mensajes para {BAND_DEDICATION.bandName}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = sanitizeTributeNote(draftNote);
                if (!cleaned) return;
                onSubmitTribute(cleaned);
                setDraftNote('');
              }}
            >
              <input
                type="text"
                value={draftNote}
                maxLength={140}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Deja un mensaje o dedicatoria para The Nocturnal Order..."
                className="flex-1 rounded border border-white/15 bg-[#0c0e13] px-3 py-1.5 text-xs text-[#f2ebe0] placeholder:text-[#787268] focus:border-[#5cc4ff] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded border border-[#5cc4ff]/50 bg-[#142536] px-3 py-1.5 text-xs font-semibold text-[#c7ebff] hover:bg-[#1c344d]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Enviar</span>
              </button>
            </form>
            {tributeNotes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {tributeNotes.slice(0, 4).map((note, idx) => (
                  <span
                    key={idx}
                    className="rounded border border-[#d4af72]/30 bg-[#1b1815] px-2.5 py-1 text-[11px] text-[#e8d9bd]"
                  >
                    “{note}”
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-white/15 bg-[#191c26] px-5 py-2 text-xs font-medium text-[#e6dfd5] hover:bg-[#232734]"
          >
            Cerrar Espejo
          </button>
        </div>
      </div>
    </div>
  );
};
