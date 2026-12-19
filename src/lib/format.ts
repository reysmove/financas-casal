import type { MonthKey } from '../types'

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl = (v: number) => brlFmt.format(Number.isFinite(v) ? v : 0)

/** Aceita "1.234,56", "1234,56", "1234.56" */
export function parseMoney(input: string): number {
  const s = input.trim().replace(/[R$\s]/g, '')
  if (!s) return 0
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s
  const n = Number(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}
export const moneyToInput = (v: number) => (v ? v.toFixed(2).replace('.', ',') : '')

export const toMonthKey = (d = new Date()): MonthKey =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export const todayISO = () => {
  const d = new Date()
  return `${toMonthKey(d)}-${String(d.getDate()).padStart(2, '0')}`
}
export function shiftMonth(m: MonthKey, delta: number): MonthKey {
  const [y, mo] = m.split('-').map(Number)
  return toMonthKey(new Date(y, mo - 1 + delta, 1))
}
export function monthLabel(m: MonthKey, short = false) {
  const [y, mo] = m.split('-').map(Number)
  const s = new Date(y, mo - 1, 1).toLocaleDateString('pt-BR', { month: short ? 'short' : 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1).replace(' de ', ' ')
}
export const dateLabel = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
export const pct = (v: number, total: number) => (total > 0 ? Math.min(100, Math.max(0, (v / total) * 100)) : 0)
