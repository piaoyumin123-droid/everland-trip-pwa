import { useEffect, useRef } from 'react';

type ParticleShape = 'star' | 'heart' | 'dot';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  rotation: number;
  vRot: number;
  color: string;
  shape: ParticleShape;
}

const PALETTE = ['#1C1D20', '#A85D63', '#C6A47E', '#686F7C'];

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const dist = i % 2 === 0 ? r : r * 0.34;
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.55, -s * 0.25, -s * 1.05, s * 0.25, 0, s * 1.05);
  ctx.bezierCurveTo(s * 1.05, s * 0.25, s * 0.55, -s * 0.25, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
}

// 全局高清 Canvas 2D 纯净粒子点击特效（无圆环）：3 种模式轮换（星芒 / 烟熏玫瑰爱心 / 香槟微尘）
export function ClickEffectLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const particles: Particle[] = [];
    let modeIndex = 0;
    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'star') {
          drawFourPointStar(ctx, p.size);
        } else if (p.shape === 'heart') {
          drawMiniHeart(ctx, p.size * 0.88);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const spawnBurst = (x: number, y: number) => {
      const mode = modeIndex % 3;
      modeIndex += 1;

      const count = 15;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 2.2 + Math.random() * 3.5;
        let shape: ParticleShape = 'dot';
        if (mode === 0) shape = i % 2 === 0 ? 'star' : 'dot';
        else if (mode === 1) shape = i % 2 === 0 ? 'heart' : 'dot';
        else shape = i % 3 === 0 ? 'star' : 'dot';

        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (mode === 2 ? 1.8 : 0.6),
          size: 4.5 + Math.random() * 4.5,
          alpha: 0.95,
          decay: 0.022 + Math.random() * 0.012,
          gravity: mode === 2 ? -0.02 : 0.08,
          drag: 0.94,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          color: PALETTE[i % PALETTE.length],
          shape,
        });
      }

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      spawnBurst(e.clientX, e.clientY);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none select-none"
    />
  );
}
