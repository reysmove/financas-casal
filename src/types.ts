// Modelos de dados. Cada coleção mapeia 1:1 para uma futura tabela no Supabase.

export type ID = string
export type Person = 'Alex' | 'Allana'
/** Mês no formato "AAAA-MM" */
export type MonthKey = string

export interface Settings {
  mainIncome: number
  theme: 'dark' | 'light'
  currentUser: Person
}

export interface BudgetGroup {
  id: ID
  name: string
  icon: 'home' | 'card' | 'heart' | 'car'
  order: number
}

export interface BudgetItem {
  id: ID
  groupId: ID
  name: string
  amount: number
  order: number
  /** Item especial: Margem Livre (teto com reposição) */
  isFreeMargin?: boolean
}

/** Status de pagamento de um item num mês. Tabela: monthly_payments (month, item_id) */
export interface MonthlyPayment {
  month: MonthKey
  itemId: ID
  paid: boolean
  paidAt?: string
  paidBy?: Person
}

/** Gastos lançados contra a Margem Livre. Tabela: margin_expenses */
export interface MarginExpense {
  id: ID
  date: string // AAAA-MM-DD
  description: string
  amount: number
  createdBy: Person
  createdAt: string
}

export type ExtraSource = 'midia_allana' | 'uber_moto' | 'outro'

/** Entradas de renda extra (100% para a Elétrica da Casa). Tabela: extra_incomes */
export interface ExtraIncome {
  id: ID
  date: string
  description: string
  source: ExtraSource
  amount: number
  createdBy: Person
  createdAt: string
}

export interface Goals {
  emergencyTarget: number
  emergencyBalance: number
  eletricaTarget: number
  /** Valor já gasto/usado da verba da Elétrica */
  eletricaSpent: number
}

export interface SplitPercent {
  reserva: number
  casa: number
  investimentos: number
}

export interface SplitRules {
  phase1: SplitPercent
  phase2: SplitPercent
}

/** Registro da sobra mensal aplicada nas metas. Tabela: contributions */
export interface Contribution {
  id: ID
  month: MonthKey
  date: string
  reserva: number
  casa: number
  investimentos: number
  total: number
  createdBy: Person
}

export interface AppData {
  settings: Settings
  groups: BudgetGroup[]
  items: BudgetItem[]
  payments: MonthlyPayment[]
  marginExpenses: MarginExpense[]
  extraIncomes: ExtraIncome[]
  goals: Goals
  splitRules: SplitRules
  contributions: Contribution[]
}
