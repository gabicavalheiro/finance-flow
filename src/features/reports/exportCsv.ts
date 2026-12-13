// Exportação CSV de todos os lançamentos armazenados (Relatórios > Extrato).
//
// Uma linha por lançamento do Extrato, de todos os meses: parcelas de cartão
// expandidas (incluindo parcelas futuras) + transações variáveis. Recorrências
// geradas automaticamente (fixos, assinaturas e rendas fixas) NÃO entram —
// elas não são lançamentos armazenados, são projeções mensais dos cadastros.
//
// Campos que o modelo atual não guarda (colunas exportadas vazias):
// criado_em e atualizado_em — os tipos em lib/types.ts não expõem timestamps
// de criação/atualização, e status só é preenchido como 'a_confirmar' quando
// o responsável está pendente de confirmação.

import { resolveCategoryInfo } from '@/lib/customCategories';
import { addMonths, getInvoiceMonth } from '@/lib/helpers';
import type { CreditCard, Expense, VariableTransaction } from '@/lib/types';
import { buildCsv, exportCsvFilename, formatCsvAmount, type CsvValue } from './csv';
import { daysInMonth } from './format';

export const EXPORT_CSV_HEADERS = [
  'id', 'data', 'descricao', 'categoria', 'tipo', 'valor', 'responsavel',
  'fatura_ou_cartao', 'parcela_atual', 'parcela_total', 'origem', 'status',
  'criado_em', 'atualizado_em',
] as const;

export type ExportRow = CsvValue[];

/**
 * Monta as linhas da exportação a partir dos dados já carregados da usuária
 * logada (expenses/cards do contexto + todas as transações variáveis).
 * Ordenado por data e descrição. Valor com sinal: receita positiva,
 * despesa e transferência negativas.
 */
export function buildExportRows({ expenses, cards, varTxs }: {
  expenses: Expense[];
  cards: CreditCard[];
  varTxs: VariableTransaction[];
}): ExportRow[] {
  const cardMap = new Map(cards.map(c => [c.id, c]));
  const rows: ExportRow[] = [];

  for (const exp of expenses) {
    const card = cardMap.get(exp.cardId);
    if (!card) continue;
    const firstInvoiceMonth = getInvoiceMonth(exp.date, card);
    const installmentAmount = exp.totalAmount / exp.installments;
    for (let i = 0; i < exp.installments; i++) {
      const month = addMonths(firstInvoiceMonth, i);
      const day = Math.min(Math.max(card.dueDay, 1), daysInMonth(month));
      rows.push([
        `${exp.id}-${i + 1}`,
        `${month}-${String(day).padStart(2, '0')}`,
        exp.name,
        resolveCategoryInfo(exp.category).label,
        'despesa',
        formatCsvAmount(-installmentAmount),
        exp.responsavel ?? '',
        card.name,
        i + 1,
        exp.installments,
        'cartao',
        exp.responsavel === 'a_confirmar' ? 'a_confirmar' : '',
        '',
        '',
      ]);
    }
  }

  for (const tx of varTxs) {
    rows.push([
      tx.id,
      tx.date,
      tx.name,
      resolveCategoryInfo(tx.category).label,
      tx.type === 'income' ? 'receita' : tx.type === 'transfer' ? 'transferencia' : 'despesa',
      formatCsvAmount(tx.type === 'income' ? tx.amount : -tx.amount),
      tx.responsavel ?? '',
      tx.paymentMethod,
      '',
      '',
      'variavel',
      tx.responsavel === 'a_confirmar' ? 'a_confirmar' : '',
      '',
      '',
    ]);
  }

  return rows.sort((a, b) =>
    String(a[1]).localeCompare(String(b[1])) ||
    String(a[2]).localeCompare(String(b[2]), 'pt-BR'));
}

/** CSV completo (cabeçalho + linhas) pronto para download. */
export function buildExportCsv(rows: ExportRow[]): string {
  return buildCsv([...EXPORT_CSV_HEADERS], rows);
}

/** Baixa o CSV no navegador (UTF-8 com BOM, para o Excel abrir os acentos). */
export function downloadExportCsv(rows: ExportRow[]): void {
  const blob = new Blob(['﻿' + buildExportCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportCsvFilename();
  a.click();
  URL.revokeObjectURL(url);
}
