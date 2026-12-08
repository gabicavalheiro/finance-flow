import { describe, it, expect } from 'vitest';
import { computeSplit, aggregateSplit } from '../responsavel';

describe('computeSplit', () => {
  it('retorna null quando não é "ambos"', () => {
    expect(computeSplit(100, 'gabriela')).toBeNull();
    expect(computeSplit(100, 'luan')).toBeNull();
    expect(computeSplit(100, undefined)).toBeNull();
  });

  it('divide 50/50 por padrão', () => {
    const s = computeSplit(100, 'ambos');
    expect(s).toEqual({ total: 100, gabrielaShare: 50, luanShare: 50, reimbursedAmount: 0, balance: 50 });
  });

  it('respeita percentual customizado', () => {
    const s = computeSplit(100, 'ambos', { gabrielaPercent: 70 });
    expect(s!.gabrielaShare).toBe(70);
    expect(s!.luanShare).toBe(30);
  });

  it('abate o valor já reembolsado do saldo do Luan', () => {
    const s = computeSplit(100, 'ambos', { reimbursedAmount: 20 });
    expect(s!.luanShare).toBe(50);
    expect(s!.balance).toBe(30);
  });

  it('saldo negativo quando reembolsou a mais', () => {
    const s = computeSplit(100, 'ambos', { reimbursedAmount: 80 });
    expect(s!.balance).toBe(-30);
  });
});

describe('aggregateSplit', () => {
  it('soma só os itens com responsavel = ambos, ignorando os demais', () => {
    const items = [
      { totalAmount: 100, responsavel: 'ambos' as const },
      { totalAmount: 50, responsavel: 'gabriela' as const },
      { amount: 200, responsavel: 'ambos' as const, split: { gabrielaPercent: 0, reimbursedAmount: 0 } },
    ];
    const agg = aggregateSplit(items);
    // item 1: 50/50 -> luan 50; item 3: 0% gabriela -> luan 200
    expect(agg.luanShare).toBe(250);
    expect(agg.gabrielaShare).toBe(50);
    expect(agg.balance).toBe(250);
  });

  it('agregado vazio quando não há compartilhados', () => {
    const agg = aggregateSplit([{ totalAmount: 100, responsavel: 'gabriela' as const }]);
    expect(agg).toEqual({ total: 0, gabrielaShare: 0, luanShare: 0, reimbursedAmount: 0, balance: 0 });
  });
});
