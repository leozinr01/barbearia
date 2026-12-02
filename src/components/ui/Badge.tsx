import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'gold' | 'green' | 'red' | 'blue' | 'amber';

const TONES: Record<Tone, string> = {
  neutral: 'border-line bg-ink-700/60 text-white/60',
  gold: 'border-gold-500/30 bg-gold-500/10 text-gold-300',
  green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  red: 'border-red-500/30 bg-red-500/10 text-red-300',
  blue: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
};

export function Badge({ children, tone = 'neutral', className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return <span className={cn('chip', TONES[tone], className)}>{children}</span>;
}
