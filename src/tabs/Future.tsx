import { CalendarClock, Check, Home, LineChart, Settings2, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { TabProps } from '../App'
import { Button, Card, Label, MoneyInput, Progress, SectionTitle, Sheet } from '../components/ui'
import { ask } from '../components/confirm'
import { monthSummary, splitSurplus } from '../lib/calc'
import { brl, monthLabel } from '../lib/format'
import type { SplitPercent, SplitRules } from '../types'

export default function Future({ data, month, storage }: TabProps) {
  const s = monthSummary(data, month)
  const [custom, setCustom] = useState<number | null>(null)
  const [rulesOpen, setRulesOpen] = useState(false)
  const amount = custom ?? s.surplus
  const split = splitSurplus(amount, data)
  const { emergencyBalance, emergencyTarget } = data.goals

  const totals = data.contributions.reduce(
    (t, c) => ({ casa: t.casa + c.casa, investimentos: t.investimentos + c.investimentos }), { casa: 0, investimentos: 0 })
  const alreadyThisMonth = data.contributions.some((c) => c.month === month)
  const monthlyToReserve = splitSurplus(s.surplus, data).reserva
  const monthsLeft = split.remaining > 0 && monthlyToReserve > 0 ? Math.ceil(split.remaining / monthlyToReserve) : 0

  const register = async () => {
    if (amount <= 0) return
    if (alreadyThisMonth && !(await ask(`Já existe um aporte em ${monthLabel(month)}. Registrar outro?`, { okLabel: 'Registrar' }))) return
    await storage.addContribution({ month, ...split, total: amount, createdBy: data.settings.currentUser })
    setCustom(null)
  }

  return (
    <div className="pt-2">
      <div className="grid grid-cols-2 gap-2">
        <PhaseCard active={split.phase === 1} n={1} title="Reserva de Emergência" sub={`até ${brl(emergencyTarget)}`} />
        <PhaseCard active={split.phase === 2} n={2} title="Casa & Investimentos" sub="após completar a reserva" />
      </div>

      <Card className="mt-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"><ShieldCheck size={20} /></span>
          <div className="flex-1">
            <div className="flex justify-between text-sm"><span className="font-semibold">Reserva</span><span className="tabular font-semibold">{brl(emergencyBalance)}</span></div>
            <div className="mt-2"><Progress value={emergencyBalance} total={emergencyTarget} /></div>
          </div>
        </div>
        {split.phase === 1 && monthsLeft > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
            <CalendarClock size={14} /> No ritmo atual, faltam ~{monthsLeft} {monthsLeft === 1 ? 'mês' : 'meses'} para completar.
          </p>
        )}
      </Card>

      <SectionTitle action={
        <button onClick={() => setRulesOpen(true)} className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400"><Settings2 size={14} /> Regras</button>
      }>Divisão da sobra · {monthLabel(month, true)}</SectionTitle>
      <Card>
        <Label>Valor a dividir</Label>
        <MoneyInput value={amount} onChange={setCustom} />
        <p className="mt-2 px-1 text-xs text-slate-500">
          Sobra base {brl(s.baseSurplus)} {s.marginSaved > 0 && `+ ${brl(s.marginSaved)} da Margem Livre`}
          {s.marginOver > 0 && `− ${brl(s.marginOver)} estouro`}
          {custom !== null && <button className="ml-2 font-semibold text-emerald-600 dark:text-emerald-400" onClick={() => setCustom(null)}>usar sobra real</button>}
        </p>

        <div className="mt-4 space-y-2">
          <SplitRow icon={<ShieldCheck size={18} />} tone="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" label="Reserva de Emergência" value={split.reserva} total={amount} />
          <SplitRow icon={<Home size={18} />} tone="bg-sky-500/15 text-sky-600 dark:text-sky-400" label="Casa" value={split.casa} total={amount} />
          <SplitRow icon={<LineChart size={18} />} tone="bg-violet-500/15 text-violet-600 dark:text-violet-400" label="Investimentos" value={split.investimentos} total={amount} />
        </div>
        <Button className="mt-4 w-full" onClick={register} disabled={amount <= 0}><Check size={18} /> Registrar aporte do mês</Button>
        <p className="mt-2 px-1 text-center text-xs text-slate-500">O valor da reserva é somado automaticamente ao saldo.</p>
      </Card>

      <SectionTitle>Acumulado</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        <Total label="Reserva" value={emergencyBalance} />
        <Total label="Casa" value={totals.casa} />
        <Total label="Investido" value={totals.investimentos} />
      </div>

      {data.contributions.length > 0 && (
        <>
          <SectionTitle>Histórico de aportes</SectionTitle>
          <Card className="p-2">
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {[...data.contributions].sort((a, b) => b.date.localeCompare(a.date)).map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{monthLabel(c.month)}</p>
                    <p className="truncate text-xs text-slate-500">R {brl(c.reserva)} · C {brl(c.casa)} · I {brl(c.investimentos)}</p>
                  </div>
                  <p className="tabular text-sm font-semibold">{brl(c.total)}</p>
                  <button aria-label="Excluir" onClick={async () => (await ask('Excluir este aporte? O valor será retirado da reserva.', { okLabel: 'Excluir', danger: true })) && storage.deleteContribution(c.id)}
                    className="grid size-9 place-items-center rounded-full text-slate-400 active:bg-rose-500/10 active:text-rose-500"><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <RulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} rules={data.splitRules} onSave={storage.updateSplitRules} />
    </div>
  )
}

function PhaseCard({ active, n, title, sub }: { active: boolean; n: number; title: string; sub: string }) {
  return (
    <div className={`rounded-3xl p-4 ring-2 transition ${active ? 'bg-emerald-500/10 ring-emerald-500' : 'bg-white ring-transparent opacity-60 dark:bg-slate-900/70'}`}>
      <p className={`text-xs font-bold ${active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>FASE {n}{active && ' · ATUAL'}</p>
      <p className="mt-1 text-sm font-semibold leading-tight">{title}</p>
      <p className="mt-0.5 text-xs text-slate-500">{sub}</p>
    </div>
  )
}

function SplitRow({ icon, tone, label, value, total }: { icon: React.ReactNode; tone: string; label: string; value: number; total: number }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5 dark:bg-white/5">
      <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-slate-500">{total > 0 ? Math.round((value / total) * 100) : 0}%</p>
      </div>
      <p className="tabular font-bold">{brl(value)}</p>
    </div>
  )
}

const Total = ({ label, value }: { label: string; value: number }) => (
  <Card className="p-3"><p className="text-[11px] text-slate-500">{label}</p><p className="tabular text-sm font-bold">{brl(value)}</p></Card>
)

function RulesSheet({ open, onClose, rules, onSave }: { open: boolean; onClose: () => void; rules: SplitRules; onSave: (r: SplitRules) => Promise<void> }) {
  const [r, setR] = useState(rules)
  const sum = (p: SplitPercent) => p.reserva + p.casa + p.investimentos
  const valid = sum(r.phase1) === 100 && sum(r.phase2) === 100
  const field = (phase: keyof SplitRules, key: keyof SplitPercent, label: string) => (
    <label className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm">{label}</span>
      <span className="flex items-center gap-1">
        <input type="number" inputMode="numeric" min={0} max={100} value={r[phase][key]}
          onChange={(e) => setR({ ...r, [phase]: { ...r[phase], [key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } })}
          className="tabular w-20 rounded-xl bg-slate-100 px-3 py-2.5 text-right font-semibold outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-white/5" />
        <span className="text-slate-400">%</span>
      </span>
    </label>
  )
  return (
    <Sheet open={open} onClose={() => { setR(rules); onClose() }} title="Regras de divisão">
      {(['phase1', 'phase2'] as const).map((ph) => (
        <div key={ph} className="mb-4">
          <p className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            {ph === 'phase1' ? 'Fase 1 · reserva incompleta' : 'Fase 2 · reserva completa'}
            <span className={sum(r[ph]) === 100 ? 'text-emerald-500' : 'text-rose-500'}>{sum(r[ph])}%</span>
          </p>
          {field(ph, 'reserva', 'Reserva de Emergência')}
          {field(ph, 'casa', 'Casa')}
          {field(ph, 'investimentos', 'Investimentos')}
        </div>
      ))}
      <p className="mb-3 text-xs text-slate-500">Se a reserva completar no meio de um aporte, o excedente segue a regra da Fase 2.</p>
      <Button className="w-full" disabled={!valid} onClick={async () => { await onSave(r); onClose() }}>{valid ? 'Salvar' : 'Cada fase deve somar 100%'}</Button>
    </Sheet>
  )
}
