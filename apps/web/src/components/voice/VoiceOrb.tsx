'use client';
import { useEffect, useRef } from 'react';
import { VoiceState } from '@/hooks/useVoice';

interface VoiceOrbProps {
  state: VoiceState;
  onClick?: () => void;
  size?: number;
}

export function VoiceOrb({ state, onClick, size = 120 }: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = size * 0.32;

    function getStateConfig() {
      switch (state) {
        case 'listening':
          return {
            primaryColor: '#6366f1', secondaryColor: '#8b5cf6',
            glowColor: 'rgba(99,102,241,0.4)', pulseSpeed: 0.04,
            waveAmplitude: 12, numRings: 3, ringOpacity: 0.3,
          };
        case 'thinking':
          return {
            primaryColor: '#f59e0b', secondaryColor: '#ef4444',
            glowColor: 'rgba(245,158,11,0.4)', pulseSpeed: 0.08,
            waveAmplitude: 6, numRings: 2, ringOpacity: 0.25,
          };
        case 'speaking':
          return {
            primaryColor: '#10b981', secondaryColor: '#06b6d4',
            glowColor: 'rgba(16,185,129,0.5)', pulseSpeed: 0.06,
            waveAmplitude: 18, numRings: 4, ringOpacity: 0.2,
          };
        case 'error':
          return {
            primaryColor: '#ef4444', secondaryColor: '#f97316',
            glowColor: 'rgba(239,68,68,0.4)', pulseSpeed: 0.05,
            waveAmplitude: 4, numRings: 2, ringOpacity: 0.2,
          };
        default: // idle
          return {
            primaryColor: '#6366f1', secondaryColor: '#a855f7',
            glowColor: 'rgba(99,102,241,0.2)', pulseSpeed: 0.02,
            waveAmplitude: 3, numRings: 2, ringOpacity: 0.15,
          };
      }
    }

    function drawOrb(t: number) {
      ctx.clearRect(0, 0, size, size);
      const cfg = getStateConfig();

      // Outer glow rings
      for (let i = cfg.numRings; i >= 1; i--) {
        const ringRadius = baseRadius + i * 16 + Math.sin(t * cfg.pulseSpeed * 60 + i) * 4;
        const gradient = ctx.createRadialGradient(cx, cy, ringRadius * 0.5, cx, cy, ringRadius);
        gradient.addColorStop(0, 'transparent');
        gradient.addColorStop(1, cfg.glowColor.replace('0.4', `${cfg.ringOpacity / i}`));
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      }

      // Animated wavy blob
      const numPoints = 64;
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const angle = (i / numPoints) * Math.PI * 2;
        const wave1 = Math.sin(angle * 3 + t * cfg.pulseSpeed * 60) * cfg.waveAmplitude;
        const wave2 = Math.cos(angle * 5 - t * cfg.pulseSpeed * 40) * (cfg.waveAmplitude * 0.5);
        const r = baseRadius + wave1 + wave2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();

      // Orb gradient fill
      const orbGrad = ctx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, baseRadius + cfg.waveAmplitude);
      orbGrad.addColorStop(0, '#ffffff33');
      orbGrad.addColorStop(0.4, cfg.primaryColor);
      orbGrad.addColorStop(1, cfg.secondaryColor);
      ctx.fillStyle = orbGrad;
      ctx.fill();

      // Inner highlight
      const highlightGrad = ctx.createRadialGradient(cx - 15, cy - 15, 2, cx, cy, baseRadius * 0.6);
      highlightGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
      highlightGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = highlightGrad;
      ctx.fill();

      // State icon overlay (spinning dots for thinking)
      if (state === 'thinking') {
        for (let i = 0; i < 3; i++) {
          const angle = (i / 3) * Math.PI * 2 + t * 0.05 * 60;
          const dx = cx + Math.cos(angle) * 16;
          const dy = cy + Math.sin(angle) * 16;
          ctx.beginPath();
          ctx.arc(dx, dy, 4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fill();
        }
      }

      // Mic icon for idle/listening (small center dot)
      if (state === 'idle' || state === 'listening') {
        ctx.beginPath();
        ctx.arc(cx, cy, state === 'listening' ? 8 : 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fill();
      }
    }

    function animate() {
      timeRef.current++;
      drawOrb(timeRef.current);
      animFrameRef.current = requestAnimationFrame(animate);
    }

    animate();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [state, size]);

  return (
    <div
      className="relative flex items-center justify-center cursor-pointer select-none"
      style={{ width: size, height: size }}
      onClick={onClick}
      role="button"
      aria-label={`Voice assistant - ${state}`}
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="rounded-full drop-shadow-2xl"
      />
      {/* Subtle outer ring pulse */}
      <div
        className="absolute inset-0 rounded-full animate-ping opacity-20"
        style={{
          background: state === 'listening'
            ? 'radial-gradient(circle, #6366f1, transparent)'
            : state === 'speaking'
            ? 'radial-gradient(circle, #10b981, transparent)'
            : 'transparent',
          animationDuration: state === 'idle' ? '3s' : '1s',
        }}
      />
    </div>
  );
}
