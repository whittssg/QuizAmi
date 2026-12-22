import { useMemo } from 'react';
import type { AmbientEffect as AmbientEffectType } from '@/types';

interface Props {
  effect?: AmbientEffectType | null;
  bgImage?: string | null;
}

const PARTICLE_COUNT = 22;

/**
 * Lightweight CSS-only ambient particles (snow, sparkles, embers) and optional
 * quiz background image with a readable theme scrim. Automatically disabled for
 * users with `prefers-reduced-motion: reduce`.
 */
export function AmbientEffect({ effect, bgImage }: Props) {
  const particles = useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const left = ((i * 37) % 100) + (i % 3);
      const size = effect === 'snow' ? 4 + (i % 5) * 2 : effect === 'sparkles' ? 4 + (i % 4) * 2 : 3 + (i % 4) * 2;
      const duration = effect === 'sparkles' ? 2.6 + (i % 5) * 0.8 : 9 + (i % 6) * 2.2;
      const delay = -((i * 1.37) % duration);
      const drift = (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 14);
      const top = effect === 'sparkles' ? `${(i * 29) % 100}%` : undefined;
      return { id: i, left: `${Math.min(98, left)}%`, size, duration, delay, drift, top };
    });
  }, [effect]);

  const showParticles = effect && effect !== 'none';
  const trimmedBg = bgImage?.trim();

  if (!showParticles && !trimmedBg) return null;

  return (
    <>
      {trimmedBg && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
          aria-hidden
        >
          <img
            src={trimmedBg}
            alt=""
            className="h-full w-full object-cover opacity-35"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, color-mix(in srgb, var(--bg) 62%, transparent), color-mix(in srgb, var(--bg) 82%, transparent))',
            }}
          />
        </div>
      )}
      {showParticles && (
        <div className={`ambient-layer ambient-${effect}`} aria-hidden>
          {particles.map((p) => (
            <span
              key={p.id}
              className="ambient-particle"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDuration: `${p.duration}s`,
                  animationDelay: `${p.delay}s`,
                  '--drift': `${p.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
