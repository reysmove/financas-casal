/**
 * Camada de persistência.
 *
 * Hoje: localStorage, com UMA chave por coleção (equivalente a uma tabela).
 * Futuro: trocar `localAdapter` por um `supabaseAdapter` que implemente a mesma
 * interface `StorageAdapter` — o restante do app não precisa mudar, pois todas
 * as funções já são assíncronas.
 *
 * Tabelas sugeridas no Supabase:
 *   settings, budget_groups, budget_items, monthly_payments,
 *   margin_expenses, extra_incomes, goals, split_rules, contributions
 */
import type {
  AppData, BudgetGroup, BudgetItem, Contribution, ExtraIncome, Goals,
  MarginExpense, MonthKey, MonthlyPayment, Settings, SplitRules,
} from '../types'

// ---------- Adapter genérico ----------

export interface StorageAdapter {
  get<T>(collection: string): Promise<T | null>
  set<T>(collection: string, value: T): Promise<void>
  subscribe(cb: () => void): () => void
}

const PREFIX = 'financas-aa:v1:'

const localAdapter: StorageAdapter = {
  async get<T>(collection: string) {
    const raw = localStorage.getItem(PREFIX + collection)
    if (!raw) return null
    try { return JSON.parse(raw) as T } catch { return null }
  },
  async set<T>(collection: string, value: T) {
    localStorage.setItem(PREFIX + collection, JSON.stringify(value))
    listeners.forEach((l) => l())
  },
  subscribe(cb) {
    listeners.add(cb)
    // Sincroniza entre abas abertas no mesmo aparelho
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith(PREFIX)) cb() }
    window.addEventListener('storage', onStorage)
    return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage) }
  },
}
const listeners = new Set<() => void>()

let adapter: StorageAdapter = localAdapter
/** Ponto único para plugar o Supabase no futuro. */
export function setStorageAdapter(a: StorageAdapter) { adapter = a }
export const subscribe = (cb: () => void) => adapter.subscribe(cb)

// ---------- Utilidades ----------

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`)

const C = {
  settings: 'settings',
  groups: 'budget_groups',
  items: 'budget_items',
  payments: 'monthly_payments',
  marginExpenses: 'margin_expenses',
  extraIncomes: 'extra_incomes',
  goals: 'goals',
  splitRules: 'split_rules',
  contributions: 'contributions',
} as const

// ---------- Dados iniciais ----------

const defaultSettings: Settings = { mainIncome: 8000, theme: 'dark', currentUser: 'Alex' }

const defaultGroups: BudgetGroup[] = [
  { id: 'g-casa', name: 'Casa, Mercado & Educação', icon: 'home', order: 1 },
  { id: 'g-cartao', name: 'Cartão, Assinaturas & Lazer', icon: 'card', order: 2 },
  { id: 'g-saude', name: 'Saúde & Cuidados Pessoais', icon: 'heart', order: 3 },
  { id: 'g-transporte', name: 'Transporte', icon: 'car', order: 4 },
]

const it = (id: string, groupId: string, name: string, amount: number, order: number, isFreeMargin = false): BudgetItem =>
  ({ id, groupId, name, amount, order, ...(isFreeMargin ? { isFreeMargin } : {}) })

const defaultItems: BudgetItem[] = [
  it('i-mercado', 'g-casa', 'Alimentação / Supermercado', 1500, 1),
  it('i-faculdade', 'g-casa', 'Faculdade (Alex)', 598, 2),
  it('i-musica', 'g-casa', 'Curso de música (Allana)', 115, 3),
  it('i-internet', 'g-casa', 'Internet', 100, 4),
  it('i-garagem', 'g-casa', 'Garagem', 50, 5),
  it('i-cartao', 'g-cartao', 'Cartão de crédito (teto)', 1000, 1),
  it('i-fastfood', 'g-cartao', 'Fastfood / Delivery (teto)', 200, 2),
  it('i-almoco', 'g-cartao', 'Almoço fora', 110, 3),
  it('i-netflix', 'g-cartao', 'Netflix', 63.8, 4),
  it('i-disney', 'g-cartao', 'Disney+', 29.9, 5),
  it('i-futebol', 'g-cartao', 'Futebol (Alex - R$ 5/semana)', 20, 6),
  it('i-margem', 'g-cartao', 'Margem Livre / Imprevistos', 400, 7, true),
  it('i-academia', 'g-saude', 'Academia', 318, 1),
  it('i-cabelo', 'g-saude', 'Corte de cabelo (Alex)', 149.8, 2),
  it('i-sobrancelha', 'g-saude', 'Sobrancelha (Alex - R$ 15/semana)', 60, 3),
  it('i-cuidados', 'g-saude', 'Cuidados pessoais (Allana)', 300, 4),
  it('i-combustivel', 'g-transporte', 'Combustível', 200, 1),
  it('i-oleo', 'g-transporte', 'Óleo', 45, 2),
]

const defaultGoals: Goals = { emergencyTarget: 30000, emergencyBalance: 0, eletricaTarget: 0, eletricaSpent: 0 }

const defaultSplit: SplitRules = {
  phase1: { reserva: 100, casa: 0, investimentos: 0 },
  phase2: { reserva: 0, casa: 50, investimentos: 50 },
}

async function getOr<T>(key: string, fallback: T): Promise<T> {
  const v = await adapter.get<T>(key)
  if (v === null) { await adapter.set(key, fallback); return fallback }
  return v
}

// ---------- API pública ----------

export async function loadAll(): Promise<AppData> {
  const [settings, groups, items, payments, marginExpenses, extraIncomes, goals, splitRules, contributions] =
    await Promise.all([
      getOr(C.settings, defaultSettings),
      getOr(C.groups, defaultGroups),
      getOr(C.items, defaultItems),
      getOr<MonthlyPayment[]>(C.payments, []),
      getOr<MarginExpense[]>(C.marginExpenses, []),
      getOr<ExtraIncome[]>(C.extraIncomes, []),
      getOr(C.goals, defaultGoals),
      getOr(C.splitRules, defaultSplit),
      getOr<Contribution[]>(C.contributions, []),
    ])
  return { settings, groups, items, payments, marginExpenses, extraIncomes, goals, splitRules, contributions }
}

// Settings
export async function updateSettings(patch: Partial<Settings>) {
  const cur = await getOr(C.settings, defaultSettings)
  await adapter.set(C.settings, { ...cur, ...patch })
}

// Orçamento
export async function updateBudgetItem(id: string, patch: Partial<Omit<BudgetItem, 'id'>>) {
  const items = await getOr(C.items, defaultItems)
  await adapter.set(C.items, items.map((i) => (i.id === id ? { ...i, ...patch } : i)))
}

export async function setPaymentStatus(month: MonthKey, itemId: string, paid: boolean, by: MonthlyPayment['paidBy']) {
  const list = await getOr<MonthlyPayment[]>(C.payments, [])
  const rest = list.filter((p) => !(p.month === month && p.itemId === itemId))
  const next = paid ? [...rest, { month, itemId, paid: true, paidAt: new Date().toISOString(), paidBy: by }] : rest
  await adapter.set(C.payments, next)
}

// Margem Livre
export async function addMarginExpense(e: Omit<MarginExpense, 'id' | 'createdAt'>) {
  const list = await getOr<MarginExpense[]>(C.marginExpenses, [])
  await adapter.set(C.marginExpenses, [...list, { ...e, id: uid(), createdAt: new Date().toISOString() }])
}
export async function deleteMarginExpense(id: string) {
  const list = await getOr<MarginExpense[]>(C.marginExpenses, [])
  await adapter.set(C.marginExpenses, list.filter((e) => e.id !== id))
}

// Renda extra
export async function addExtraIncome(e: Omit<ExtraIncome, 'id' | 'createdAt'>) {
  const list = await getOr<ExtraIncome[]>(C.extraIncomes, [])
  await adapter.set(C.extraIncomes, [...list, { ...e, id: uid(), createdAt: new Date().toISOString() }])
}
export async function deleteExtraIncome(id: string) {
  const list = await getOr<ExtraIncome[]>(C.extraIncomes, [])
  await adapter.set(C.extraIncomes, list.filter((e) => e.id !== id))
}

// Metas
export async function updateGoals(patch: Partial<Goals>) {
  const cur = await getOr(C.goals, defaultGoals)
  await adapter.set(C.goals, { ...cur, ...patch })
}
export async function updateSplitRules(rules: SplitRules) {
  await adapter.set(C.splitRules, rules)
}

// Aportes (aplicar a sobra do mês)
export async function addContribution(c: Omit<Contribution, 'id' | 'date'>) {
  const list = await getOr<Contribution[]>(C.contributions, [])
  await adapter.set(C.contributions, [...list, { ...c, id: uid(), date: new Date().toISOString() }])
  const goals = await getOr(C.goals, defaultGoals)
  await adapter.set(C.goals, { ...goals, emergencyBalance: goals.emergencyBalance + c.reserva })
}
export async function deleteContribution(id: string) {
  const list = await getOr<Contribution[]>(C.contributions, [])
  const c = list.find((x) => x.id === id)
  if (!c) return
  await adapter.set(C.contributions, list.filter((x) => x.id !== id))
  const goals = await getOr(C.goals, defaultGoals)
  await adapter.set(C.goals, { ...goals, emergencyBalance: Math.max(0, goals.emergencyBalance - c.reserva) })
}

// Backup
export async function exportBackup(): Promise<string> {
  return JSON.stringify(await loadAll(), null, 2)
}
export async function importBackup(json: string) {
  const d = JSON.parse(json) as AppData
  await Promise.all([
    adapter.set(C.settings, d.settings), adapter.set(C.groups, d.groups), adapter.set(C.items, d.items),
    adapter.set(C.payments, d.payments), adapter.set(C.marginExpenses, d.marginExpenses),
    adapter.set(C.extraIncomes, d.extraIncomes), adapter.set(C.goals, d.goals),
    adapter.set(C.splitRules, d.splitRules), adapter.set(C.contributions, d.contributions),
  ])
}
