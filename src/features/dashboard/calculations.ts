import {
  computeInstallmentsForMonth,
  computeCategoryTotals,
  CardInvoice,
} from '@/lib/store';
import { subscriptionsAsInstallments, monthlyAmount, Subscription, chargesInMonth } from '@/lib/subscriptions';
import type {
  CreditCard, Expense, FixedExpense, FixedIncome, VariableTransaction,
} from '@/lib/types';
import { resolveCategoryInfo } from '@/lib/customCategories';
import { alignInstallmentsToInvoices } from '@/lib/invoiceAdjust';
import { invoicePaidAmount } from '@/lib/invoiceStatus';

export interface MonthSummaryInput {
  month:         string;
  cards:         CreditCard[];
  expenses:      Expense[];
  fixedExpenses: FixedExpense[];
  incomes:       FixedIncome[];
  subscriptions: Subscription[];
  varTxs:        VariableTransaction[];
  invoices:      CardInvoice[];
  /** Mês corrente (YYYY-MM) e dia de hoje — injetáveis para testes. */
  currentMonth:  string;
  today?:        Date;
}

export interface PieSlice { name: string; value: number }

/** Soma de parcelas por cartão, preferindo o valor real confirmado em Faturas. */
export function buildInstallmentsByCard(
  cards: CreditCard[],
  allInstallments: { cardId?: string; amount: number }[],
  invoiceMap: Map<string, CardInvoice>,
): Map<string, number> {
  return new Map(
    cards.map(c => {
      const confirmed  = invoiceMap.get(c.id);
      const calculated = allInstallments.filter(i => i.cardId === c.id).reduce((s, i) => s + i.amount, 0);
      return [c.id, confirmed && confirmed.actualAmount > 0 ? confirmed.actualAmount : calculated] as [string, number];
    }),
  );
}

/** Despesas por categoria (top 8), agrupadas pelo rótulo resolvido. */
export function buildPieData(
  allInstallments: ReturnType<typeof computeInstallmentsForMonth>,
  fixedExpenses: FixedExpense[],
  varTxs: VariableTransaction[],
): PieSlice[] {
  const totals = { ...computeCategoryTotals(allInstallments, fixedExpenses) };
  varTxs.filter(t => t.type === 'expense').forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });
  // Agrupa por label resolvido — categorias diferentes (ex: custom deletada
  // e a categoria padrão "other") podem cair ambas em "Outros" e não devem
  // aparecer como linhas duplicadas.
  const byLabel: Record<string, number> = {};
  Object.entries(totals).filter(([, v]) => v > 0).forEach(([key, value]) => {
    const label = resolveCategoryInfo(key).label;
    byLabel[label] = (byLabel[label] || 0) + value;
  });
  return Object.entries(byLabel)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value).slice(0, 8);
}

/** Todos os totais do mês exibidos no dashboard (função pura). */
export function computeMonthSummary(inp: MonthSummaryInput) {
  const { month, cards, expenses, fixedExpenses, incomes, subscriptions, varTxs, invoices } = inp;

  // Assinaturas com cardId → aparecem como lançamentos de cartão
  const subInstallments = subscriptionsAsInstallments(subscriptions, month);
  const allInstallments = [...computeInstallmentsForMonth(expenses, cards, month), ...subInstallments];

  const cardMap    = new Map(cards.map(c => [c.id, c]));
  const invoiceMap = new Map(invoices.map(inv => [inv.cardId, inv]));

  const installmentsByCard = buildInstallmentsByCard(cards, allInstallments, invoiceMap);
  const totalCardSpent = cards.reduce((sum, card) => sum + (installmentsByCard.get(card.id) ?? 0), 0);
  const totalCardCalculated = allInstallments.reduce((s, i) => s + i.amount, 0);
  const totalLimit = cards.reduce((s, c) => s + c.limit, 0);

  const totalVarInc = varTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalVarExp = varTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  // Transferências (ex.: pagamento de fatura, repasse entre contas) não são
  // receita nem despesa — a compra em si já foi contada via parcela do cartão;
  // contá-las de novo aqui duplicaria o gasto (ver roteiro de melhorias, P1).
  const totalTransfers = varTxs.filter(t => t.type === 'transfer').reduce((s, t) => s + t.amount, 0);
  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0) + totalVarInc;
  // Assinaturas sem cartão (cobradas direto, não via fatura). chargesInMonth
  // considera status/accessUntil — uma cancelada some do mês seguinte ao
  // fim do acesso contratado (Prioridade 4 do roteiro).
  const totalSubsNoCard = subscriptions
    .filter(s => chargesInMonth(s, month) && !s.cardId)
    .reduce((s, sub) => s + monthlyAmount(sub), 0);

  const totalExpense = totalCardSpent + fixedExpenses.reduce((s, f) => s + f.amount, 0) + totalVarExp + totalSubsNoCard;
  const balance = totalIncome - totalExpense;

  // Pendente = gastos ainda não pagos; A receber = receitas que ainda não entraram
  const paidFixed = fixedExpenses.filter(f => f.paidMonths?.includes(month)).reduce((s, f) => s + f.amount, 0);
  const paidCards = invoices.reduce((s, inv) => s + invoicePaidAmount(inv), 0);
  const paidExpense = paidFixed + paidCards;
  const receivedIncome = incomes.filter(i => i.receivedMonths?.includes(month)).reduce((s, i) => s + i.amount, 0);

  const pendingExpense = Math.max(0, totalExpense - paidExpense);
  const toReceive      = Math.max(0, totalIncome - receivedIncome);

  const txCount = allInstallments.length + varTxs.length;

  const [yy, mm] = month.split('-').map(Number);
  const daysInMonth = new Date(yy, mm, 0).getDate();
  const today = inp.today ?? new Date();
  const daysElapsed = month === inp.currentMonth ? Math.max(1, today.getDate()) : daysInMonth;
  const avgDaily = totalExpense > 0 ? totalExpense / daysElapsed : 0;
  const expenseRatio = totalIncome > 0 ? Math.min(100, (totalExpense / totalIncome) * 100) : 0;

  // Categorias respeitam o valor final informado em Faturas
  const pieData = buildPieData(alignInstallmentsToInvoices(allInstallments, invoices, month), fixedExpenses, varTxs);

  // Nomes alinhados ao roteiro de melhorias: quanto já está garantido (comprometido)
  // vs. quanto ainda está livre para gastar — mesmos valores de pendingExpense/balance,
  // só expostos com o nome que o dashboard direto (P6, item 12) vai usar.
  const committedAmount = pendingExpense;
  const freeToSpend     = balance;

  return {
    allInstallments, cardMap, invoiceMap, installmentsByCard,
    totalCardSpent, totalCardCalculated, totalLimit,
    totalVarInc, totalVarExp, totalTransfers, totalIncome, totalSubsNoCard, totalExpense, balance,
    paidExpense, receivedIncome, pendingExpense, toReceive, committedAmount, freeToSpend,
    txCount, daysInMonth, daysElapsed, avgDaily, expenseRatio, pieData,
  };
}

// ─── Próximo vencimento ──────────────────────────────────────────────────────

export interface NextDue {
  /** 'YYYY-MM-DD' */
  date: string;
  label: string;
  amount: number;
}

/** Dia limitado ao tamanho do mês (vencimento dia 31 em fevereiro → 28/29). */
function isoDateInMonth(ym: string, day: number): string {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${ym}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

/**
 * Próximo vencimento do mês exibido, com os dados que a tela inicial já tem
 * carregado: fatura de cada cartão (pelo `dueDay`) e gastos fixos (dia 1, mesma
 * regra do relatório de fluxo). Ignora o que já está pago e o que está zerado.
 * Devolve `null` quando não há nada em aberto no mês.
 */
export function nextDueDate(inp: {
  month:          string;
  cards:          CreditCard[];
  invoices:      CardInvoice[];
  fixedExpenses:  FixedExpense[];
  /** Valor calculado por cartão — usado quando a fatura não foi informada. */
  installmentsByCard?: Map<string, number>;
}): NextDue | null {
  const { month, cards, invoices, fixedExpenses } = inp;
  const invoiceMap = new Map(invoices.map(inv => [inv.cardId, inv]));
  const candidates: NextDue[] = [];

  for (const card of cards) {
    const inv = invoiceMap.get(card.id);
    const total = inv && inv.actualAmount > 0
      ? inv.actualAmount
      : (inp.installmentsByCard?.get(card.id) ?? 0);
    if (total <= 0) continue;
    const remaining = total - (inv ? invoicePaidAmount(inv) : 0);
    if (remaining <= 0) continue;
    candidates.push({
      date:   isoDateInMonth(month, card.dueDay),
      label:  `Fatura ${card.name}`,
      amount: Math.round(remaining * 100) / 100,
    });
  }

  for (const f of fixedExpenses) {
    if (f.amount <= 0 || f.paidMonths?.includes(month)) continue;
    candidates.push({ date: `${month}-01`, label: f.name, amount: f.amount });
  }

  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => a.date.localeCompare(b.date))[0];
}
