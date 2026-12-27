import React, { useEffect, useRef } from 'react';
import { gothicAudio } from '../audio/gothicAudio';
import { MirrorSceneTheme } from '../audio/mirrorVisualizer';

interface GothicMirrorCanvasProps {
  theme: MirrorSceneTheme;
  isPlaying: boolean;
  coverUrl?: string;
  expanded?: boolean;
}

interface BatState {
  x: number;
  y: number;
  vx: number;
  scale: number;
  phase: number;
  wingSpeed: number;
}

interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface BoltState {
  life: number;
  points: Array<{ x: number; y: number }>;
  color: string;
}

function createForkedBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  steps = 7,
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const edgeDamp = i === 0 || i === steps ? 0 : 1;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter * edgeDamp,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.4 * edgeDamp,
    });
  }
  return pts;
}

export const GothicMirrorCanvas: React.FC<GothicMirrorCanvasProps> = ({
  theme,
  isPlaying,
  coverUrl,
  expanded = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);
  const themeRef = useRef<MirrorSceneTheme>(theme);
  const playingRef = useRef<boolean>(isPlaying);

  themeRef.current = theme;
  playingRef.current = isPlaying;

  useEffect(() => {
    if (!coverUrl) {
      coverImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = coverUrl;
    img.onload = () => {
      coverImgRef.current = img;
    };
  }, [coverUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 37) % 62) / 100,
      r: 0.7 + ((i * 19) % 10) * 0.14,
      twinkle: i * 0.9,
    }));

    const bats: BatState[] = Array.from({ length: 7 }, (_, i) => ({
      x: (i * 0.17) % 1,
      y: 0.14 + (i % 4) * 0.08,
      vx: 0.045 + (i % 3) * 0.022,
      scale: 0.65 + (i % 3) * 0.25,
      phase: i * 1.4,
      wingSpeed: 7 + (i % 3) * 2.1,
    }));

    const particles: ParticleState[] = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 61) % 100) / 100,
      y: ((i * 89) % 100) / 100,
      vx: ((i % 5) - 2) * 0.012,
      vy: -(0.025 + (i % 4) * 0.016),
      size: 1.2 + (i % 3) * 0.9,
      alpha: 0.25 + (i % 5) * 0.12,
      phase: i * 0.7,
    }));

    let lightningBolt: BoltState | null = null;
    let lightningCooldown = 0.6;
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const w = canvas.width;
      const h = canvas.height;
      if (w <= 0 || h <= 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const activeTheme = themeRef.current;
      const activePlay = playingRef.current;
      const audio = gothicAudio.getAudioTelemetry(elapsed);
      const energyBoost = activePlay ? audio.energy : audio.energy * 0.45;

      // 1. Sky Background
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (activeTheme === 'voltaic_lab') {
        skyGrad.addColorStop(0, '#050816');
        skyGrad.addColorStop(0.55, '#0b132b');
        skyGrad.addColorStop(1, '#140f26');
      } else if (activeTheme === 'crypt_specters') {
        skyGrad.addColorStop(0, '#04090b');
        skyGrad.addColorStop(0.55, '#0a1c20');
        skyGrad.addColorStop(1, '#090b10');
      } else {
        skyGrad.addColorStop(0, '#05050b');
        skyGrad.addColorStop(0.52, '#130b16');
        skyGrad.addColorStop(1, '#09070b');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Subtle Veiled Cover Artwork Reflection
      const cover = coverImgRef.current;
      if (cover && cover.complete && cover.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = activePlay ? 0.14 + audio.mid * 0.09 : 0.2;
        const imgAspect = cover.naturalWidth / cover.naturalHeight;
        const canAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (imgAspect > canAspect) {
          dh = h;
          dw = h * imgAspect;
          dx = (w - dw) * 0.5;
        } else {
          dw = w;
          dh = w / imgAspect;
          dy = (h - dh) * 0.3;
        }
        ctx.drawImage(cover, dx, dy, dw, dh);
        ctx.restore();
      }

      // 3. Stars
      for (const s of stars) {
        const alpha =
          (0.28 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + s.twinkle))) *
          (0.65 + energyBoost * 0.45);
        ctx.fillStyle = `rgba(235, 240, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r * (w / 520), 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Central Moon / Galvanic Halo
      const moonX = w * 0.5;
      const moonY = h * 0.31;
      const moonR = Math.min(w, h) * (0.135 + audio.bass * 0.025);

      const haloColor =
        activeTheme === 'voltaic_lab'
          ? `rgba(114, 212, 255, ${(0.22 + audio.energy * 0.32).toFixed(3)})`
          : activeTheme === 'crypt_specters'
            ? `rgba(99, 210, 186, ${(0.2 + audio.energy * 0.28).toFixed(3)})`
            : `rgba(217, 72, 72, ${(0.22 + audio.bass * 0.34).toFixed(3)})`;

      const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 2.9);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 2.9, 0, Math.PI * 2);
      ctx.fill();

      // Moon disc
      const discGrad = ctx.createRadialGradient(
        moonX - moonR * 0.25,
        moonY - moonR * 0.25,
        moonR * 0.1,
        moonX,
        moonY,
        moonR,
      );
      if (activeTheme === 'voltaic_lab') {
        discGrad.addColorStop(0, '#eef9ff');
        discGrad.addColorStop(1, '#5cc4ff');
      } else if (activeTheme === 'crypt_specters') {
        discGrad.addColorStop(0, '#ebfff9');
        discGrad.addColorStop(1, '#63d2ba');
      } else {
        discGrad.addColorStop(0, '#fff4df');
        discGrad.addColorStop(0.78, '#e8d2ae');
        discGrad.addColorStop(1, '#a95c4d');
      }
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      // 5. Theme-Specific Architecture & Phenomena
      lightningCooldown -= dt;
      if (
        activePlay &&
        lightningCooldown <= 0 &&
        ((activeTheme === 'castle_storm' && audio.bass > 0.56) ||
          (activeTheme === 'voltaic_lab' && audio.treble > 0.38))
      ) {
        if (activeTheme === 'voltaic_lab') {
          const fromLeft = Math.random() > 0.5;
          lightningBolt = {
            life: 0.22,
            color: Math.random() > 0.4 ? '#8ce4ff' : '#c084fc',
            points: createForkedBolt(
              fromLeft ? w * 0.17 : w * 0.83,
              h * 0.34,
              moonX + (Math.random() - 0.5) * moonR * 0.6,
              moonY + (Math.random() - 0.5) * moonR * 0.5,
              w * 0.045,
              8,
            ),
          };
          lightningCooldown = 0.14 + Math.random() * 0.25;
        } else {
          const bx = w * (0.2 + Math.random() * 0.6);
          lightningBolt = {
            life: 0.24,
            color: '#f5e7ff',
            points: createForkedBolt(bx, 0, bx + (Math.random() - 0.5) * w * 0.18, h * 0.64, w * 0.06, 8),
          };
          lightningCooldown = 1.2 + Math.random() * 1.4;
        }
      }

      if (lightningBolt && lightningBolt.life > 0) {
        lightningBolt.life -= dt;
        const flashAlpha = Math.max(0, Math.min(1, lightningBolt.life * 4.5));
        if (activeTheme === 'castle_storm') {
          ctx.fillStyle = `rgba(215, 225, 255, ${(flashAlpha * 0.14).toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.save();
        ctx.strokeStyle = lightningBolt.color;
        ctx.globalAlpha = flashAlpha;
        ctx.lineWidth = Math.max(1.5, w * 0.0045);
        ctx.shadowColor = lightningBolt.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        lightningBolt.points.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      if (activeTheme === 'voltaic_lab') {
        // Two flanking Tesla towers
        const drawCoil = (cx: number) => {
          const baseY = h * 0.88;
          const topY = h * 0.34;
          ctx.fillStyle = '#181c2b';
          ctx.fillRect(cx - w * 0.025, topY + h * 0.03, w * 0.05, baseY - topY);
          ctx.strokeStyle = '#72d4ff';
          ctx.lineWidth = Math.max(1.5, w * 0.003);
          for (let ry = topY + h * 0.05; ry < baseY - h * 0.08; ry += h * 0.045) {
            ctx.beginPath();
            ctx.moveTo(cx - w * 0.035, ry);
            ctx.lineTo(cx + w * 0.035, ry);
            ctx.stroke();
          }
          // Toroid ring
          ctx.fillStyle = '#b08d57';
          ctx.beginPath();
          ctx.ellipse(cx, topY, w * 0.055, h * 0.028, 0, 0, Math.PI * 2);
          ctx.fill();
        };
        drawCoil(w * 0.17);
        drawCoil(w * 0.83);
      } else {
        // Gothic Cathedral Silhouettes & Spires
        ctx.fillStyle = '#07080d';
        const horizon = h * 0.78;
        ctx.fillRect(0, horizon, w, h - horizon);

        const spires = [
          { x: 0.08, bw: 0.09, th: 0.32 },
          { x: 0.21, bw: 0.11, th: 0.44 },
          { x: 0.48, bw: 0.16, th: 0.48 },
          { x: 0.76, bw: 0.12, th: 0.42 },
          { x: 0.9, bw: 0.1, th: 0.34 },
        ];
        spires.forEach((sp, idx) => {
          const sx = sp.x * w;
          const sw = sp.bw * w;
          const sh = sp.th * h;
          ctx.fillStyle = '#090a11';
          ctx.fillRect(sx - sw * 0.5, horizon - sh * 0.55, sw, sh * 0.55 + h * 0.05);
          ctx.beginPath();
          ctx.moveTo(sx - sw * 0.56, horizon - sh * 0.55);
          ctx.lineTo(sx, horizon - sh);
          ctx.lineTo(sx + sw * 0.56, horizon - sh * 0.55);
          ctx.closePath();
          ctx.fill();

          // Glowing Gothic stained window inside spire
          if (idx === 1 || idx === 2 || idx === 3) {
            const winGlow = 0.35 + energyBoost * 0.6;
            ctx.fillStyle =
              activeTheme === 'crypt_specters'
                ? `rgba(99, 210, 186, ${winGlow.toFixed(3)})`
                : `rgba(217, 72, 72, ${winGlow.toFixed(3)})`;
            const ww = sw * 0.26;
            const wh = sh * 0.22;
            const wx = sx - ww * 0.5;
            const wy = horizon - sh * 0.42;
            ctx.beginPath();
            ctx.arc(sx, wy + ww * 0.5, ww * 0.5, Math.PI, 0);
            ctx.lineTo(wx + ww, wy + wh);
            ctx.lineTo(wx, wy + wh);
            ctx.closePath();
            ctx.fill();
          }
        });
      }

      // 6. Flying Bats (castle_storm & crypt_specters)
      if (activeTheme !== 'voltaic_lab') {
        const speedFactor = activePlay ? 1 + audio.energy * 0.85 : 0.45;
        for (const bat of bats) {
          bat.x += bat.vx * dt * speedFactor;
          if (bat.x > 1.1) bat.x = -0.1;
          const bx = bat.x * w;
          const by = (bat.y + Math.sin(elapsed * 2 + bat.phase) * 0.025) * h;
          const flap = Math.sin(elapsed * bat.wingSpeed + bat.phase);
          const span = Math.min(w, h) * 0.036 * bat.scale;

          ctx.save();
          ctx.translate(bx, by);
          ctx.fillStyle = '#07060a';
          ctx.strokeStyle = '#1b141e';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-span * 0.5, -span * 0.7 * flap, -span, -span * 0.18 * flap);
          ctx.quadraticCurveTo(-span * 0.45, span * 0.24, 0, span * 0.18);
          ctx.quadraticCurveTo(span * 0.45, span * 0.24, span, -span * 0.18 * flap);
          ctx.quadraticCurveTo(span * 0.5, -span * 0.7 * flap, 0, 0);
          ctx.fill();
          ctx.restore();
        }
      }

      // 7. Rolling Mist & Floating Embers / Wisps
      for (const p of particles) {
        p.y += p.vy * dt * (activePlay ? 1 + audio.energy * 1.4 : 0.45);
        p.x += (p.vx + Math.sin(elapsed * 1.5 + p.phase) * 0.01) * dt;
        if (p.y < -0.05) {
          p.y = 1.04;
          p.x = (p.x + 0.37) % 1;
        }
        const pa = p.alpha * (0.55 + energyBoost * 0.75);
        ctx.fillStyle =
          activeTheme === 'voltaic_lab'
            ? `rgba(125, 225, 255, ${pa.toFixed(3)})`
            : activeTheme === 'crypt_specters'
              ? `rgba(110, 235, 200, ${pa.toFixed(3)})`
              : `rgba(245, 207, 135, ${pa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size * (w / 460), 0, Math.PI * 2);
        ctx.fill();
      }

      // Volumetric low mist gradient
      const mistGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
      mistGrad.addColorStop(0, 'rgba(10, 12, 18, 0)');
      mistGrad.addColorStop(
        0.7,
        activeTheme === 'crypt_specters'
          ? `rgba(45, 115, 105, ${(0.18 + audio.bass * 0.14).toFixed(3)})`
          : `rgba(120, 42, 48, ${(0.12 + audio.bass * 0.14).toFixed(3)})`,
      );
      mistGrad.addColorStop(1, 'rgba(6, 7, 11, 0.92)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, h * 0.65, w, h * 0.35);

      // 8. Gothic Organ-Pipe Frequency Equalizer along mirror base
      const barCount = audio.bars.length;
      const barAreaW = w * 0.72;
      const startX = (w - barAreaW) * 0.5;
      const stepW = barAreaW / barCount;
      const baseLineY = h * 0.87;
      for (let i = 0; i < barCount; i++) {
        const amp = audio.bars[i] || 0.1;
        const bh = amp * h * 0.16;
        const bx = startX + i * stepW + stepW * 0.2;
        const bw = Math.max(2, stepW * 0.6);

        const barGrad = ctx.createLinearGradient(0, baseLineY - bh, 0, baseLineY);
        if (activeTheme === 'voltaic_lab') {
          barGrad.addColorStop(0, '#9ee6ff');
          barGrad.addColorStop(1, 'rgba(92, 196, 255, 0.22)');
        } else if (activeTheme === 'crypt_specters') {
          barGrad.addColorStop(0, '#7df0d4');
          barGrad.addColorStop(1, 'rgba(99, 210, 186, 0.2)');
        } else {
          barGrad.addColorStop(0, '#f5cf87');
          barGrad.addColorStop(0.5, '#d94848');
          barGrad.addColorStop(1, 'rgba(217, 72, 72, 0.15)');
        }
        ctx.fillStyle = barGrad;
        ctx.fillRect(bx, baseLineY - bh, bw, bh);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="gothic-mirror-canvas"
      className={`block w-full cursor-pointer transition-all ${
        expanded ? 'h-72 sm:h-80' : 'h-56 sm:h-64'
      }`}
    />
  );
};
