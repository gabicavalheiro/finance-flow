import { describe, it, expect, vi } from 'vitest';

// customCategories/store importam o Firebase; aqui só usamos funções puras.
vi.mock('@/lib/firebase', () => ({ auth: { currentUser: null, onAuthStateChanged: () => () => {} }, db: {} }));

import type { CreditCard, Expense, VariableTransaction } from '@/lib/types';
import { buildCsv, escapeCsvField, exportCsvFilename, formatCsvAmount } from '../csv';
import { buildExportCsv, buildExportRows, EXPORT_CSV_HEADERS } from '../exportCsv';

const card: CreditCard = {
  id: 'c1', name: 'Cartão Exemplo', brand: 'mastercard', lastDigits: '0000',
  limit: 5000, closingDay: 10, dueDay: 17, active: true,
};

const exp = (o: Partial<Expense> = {}): Expense => ({
  id: 'e1', cardId: 'c1', name: 'Loja Exemplo', totalAmount: 300, category: 'shopping',
  date: '2026-09-05', installments: 3, ...o,
});

const varTx = (o: Partial<VariableTransaction> = {}): VariableTransaction => ({
  id: 'v1', name: 'Transporte Exemplo', amount: 25, type: 'expense', paymentMethod: 'pix',
  category: 'transport', date: '2026-10-12', ...o,
});

describe('escapeCsvField / buildCsv', () => {
  it('escapa vírgula, aspas e quebra de linha sem quebrar as colunas', () => {
    expect(escapeCsvField('a,b')).toBe('"a,b"');
    expect(escapeCsvField('disse "oi"')).toBe('"disse ""oi"""');
    expect(escapeCsvField('linha1\nlinha2')).toBe('"linha1\nlinha2"');
    expect(escapeCsvField('sem escape')).toBe('sem escape');
    expect(escapeCsvField(null)).toBe('');
    expect(escapeCsvField(undefined)).toBe('');
  });

  it('monta cabeçalho + linhas com separador vírgula', () => {
    const csv = buildCsv(['id', 'descricao'], [['1', 'a,b'], ['2', 'c']]);
    expect(csv).toBe('id,descricao\r\n1,"a,b"\r\n2,c\r\n');
  });

  it('formata valor com sinal e ponto decimal', () => {
    expect(formatCsvAmount(-123.4)).toBe('-123.40');
    expect(formatCsvAmount(50)).toBe('50.00');
  });

  it('nomeia o arquivo com a data', () => {
    expect(exportCsvFilename(new Date(2026, 11, 13))).toBe('financeflow-lancamentos-20261213.csv');
  });
});

describe('buildExportRows', () => {
  it('expande parcelas do cartão (incluindo futuras) e junta as variáveis', () => {
    const rows = buildExportRows({ expenses: [exp()], cards: [card], varTxs: [varTx()] });
    // 3 parcelas (set, out, nov/2026 — compra em 05/09, fecha dia 10, vence dia 17) + 1 variável
    expect(rows).toHaveLength(4);
    const parcelas = rows.filter(r => r[10] === 'cartao');
    expect(parcelas.map(r => r[1])).toEqual(['2026-09-17', '2026-10-17', '2026-11-17']);
    expect(parcelas.map(r => r[8])).toEqual([1, 2, 3]);
    expect(parcelas.every(r => r[9] === 3)).toBe(true);
    expect(parcelas.every(r => r[5] === '-100.00')).toBe(true);
    expect(parcelas[0][7]).toBe('Cartão Exemplo');
  });

  it('sinaliza receita positiva e despesa/transferência negativas', () => {
    const rows = buildExportRows({
      expenses: [], cards: [],
      varTxs: [
        varTx({ id: 'v1', type: 'income', category: 'other_income', amount: 80 }),
        varTx({ id: 'v2', type: 'transfer', amount: 200 }),
        varTx({ id: 'v3', type: 'expense', amount: 25 }),
      ],
    });
    const byId = new Map(rows.map(r => [r[0], r]));
    expect(byId.get('v1')?.[5]).toBe('80.00');
    expect(byId.get('v1')?.[4]).toBe('receita');
    expect(byId.get('v2')?.[5]).toBe('-200.00');
    expect(byId.get('v2')?.[4]).toBe('transferencia');
    expect(byId.get('v3')?.[5]).toBe('-25.00');
  });

  it('base vazia gera zero linhas (a tela mostra mensagem, sem baixar arquivo)', () => {
    expect(buildExportRows({ expenses: [], cards: [], varTxs: [] })).toEqual([]);
  });

  it('CSV final tem o cabeçalho combinado e acentos preservados', () => {
    const rows = buildExportRows({
      expenses: [], cards: [],
      varTxs: [varTx({ name: 'Açaí, "grande"', category: 'food' })],
    });
    const csv = buildExportCsv(rows);
    expect(csv.startsWith(EXPORT_CSV_HEADERS.join(',') + '\r\n')).toBe(true);
    expect(csv).toContain('"Açaí, ""grande"""');
    expect(csv).toContain('Alimentação');
  });
});
