// src/hooks/useResponsavel.ts
// Estado reutilizável do campo "Responsável" (Prioridade 1, item 3 do roteiro
// de melhorias) — usado em todos os diálogos de adicionar/editar lançamento.
import { useState } from 'react';
import { Responsavel, SplitInfo } from '@/lib/types';

export interface ResponsavelSeed {
  responsavel?: Responsavel;
  split?: SplitInfo;
}

export function useResponsavel(seed?: ResponsavelSeed) {
  const [responsavel, setResponsavel] = useState<Responsavel>(seed?.responsavel ?? 'gabriela');
  const [gabrielaPercent, setGabrielaPercent] = useState(seed?.split?.gabrielaPercent ?? 50);
  const [reimbursedCents, setReimbursedCents] = useState(
    Math.round((seed?.split?.reimbursedAmount ?? 0) * 100),
  );

  const reset = () => {
    setResponsavel(seed?.responsavel ?? 'gabriela');
    setGabrielaPercent(seed?.split?.gabrielaPercent ?? 50);
    setReimbursedCents(Math.round((seed?.split?.reimbursedAmount ?? 0) * 100));
  };

  /** Monta o `split` pronto pra gravar — undefined quando não é "ambos". */
  const buildSplit = (): SplitInfo | undefined =>
    responsavel === 'ambos'
      ? { gabrielaPercent, reimbursedAmount: reimbursedCents / 100 }
      : undefined;

  return {
    responsavel, setResponsavel,
    gabrielaPercent, setGabrielaPercent,
    reimbursedCents, setReimbursedCents,
    reset, buildSplit,
  };
}
