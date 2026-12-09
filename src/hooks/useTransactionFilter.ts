import { useState, useMemo } from 'react';
import { MonthlyInstallment, VariableTransaction, FixedExpense, CreditCard } from '@/lib/types';
import { resolveCategoryInfo } from '@/lib/customCategories';
import { useCustomCategories } from '@/contexts/CustomCategoryContext';
import { needsConfirmation } from '@/lib/responsavel';

export interface TransactionFilters {
  search:    string;
  category:  string;   // '' = todos
  cardId:    string;   // '' = todos
  dateFrom:  string;   // YYYY-MM-DD ou ''
  dateTo:    string;
  /** Fila "A confirmar": só o que precisa de responsável/categoria. */
  pending:   boolean;
}

const EMPTY: TransactionFilters = {
  search: '', category: '', cardId: '', dateFrom: '', dateTo: '', pending: false,
};

function matchSearch(text: string, q: string) {
  return text.toLowerCase().includes(q.toLowerCase());
}
function inDateRange(date: string, from: string, to: string) {
  if (from && date < from) return false;
  if (to   && date > to)   return false;
  return true;
}

export function useTransactionFilter(
  allInstallments: MonthlyInstallment[],
  varTxs:          VariableTransaction[],
  fixedExpenses:   FixedExpense[],
  expenses:        import('@/lib/types').Expense[],
  cards:           CreditCard[],
) {
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY);
  // Só pra reagir quando as categorias próprias terminam de carregar (ver customCategories.ts).
  const { customCategories } = useCustomCategories();

  const activeCount = [
    filters.search, filters.category, filters.cardId,
    filters.dateFrom, filters.dateTo, filters.pending,
  ].filter(Boolean).length;

  const clearFilters = () => setFilters(EMPTY);

  const expenseMap = useMemo(
    () => new Map(expenses.map(e => [e.id, e])),
    [expenses],
  );

  // ── installments filtradas ────────────────────────────────────────────────
  const filteredInstallments = useMemo(() => {
    let list = allInstallments;

    if (filters.cardId)   list = list.filter(i => i.cardId === filters.cardId);
    if (filters.category) list = list.filter(i => i.category === filters.category);
    if (filters.search)   list = list.filter(i => matchSearch(i.expenseName, filters.search));

    if (filters.pending) {
      list = list.filter(i => {
        const orig = expenseMap.get(i.expenseId);
        return needsConfirmation({
          responsavel: orig?.responsavel,
          category:    i.category,
          // parcela de assinatura (sem compra por trás) não é "sem responsável"
          isExpense:   !!orig,
        });
      });
    }

    if (filters.dateFrom || filters.dateTo) {
      list = list.filter(i => {
        const orig = expenseMap.get(i.expenseId);
        if (!orig) return true;
        return inDateRange(orig.date, filters.dateFrom, filters.dateTo);
      });
    }

    return list;
  }, [allInstallments, filters, expenseMap]);

  // ── varTxs filtradas ──────────────────────────────────────────────────────
  const filteredVarTxs = useMemo(() => {
    let list = varTxs;

    // cartão não se aplica a varTxs; se filtro de cartão estiver ativo, oculta varTxs
    if (filters.cardId) return [];

    if (filters.category) list = list.filter(t => t.category === filters.category);
    if (filters.search)   list = list.filter(t => matchSearch(t.name, filters.search));
    if (filters.pending)  list = list.filter(t => needsConfirmation({
      responsavel: t.responsavel,
      category:    t.category,
      isExpense:   t.type === 'expense',
    }));
    if (filters.dateFrom || filters.dateTo)
      list = list.filter(t => inDateRange(t.date, filters.dateFrom, filters.dateTo));

    return list;
  }, [varTxs, filters]);

  // ── fixedExpenses filtrados ───────────────────────────────────────────────
  const filteredFixed = useMemo(() => {
    if (filters.cardId || filters.dateFrom || filters.dateTo) return [];
    let list = fixedExpenses;
    if (filters.category) list = list.filter(f => f.category === filters.category);
    if (filters.search)   list = list.filter(f => matchSearch(f.name, filters.search));
    // Fixo não entra pela regra de "sem responsável" — só por status/categoria.
    if (filters.pending)  list = list.filter(f => needsConfirmation({
      responsavel: f.responsavel,
      category:    f.category,
    }));
    return list;
  }, [fixedExpenses, filters]);

  // ── contador da fila "A confirmar" (independe dos outros filtros) ─────────
  const pendingCount = useMemo(() => {
    const installments = allInstallments.filter(i => {
      const orig = expenseMap.get(i.expenseId);
      return needsConfirmation({
        responsavel: orig?.responsavel,
        category:    i.category,
        isExpense:   !!orig,
      });
    }).length;
    const variables = varTxs.filter(t => needsConfirmation({
      responsavel: t.responsavel, category: t.category, isExpense: t.type === 'expense',
    })).length;
    const fixed = fixedExpenses.filter(f => needsConfirmation({
      responsavel: f.responsavel, category: f.category,
    })).length;
    return installments + variables + fixed;
  }, [allInstallments, varTxs, fixedExpenses, expenseMap]);

  // ── categorias presentes (para o dropdown) ────────────────────────────────
  const availableCategories = useMemo(() => {
    const keys = new Set<string>();
    allInstallments.forEach(i => keys.add(i.category));
    varTxs.forEach(t => keys.add(t.category));
    fixedExpenses.forEach(f => keys.add(f.category));
    return Array.from(keys).map(k => ({
      key: k,
      label: resolveCategoryInfo(k).label,
      color: resolveCategoryInfo(k).color,
    })).sort((a, b) => a.label.localeCompare(b.label));
  // customCategories não é usado direto aqui, mas resolveCategoryInfo() lê o cache dele por baixo dos panos.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allInstallments, varTxs, fixedExpenses, customCategories]);

  return {
    filters,
    setFilters,
    activeCount,
    clearFilters,
    filteredInstallments,
    filteredVarTxs,
    filteredFixed,
    availableCategories,
    pendingCount,
  };
}
