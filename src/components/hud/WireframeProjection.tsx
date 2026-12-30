import { useEffect, useRef } from 'react';
import type { ProjectionPoint } from '../../types';

interface WireframeProjectionProps {
  completionPct: number;
  etaSeconds: number;
  status: 'idle' | 'running' | 'completed' | 'error';
  trend: ProjectionPoint[];
  reduced?: boolean;
}

const NODE_COORDS = [
  { x: 0, y: -0.78, z: 0.1 },
  { x: 0.72, y: -0.24, z: 0.48 },
  { x: -0.72, y: -0.24, z: 0.44 },
  { x: 0.48, y: 0.62, z: -0.42 },
  { x: -0.48, y: 0.62, z: -0.46 },
  { x: 0.0, y: 0.02, z: 0.85 },
  { x: 0.0, y: 0.0, z: -0.82 },
  { x: 0.68, y: -0.22, z: -0.5 },
  { x: -0.68, y: -0.22, z: -0.5 },
];

const EDGES: Array<[number, number]> = [
  [0, 1], [0, 2], [0, 5], [0, 6], [0, 7], [0, 8],
  [1, 3], [1, 5], [1, 7],
  [2, 4], [2, 5], [2, 8],
  [3, 4], [3, 6], [3, 7],
  [4, 6], [4, 8],
  [5, 3], [5, 4],
  [7, 8],
];

export function WireframeProjection({
  completionPct,
  etaSeconds,
  status,
  trend,
  reduced = false,
}: WireframeProjectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef(status);
  const pctRef = useRef(completionPct);

  useEffect(() => {
    statusRef.current = status;
    pctRef.current = completionPct;
  }, [status, completionPct]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let angle = 0.4;
    // Explicit 60 Hz frame pacing (16.67ms cadence) for steady smoothness on 60Hz displays
    const FRAME_MS = 1000 / 60;

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (!reduced && now - lastDraw < FRAME_MS * 0.92) return;
      const dt = lastDraw ? Math.min(0.05, (now - lastDraw) / 1000) : 1 / 60;
      lastDraw = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(160, Math.round(rect.width * dpr));
      const targetH = Math.max(140, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 + 2;
      const radius = Math.min(w, h) * 0.34;

      if (!reduced) {
        angle += dt * (statusRef.current === 'running' ? 0.95 : 0.32);
      }

      const cosY = Math.cos(angle);
      const sinY = Math.sin(angle);
      const tilt = 0.28;
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);

      // Subtle holographic ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(75, 214, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active arc sweep reflecting completion %
      const sweepEnd = -Math.PI / 2 + (Math.max(4, pctRef.current) / 100) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, -Math.PI / 2, sweepEnd);
      ctx.strokeStyle = statusRef.current === 'running' ? '#F09D58' : '#4BD6FF';
      ctx.lineWidth = 2;
      ctx.stroke();

      const projected = NODE_COORDS.map((pt) => {
        const x1 = pt.x * cosY + pt.z * sinY;
        const z1 = -pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;
        const persp = 2.6 / (2.6 - z2 * 0.55);
        return {
          x: cx + x1 * radius * persp,
          y: cy + y2 * radius * persp,
          z: z2,
        };
      });

      // Draw wireframe edges
      for (const [a, b] of EDGES) {
        const pa = projected[a];
        const pb = projected[b];
        const depthAlpha = Math.max(0.16, Math.min(0.68, 0.36 + (pa.z + pb.z) * 0.18));
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = `rgba(75, 214, 255, ${depthAlpha.toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Draw glowing vertices
      projected.forEach((p, idx) => {
        const isCore = idx === 5 || idx === 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isCore ? 3.5 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = isCore ? '#F09D58' : '#E8F7FF';
        ctx.fill();
      });

      ctx.restore();
      if (reduced) {
        window.cancelAnimationFrame(rafId);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduced]);

  // SVG progress trend path
  const safeTrend = trend.length >= 2 ? trend : [
    { step: 0, completion: 0, label: 'Start' },
    { step: 1, completion: Math.max(8, completionPct), label: 'Now' },
  ];
  const chartW = 260;
  const chartH = 58;
  const padX = 8;
  const padY = 6;
  const points = safeTrend.map((pt, i) => {
    const x = padX + (i / Math.max(1, safeTrend.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (Math.max(0, Math.min(100, pt.completion)) / 100) * (chartH - padY * 2);
    return { x, y, pt };
  });
  const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${chartH - padY} L ${points[0].x.toFixed(1)} ${chartH - padY} Z`;

  const statusText =
    status === 'running'
      ? 'Projecting Live'
      : status === 'completed'
        ? 'Complete'
        : status === 'error'
          ? 'Attention Needed'
          : 'Standby';

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="relative h-36 w-full sm:h-40">
        <canvas
          ref={canvasRef}
          data-testid="holographic-wireframe-canvas"
          className="h-full w-full block"
          aria-label="Holographic wireframe node projection"
        />
        <div className="pointer-events-none absolute top-0 left-0 text-[11px] font-medium text-[#E8F7FF]/75 tabular-nums">
          60 Hz Locked
        </div>
        <div className="pointer-events-none absolute top-0 right-0 text-[11px] font-semibold text-[#F09D58]">
          {statusText}
        </div>
      </div>

      <div className="border-t border-[#4BD6FF]/15 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[#E8F7FF]/70">Progress Trend</span>
          <span className="font-mono text-[11px] text-[#4BD6FF] tabular-nums">
            {completionPct}% · ETA {etaSeconds > 0 ? `${etaSeconds}s` : '0s'}
          </span>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-[58px] w-full" role="img" aria-label="Task completion trend chart">
          <defs>
            <linearGradient id="hudTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4BD6FF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#4BD6FF" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1={padX} y1={chartH - padY} x2={chartW - padX} y2={chartH - padY} stroke="rgba(75,214,255,0.2)" strokeWidth="1" />
          <line x1={padX} y1={chartH / 2} x2={chartW - padX} y2={chartH / 2} stroke="rgba(75,214,255,0.1)" strokeDasharray="3 4" strokeWidth="1" />
          <path d={areaD} fill="url(#hudTrendFill)" />
          <path d={lineD} fill="none" stroke="#4BD6FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={i === points.length - 1 ? 3.2 : 2}
              fill={i === points.length - 1 ? '#F09D58' : '#E8F7FF'}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
