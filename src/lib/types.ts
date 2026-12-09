export type CardBrand = 'visa' | 'mastercard' | 'elo' | 'amex' | 'other';

export interface CreditCard {
  id: string;
  name: string;
  brand: CardBrand;
  lastDigits: string;
  limit: number;
  /** Dia do mês em que a fatura fecha (ex: 10) */
  closingDay: number;
  /** Dia do mês em que a fatura vence (ex: 17) */
  dueDay: number;
  customGradient?: string;
  /** false = cartão bloqueado/inativo — some das seleções de novo gasto, mas
   *  permanece visível com o que ainda falta pagar até o fim das parcelas.
   *  Mantido por compatibilidade; `status` (abaixo) é mais granular — ver
   *  `resolveCardStatus` em `lib/cardStatus.ts`. */
  active: boolean;
  /** Status granular do cartão (Prioridade 2 do roteiro de melhorias).
   *  Cartões sem este campo (legado) são resolvidos a partir de `active`. */
  status?: CardStatus;
}

export type CardStatus = 'principal' | 'ativo' | 'em_extincao' | 'bloqueado' | 'encerrado';

export const CARD_STATUS_CONFIG: Record<CardStatus, { label: string }> = {
  principal:   { label: 'Principal' },
  ativo:       { label: 'Ativo' },
  em_extincao: { label: 'Em extinção' },
  bloqueado:   { label: 'Bloqueado' },
  encerrado:   { label: 'Encerrado' },
};

export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'entertainment'
  | 'health'
  | 'education'
  | 'shopping'
  | 'home'
  | 'travel'
  | 'subscription'
  | 'loan'
  | 'pix_credit'
  | 'other';

export interface Expense {
  id: string;
  cardId: string;
  name: string;
  totalAmount: number;
  category: ExpenseCategory;
  date: string;
  installments: number;
  currentInstallment?: number;
  /** Quem é responsável pelo gasto. Ausente = não informado. */
  responsavel?: Responsavel;
  /** Só relevante quando responsavel = 'ambos'. */
  split?: SplitInfo;
  /** Chave determinística da importação por planilha — permite pular linhas
   *  que já foram importadas. Ausente em lançamentos criados na mão. */
  importKey?: string;
}

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  category: ExpenseCategory;
  paidMonths: string[];
  paymentMethod: PaymentMethod;
  /** Valor que costuma variar (ex.: medicamentos). `amount` é o valor padrão,
   *  contado todo mês; cada mês pode ser ajustado em `amountByMonth`. */
  variable?: boolean;
  /** Ajustes por mês: 'YYYY-MM' → valor real daquele mês. */
  amountByMonth?: Record<string, number>;
  /** Quem é responsável pelo gasto. Ausente = não informado. */
  responsavel?: Responsavel;
  /** Só relevante quando responsavel = 'ambos'. */
  split?: SplitInfo;
}

export interface MonthlyInstallment {
  expenseId: string;
  expenseName: string;
  cardId: string;
  amount: number;
  installmentNumber: number;
  totalInstallments: number;
  category: ExpenseCategory;
  month: string;
}

export type IncomeCategory =
  | 'salary'
  | 'freelance'
  | 'rental'
  | 'investment'
  | 'bonus'
  | 'other_income';

export interface FixedIncome {
  id: string;
  name: string;
  amount: number;
  category: IncomeCategory;
  receiveDay?: number;
  receivedMonths: string[];
  /** Quem é responsável pelo ganho. Ausente = não informado. */
  responsavel?: Responsavel;
  /** Só relevante quando responsavel = 'ambos'. */
  split?: SplitInfo;
}

export const INCOME_CATEGORY_CONFIG: Record<IncomeCategory, { label: string; icon: string; color: string }> = {
  salary:       { label: 'Salário',       icon: 'Briefcase',        color: '152 69% 45%'  },
  freelance:    { label: 'Freelance',      icon: 'Laptop',           color: '210 70% 55%'  },
  rental:       { label: 'Aluguel',        icon: 'Building2',        color: '45 90% 50%'   },
  investment:   { label: 'Investimento',   icon: 'TrendingUp',       color: '0 0% 60%'  },
  bonus:        { label: 'Bônus',          icon: 'Gift',             color: '320 70% 55%'  },
  other_income: { label: 'Outros ganhos',  icon: 'CircleDollarSign', color: '240 5% 55%'   },
};

export const CATEGORY_CONFIG: Record<ExpenseCategory, { label: string; icon: string; color: string }> = {
  food:         { label: 'Alimentação', icon: 'UtensilsCrossed', color: '30 90% 55%'  },
  transport:    { label: 'Transporte',  icon: 'Car',             color: '200 80% 50%' },
  entertainment:{ label: 'Lazer',       icon: 'Gamepad2',        color: '280 70% 58%' },
  health:       { label: 'Saúde',       icon: 'Heart',           color: '0 72% 51%'   },
  education:    { label: 'Educação',    icon: 'GraduationCap',   color: '210 70% 55%' },
  shopping:     { label: 'Compras',     icon: 'ShoppingBag',     color: '320 70% 55%' },
  home:         { label: 'Casa',        icon: 'Home',            color: '152 69% 45%' },
  travel:       { label: 'Viagem',      icon: 'Plane',           color: '45 90% 50%'  },
  subscription: { label: 'Assinatura',  icon: 'Repeat',          color: '0 0% 60%' },
  loan:         { label: 'Empréstimo',  icon: 'Landmark',        color: '38 92% 50%'  },
  pix_credit:   { label: 'PIX Crédito', icon: 'Zap',             color: '155 70% 42%' },
  other:        { label: 'Outros',      icon: 'MoreHorizontal',  color: '240 5% 55%'  },
};

export const BRAND_GRADIENTS: Record<CardBrand, string> = {
  visa:       'gradient-card-visa',
  mastercard: 'gradient-card-mastercard',
  elo:        'gradient-card-elo',
  amex:       'gradient-card-amex',
  other:      'gradient-card-default',
};

export type PaymentMethod = 'pix' | 'cash' | 'transfer' | 'debit' | 'boleto' | 'other';

export interface VariableTransaction {
  id: string;
  name: string;
  amount: number;
  /** 'transfer' = movimentação entre contas/pagamento de fatura — não entra
   *  em receitas nem despesas do dashboard (evita contar o gasto 2x, já que
   *  a compra em si já foi contada via parcela do cartão). */
  type: 'income' | 'expense' | 'transfer';
  paymentMethod: PaymentMethod;
  category: ExpenseCategory | IncomeCategory;
  date: string;
  responsavel?: Responsavel;
  split?: SplitInfo;
  /** Chave determinística da importação por planilha — permite pular linhas
   *  que já foram importadas. Ausente em lançamentos criados na mão. */
  importKey?: string;
}

export const PAYMENT_METHOD_CONFIG: Record<PaymentMethod, { label: string; icon: string }> = {
  pix:      { label: 'PIX',           icon: 'Zap'           },
  cash:     { label: 'Dinheiro',      icon: 'Banknote'      },
  transfer: { label: 'Transferência', icon: 'ArrowLeftRight' },
  debit:    { label: 'Débito',        icon: 'CreditCard'    },
  boleto:   { label: 'Boleto',        icon: 'FileText'      },
  other:    { label: 'Outro',         icon: 'MoreHorizontal' },
};

// ─── Responsável / divisão de gastos (Prioridade 1, item 3) ──────────────────
export type Responsavel = 'gabriela' | 'luan' | 'ambos' | 'a_confirmar';

export const RESPONSAVEL_CONFIG: Record<Responsavel, { label: string }> = {
  gabriela:    { label: 'Gabriela' },
  luan:        { label: 'Luan' },
  ambos:       { label: 'Nós dois' },
  a_confirmar: { label: 'A confirmar' },
};

/** Só usado quando responsavel = 'ambos'. */
export interface SplitInfo {
  /** % da Gabriela no total (0–100); o resto é do Luan. Padrão 50. */
  gabrielaPercent?: number;
  /** Quanto da parte do Luan já foi reembolsado. */
  reimbursedAmount?: number;
}
