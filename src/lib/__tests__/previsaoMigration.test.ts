import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/firebase', () => ({
  auth: { currentUser: null, onAuthStateChanged: () => () => {} },
  db: {},
}));

import { migratePrevisaoTransaction } from '../store';
import type { VariableTransaction } from '../types';

function tx(overrides: Partial<VariableTransaction>): VariableTransaction {
  return {
    id: '1',
    name: 'PicPay',
    amount: 100,
    type: 'expense',
    paymentMethod: 'transfer',
    category: 'other',
    date: '2026-12-10',
    ...overrides,
  };
}

describe('migratePrevisaoTransaction (Fase 1 — migração dos itens [Previsão])', () => {
  it('item [Previsão] PicPay vira transferência PicPay', () => {
    const migrated = migratePrevisaoTransaction(tx({ name: '[Previsão] PicPay' }));
    expect(migrated).not.toBeNull();
    expect(migrated).toMatchObject({ name: 'PicPay', type: 'transfer' });
  });

  it('item comum permanece igual (retorna null, nada a migrar)', () => {
    expect(migratePrevisaoTransaction(tx({ name: 'Mercado' }))).toBeNull();
  });

  it('já migrado (type transfer) não é reprocessado', () => {
    expect(migratePrevisaoTransaction(tx({ name: 'PicPay', type: 'transfer' }))).toBeNull();
  });

  it('receita com nome [Previsão] não é convertida (só despesa vira transferência)', () => {
    expect(migratePrevisaoTransaction(tx({ name: '[Previsão] Salário', type: 'income' }))).toBeNull();
  });

  it('preserva id, valor, data, categoria, responsável e split', () => {
    const migrated = migratePrevisaoTransaction(tx({
      name: '[Previsão] Fatura Nubank',
      amount: 3550.98,
      responsavel: 'ambos',
      split: { gabrielaPercent: 60 },
    }));
    expect(migrated).toMatchObject({
      id: '1',
      name: 'Fatura Nubank',
      amount: 3550.98,
      type: 'transfer',
      responsavel: 'ambos',
      split: { gabrielaPercent: 60 },
      date: '2026-12-10',
      category: 'other',
    });
  });
});
