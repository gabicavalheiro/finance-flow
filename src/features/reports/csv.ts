// Geração de CSV (RFC 4180) — funções puras, sem dependência do app,
// para poder testar escape/formatação isoladamente.

export type CsvValue = string | number | null | undefined;

/** Escapa um campo: aspas quando há vírgula, aspas ou quebra de linha. */
export function escapeCsvField(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Monta o CSV completo: cabeçalho + uma linha por registro, separador vírgula. */
export function buildCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers, ...rows].map(row => row.map(escapeCsvField).join(','));
  return lines.join('\r\n') + '\r\n';
}

/** Valor monetário com sinal e ponto decimal, sempre com 2 casas (ex.: -123.45). */
export function formatCsvAmount(amount: number): string {
  return amount.toFixed(2);
}

/** Nome do arquivo de exportação: financeflow-lancamentos-AAAAMMDD.csv */
export function exportCsvFilename(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `financeflow-lancamentos-${y}${m}${d}.csv`;
}
