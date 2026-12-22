import React, { useEffect, useRef } from 'react';
import { onVisualEvent, type VisualEventPayload } from '../../visual/visualEvents';

export type EffectKind = 'sparks' | 'smoke' | 'dust' | 'confetti' | 'flash';

interface Particle {
  kind: EffectKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  color: string;
}

export interface EffectsCanvasProps {
  enabled: boolean;
  maxParticles?: number;
  flashEnabled?: boolean;
  className?: string;
}

/**
 * Reusable 2D Canvas particle effects layer (sparks, smoke, dust, confetti, flashes).
 * Uses runtime-generated radial soft sprite canvas texture, zero SVG, and adapts to
 * the active visual quality tier + prefers-reduced-motion / reduceFlashes settings.
 */
export const EffectsCanvas: React.FC<EffectsCanvasProps> = ({
  enabled,
  maxParticles = 90,
  flashEnabled = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const flashAlphaRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || maxParticles <= 0 || typeof window === 'undefined') {
      particlesRef.current = [];
      flashAlphaRef.current = 0;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Runtime-generated soft radial glow sprite
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 32, 32);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTs = performance.now();

    const runLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);

      if (flashAlphaRef.current > 0.005) {
        ctx.fillStyle = `rgba(255, 248, 224, ${flashAlphaRef.current.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        flashAlphaRef.current *= Math.pow(0.04, dt);
      } else {
        flashAlphaRef.current = 0;
      }

      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        const progress = p.life / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'confetti') {
          p.vy += 150 * dt;
          p.vx *= 0.99;
          p.rotation += p.vRot * dt;
        } else if (p.kind === 'sparks') {
          p.vy += 260 * dt;
        } else {
          p.size += 18 * dt;
          p.vx *= 0.97;
        }

        const fade = Math.max(0, 1 - progress);
        ctx.save();
        ctx.globalAlpha = p.alpha * fade;
        if (p.kind === 'confetti') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        } else if (p.kind === 'sparks') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.2, p.size * fade), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.restore();
        alive.push(p);
      }
      particlesRef.current = alive;

      if (alive.length > 0 || flashAlphaRef.current > 0.005) {
        rafRef.current = requestAnimationFrame(runLoop);
      } else {
        rafRef.current = null;
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        lastTs = performance.now();
        rafRef.current = requestAnimationFrame(runLoop);
      }
    };

    const spawn = (kind: EffectKind, event: VisualEventPayload) => {
      const rect = canvas.getBoundingClientRect();
      const ox = (event.x ?? 0.5) * rect.width;
      const oy = (event.y ?? 0.32) * rect.height;
      const power = event.intensity ?? 0.75;
      const palette = ['#E5A93C', '#F8FAFC', '#38BDF8', '#DC2626', '#10B981'];

      if (kind === 'flash') {
        if (flashEnabled) {
          flashAlphaRef.current = Math.min(0.28, 0.22 * power);
          ensureLoop();
        }
        return;
      }

      const count = Math.min(
        Math.max(4, Math.round((kind === 'confetti' ? 36 : 18) * power)),
        maxParticles - particlesRef.current.length
      );
      if (count <= 0) return;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed =
          kind === 'confetti'
            ? 85 + Math.random() * 190
            : kind === 'sparks'
            ? 70 + Math.random() * 180
            : 25 + Math.random() * 55;
        particlesRef.current.push({
          kind,
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy:
            kind === 'confetti'
              ? -120 - Math.random() * 140
              : Math.sin(angle) * speed - (kind === 'smoke' ? 40 : 20),
          size: kind === 'smoke' || kind === 'dust' ? 28 + Math.random() * 24 : 4 + Math.random() * 4,
          alpha: kind === 'smoke' || kind === 'dust' ? 0.16 : 0.92,
          life: 0,
          maxLife: kind === 'confetti' ? 1.4 + Math.random() * 0.6 : 0.65 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          color: event.color ?? palette[i % palette.length],
        });
      }
      ensureLoop();
    };

    const unsubs = [
      onVisualEvent('fx:confetti', (e) => spawn('confetti', e)),
      onVisualEvent('fx:sparks', (e) => spawn('sparks', e)),
      onVisualEvent('fx:smoke', (e) => spawn('smoke', e)),
      onVisualEvent('fx:burst', (e) => {
        spawn('sparks', e);
        spawn('flash', e);
      }),
      onVisualEvent('title:celebration', (e) => {
        spawn('confetti', { ...e, intensity: 1 });
        spawn('flash', { ...e, intensity: 0.7 });
      }),
      onVisualEvent('show:entrance', (e) => spawn('smoke', { ...e, intensity: e.intensity ?? 0.7 })),
      onVisualEvent('show:impact', (e) => spawn('sparks', { ...e, intensity: e.intensity ?? 0.75 })),
      onVisualEvent('show:finisher', (e) => {
        spawn('sparks', { ...e, intensity: 1 });
        spawn('flash', { ...e, intensity: e.intensity ?? 0.65 });
      }),
      onVisualEvent('show:count', (e) => spawn('sparks', { ...e, intensity: e.label === '3' ? 1 : 0.4 })),
      onVisualEvent('contract:stamp', (e) => spawn('sparks', { ...e, intensity: 0.65, color: '#E5A93C' })),
    ];

    return () => {
      window.removeEventListener('resize', resize);
      unsubs.forEach((fn) => fn());
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [enabled, maxParticles, flashEnabled]);

  if (!enabled || maxParticles <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="effects-canvas"
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full pointer-events-none z-[65] ${className}`.trim()}
    />
  );
};
