import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Check, Clock, MapPin, Scissors, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ClipperHero } from '@/components/brand/ClipperHero';
import { usePlans, useServices } from '@/features/catalog/hooks';
import { formatBRL } from '@/lib/utils';

export default function LandingPage() {
  const plans = usePlans();
  const services = useServices();

  return (
    <div className="min-h-screen">
      {/* NAV */}
      <header className="sticky top-0 z-30 border-b border-line bg-ink-950/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost">Entrar</Link>
            <Link to="/cadastro" className="btn-gold">Criar conta</Link>
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="chip border-gold-500/30 bg-gold-500/10 text-gold-300">
              <Sparkles className="h-3.5 w-3.5" /> Gestão completa da sua barbearia
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Agende seu corte
              <br />
              <span className="bg-gold-sheen bg-clip-text text-transparent">em segundos.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-white/60">
              Escolha a unidade, o profissional e o horário. Simples para o cliente,
              poderoso para quem administra.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/cadastro" className="btn-gold">
                Começar agora <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-ghost">Já sou cliente</Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-white/50">
              <span className="inline-flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-gold-500" /> Sem conflito de horários</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold-500" /> Dados protegidos</span>
              <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-gold-500" /> 100% online</span>
            </div>
          </div>

          <ClipperHero />
        </div>
      </section>

      {/* SERVIÇOS */}
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">Nossos serviços</h2>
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
              <span className="font-display text-lg font-bold text-gold-400">
                {formatBRL(s.base_price_cents)}
              </span>
            </motion.div>
          ))}
          {services.isLoading && <p className="text-sm text-white/40">Carregando serviços…</p>}
        </div>
      </section>

      {/* PLANOS */}
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold">Planos mensais</h2>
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

      {/* FOOTER */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-white/40 sm:flex-row">
          <Logo compact />
          <p className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" /> Atendimento em todas as nossas unidades
          </p>
          <p>© {new Date().getFullYear()} Barbearia</p>
        </div>
      </footer>
    </div>
  );
}
