import { describe, it, expect } from 'vitest';
import {
  currentWeekBounds, monthBounds, periodBounds, sumSpend, computeEnvelopeProgress, computeEnvelopeSpent,
} from '../envelopeProgress';

describe('currentWeekBounds', () => {
  it('segunda cai no início da semana (start = ela mesma)', () => {
    // 2026-12-07 é segunda-feira
    const b = currentWeekBounds(new Date(2026, 11, 7));
    expect(b).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });

  it('domingo cai no fim da semana (volta pra segunda anterior)', () => {
    // 2026-12-13 é domingo
    const b = currentWeekBounds(new Date(2026, 11, 13));
    expect(b).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });

  it('quarta no meio da semana', () => {
    const b = currentWeekBounds(new Date(2026, 11, 9));
    expect(b).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });
});

describe('monthBounds', () => {
  it('mês de 31 dias', () => {
    expect(monthBounds('2026-12')).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('fevereiro bissexto', () => {
    expect(monthBounds('2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  });

  it('fevereiro não bissexto', () => {
    expect(monthBounds('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
  });
});

describe('periodBounds', () => {
  it('weekly usa a semana atual; monthly usa o mês informado', () => {
    const today = new Date(2026, 11, 9);
    expect(periodBounds('weekly', today, '2026-12')).toEqual(currentWeekBounds(today));
    expect(periodBounds('monthly', today, '2026-12')).toEqual(monthBounds('2026-12'));
  });
});

describe('sumSpend', () => {
  const items = [
    { category: 'food', amount: 50, date: '2026-12-05' },
    { category: 'transport', amount: 20, date: '2026-12-05' },
    { category: 'food', amount: 30, date: '2026-12-20' }, // fora do período
    { category: 'food', amount: 10, date: '2026-11-30' }, // antes do início
  ];
  it('soma só categorias do envelope e datas dentro do período', () => {
    const bounds = { start: '2026-12-01', end: '2026-12-10' };
    expect(sumSpend(items, ['food', 'transport'], bounds)).toBe(70);
    expect(sumSpend(items, ['food'], bounds)).toBe(50);
  });
});

describe('computeEnvelopeProgress', () => {
  it('metade do período, metade do gasto → projeção bate com o limite', () => {
    const bounds = { start: '2026-12-01', end: '2026-12-10' }; // 10 dias
    const p = computeEnvelopeProgress(50, 100, bounds, '2026-12-05'); // dia 5 de 10
    expect(p.remaining).toBe(50);
    expect(p.pct).toBeCloseTo(50);
    expect(p.projected).toBeCloseTo(100); // 50/5*10
    expect(p.overPace).toBe(false);
  });

  it('ritmo acima do limite marca overPace', () => {
    const bounds = { start: '2026-12-01', end: '2026-12-10' };
    const p = computeEnvelopeProgress(80, 100, bounds, '2026-12-02'); // dia 2 de 10, já gastou 80
    expect(p.projected).toBeCloseTo(400); // 80/2*10
    expect(p.overPace).toBe(true);
  });

  it('período sem limite definido (amount=0) não divide por zero', () => {
    const bounds = { start: '2026-12-01', end: '2026-12-10' };
    const p = computeEnvelopeProgress(30, 0, bounds, '2026-12-05');
    expect(p.pct).toBe(0);
    expect(p.projected).toBe(30);
    expect(p.overPace).toBe(false);
  });

  it('hoje antes do início do período clampa pro dia 1', () => {
    const bounds = { start: '2026-12-01', end: '2026-12-10' };
    const p = computeEnvelopeProgress(10, 100, bounds, '2026-11-20');
    expect(p.projected).toBeCloseTo(100); // 10/1*10
  });
});

describe('computeEnvelopeSpent', () => {
  const ctx = {
    monthlySpentByCategory: { food: 300, transport: 100, shopping: 50 },
    dailyExpenses: [
      { category: 'food', amount: 40, date: '2026-12-08' }, // terça, dentro da semana de 07 a 13
      { category: 'transport', amount: 15, date: '2026-12-08' },
      { category: 'food', amount: 99, date: '2026-11-30' }, // fora da semana
    ],
  };

  it('monthly soma o mapa mensal das categorias do envelope', () => {
    const spent = computeEnvelopeSpent(
      { categoryIds: ['food', 'transport'], period: 'monthly' }, ctx, new Date(2026, 11, 8),
    );
    expect(spent).toBe(400);
  });

  it('weekly soma só os lançamentos variáveis dentro da semana atual', () => {
    const spent = computeEnvelopeSpent(
      { categoryIds: ['food', 'transport'], period: 'weekly' }, ctx, new Date(2026, 11, 8),
    );
    expect(spent).toBe(55);
  });
});
