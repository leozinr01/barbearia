import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Check, ChevronDown, Clock, MapPin, Scissors, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { HeroSlideshow } from '@/components/brand/HeroSlideshow';
import { usePlans, useServices } from '@/features/catalog/hooks';
import { formatBRL } from '@/lib/utils';

// Nome exibido no hero. Troque pelo nome da sua barbearia.
const BRAND = 'Barbearia';

export default function LandingPage() {
  const plans = usePlans();
  const services = useServices();

  return (
    <div className="min-h-screen">
      {/* ===================== HERO (tela cheia, fundo rodando) ===================== */}
      <section className="relative flex min-h-screen flex-col">
        <HeroSlideshow />

        {/* Nav sobre o hero */}
        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost !border-white/20 !bg-white/5 backdrop-blur">Entrar</Link>
            <Link to="/cadastro" className="btn-gold">Criar conta</Link>
          </nav>
        </header>

        {/* Conteúdo do hero (canto inferior esquerdo) */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-24 pt-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-300/90">
              Estilo · Precisão · Atitude
            </span>
            <h1 className="mt-4 font-hero text-6xl font-black leading-[0.95] tracking-tight sm:text-8xl">
              <span className="bg-gold-sheen bg-clip-text text-transparent drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)]">
                {BRAND}
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-white/75">
              Corte de respeito, papo reto. Agende seu horário em segundos.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/cadastro" className="btn-gold !px-6 !py-3 text-sm uppercase tracking-wider">
                Marcar horário <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-ghost !border-white/20 !bg-white/5 !px-6 !py-3 backdrop-blur">
                Já sou cliente
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/60">
              <span className="inline-flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-gold-500" /> Sem conflito de horários</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold-500" /> Dados protegidos</span>
              <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-gold-500" /> 100% online</span>
            </div>
          </motion.div>
        </div>

        {/* indicador de rolagem */}
        <motion.div
          className="absolute inset-x-0 bottom-5 z-10 flex justify-center text-white/40"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          <ChevronDown className="h-6 w-6" />
        </motion.div>
      </section>

      {/* ===================== SERVIÇOS ===================== */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold">Nossos serviços</h2>
            <p className="mt-1 text-sm text-white/50">Preços transparentes, do jeito que deve ser.</p>
          </div>
          <Scissors className="h-6 w-6 text-gold-500/60" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.data?.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="card flex items-center justify-between p-4"
            >
              <div>
                <p className="font-semibold">{s.name}</p>
                {s.description && <p className="text-xs text-white/45">{s.description}</p>}
                <p className="mt-1 text-xs text-white/40">{s.duration_min} min</p>
              </div>
              <span className="font-display text-lg font-bold text-gold-400">{formatBRL(s.base_price_cents)}</span>
            </motion.div>
          ))}
          {services.isLoading && <p className="text-sm text-white/40">Carregando serviços…</p>}
        </div>
      </section>

      {/* ===================== PLANOS ===================== */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-10 text-center">
          <h2 className="font-display text-3xl font-bold">Planos mensais</h2>
          <p className="mt-1 text-sm text-white/50">Economize mantendo o visual sempre em dia.</p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {plans.data?.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className={`card relative p-6 ${i === 1 ? 'ring-1 ring-gold-500/40' : ''}`}
            >
              {i === 1 && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-sheen px-3 py-0.5 text-xs font-bold text-ink-950">
                  Mais popular
                </span>
              )}
              <h3 className="font-display text-xl font-bold">{plan.name}</h3>
              <p className="mt-1 text-sm text-white/50">{plan.description}</p>
              <p className="mt-4">
                <span className="font-display text-3xl font-extrabold text-gold-400">{formatBRL(plan.price_cents)}</span>
                <span className="text-sm text-white/40">/mês</span>
              </p>
              <ul className="mt-5 space-y-2 text-sm">
                {plan.benefits.map((b) => (
                  <li key={b.id} className="flex items-start gap-2 text-white/70">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
                    {b.label}
                  </li>
                ))}
              </ul>
              <Link to="/cadastro" className="btn-gold mt-6 w-full">Assinar</Link>
            </motion.div>
          ))}
          {plans.isLoading && <p className="text-sm text-white/40">Carregando planos…</p>}
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-white/40 sm:flex-row">
          <Logo compact />
          <p className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> Atendimento em todas as nossas unidades</p>
          <p>© {new Date().getFullYear()} {BRAND}</p>
        </div>
      </footer>
    </div>
  );
}
