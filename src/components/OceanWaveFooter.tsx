import React, { useId } from 'react';
import { useI18n } from '@/src/i18n/context';

const RIPPLE_LINES: {
  d: string;
  stroke: string;
  width: number;
  opacity: number;
  anim: string;
  delay: string;
}[] = [
  // Row 1 – delicate top ripples
  { d: 'M 40,28 Q 82,22 124,28 T 208,28', stroke: '#FFFFFF', width: 1.4, opacity: 0.72, anim: 'animate-pq-ripple-a', delay: '0s' },
  { d: 'M 330,22 Q 368,17 406,22 T 482,22', stroke: '#0284C7', width: 1.1, opacity: 0.28, anim: 'animate-pq-ripple-b', delay: '0.8s' },
  { d: 'M 640,32 Q 682,25 724,32 T 808,32', stroke: '#FFFFFF', width: 1.5, opacity: 0.76, anim: 'animate-pq-ripple-c', delay: '1.2s' },
  { d: 'M 950,24 Q 992,18 1034,24 T 1118,24', stroke: '#FFFFFF', width: 1.3, opacity: 0.68, anim: 'animate-pq-ripple-a', delay: '0.5s' },

  // Row 2 – soft mid-surface glints
  { d: 'M 150,64 Q 198,56 246,64 T 342,64', stroke: '#FFFFFF', width: 1.6, opacity: 0.82, anim: 'animate-pq-ripple-b', delay: '0.2s' },
  { d: 'M 455,70 Q 505,63 555,70 T 655,70', stroke: '#E0F2FE', width: 1.5, opacity: 0.78, anim: 'animate-pq-ripple-a', delay: '1.6s' },
  { d: 'M 770,62 Q 815,55 860,62 T 950,62', stroke: '#0369A1', width: 1.1, opacity: 0.22, anim: 'animate-pq-ripple-c', delay: '0.7s' },
  { d: 'M 1040,74 Q 1082,68 1124,74 T 1185,74', stroke: '#FFFFFF', width: 1.4, opacity: 0.72, anim: 'animate-pq-ripple-b', delay: '1.1s' },

  // Row 3 – airy lower ripples
  { d: 'M 25,112 Q 70,104 115,112 T 205,112', stroke: '#0369A1', width: 1.15, opacity: 0.24, anim: 'animate-pq-ripple-c', delay: '0.4s' },
  { d: 'M 290,120 Q 340,111 390,120 T 490,120', stroke: '#FFFFFF', width: 1.7, opacity: 0.8, anim: 'animate-pq-ripple-a', delay: '1.9s' },
  { d: 'M 580,108 Q 628,100 676,108 T 772,108', stroke: '#FFFFFF', width: 1.6, opacity: 0.75, anim: 'animate-pq-ripple-b', delay: '0.9s' },
  { d: 'M 865,122 Q 912,114 959,122 T 1053,122', stroke: '#E0F2FE', width: 1.5, opacity: 0.74, anim: 'animate-pq-ripple-c', delay: '1.4s' },

  // Row 4 – deep sunlit glints near bottom edge
  { d: 'M 110,154 Q 160,147 210,154 T 310,154', stroke: '#FFFFFF', width: 1.5, opacity: 0.68, anim: 'animate-pq-ripple-b', delay: '1.3s' },
  { d: 'M 435,162 Q 485,154 535,162 T 635,162', stroke: '#0369A1', width: 1.1, opacity: 0.26, anim: 'animate-pq-ripple-a', delay: '0.6s' },
  { d: 'M 735,156 Q 785,148 835,156 T 935,156', stroke: '#FFFFFF', width: 1.6, opacity: 0.72, anim: 'animate-pq-ripple-c', delay: '1.7s' },
  { d: 'M 1015,150 Q 1055,144 1095,150 T 1175,150', stroke: '#FFFFFF', width: 1.3, opacity: 0.62, anim: 'animate-pq-ripple-a', delay: '0.3s' },
];

export const OceanWaveFooter: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const { t } = useI18n();

  return (
    <footer className="relative mt-2 no-print overflow-hidden bg-[#FAFBFD]">
      {/* Organic Watercolor Sea Wash Background (Màu nước loang) */}
      <svg
        viewBox="0 0 1200 190"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <filter id={`wc-edge-${uid}`} x="-25%" y="-35%" width="150%" height="170%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.024"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="32"
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feGaussianBlur in="displaced" stdDeviation="20" />
          </filter>

          <linearGradient id={`wc-top-fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000000" />
            <stop offset="22%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <mask id={`wc-mask-${uid}`}>
            <rect width="1200" height="190" fill={`url(#wc-top-fade-${uid})`} />
          </mask>

          <linearGradient id={`wc-base-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FAFBFD" />
            <stop offset="18%" stopColor="#E6F5FE" />
            <stop offset="55%" stopColor="#CBEBFB" />
            <stop offset="100%" stopColor="#A9E0F7" />
          </linearGradient>

          <radialGradient id={`wc-sky-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.62" />
            <stop offset="58%" stopColor="#7DD3FC" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`wc-aqua-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#67E8F9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#CFFAFE" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`wc-deep-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0284C7" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`wc-cobalt-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0369A1" stopOpacity="0.38" />
            <stop offset="60%" stopColor="#0284C7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`wc-foam-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="65%" stopColor="#F0F9FF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1200" height="190" fill={`url(#wc-base-${uid})`} />

        <g mask={`url(#wc-mask-${uid})`} filter={`url(#wc-edge-${uid})`}>
          <ellipse
            cx="155"
            cy="128"
            rx="270"
            ry="112"
            fill={`url(#wc-deep-${uid})`}
            className="animate-pq-watercolor-drift"
          />
          <ellipse
            cx="405"
            cy="96"
            rx="260"
            ry="98"
            fill={`url(#wc-aqua-${uid})`}
            className="animate-pq-watercolor-drift-rev"
          />
          <ellipse
            cx="635"
            cy="142"
            rx="310"
            ry="115"
            fill={`url(#wc-sky-${uid})`}
            className="animate-pq-watercolor-drift"
          />
          <ellipse
            cx="890"
            cy="124"
            rx="255"
            ry="104"
            fill={`url(#wc-cobalt-${uid})`}
            className="animate-pq-watercolor-drift-rev"
          />
          <ellipse
            cx="1095"
            cy="92"
            rx="235"
            ry="96"
            fill={`url(#wc-aqua-${uid})`}
            className="animate-pq-watercolor-drift"
          />
          <ellipse cx="265" cy="70" rx="165" ry="52" fill={`url(#wc-foam-${uid})`} />
          <ellipse cx="765" cy="78" rx="185" ry="56" fill={`url(#wc-foam-${uid})`} />
          <ellipse cx="520" cy="175" rx="220" ry="60" fill={`url(#wc-foam-${uid})`} />
        </g>

        {/* Delicate Drifting Water Ripples (Gợn sóng lăn tăn) */}
        <g fill="none" strokeLinecap="round">
          {RIPPLE_LINES.map((r, i) => (
            <path
              key={i}
              d={r.d}
              stroke={r.stroke}
              strokeWidth={r.width}
              strokeOpacity={r.opacity}
              className={r.anim}
              style={{ animationDelay: r.delay }}
            />
          ))}
        </g>
      </svg>

      {/* Soft top edge fade */}
      <div
        className="absolute inset-x-0 top-0 h-8 pointer-events-none"
        style={{
          background: 'linear-gradient(to bottom, #FAFBFD 0%, rgba(250,251,253,0) 100%)',
        }}
      />

      {/* Centered Display Typography */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 sm:pt-14 sm:pb-12 flex flex-col items-center justify-center text-center select-none">
        <div
          className="font-editorial uppercase leading-[1.12] tracking-[0.04em] bg-gradient-to-b from-[#083F63] via-[#0369A1] to-[#0E7490] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(255,255,255,0.65)]"
          style={{ fontSize: 'clamp(2.4rem, 7.2vw, 5.5rem)' }}
        >
          {t.footer.line1} <span className="text-[#E1674C]">{t.footer.line2}</span>
        </div>
        <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold tracking-[0.28em] uppercase text-[#0C4A6E]/75">
          <span className="w-8 h-px bg-[#0284C7]/45" />
          <span>{t.footer.sub}</span>
          <span className="w-8 h-px bg-[#0284C7]/45" />
        </div>
      </div>
    </footer>
  );
};
