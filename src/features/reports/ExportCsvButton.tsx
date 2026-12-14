// Botão "Exportar CSV" do Extrato: baixa todos os lançamentos armazenados
// (todos os meses) em CSV. Só aparece na área logada e usa os dados da
// própria usuária (contexto + getVariableTransactions, que lê apenas o
// caminho users/{uid}/... protegido pelas Security Rules do Firestore).

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getVariableTransactions } from '@/lib/store';
import type { CreditCard, Expense } from '@/lib/types';
import { buildExportRows, downloadExportCsv } from './exportCsv';

interface Props {
  expenses: Expense[];
  cards: CreditCard[];
}

export default function ExportCsvButton({ expenses, cards }: Props) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      // Todas as transações variáveis, sem filtro de mês. A leitura no
      // Firestore não tem o teto de 1000 linhas de consultas paginadas:
      // getVariableTransactions busca a coleção inteira da usuária.
      const varTxs = await getVariableTransactions();
      const rows = buildExportRows({ expenses, cards, varTxs });
      if (rows.length === 0) {
        toast.info('Nenhum lançamento para exportar ainda.');
        return;
      }
      downloadExportCsv(rows);
      toast.success(`${rows.length} lançamento${rows.length > 1 ? 's' : ''} exportado${rows.length > 1 ? 's' : ''} em CSV.`);
    } catch {
      toast.error('Não foi possível exportar agora. Tente de novo em instantes.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={exporting}
      className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-medium shrink-0 transition-colors hover:text-foreground disabled:opacity-60"
    >
      {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
      {exporting ? 'Exportando...' : 'Exportar CSV'}
    </button>
  );
}
