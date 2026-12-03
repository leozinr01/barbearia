import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Selo circular giratório com texto curvo e tesoura no centro. */
export function StampBadge({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const text = 'AGENDA ABERTA · DOS CRIAS · DESDE 2014 · ';
  return (
    <div className={cn('relative grid place-items-center', className)}>
      <motion.svg
        viewBox="0 0 200 200"
        className="h-full w-full"
        animate={reduce ? {} : { rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        <defs>
          <path id="stampCircle" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        </defs>
        <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(212,175,55,0.35)" strokeWidth="1" />
        <circle cx="100" cy="100" r="58" fill="none" stroke="rgba(212,175,55,0.25)" strokeWidth="1" />
        <text className="fill-gold-300" style={{ fontSize: '11px', letterSpacing: '3px', fontWeight: 600 }}>
          <textPath href="#stampCircle" startOffset="0">{text.repeat(2)}</textPath>
        </text>
      </motion.svg>
      {/* tesoura central */}
      <svg viewBox="0 0 24 24" className="absolute h-7 w-7 text-gold-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" /><path d="M8.12 8.12 12 12" /><path d="M20 4 8.12 15.88" /><circle cx="6" cy="18" r="3" /><path d="M14.8 14.8 20 20" />
      </svg>
    </div>
  );
}
