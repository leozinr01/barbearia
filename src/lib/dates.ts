export const SP_TZ = 'America/Sao_Paulo';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** 'YYYY-MM-DD' do dia atual no fuso de São Paulo. */
export function spToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parts; // en-CA => YYYY-MM-DD
}

export interface DayOption {
  ymd: string; // YYYY-MM-DD
  dow: number; // 0=Dom..6=Sáb
  dayNum: number;
  weekdayLabel: string;
}

/** Próximos N dias a partir de hoje (fuso SP), para o seletor de data. */
export function nextDays(n: number): DayOption[] {
  const today = spToday();
  const [y, m, d] = today.split('-').map(Number);
  const base = Date.UTC(y, m - 1, d);
  const out: DayOption[] = [];
  for (let i = 0; i < n; i++) {
    const dt = new Date(base + i * 86_400_000);
    const ymd = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    out.push({
      ymd,
      dow: dt.getUTCDay(),
      dayNum: dt.getUTCDate(),
      weekdayLabel: WEEKDAY_SHORT[dt.getUTCDay()],
    });
  }
  return out;
}

/** Data de abertura (quarta-feira) do fim de semana a que 'ymd' pertence. */
export function weekendOpensYmd(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const isoDow = ((dt.getUTCDay() + 6) % 7) + 1; // 1=Seg .. 7=Dom
  const monday = new Date(dt.getTime() - (isoDow - 1) * 86_400_000);
  const wed = new Date(monday.getTime() + 2 * 86_400_000);
  return `${wed.getUTCFullYear()}-${String(wed.getUTCMonth() + 1).padStart(2, '0')}-${String(wed.getUTCDate()).padStart(2, '0')}`;
}

/** O cliente já pode agendar nesta data? Regra: o fim de semana abre na
 *  quarta-feira da própria semana (e a data não pode estar no passado). */
export function isClientBookable(ymd: string, today: string = spToday()): boolean {
  return ymd >= today && weekendOpensYmd(ymd) <= today;
}

/** 'HH:mm' de um timestamptz, no fuso SP. */
export function formatSlotTime(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SP_TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Data + hora por extenso (pt-BR, fuso SP). */
export function formatDateTimeBR(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SP_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Minutos desde a meia-noite (fuso SP) de um timestamptz. Ex.: 09:30 -> 570. */
export function spMinutesOfDay(iso: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SP_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
  const [h, m] = parts.split(':').map(Number);
  return h * 60 + m;
}

/** Monta um ISO com offset -03:00 a partir de 'YYYY-MM-DD' e minutos do dia. */
export function spDateTimeISO(ymd: string, minutesOfDay: number): string {
  const hh = String(Math.floor(minutesOfDay / 60)).padStart(2, '0');
  const mm = String(minutesOfDay % 60).padStart(2, '0');
  return `${ymd}T${hh}:${mm}:00-03:00`;
}

/** 'Sexta, 4 de dezembro' a partir de 'YYYY-MM-DD'. */
export function formatDayLong(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][dt.getUTCDay()];
  return `${wd}, ${d} de ${MONTHS[m - 1]}`;
}
