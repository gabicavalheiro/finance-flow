import { BillingCycle, SubscriptionStatus } from '@/lib/subscriptions';

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Mensal',
  annual:  'Anual',
};

export const POPULAR_ICONS = [
  '🎬', '🎵', '☁️', '💻', '🎮', '📰', '🏋️', '📚', '🔒', '📺',
  '🎧', '🛡️', '📦', '🌐', '✉️', '🗺️', '🔑', '🎙️', '📱', '⚡',
];

// ─── Form types ───────────────────────────────────────────────────────────────

export interface FormState {
  name:            string;
  amount:          number;
  billingCycle:    BillingCycle;
  billingDay:      number;
  category:        string;
  icon:            string;
  url:             string;
  notes:           string;
  cardId:          string;
  /** Status granular — o `active` legado é derivado dele ao salvar. */
  status:          SubscriptionStatus;
  /** Só exibido/editado quando status = 'cancelada' ('YYYY-MM-DD'). */
  accessUntil:     string;
  /** Só exibido/editado quando status = 'cancelada' ('YYYY-MM-DD'). */
  cancelDate:      string;
  /** Consumo extra médio por mês, cobrado por uso. 0 = não tem. */
  variableAverage: number;
}

export const EMPTY_FORM: FormState = {
  name: '', amount: 0, billingCycle: 'monthly',
  billingDay: 1, category: 'streaming', icon: '📦',
  url: '', notes: '', cardId: '',
  status: 'ativa', accessUntil: '', cancelDate: '', variableAverage: 0,
};

// ─── FormDialog ───────────────────────────────────────────────────────────────
