// src/lib/envelopeProgress.ts — contas puras do progresso de orçamentos/envelopes
// (Prioridade 3, item 8 do roteiro). Nada aqui toca o Firestore (ver ADR 0004):
// recebe datas e lançamentos já carregados e devolve números prontos pra UI.

export type EnvelopePeriod = 'weekly' | 'monthly';

export interface PeriodBounds {
  /** 'YYYY-MM-DD', inclusive */
  start: string;
  /** 'YYYY-MM-DD', inclusive */
  end: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Segunda a domingo da semana que contém `today`. */
export function currentWeekBounds(today: Date): PeriodBounds {
  const day = today.getDay(); // 0=domingo..6=sábado
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { start: toISO(monday), end: toISO(sunday) };
}

/** Mês inteiro de `month` ('YYYY-MM'), do dia 1 ao último dia. */
export function monthBounds(month: string): PeriodBounds {
  const [year, m] = month.split('-').map(Number);
  const lastDay = new Date(year, m, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${pad(lastDay)}` };
}

export function periodBounds(period: EnvelopePeriod, today: Date, month: string): PeriodBounds {
  return period === 'weekly' ? currentWeekBounds(today) : monthBounds(month);
}

export interface SpendItem {
  category: string;
  amount: number;
  /** 'YYYY-MM-DD' */
  date: string;
}

/** Soma os itens cuja categoria está em `categoryIds` e a data cai dentro de `bounds`. */
export function sumSpend(items: SpendItem[], categoryIds: string[], bounds: PeriodBounds): number {
  const set = new Set(categoryIds);
  return items
    .filter(i => set.has(i.category) && i.date >= bounds.start && i.date <= bounds.end)
    .reduce((s, i) => s + i.amount, 0);
}

function daysBetween(start: string, end: string): number {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const ms = Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd);
  return Math.round(ms / 86_400_000) + 1; // inclusive
}

export interface EnvelopeProgress {
  spent: number;
  amount: number;
  remaining: number;
  /** 0–100, sem limite superior além do natural (pode passar de 100). */
  pct: number;
  /** Projeção linear de gasto até o fim do período, pelo ritmo até hoje. */
  projected: number;
  /** true = no ritmo atual, o gasto projetado estoura o limite. */
  overPace: boolean;
}

/** `today` deve estar dentro de `bounds` (ou antes/depois — é só clampado). */
export function computeEnvelopeProgress(
  spent: number,
  amount: number,
  bounds: PeriodBounds,
  today: string,
): EnvelopeProgress {
  const daysTotal = Math.max(1, daysBetween(bounds.start, bounds.end));
  const clampedToday = today < bounds.start ? bounds.start : today > bounds.end ? bounds.end : today;
  const daysElapsed = Math.min(daysTotal, Math.max(1, daysBetween(bounds.start, clampedToday)));

  const projected = amount > 0 ? (spent / daysElapsed) * daysTotal : spent;
  const pct = amount > 0 ? (spent / amount) * 100 : 0;

  return {
    spent,
    amount,
    remaining: amount - spent,
    pct,
    projected,
    overPace: amount > 0 && projected > amount,
  };
}

export interface EnvelopeSpendContext {
  /** Gasto por categoria no mês inteiro — o mesmo mapa que o dashboard já usa
   *  (parcelas de cartão ajustadas + fixas + variável + assinaturas). */
  monthlySpentByCategory: Record<string, number>;
  /** Lançamentos variáveis de despesa, com data — usado no período semanal
   *  (só eles têm granularidade de dia; parcela de cartão e fixa só têm mês). */
  dailyExpenses: SpendItem[];
}

/** Gasto de um envelope no período dele: soma do mês pras categorias
 *  (`monthly`) ou soma só dos lançamentos variáveis da semana atual (`weekly`). */
export function computeEnvelopeSpent(
  envelope: { categoryIds: string[]; period: EnvelopePeriod },
  ctx: EnvelopeSpendContext,
  today: Date,
): number {
  if (envelope.period === 'monthly') {
    return envelope.categoryIds.reduce((s, c) => s + (ctx.monthlySpentByCategory[c] || 0), 0);
  }
  const bounds = currentWeekBounds(today);
  return sumSpend(ctx.dailyExpenses, envelope.categoryIds, bounds);
}
