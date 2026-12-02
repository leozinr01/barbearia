import { motion, useReducedMotion } from 'framer-motion';

/**
 * Hero: máquina de corte profissional realista (estilo clipper bordô + cromado + dourado).
 * SVG vetorial (nítido em qualquer tela, leve, sem imagem externa e sem marca).
 * Vibração sutil + lâmina em movimento + fios caindo. Respeita prefers-reduced-motion.
 */
export function ClipperHero({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  const vibrate = reduce
    ? {}
    : {
        rotate: [-9.4, -8.2, -9.4],
        x: [0, 1.2, 0],
        y: [0, -1.4, 0],
        transition: { duration: 0.14, repeat: Infinity, ease: 'easeInOut' as const },
      };

  return (
    <div className={className}>
      <div className="relative mx-auto aspect-square w-full max-w-md">
        {/* halo dourado */}
        <div className="absolute inset-0 rounded-full bg-gold-500/10 blur-3xl" />
        <motion.div
          aria-hidden
          className="absolute inset-0 rounded-full"
          animate={reduce ? {} : { opacity: [0.3, 0.55, 0.3] }}
          transition={{ duration: 3, repeat: Infinity }}
          style={{ boxShadow: '0 0 140px 24px rgba(212,175,55,0.14)' }}
        />

        <svg
          viewBox="0 0 260 340"
          className="relative z-10 h-full w-full"
          role="img"
          aria-label="Máquina de corte profissional"
        >
          <defs>
            {/* corpo bordô */}
            <linearGradient id="maroon" x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0" stopColor="#3f0f13" />
              <stop offset="0.18" stopColor="#6e2228" />
              <stop offset="0.42" stopColor="#8f2f36" />
              <stop offset="0.58" stopColor="#7a262c" />
              <stop offset="1" stopColor="#360d10" />
            </linearGradient>
            <linearGradient id="maroonSheen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            {/* placa creme/marfim */}
            <linearGradient id="ivory" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6efdc" />
              <stop offset="1" stopColor="#dccbab" />
            </linearGradient>
            {/* cromado */}
            <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f4f5f8" />
              <stop offset="0.35" stopColor="#c3c6cf" />
              <stop offset="0.5" stopColor="#8f949f" />
              <stop offset="0.65" stopColor="#c8ccd4" />
              <stop offset="1" stopColor="#6c707a" />
            </linearGradient>
            <linearGradient id="chromeV" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6c707a" />
              <stop offset="0.5" stopColor="#eef0f3" />
              <stop offset="1" stopColor="#7c808a" />
            </linearGradient>
            {/* dourado */}
            <linearGradient id="goldG" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f6e6b6" />
              <stop offset="0.5" stopColor="#d4af37" />
              <stop offset="1" stopColor="#9c7a1b" />
            </linearGradient>
            <radialGradient id="bodyShade" cx="0.5" cy="0.4" r="0.75">
              <stop offset="0.6" stopColor="#000000" stopOpacity="0" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
            </radialGradient>
            <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#000" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* cabo de energia saindo da base */}
          {(() => (
            <path
              d="M150 300 q34 24 20 54 q-12 26 24 34"
              fill="none"
              stroke="#17171b"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.9"
            />
          ))()}

          <motion.g filter="url(#soft)" style={{ transformOrigin: '130px 190px' }} animate={vibrate}>
            {/* ---- cabeça / lâmina (cromada), no topo ---- */}
            {/* comb fixo (dentes) — móvel para dar vida */}
            <motion.g
              animate={reduce ? {} : { x: [-2.6, 2.6, -2.6] }}
              transition={{ duration: 0.1, repeat: Infinity, ease: 'linear' }}
            >
              {Array.from({ length: 16 }).map((_, i) => (
                <rect key={i} x={74 + i * 5} y="12" width="3" height="20" rx="1.5" fill="url(#chrome)" />
              ))}
            </motion.g>
            {/* base da lâmina */}
            <path d="M68 30 L162 30 L172 56 L58 56 Z" fill="url(#chrome)" stroke="#5c6069" strokeWidth="1" />
            <rect x="70" y="40" width="90" height="6" rx="3" fill="#e9ebef" opacity="0.5" />

            {/* alavanca de regulagem (taper lever), lateral esquerda */}
            <motion.g
              animate={reduce ? {} : { y: [0, 7, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="48" y="92" width="20" height="40" rx="6" fill="url(#chromeV)" stroke="#5c6069" strokeWidth="1" />
              <rect x="54" y="100" width="8" height="24" rx="4" fill="#2a2a31" opacity="0.5" />
            </motion.g>

            {/* ---- corpo bordô ---- */}
            <rect x="66" y="52" width="98" height="236" rx="34" fill="url(#maroon)" stroke="#2a0a0d" strokeWidth="1.5" />
            {/* sombra de volume */}
            <rect x="66" y="52" width="98" height="236" rx="34" fill="url(#bodyShade)" />
            {/* brilho superior */}
            <rect x="76" y="60" width="78" height="150" rx="30" fill="url(#maroonSheen)" />
            {/* reflexo lateral */}
            <rect x="150" y="74" width="7" height="180" rx="3.5" fill="#ffffff" opacity="0.1" />

            {/* placa creme com flourish dourado (sem marca) */}
            <rect x="86" y="150" width="58" height="92" rx="20" fill="url(#ivory)" />
            <rect x="86" y="150" width="58" height="92" rx="20" fill="none" stroke="#c9b68f" strokeWidth="1.5" />
            {/* emblema: tesoura dourada (monograma da marca) */}
            <g stroke="url(#goldG)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="107" cy="226" r="5.5" />
              <circle cx="123" cy="226" r="5.5" />
              <line x1="111" y1="222" x2="128" y2="166" />
              <line x1="119" y1="222" x2="102" y2="166" />
            </g>
            <circle cx="115" cy="200" r="1.8" fill="url(#goldG)" />

            {/* vents / detalhe no topo do corpo */}
            <g stroke="#2a0a0d" strokeWidth="2" opacity="0.5" strokeLinecap="round">
              <line x1="92" y1="70" x2="138" y2="70" />
              <line x1="92" y1="78" x2="138" y2="78" />
              <line x1="92" y1="86" x2="138" y2="86" />
            </g>

            {/* base inferior + argola */}
            <rect x="90" y="276" width="50" height="16" rx="8" fill="#2a0a0d" opacity="0.6" />
            <circle cx="115" cy="300" r="9" fill="none" stroke="#1a0608" strokeWidth="5" />
          </motion.g>

          {/* fios de cabelo caindo */}
          {!reduce &&
            Array.from({ length: 8 }).map((_, i) => (
              <motion.path
                key={i}
                d={`M${78 + i * 11} 20 q5 12 -2 24`}
                stroke="url(#goldG)"
                strokeWidth="1.3"
                fill="none"
                opacity={0.65}
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: [0, 150 + i * 10], opacity: [0, 0.65, 0] }}
                transition={{ duration: 1.9 + (i % 3) * 0.4, repeat: Infinity, delay: i * 0.22, ease: 'easeIn' }}
              />
            ))}
        </svg>
      </div>
    </div>
  );
}
