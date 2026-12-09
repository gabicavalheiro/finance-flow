// src/lib/subscriptionStatus.ts — status granular de assinatura (Prioridade 4,
// item 9 do roteiro). Mesmo padrão de lib/cardStatus.ts: assinatura sem o
// campo `status` (legado) é resolvida a partir do `active` boolean que já
// existia, então nada quebra pra quem já tinha assinaturas cadastradas.

export type SubscriptionStatus = 'ativa' | 'pausada' | 'cancelada' | 'trial';

export const SUBSCRIPTION_STATUS_CONFIG: Record<SubscriptionStatus, { label: string }> = {
  ativa:     { label: 'Ativa' },
  pausada:   { label: 'Pausada' },
  cancelada: { label: 'Cancelada' },
  trial:     { label: 'Trial' },
};

export const SUBSCRIPTION_STATUS_ORDER: SubscriptionStatus[] = ['trial', 'ativa', 'pausada', 'cancelada'];

interface StatusSource {
  status?: SubscriptionStatus;
  active: boolean;
}

/** Status efetivo: usa `status` se tiver, senão cai pro `active` legado. */
export function resolveSubscriptionStatus(sub: StatusSource): SubscriptionStatus {
  if (sub.status) return sub.status;
  return sub.active ? 'ativa' : 'pausada';
}

/** `active` legado correspondente a um novo status — mantém os dois em sincronia. */
export function activeFromStatus(status: SubscriptionStatus): boolean {
  return status === 'ativa' || status === 'trial';
}

interface ChargeSource extends StatusSource {
  /** 'YYYY-MM-DD' — até quando o acesso contratado vale, mesmo após cancelar. */
  accessUntil?: string;
}

/**
 * true = a assinatura gera cobrança no `month` informado ('YYYY-MM').
 *  - pausada: nunca cobra enquanto durar a pausa.
 *  - cancelada: cobra até o mês de `accessUntil` (ela já foi paga até lá);
 *    sem `accessUntil`, considera que o acesso já encerrou.
 *  - ativa/trial: cobra normalmente.
 */
export function chargesInMonth(sub: ChargeSource, month: string): boolean {
  const status = resolveSubscriptionStatus(sub);
  if (status === 'pausada') return false;
  if (status === 'cancelada') {
    if (!sub.accessUntil) return false;
    return month <= sub.accessUntil.slice(0, 7);
  }
  return true; // ativa / trial
}
