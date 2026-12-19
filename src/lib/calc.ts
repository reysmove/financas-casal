import type { AppData, MonthKey, SplitPercent } from '../types'

export function monthSummary(data: AppData, month: MonthKey) {
  const income = data.settings.mainIncome
  const margin = data.items.find((i) => i.isFreeMargin)
  const marginCap = margin?.amount ?? 0
  const plannedTotal = data.items.reduce((s, i) => s + i.amount, 0)

  const paidIds = new Set(data.payments.filter((p) => p.month === month && p.paid).map((p) => p.itemId))
  const paidFixed = data.items
    .filter((i) => !i.isFreeMargin && paidIds.has(i.id))
    .reduce((s, i) => s + i.amount, 0)

  const marginExpenses = data.marginExpenses.filter((e) => e.date.startsWith(month))
  const marginUsed = marginExpenses.reduce((s, e) => s + e.amount, 0)
  const marginSaved = Math.max(0, marginCap - marginUsed)
  const marginOver = Math.max(0, marginUsed - marginCap)
  const marginRefill = Math.min(marginUsed, marginCap)

  const baseSurplus = income - plannedTotal
  const surplus = baseSurplus + marginSaved - marginOver
  const spent = paidFixed + marginUsed

  return {
    income, plannedTotal, spent, paidIds, baseSurplus, surplus,
    marginCap, marginUsed, marginSaved, marginOver, marginRefill, marginExpenses,
  }
}

export function splitSurplus(amount: number, data: AppData) {
  const { emergencyTarget, emergencyBalance } = data.goals
  const remaining = Math.max(0, emergencyTarget - emergencyBalance)
  const phase: 1 | 2 = remaining > 0 ? 1 : 2
  const apply = (v: number, p: SplitPercent) => ({
    reserva: (v * p.reserva) / 100,
    casa: (v * p.casa) / 100,
    investimentos: (v * p.investimentos) / 100,
  })
  if (phase === 2) return { phase, remaining, ...round(apply(amount, data.splitRules.phase2)) }

  const r = apply(amount, data.splitRules.phase1)
  // Se a parte da reserva ultrapassar o que falta, o excedente segue a regra da Fase 2
  if (r.reserva > remaining) {
    const overflow = r.reserva - remaining
    const o = apply(overflow, { ...data.splitRules.phase2, reserva: 0 })
    const p2Total = data.splitRules.phase2.casa + data.splitRules.phase2.investimentos
    const scale = p2Total > 0 ? 100 / p2Total : 0
    r.reserva = remaining
    r.casa += o.casa * scale
    r.investimentos += o.investimentos * scale
    if (scale === 0) r.investimentos += overflow
  }
  return { phase, remaining, ...round(r) }
}

const round = (o: { reserva: number; casa: number; investimentos: number }) => ({
  reserva: Math.round(o.reserva * 100) / 100,
  casa: Math.round(o.casa * 100) / 100,
  investimentos: Math.round(o.investimentos * 100) / 100,
})

export function eletricaSummary(data: AppData) {
  const received = data.extraIncomes.reduce((s, e) => s + e.amount, 0)
  return { received, spent: data.goals.eletricaSpent, balance: received - data.goals.eletricaSpent }
}
