import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/firebase', () => ({ auth: { currentUser: null, onAuthStateChanged: () => () => {} }, db: {} }));

import type { CreditCard, Expense, FixedExpense, FixedIncome, VariableTransaction } from '@/lib/types';
import type { Subscription } from '@/lib/subscriptions';
import { computeMonthSummary, buildPieData, nextDueDate, type MonthSummaryInput } from '../calculations';

const card: CreditCard = {
  id: 'c1', name: 'Nubank', brand: 'mastercard', lastDigits: '1234',
  limit: 5000, closingDay: 10, dueDay: 17, active: true,
};
// compra dia 5 (antes do fechamento): 3 parcelas de 100 em set, out e nov/2026
const exp: Expense = {
  id: 'e1', cardId: 'c1', name: 'Mercado', totalAmount: 300, category: 'food',
  date: '2026-09-05', installments: 3,
};
const fixed = (o: Partial<FixedExpense> = {}): FixedExpense => ({
  id: 'f1', name: 'Aluguel', amount: 1000, category: 'home', paidMonths: [], paymentMethod: 'pix', ...o,
});
const income = (o: Partial<FixedIncome> = {}): FixedIncome => ({
  id: 'i1', name: 'Salário', amount: 5000, receivedMonths: [], ...o,
} as FixedIncome);
const vtx = (o: Partial<VariableTransaction> = {}): VariableTransaction => ({
  id: 'v1', type: 'expense', name: 'Café', amount: 20, category: 'food', date: '2026-10-03', ...o,
} as VariableTransaction);

const base: MonthSummaryInput = {
  month: '2026-10', cards: [card], expenses: [exp], fixedExpenses: [], incomes: [],
  subscriptions: [], varTxs: [], invoices: [], currentMonth: '2026-10', today: new Date(2026, 9, 10),
};

describe('computeMonthSummary', () => {
  it('soma parcelas do mês, fixos e variáveis em totalExpense e calcula o saldo', () => {
    const s = computeMonthSummary({
      ...base,
      fixedExpenses: [fixed()],
      incomes: [income()],
      varTxs: [vtx(), vtx({ id: 'v2', type: 'income', amount: 300 })],
    });
    expect(s.totalCardSpent).toBe(100);
    expect(s.totalExpense).toBe(100 + 1000 + 20);
    expect(s.totalIncome).toBe(5300);
    expect(s.balance).toBe(5300 - 1120);
    expect(s.txCount).toBe(1 + 2);
  });

  it('prefere o valor confirmado da fatura ao calculado', () => {
    const s = computeMonthSummary({
      ...base,
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 180 }],
    });
    expect(s.installmentsByCard.get('c1')).toBe(180);
    expect(s.totalCardSpent).toBe(180);
    expect(s.totalCardCalculated).toBe(100);
  });

  it('pendente desconta fixos pagos e faturas confirmadas; a receber desconta receitas recebidas', () => {
    const s = computeMonthSummary({
      ...base,
      fixedExpenses: [fixed({ paidMonths: ['2026-10'] }), fixed({ id: 'f2', amount: 200 })],
      incomes: [income({ receivedMonths: ['2026-10'] }), income({ id: 'i2', amount: 1000 })],
    });
    expect(s.totalExpense).toBe(100 + 1200);
    expect(s.paidExpense).toBe(1000);
    expect(s.pendingExpense).toBe(300);
    expect(s.receivedIncome).toBe(5000);
    expect(s.toReceive).toBe(1000);
  });

  it('pendente e a receber nunca ficam negativos', () => {
    const s = computeMonthSummary({
      ...base,
      fixedExpenses: [fixed({ paidMonths: ['2026-10'] })],
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 5000 }],
    });
    expect(s.pendingExpense).toBe(0);
    expect(s.toReceive).toBe(0);
  });

  it('assinatura sem cartão entra no total; com cartão vira parcela', () => {
    const sub = (o: Partial<Subscription>): Subscription => ({
      id: 's1', name: 'Streaming', amount: 40, billingCycle: 'monthly', billingDay: 5,
      category: 'streaming', icon: '🎬', active: true, paidMonths: [], ...o,
    } as Subscription);
    const noCard = computeMonthSummary({ ...base, expenses: [], subscriptions: [sub({})] });
    expect(noCard.totalSubsNoCard).toBe(40);
    expect(noCard.totalExpense).toBe(40);
    const withCard = computeMonthSummary({ ...base, expenses: [], subscriptions: [sub({ cardId: 'c1' })] });
    expect(withCard.totalSubsNoCard).toBe(0);
    expect(withCard.allInstallments).toHaveLength(1);
    expect(withCard.totalCardSpent).toBe(40);
  });

  it('média diária: mês corrente usa o dia de hoje; outro mês usa os dias do mês', () => {
    const cur = computeMonthSummary({ ...base, fixedExpenses: [fixed({ amount: 900 })], expenses: [] });
    expect(cur.daysElapsed).toBe(10);
    expect(cur.avgDaily).toBe(90);
    const past = computeMonthSummary({ ...base, month: '2026-02', currentMonth: '2026-10', fixedExpenses: [fixed({ amount: 280 })], expenses: [] });
    expect(past.daysInMonth).toBe(28);
    expect(past.avgDaily).toBe(10);
  });

  it('expenseRatio limita em 100% e é 0 sem renda', () => {
    expect(computeMonthSummary({ ...base, fixedExpenses: [fixed()] }).expenseRatio).toBe(0);
    const over = computeMonthSummary({ ...base, fixedExpenses: [fixed({ amount: 9000 })], incomes: [income()] });
    expect(over.expenseRatio).toBe(100);
  });

  it('mês sem dados retorna zeros', () => {
    const s = computeMonthSummary({ ...base, expenses: [], cards: [] });
    expect(s.totalExpense).toBe(0);
    expect(s.balance).toBe(0);
    expect(s.avgDaily).toBe(0);
    expect(s.pieData).toEqual([]);
  });
});

describe('buildPieData', () => {
  it('agrupa por rótulo, ordena decrescente e limita a 8 fatias', () => {
    const slices = buildPieData([], [fixed({ amount: 300 })], [vtx({ amount: 50 }), vtx({ id: 'v2', category: 'home', amount: 100 })]);
    expect(slices[0]).toEqual({ name: 'Casa', value: 400 });
    expect(slices[1]).toEqual({ name: 'Alimentação', value: 50 });
  });
});

describe('nextDueDate', () => {
  it('usa o vencimento do cartão e o que falta pagar da fatura', () => {
    const due = nextDueDate({
      month: '2026-10', cards: [card], fixedExpenses: [],
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 500, paidAmount: 200 }],
    });
    expect(due).toEqual({ date: '2026-10-17', label: 'Fatura Nubank', amount: 300 });
  });

  it('cai no valor calculado quando a fatura não foi informada', () => {
    const due = nextDueDate({
      month: '2026-10', cards: [card], fixedExpenses: [], invoices: [],
      installmentsByCard: new Map([['c1', 100]]),
    });
    expect(due?.date).toBe('2026-10-17');
    expect(due?.amount).toBe(100);
  });

  it('escolhe o vencimento mais próximo e ignora fixo já pago', () => {
    const due = nextDueDate({
      month: '2026-10', cards: [card],
      fixedExpenses: [
        fixed({ id: 'f1', name: 'Aluguel', paidMonths: ['2026-10'] }),
        fixed({ id: 'f2', name: 'Internet', amount: 100 }),
      ],
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 500, paidAmount: 0 }],
    });
    expect(due?.label).toBe('Internet');
    expect(due?.date).toBe('2026-10-01');
  });

  it('null quando fatura e fixos do mês já estão pagos', () => {
    expect(nextDueDate({
      month: '2026-10', cards: [card],
      fixedExpenses: [fixed({ paidMonths: ['2026-10'] })],
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 500, paidAmount: 500 }],
    })).toBeNull();
  });

  it('limita o dia ao tamanho do mês', () => {
    const due = nextDueDate({
      month: '2027-02', cards: [{ ...card, dueDay: 31 }], fixedExpenses: [],
      // paidAmount 0 explícito = fatura informada e ainda não paga
      invoices: [{ cardId: 'c1', month: '2027-02', actualAmount: 100, paidAmount: 0 }],
    });
    expect(due?.date).toBe('2027-02-28');
  });
});

describe('Fase 7 — caixa pelo vencimento da fatura', () => {
  const sub = (o: Partial<Subscription> = {}): Subscription => ({
    id: 's1', name: 'Streaming', amount: 100, billingCycle: 'monthly', billingDay: 5,
    category: 'streaming', icon: '🎬', active: true, paidMonths: [], ...o,
  } as Subscription);

  it('fatura confirmada de 1000 substitui parcelas calculadas de 1400 no comprometido', () => {
    const big: Expense = { ...exp, totalAmount: 4200 }; // 3x 1400
    const s = computeMonthSummary({
      ...base, expenses: [big],
      invoices: [{ cardId: 'c1', month: '2026-10', actualAmount: 1000, paidAmount: 0 }],
    });
    expect(s.totalCardCalculated).toBe(1400);
    expect(s.totalCardSpent).toBe(1000);
    expect(s.committedAmount).toBe(1000);
  });

  it('fatura paga sai do comprometido e do próximo vencimento', () => {
    const invoices = [{ cardId: 'c1', month: '2026-10', actualAmount: 500, paidAmount: 500 }];
    const s = computeMonthSummary({ ...base, invoices });
    expect(s.committedAmount).toBe(0);
    expect(nextDueDate({ month: '2026-10', cards: [card], invoices, fixedExpenses: [], installmentsByCard: s.installmentsByCard })).toBeNull();
  });

  it('assinatura de 100 no cartão conta uma vez, dentro da fatura', () => {
    const s = computeMonthSummary({ ...base, expenses: [], subscriptions: [sub({ cardId: 'c1' })] });
    expect(s.totalSubsNoCard).toBe(0);
    expect(s.totalExpense).toBe(100);
    expect(s.committedAmount).toBe(100);
  });

  it('assinatura de 100 sem cartão conta uma vez', () => {
    const s = computeMonthSummary({ ...base, expenses: [], subscriptions: [sub()] });
    expect(s.totalSubsNoCard).toBe(100);
    expect(s.totalExpense).toBe(100);
    expect(s.committedAmount).toBe(100);
  });

  it('assinatura cobrada após o fechamento cai na fatura do mês seguinte', () => {
    // cartão fecha dia 10, vence dia 17: cobrança dia 15/10 → fatura de novembro
    const oct = computeMonthSummary({ ...base, expenses: [], subscriptions: [sub({ cardId: 'c1', billingDay: 15 })] });
    // outubro recebe a cobrança de 15/09 — exatamente uma, sem duplicar
    expect(oct.totalExpense).toBe(100);
    expect(oct.allInstallments).toHaveLength(1);
    const nov = computeMonthSummary({
      ...base, month: '2026-11', currentMonth: '2026-11', expenses: [],
      subscriptions: [sub({ cardId: 'c1', billingDay: 15 })],
    });
    // novembro recebe a cobrança de 15/10 (e não a de 15/11, que vence em dezembro)
    expect(nov.totalExpense).toBe(100);
    expect(nov.allInstallments).toHaveLength(1);
  });

  it('transferência de previsão de fatura não entra em gastos nem no comprometido', () => {
    const s = computeMonthSummary({
      ...base, expenses: [],
      varTxs: [vtx({ type: 'transfer', amount: 1096.24, name: '[Previsão] PicPay' })],
    });
    expect(s.totalExpense).toBe(0);
    expect(s.committedAmount).toBe(0);
    expect(s.totalTransfers).toBe(1096.24);
  });

  it('parcela cuja fatura vence no mês seguinte não entra no comprometido atual', () => {
    // compra 15/10, fechamento dia 10 → primeira fatura vence em novembro
    const later: Expense = { ...exp, date: '2026-10-15', totalAmount: 300, installments: 3 };
    const s = computeMonthSummary({ ...base, expenses: [later] });
    expect(s.totalExpense).toBe(0);
    expect(s.committedAmount).toBe(0);
  });

  it('cards, checklist e composição usam o mesmo total do summary', () => {
    const s = computeMonthSummary({
      ...base,
      fixedExpenses: [fixed({ paidMonths: ['2026-10'] })],
      incomes: [income()],
      subscriptions: [sub()],
      varTxs: [vtx({ date: '2026-10-20' })], // futura em relação a hoje (10/10)
    });
    expect(s.paidExpense + s.committedAmount).toBe(s.totalExpense);
    expect(s.freeToSpend).toBe(s.totalIncome - s.totalExpense);
    expect(s.cashCommitted).toBe(s.committedAmount);
    expect(s.accrualExpense).toBe(s.totalExpense);
  });
});
