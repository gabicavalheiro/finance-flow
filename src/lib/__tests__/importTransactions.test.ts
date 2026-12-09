import { describe, it, expect } from 'vitest';
import {
  buildImportRows, makeImportKey, collectImportKeys, markDuplicates,
} from '../importTransactions';
import { CreditCard, VariableTransaction } from '../types';

const CARD: CreditCard = {
  id: 'card-1',
  name: 'Nubank',
  brand: 'visa',
  lastDigits: '1234',
  limit: 5000,
  closingDay: 10,
  dueDay: 17,
  active: true,
};

const baseRow = {
  tipo:          'variavel',
  movimento:     'despesa',
  data:          '05/08/2026',
  nome:          'Supermercado',
  valor:         '250.90',
  categoria:     'Alimentação',
  forma_pagamento: 'PIX',
  responsavel:   'gabriela',
};

function row(overrides: Record<string, unknown> = {}) {
  return { ...baseRow, ...overrides };
}

function parse(rows: Record<string, unknown>[]) {
  return buildImportRows(rows, [CARD], []);
}

describe('makeImportKey', () => {
  it('mesma linha gera a mesma chave', () => {
    expect(makeImportKey({
      kind: 'variable', movement: 'expense', date: '2026-08-05',
      name: 'Supermercado', amount: 250.9, category: 'food', paymentMethod: 'pix',
    })).toBe(makeImportKey({
      kind: 'variable', movement: 'expense', date: '2026-08-05',
      name: 'Supermercado', amount: 250.9, category: 'food', paymentMethod: 'pix',
    }));
  });

  it('valor ou data diferentes geram chaves diferentes', () => {
    const base = {
      kind: 'variable' as const, movement: 'expense' as const, date: '2026-08-05',
      name: 'Supermercado', amount: 250.9, category: 'food', paymentMethod: 'pix',
    };
    expect(makeImportKey({ ...base, amount: 250.91 })).not.toBe(makeImportKey(base));
    expect(makeImportKey({ ...base, date: '2026-08-06' })).not.toBe(makeImportKey(base));
  });

  it('ignora acento, caixa e espaço extra no nome', () => {
    const base = {
      kind: 'variable' as const, movement: 'expense' as const, date: '2026-08-05',
      name: 'Alimentação', amount: 10, category: 'food',
    };
    expect(makeImportKey({ ...base, name: '  alimentacao ' })).toBe(makeImportKey(base));
  });
});

describe('buildImportRows — importKey', () => {
  it('linha repetida na planilha produz a mesma chave', () => {
    const [a, b] = parse([row(), row()]);
    expect(a.importKey).toBeTruthy();
    expect(a.importKey).toBe(b.importKey);
    expect(a.transaction?.importKey).toBe(a.importKey);
  });

  it('linha com valor ou data diferente produz chave diferente', () => {
    const [a, b, c] = parse([
      row(),
      row({ valor: '251.90' }),
      row({ data: '06/08/2026' }),
    ]);
    expect(a.importKey).not.toBe(b.importKey);
    expect(a.importKey).not.toBe(c.importKey);
  });

  it('compra no cartão inclui parcelas na chave', () => {
    const cardRow = (parcelas: string) => ({
      tipo: 'cartao', data: '10/08/2026', nome: 'Notebook', valor: '3600',
      categoria: 'Compras', cartao: 'Nubank •1234', parcelas,
    });
    const [seis, dez] = parse([cardRow('6'), cardRow('10')]);
    expect(seis.expense?.installments).toBe(6);
    expect(seis.importKey).not.toBe(dez.importKey);
  });

  it('linha com erro não tem chave', () => {
    const [invalid] = parse([row({ valor: '' })]);
    expect(invalid.errors.length).toBeGreaterThan(0);
    expect(invalid.importKey).toBe('');
  });
});

describe('markDuplicates', () => {
  it('marca como duplicada a linha que já existe', () => {
    const existing = parse([row()])[0].transaction as VariableTransaction;
    const keys = collectImportKeys([], [existing]);

    const fresh = parse([row(), row({ nome: 'Padaria', valor: '12' })]);
    const marked = markDuplicates(fresh, keys);

    expect(marked[0].duplicate).toBe(true);
    expect(marked[1].duplicate).toBeFalsy();
  });

  it('reconhece lançamento antigo (sem importKey salvo) pelo conteúdo', () => {
    const legacy: VariableTransaction = {
      id: 'old-1', name: 'Supermercado', amount: 250.9, type: 'expense',
      paymentMethod: 'pix', category: 'food', date: '2026-08-05',
    };
    const keys = collectImportKeys([], [legacy]);
    const [marked] = markDuplicates(parse([row()]), keys);
    expect(marked.duplicate).toBe(true);
  });
});

describe('responsavel', () => {
  it('importa o responsável informado', () => {
    const [r] = parse([row({ responsavel: 'Luan' })]);
    expect(r.transaction?.responsavel).toBe('luan');
  });

  it('"A confirmar" e vazio são aceitos', () => {
    const [a, b] = parse([row({ responsavel: 'A confirmar' }), row({ responsavel: '' })]);
    expect(a.transaction?.responsavel).toBe('a_confirmar');
    expect(b.transaction?.responsavel).toBeUndefined();
  });
});
