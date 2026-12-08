// src/lib/cardStatus.ts
// Status granular do cartão (Prioridade 2, item 4 do roteiro de melhorias).
// Função pura — sem dependência de UI/Firestore.
import { CardStatus, CreditCard } from './types';

export const CARD_STATUS_ORDER: CardStatus[] = [
  'principal', 'ativo', 'em_extincao', 'bloqueado', 'encerrado',
];

/** Cartões sem `status` (legado) herdam de `active`: true → 'ativo', false → 'bloqueado'. */
export function resolveCardStatus(card: Pick<CreditCard, 'status' | 'active'>): CardStatus {
  if (card.status) return card.status;
  return card.active === false ? 'bloqueado' : 'ativo';
}

/** Cartão aparece como opção padrão para compra nova? (regra do item 4) */
export function isSelectableForNewExpense(card: Pick<CreditCard, 'status' | 'active'>): boolean {
  const status = resolveCardStatus(card);
  return status === 'principal' || status === 'ativo';
}

/** `active` derivado do status — mantém o campo legado em sincronia ao salvar. */
export function activeFromStatus(status: CardStatus): boolean {
  return status === 'principal' || status === 'ativo';
}
