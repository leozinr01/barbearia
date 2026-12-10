import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import { Logo } from './Logo';
import { HeroVideo } from './HeroVideo';
import { StampBadge } from './StampBadge';
import { Eyebrow } from './Eyebrow';
import { useServices } from '@/features/catalog/hooks';
import { formatBRL } from '@/lib/utils';
import type { Service } from '@/types/models';

function Nav() {
  return (
    <header className="absolute inset-x-0 top-0 z-30 mx-auto flex w-full items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
      <Logo />
      <nav className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 md:flex">
        <a href="#servicos" className="hover:text-gold-300">Serviços</a>
        <a href="#casa" className="hover:text-gold-300">A Casa</a>
        <a href="#time" className="hover:text-gold-300">Barbeiros</a>
      </nav>
      <div className="flex items-center gap-2 sm:gap-4">
        <Link to="/login" className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75 hover:text-gold-300">Entrar</Link>
        <Link to="/cadastro" className="btn-gold !rounded-full !px-5 text-xs uppercase tracking-wider">
          Agendar <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}

/** Cartão de serviço que entra pela lateral numa "parada" do scroll. */
function BeatCard({
  p, service, index, side, inAt, outAt,
}: {
  p: MotionValue<number>;
  service?: Service;
  index: number;
  side: 'left' | 'right';
  inAt: number;
  outAt: number;
}) {
  const dir = side === 'right' ? 1 : -1;
  const opacity = useTransform(p, [inAt - 0.06, inAt, outAt, outAt + 0.06], [0, 1, 1, 0]);
  const x = useTransform(p, [inAt - 0.06, inAt, outAt, outAt + 0.06], [dir * 70, 0, 0, dir * 70]);
  return (
    <motion.div
      style={{ opacity, x }}
      className={`pointer-events-none absolute top-1/2 w-[86vw] max-w-[360px] -translate-y-1/2 ${side === 'right' ? 'right-5 sm:right-10 lg:right-20' : 'left-5 sm:left-10 lg:left-20'}`}
    >
      <div className="pointer-events-auto rounded-[28px] border border-line bg-ink-900/85 p-6 shadow-card backdrop-blur-md">
        <p className="label text-gold-400">{String(index + 1).padStart(2, '0')} / 03</p>
        <h3 className="mt-3 font-hero text-3xl font-bold">{service?.name ?? '—'}</h3>
        {service?.description && <p className="mt-1 text-sm text-white/50">{service.description}</p>}
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white/50"><Clock className="h-3.5 w-3.5" /> {service?.duration_min ?? '—'} min</span>
          <span className="font-hero text-2xl font-bold text-gold-400">{formatBRL(service?.base_price_cents)}</span>
        </div>
        <Link to="/cadastro" className="btn-gold mt-5 w-full !rounded-full text-xs uppercase tracking-wider">
          Agendar este <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </motion.div>
  );
}

/** Marca da trilha lateral que acende quando o cartão correspondente passa. */
function RailMark({ p, at }: { p: MotionValue<number>; at: number }) {
  const bg = useTransform(p, [at - 0.02, at + 0.02], ['rgba(255,255,255,0.2)', '#d4af37']);
  const scale = useTransform(p, [at - 0.02, at + 0.02], [1, 1.5]);
  return <motion.span style={{ background: bg, scale }} className="h-2 w-2 rounded-full" />;
}

const BEATS = [
  { inAt: 0.26, outAt: 0.4, side: 'right' as const },
  { inAt: 0.48, outAt: 0.62, side: 'left' as const },
  { inAt: 0.7, outAt: 0.84, side: 'right' as const },
];

export function CinematicHero() {
  const reduce = useReducedMotion();
  const services = useServices();
  const cards = (services.data ?? []).slice(0, 3);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const vidY = useTransform(scrollYProgress, [0, 1], ['0%', '-6%']);
  const faceOpacity = useTransform(scrollYProgress, [0, 0.12, 0.18], [1, 1, 0]);
  const faceY = useTransform(scrollYProgress, [0, 0.18], [0, -40]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

  // Versão sem scroll cinematográfico (acessibilidade)
  if (reduce) {
    return (
      <section className="relative flex min-h-screen flex-col">
        <HeroVideo />
        <Nav />
        <div className="relative z-10 flex w-full flex-1 flex-col justify-center px-5 pb-10 pt-24 sm:px-8 lg:px-12">
          <Face />
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 h-screen overflow-hidden">
        <motion.div style={{ scale, y: vidY }} className="absolute inset-0">
          <HeroVideo />
        </motion.div>

        <Nav />

        {/* Fachada: título + CTAs + stats (some ao rolar) */}
        <motion.div style={{ opacity: faceOpacity, y: faceY }} className="absolute inset-x-0 bottom-0 z-10 px-5 pb-10 sm:px-8 lg:px-12">
          <Face />
        </motion.div>

        {/* Cartões que entram pela lateral */}
        {BEATS.map((b, i) => (
          <BeatCard key={i} p={scrollYProgress} service={cards[i]} index={i} side={b.side} inAt={b.inAt} outAt={b.outAt} />
        ))}

        {/* Trilha lateral */}
        <div className="absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex">
          {BEATS.map((b, i) => <RailMark key={i} p={scrollYProgress} at={(b.inAt + b.outAt) / 2} />)}
        </div>

        {/* dica de rolagem */}
        <motion.div style={{ opacity: hintOpacity }} className="absolute inset-x-0 bottom-4 z-10 flex justify-center text-white/40">
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity }}>
            <ArrowDown className="h-6 w-6" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/** Conteúdo da fachada (reutilizado no modo normal e no reduzido). */
function Face() {
  return (
    <div>
      <div className="mx-auto w-full max-w-[1500px]">
        <Eyebrow>Barbearia · Desde 2014</Eyebrow>
        <h1 className="mt-5 font-hero text-6xl font-black leading-[0.92] tracking-tight sm:text-8xl">
          <span className="block text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)]">Seu estilo,</span>
          <span className="block italic text-transparent bg-gold-sheen bg-clip-text">sua assinatura.</span>
        </h1>
        <p className="mt-6 max-w-md text-base text-white/70">
          Corte de respeito, papo reto e aquele cuidado que faz toda a diferença. Role para conhecer os serviços.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/cadastro" className="btn-gold !rounded-full !px-6 !py-3 text-xs uppercase tracking-[0.15em]">
            Marcar horário <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#servicos" className="btn-ghost !rounded-full !border-white/20 !bg-white/5 !px-6 !py-3 text-xs uppercase tracking-[0.15em] backdrop-blur">
            Ver serviços <ArrowDown className="h-4 w-4" />
          </a>
        </div>
        <div className="mt-10 grid max-w-2xl grid-cols-3 gap-4 border-t border-line pt-6">
          <Stat value="10+" label="Anos de história" />
          <Stat value="Sex–Dom" label="Atendimento" />
          <Stat value="9—19h" label="Horário" />
        </div>
      </div>
      <StampBadge className="absolute bottom-24 right-6 hidden h-32 w-32 lg:grid" />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-hero text-2xl font-bold text-gold-400 sm:text-3xl">{value}</p>
      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45 sm:text-xs">{label}</p>
    </div>
  );
}
