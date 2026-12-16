import { useEffect, useRef } from 'react';

interface StarNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  color: string;
  isCrossStar: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  color: string;
}

interface FireworkSpark {
  x: number;
  y: number;
  trail: Array<{ x: number; y: number }>;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

const STAR_COLORS = ['#C99A5B', '#B55B64', '#5E7494', '#FFFFFF'];
const FIREWORK_COLORS = ['#B55B64', '#C99A5B', '#5E7494', '#8E6C88'];

function drawCrossStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const dist = i % 2 === 0 ? r : r * 0.26;
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// 格雷系大尺度浪漫星空：双层长尾大烟花 + 160~260px 长尾流星 + 呼吸大星芒
export function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // 48 颗星空，其中 12 颗为 5.5~9.5px 明显四角星芒
    const stars: StarNode[] = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.06 - Math.random() * 0.16,
      radius: i < 12 ? 5.5 + Math.random() * 4.0 : 1.5 + Math.random() * 2.0,
      alpha: 0.42 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      color: STAR_COLORS[i % STAR_COLORS.length],
      isCrossStar: i < 12,
    }));

    const meteors: ShootingStar[] = [];
    const fireworks: FireworkSpark[] = [];

    const spawnMeteor = () => {
      const fromRight = Math.random() > 0.4;
      const startX = fromRight ? width * (0.4 + Math.random() * 0.6) : width * Math.random() * 0.5;
      const startY = height * (0.03 + Math.random() * 0.3);
      const speed = 7.2 + Math.random() * 3.8;
      const angle = fromRight ? Math.PI * 0.77 : Math.PI * 0.23;
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 160 + Math.random() * 100,
        alpha: 0.95,
        color: Math.random() > 0.5 ? '#C99A5B' : '#B55B64',
      });
    };

    const spawnSingleFirework = () => {
      const cx = width * (0.14 + Math.random() * 0.72);
      const cy = height * (0.12 + Math.random() * 0.42);
      const outerColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      const innerColor = FIREWORK_COLORS[(FIREWORK_COLORS.indexOf(outerColor) + 1) % FIREWORK_COLORS.length];

      // 外层大花环（28 颗，大半径 220~340px 绽放）
      for (let i = 0; i < 28; i++) {
        const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.16;
        const speed = 3.4 + Math.random() * 3.4;
        fireworks.push({
          x: cx,
          y: cy,
          trail: [{ x: cx, y: cy }],
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.92,
          decay: 0.0085 + Math.random() * 0.006,
          color: i % 4 === 0 ? '#FFFFFF' : outerColor,
          size: 2.6 + Math.random() * 1.4,
        });
      }

      // 内层花蕊（16 颗）
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.2;
        const speed = 1.4 + Math.random() * 1.3;
        fireworks.push({
          x: cx,
          y: cy,
          trail: [{ x: cx, y: cy }],
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.9,
          decay: 0.011 + Math.random() * 0.006,
          color: innerColor,
          size: 2.2 + Math.random() * 1.0,
        });
      }
    };

    const spawnFirework = () => {
      spawnSingleFirework();
      if (Math.random() < 0.35) {
        setTimeout(spawnSingleFirework, 260);
      }
    };

    let nextMeteorAt = 600;
    let nextFireworkAt = 400;
    let rafId = 0;

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      if (time >= nextMeteorAt) {
        spawnMeteor();
        nextMeteorAt = time + 1800 + Math.random() * 1400;
      }
      if (time >= nextFireworkAt) {
        spawnFirework();
        nextFireworkAt = time + 2200 + Math.random() * 1600;
      }

      // 绘制星空与大星芒
      for (const s of stars) {
        s.x += s.vx + Math.sin(time * 0.0006 + s.phase) * 0.08;
        s.y += s.vy;
        if (s.y < -12) {
          s.y = height + 12;
          s.x = Math.random() * width;
        }
        if (s.x < -12) s.x = width + 12;
        if (s.x > width + 12) s.x = -12;

        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.002 + s.phase));
        ctx.save();
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.color;
        if (s.isCrossStar) {
          drawCrossStar(ctx, s.x, s.y, s.radius);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 绘制长尾大流星 + 十字星芒光头
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.alpha -= 0.012;

        const norm = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / norm) * m.length;
        const tailY = m.y - (m.vy / norm) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, m.color);
        grad.addColorStop(0.35, m.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.save();
        ctx.globalAlpha = Math.max(0, m.alpha);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 10;
        drawCrossStar(ctx, m.x, m.y, 5.5);
        ctx.restore();

        if (m.alpha <= 0.02 || m.y > height + 80) {
          meteors.splice(i, 1);
        }
      }

      // 绘制大号双层长尾烟花
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const f = fireworks[i];
        f.vx *= 0.962;
        f.vy = f.vy * 0.962 + 0.042;
        f.x += f.vx;
        f.y += f.vy;
        f.trail.push({ x: f.x, y: f.y });
        if (f.trail.length > 7) f.trail.shift();
        f.alpha -= f.decay;

        if (f.alpha <= 0.02) {
          fireworks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.strokeStyle = f.color;
        ctx.lineWidth = f.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 8;

        ctx.beginPath();
        for (let j = 0; j < f.trail.length; j++) {
          const pt = f.trail[j];
          if (j === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#EAEBED]"
    >
      {/* 4 团大幅度丝绸柔光流体 */}
      <div
        className="animate-ambient-1 absolute -top-24 -left-24 w-[360px] h-[360px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255, 255, 255, 0.92) 0%, transparent 68%)' }}
      />
      <div
        className="animate-ambient-2 absolute top-1/4 -right-24 w-[340px] h-[340px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(213, 180, 185, 0.52) 0%, transparent 68%)' }}
      />
      <div
        className="animate-ambient-3 absolute -bottom-24 left-1/5 w-[360px] h-[360px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(185, 199, 194, 0.56) 0%, transparent 68%)' }}
      />
      <div
        className="animate-ambient-4 absolute top-1/2 left-1/3 w-[280px] h-[280px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(197, 203, 216, 0.64) 0%, transparent 70%)' }}
      />

      {/* 星空、长尾流星与双层大烟花 Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
