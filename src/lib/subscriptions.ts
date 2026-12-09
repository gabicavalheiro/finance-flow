// src/lib/subscriptions.ts — migrado de Supabase/Postgres pra Firebase/Firestore
import { getDocs, setDoc, updateDoc, deleteDoc, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { userCol, userDoc } from './firestorePaths';
import { MonthlyInstallment, ExpenseCategory } from './types';
import { SubscriptionStatus, chargesInMonth, activeFromStatus } from './subscriptionStatus';
export { resolveSubscriptionStatus, activeFromStatus, chargesInMonth, SUBSCRIPTION_STATUS_CONFIG, SUBSCRIPTION_STATUS_ORDER } from './subscriptionStatus';
export type { SubscriptionStatus } from './subscriptionStatus';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type BillingCycle = 'monthly' | 'annual';

export const SUBSCRIPTION_CATEGORIES = [
  { value: 'streaming',  label: 'Streaming',      emoji: '🎬' },
  { value: 'music',      label: 'Música',          emoji: '🎵' },
  { value: 'cloud',      label: 'Armazenamento',   emoji: '☁️' },
  { value: 'software',   label: 'Software',        emoji: '💻' },
  { value: 'gaming',     label: 'Games',           emoji: '🎮' },
  { value: 'news',       label: 'Notícias',        emoji: '📰' },
  { value: 'fitness',    label: 'Saúde / Fitness', emoji: '🏋️' },
  { value: 'education',  label: 'Educação',        emoji: '📚' },
  { value: 'security',   label: 'Segurança',       emoji: '🔒' },
  { value: 'other',      label: 'Outros',          emoji: '📦' },
] as const;

export type SubscriptionCategory = typeof SUBSCRIPTION_CATEGORIES[number]['value'];

export interface Subscription {
  id:           string;
  name:         string;
  amount:       number;
  billingCycle: BillingCycle;
  billingDay:   number;
  category:     string;
  /** false = pausada ou cancelada (legado). `status` abaixo é mais granular —
   *  ver `resolveSubscriptionStatus` em `lib/subscriptionStatus.ts`. */
  active:       boolean;
  /** Status granular (Prioridade 4 do roteiro). Ausente (legado) é resolvido
   *  a partir de `active`. */
  status?:      SubscriptionStatus;
  /** Só relevante quando status = 'cancelada': até quando o acesso contratado
   *  ainda vale (ela continua cobrando/aparecendo nos totais até esse mês). */
  accessUntil?: string;
  /** Data em que o cancelamento foi solicitado/efetivado. Informativo. */
  cancelDate?:  string;
  /** Consumo extra médio, cobrado por uso (ex.: créditos de IA) — fica
   *  separado de `amount` (a mensalidade fixa) em qualquer total exibido. */
  variableAverage?: number;
  paidMonths:   string[];
  cardId?:      string;
  icon?:        string;
  color?:       string;
  url?:         string;
  notes?:       string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Retorna o custo mensal equivalente da mensalidade FIXA. Anual ÷ 12.
 *  Não inclui `variableAverage` (consumo extra) — ver `totalMonthlyAmount`. */
export function monthlyAmount(s: Subscription): number {
  return s.billingCycle === 'annual' ? s.amount / 12 : s.amount;
}

/** Mensalidade fixa + consumo extra médio (ex.: créditos de IA), quando a
 *  tela precisa do total "tudo incluso" em vez dos dois valores separados. */
export function totalMonthlyAmount(s: Subscription): number {
  return monthlyAmount(s) + (s.variableAverage ?? 0);
}

/**
 * Converte assinaturas vinculadas a cartão em MonthlyInstallment[],
 * para serem incluídas nos totais de cartão em todo o app.
 */
export function subscriptionsAsInstallments(
  subscriptions: Subscription[],
  month: string,
): MonthlyInstallment[] {
  return subscriptions
    .filter(s => chargesInMonth(s, month) && !!s.cardId)
    .map(s => ({
      expenseId:         s.id,
      expenseName:       `${s.name} (assinatura)`,
      cardId:            s.cardId!,
      amount:            monthlyAmount(s),
      installmentNumber: 1,
      totalInstallments: 1,
      category:          (s.category ?? 'subscription') as ExpenseCategory,
      month,
    }));
}

// ─── Firestore ────────────────────────────────────────────────────────────────

function stripUndefined<T extends object>(obj: T): T {
  const clean = { ...obj };
  (Object.keys(clean) as Array<keyof T>).forEach((k) => { if (clean[k] === undefined) delete clean[k]; });
  return clean;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function getSubscriptions(): Promise<Subscription[]> {
  try {
    const snap = await getDocs(query(userCol('subscriptions'), orderBy('createdAt')));
    return snap.docs.map(d => d.data() as Subscription);
  } catch (err) {
    console.error('getSubscriptions:', err);
    return [];
  }
}

export async function addSubscription(sub: Subscription): Promise<void> {
  await setDoc(userDoc('subscriptions', sub.id), { ...stripUndefined(sub), createdAt: serverTimestamp() });
}

export async function updateSubscription(sub: Subscription): Promise<void> {
  await setDoc(userDoc('subscriptions', sub.id), stripUndefined(sub), { merge: true });
}

export async function deleteSubscription(id: string): Promise<void> {
  await deleteDoc(userDoc('subscriptions', id));
}

export async function toggleSubscriptionPaid(
  sub: Subscription,
  month: string,
): Promise<void> {
  const already = sub.paidMonths.includes(month);
  const newPaid = already
    ? sub.paidMonths.filter(m => m !== month)
    : [...sub.paidMonths, month];
  await updateDoc(userDoc('subscriptions', sub.id), { paidMonths: newPaid });
}

export async function toggleSubscriptionActive(
  id: string,
  active: boolean,
): Promise<void> {
  // Também grava o status: um `status` antigo venceria o `active` em
  // `resolveSubscriptionStatus` e a assinatura pausada voltaria a cobrar.
  const status: SubscriptionStatus = active ? 'ativa' : 'pausada';
  await updateDoc(userDoc('subscriptions', id), { active, status });
}

/** Troca o status granular e mantém o `active` legado em sincronia (mesmo
 *  padrão de `setCardStatus` em lib/store.ts). */
export async function setSubscriptionStatus(
  id: string,
  status: SubscriptionStatus,
  extra?: { accessUntil?: string; cancelDate?: string },
): Promise<void> {
  await updateDoc(userDoc('subscriptions', id), stripUndefined({
    status, active: activeFromStatus(status), ...extra,
  }));
}
