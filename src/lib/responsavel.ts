// src/lib/responsavel.ts
// Divisão de gasto compartilhado entre Gabriela e Luan (Prioridade 1, item 3
// do roteiro de melhorias). Função pura — sem dependência de UI/Firestore.
import { Responsavel, SplitInfo } from './types';

const round2 = (v: number) => Math.round(v * 100) / 100;

export interface SplitBreakdown {
  total: number;
  gabrielaShare: number;
  luanShare: number;
  reimbursedAmount: number;
  /** > 0 = Luan ainda deve a diferença; < 0 = já reembolsou a mais; 0 = quitado. */
  balance: number;
}

/**
 * Calcula a divisão de um gasto/receita com responsavel = 'ambos'.
 * Para qualquer outro responsável (ou ausente), retorna null — não há o que dividir.
 */
export function computeSplit(
  amount: number,
  responsavel: Responsavel | undefined,
  split?: SplitInfo,
): SplitBreakdown | null {
  if (responsavel !== 'ambos') return null;

  const gabrielaPercent = split?.gabrielaPercent ?? 50;
  const gabrielaShare = round2(amount * gabrielaPercent / 100);
  const luanShare = round2(amount - gabrielaShare);
  const reimbursedAmount = split?.reimbursedAmount ?? 0;
  const balance = round2(luanShare - reimbursedAmount);

  return { total: amount, gabrielaShare, luanShare, reimbursedAmount, balance };
}

interface Splittable {
  totalAmount?: number;
  amount?: number;
  responsavel?: Responsavel;
  split?: SplitInfo;
}

function amountOf(item: Splittable): number {
  return item.totalAmount ?? item.amount ?? 0;
}

/**
 * Agrega a divisão de uma lista de lançamentos (gastos/receitas) em um único
 * resumo — usado no dashboard para mostrar quanto o Luan deve no total.
 */
export function aggregateSplit(items: Splittable[]): SplitBreakdown {
  let total = 0, gabrielaShare = 0, luanShare = 0, reimbursedAmount = 0;
  for (const item of items) {
    const s = computeSplit(amountOf(item), item.responsavel, item.split);
    if (!s) continue;
    total += s.total;
    gabrielaShare += s.gabrielaShare;
    luanShare += s.luanShare;
    reimbursedAmount += s.reimbursedAmount;
  }
  return {
    total: round2(total),
    gabrielaShare: round2(gabrielaShare),
    luanShare: round2(luanShare),
    reimbursedAmount: round2(reimbursedAmount),
    balance: round2(luanShare - reimbursedAmount),
  };
}

// ─── Fila "A confirmar" ──────────────────────────────────────────────────────

/** Categorias que indicam lançamento ainda não classificado. */
const PENDING_CATEGORIES = new Set(['other', 'other_income']);

export interface ConfirmableItem {
  responsavel?: Responsavel;
  /** Categoria do lançamento ('other' / 'other_income' = a classificar). */
  category?: string;
  /** true quando é despesa (gasto): parcela de cartão ou variável de saída.
   *  Receita e transferência só entram na fila por responsável/categoria. */
  isExpense?: boolean;
}

/**
 * Regra da fila "A confirmar" da lista de lançamentos:
 *  1. `responsavel === 'a_confirmar'`;
 *  2. despesa (variável ou cartão) sem responsável definido;
 *  3. categoria ainda genérica ('other' / 'other_income').
 *
 * Função pura — não conhece UI nem Firestore.
 */
export function needsConfirmation(item: ConfirmableItem): boolean {
  if (item.responsavel === 'a_confirmar') return true;
  if (PENDING_CATEGORIES.has(String(item.category ?? ''))) return true;
  return item.isExpense === true && !item.responsavel;
}
