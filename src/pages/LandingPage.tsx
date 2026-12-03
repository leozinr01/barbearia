import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock, Scissors, Sparkles } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { HeroVideo } from '@/components/brand/HeroVideo';
import { StampBadge } from '@/components/brand/StampBadge';
import { Eyebrow, SerifTitle } from '@/components/brand/Eyebrow';
import { usePlans, useServices, usePublicTeam } from '@/features/catalog/hooks';
import { formatBRL, initials } from '@/lib/utils';

const BRAND = 'Dos Crias'; // troque pelo nome da sua barbearia

const RITUAL = [
  { icon: Sparkles, title: 'Cuidado em cada detalhe', text: 'Do primeiro corte à finalização, nada é feito no automático. Seu estilo guia todo o processo.' },
  { icon: Scissors, title: 'Técnica e personalidade', text: 'Referências clássicas e tendências atuais para construir um visual que realmente combina com você.' },
  { icon: Clock, title: 'Seu tempo importa', text: 'Agendamento simples e atendimento no horário, sem abrir mão da calma que um bom trabalho pede.' },
];

export default function LandingPage() {
  const plans = usePlans();
  const services = useServices();
  const team = usePublicTeam();

  return (
    <div className="min-h-screen">
      {/* ===================== HERO ===================== */}
      <section className="relative flex min-h-screen flex-col">
        <HeroVideo />

        <header className="relative z-20 flex w-full items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <Logo />
          <nav className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 md:flex">
            <a href="#servicos" className="hover:text-gold-300">Serviços</a>
            <a href="#casa" className="hover:text-gold-300">A Casa</a>
            <a href="#time" className="hover:text-gold-300">Barbeiros</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/login" className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75 hover:text-gold-300">
              Entrar
            </Link>
            <Link to="/cadastro" className="btn-gold !rounded-full !px-5 text-xs uppercase tracking-wider">
              Agendar <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <div className="relative z-10 flex w-full flex-1 flex-col justify-center px-5 pb-10 pt-6 sm:px-8 lg:px-12">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Eyebrow>Barbearia · Desde 2014</Eyebrow>
            <h1 className="mt-5 font-hero text-6xl font-black leading-[0.92] tracking-tight sm:text-8xl">
              <span className="block text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)]">Seu estilo,</span>
              <span className="block italic text-transparent bg-gold-sheen bg-clip-text">sua assinatura.</span>
            </h1>
            <p className="mt-6 max-w-md text-base text-white/70">
              Corte de respeito, papo reto e aquele cuidado que faz toda a diferença. Aqui, cada detalhe é pensado para você sair no seu melhor.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/cadastro" className="btn-gold !rounded-full !px-6 !py-3 text-xs uppercase tracking-[0.15em]">
                Marcar horário <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#servicos" className="btn-ghost !rounded-full !border-white/20 !bg-white/5 !px-6 !py-3 text-xs uppercase tracking-[0.15em] backdrop-blur">
                Ver serviços <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </motion.div>

          <StampBadge className="absolute bottom-24 right-5 hidden h-40 w-40 lg:grid" />
        </div>

        {/* stats */}
        <div className="relative z-10 w-full px-5 pb-8 sm:px-8 lg:px-12">
          <div className="grid grid-cols-3 gap-4 border-t border-line pt-6">
            <Stat value="10+" label="Anos de história" />
            <Stat value={team.data?.length ? String(team.data.length).padStart(2, '0') : '03'} label="Barbeiros" />
            <Stat value="9—19h" label="Segunda a sábado" />
          </div>
        </div>
      </section>

      {/* ===================== SERVIÇOS (lista editorial) ===================== */}
      <section id="servicos" className="mx-auto max-w-6xl px-5 py-20">
        <Eyebrow>Nossos serviços</Eyebrow>
        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <SerifTitle lead="Escolha seu" highlight="próximo visual." className="text-4xl sm:text-6xl" />
          <p className="max-w-sm text-sm text-white/55">
            Do clássico ao degradê, cada serviço tem o tempo e a atenção que merece. Toque em um serviço para já começar seu agendamento.
          </p>
        </div>

        <div className="mt-10 border-t border-line">
          {services.data?.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}
            >
              <Link to="/cadastro" className="group flex items-center gap-4 border-b border-line py-6 transition hover:bg-white/[0.02] sm:gap-8">
                <span className="w-8 shrink-0 font-hero text-sm italic text-white/30">{String(i + 1).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-hero text-2xl font-bold sm:text-3xl">{s.name}</h3>
                  {s.description && <p className="mt-1 text-sm text-white/45">{s.description}</p>}
                </div>
                <span className="hidden items-center gap-1.5 text-xs text-white/45 sm:inline-flex">
                  <Clock className="h-3.5 w-3.5" /> {s.duration_min} min
                </span>
                <span className="w-24 text-right font-hero text-xl font-bold text-gold-400 sm:text-2xl">{formatBRL(s.base_price_cents)}</span>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-white/60 transition group-hover:border-gold-500/60 group-hover:text-gold-300">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </motion.div>
          ))}
          {services.isLoading && <p className="py-6 text-sm text-white/40">Carregando serviços…</p>}
        </div>
      </section>

      {/* ===================== O RITUAL ===================== */}
      <section id="casa" className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <Eyebrow>O ritual {BRAND}</Eyebrow>
            <SerifTitle lead="Mais que um corte." highlight="Uma experiência." className="mt-5 text-4xl sm:text-5xl" />
            <p className="mt-5 max-w-sm text-sm text-white/55">
              Aqui, você não entra só para cortar o cabelo. Entra para desacelerar, trocar uma ideia e sair renovado.
            </p>
          </div>
          <div className="space-y-4">
            {RITUAL.map((r, i) => (
              <motion.div
                key={r.title}
                initial={{ opacity: 0, x: 16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="card flex gap-4 p-5"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold-500/40 text-gold-400">
                  <r.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-hero text-xl font-bold">{r.title}</h3>
                  <p className="mt-1 text-sm text-white/55">{r.text}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== TIME ===================== */}
      {(team.data?.length ?? 0) > 0 && (
        <section id="time" className="mx-auto max-w-6xl px-5 py-20 text-center">
          <Eyebrow center>Nosso time</Eyebrow>
          <SerifTitle lead="Nas mãos de" highlight="quem entende." className="mx-auto mt-5 text-4xl sm:text-6xl" />
          <p className="mt-3 text-sm text-white/55">Escolha seu barbeiro, sente na cadeira e deixa o resto com a gente.</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {team.data?.map((m, i) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                className="card relative overflow-hidden p-8"
              >
                <span className="pointer-events-none absolute -right-2 top-2 font-hero text-8xl font-black italic text-white/[0.03]">{initials(m.full_name)}</span>
                <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full border border-gold-500/40 bg-ink-900/60">
                  {m.photo_url ? (
                    <img src={m.photo_url} alt={m.full_name} className="h-full w-full rounded-full object-cover" />
                  ) : (
                    <span className="font-hero text-2xl font-bold italic text-gold-400">{initials(m.full_name)}</span>
                  )}
                </div>
                <h3 className="mt-5 font-hero text-2xl font-bold">{m.full_name}</h3>
                {m.specialties?.length > 0 && (
                  <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/45">{m.specialties.join(' & ')}</p>
                )}
                <Link to="/cadastro" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-300">
                  Agendar horário <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ===================== PLANOS ===================== */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="text-center">
          <Eyebrow center>Assinatura</Eyebrow>
          <SerifTitle lead="Mantenha o visual" highlight="sempre em dia." className="mx-auto mt-5 text-4xl sm:text-5xl" />
        </div>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {plans.data?.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className={`card relative p-6 ${i === 1 ? 'ring-1 ring-gold-500/40' : ''}`}
            >
              {i === 1 && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-sheen px-3 py-0.5 text-xs font-bold text-ink-950">Mais popular</span>}
              <h3 className="font-hero text-2xl font-bold">{plan.name}</h3>
              <p className="mt-1 text-sm text-white/50">{plan.description}</p>
              <p className="mt-4"><span className="font-hero text-3xl font-extrabold text-gold-400">{formatBRL(plan.price_cents)}</span><span className="text-sm text-white/40">/mês</span></p>
              <ul className="mt-5 space-y-2 text-sm">
                {plan.benefits.map((b) => (
                  <li key={b.id} className="flex items-start gap-2 text-white/70"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />{b.label}</li>
                ))}
              </ul>
              <Link to="/cadastro" className="btn-gold mt-6 w-full !rounded-full">Assinar</Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-white/40 sm:flex-row">
          <Logo />
          <nav className="flex gap-6 text-xs font-semibold uppercase tracking-[0.2em]">
            <a href="#servicos" className="hover:text-gold-300">Serviços</a>
            <a href="#casa" className="hover:text-gold-300">A Casa</a>
            <Link to="/cadastro" className="hover:text-gold-300">Agendar</Link>
          </nav>
          <p>Seg a Sáb · 9h—19h © {new Date().getFullYear()} Barbearia {BRAND}</p>
        </div>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-hero text-3xl font-bold text-gold-400 sm:text-4xl">{value}</p>
      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45 sm:text-xs">{label}</p>
    </div>
  );
}
