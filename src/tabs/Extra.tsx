import { Bike, Camera, CircleDollarSign, Plus, Trash2, Zap } from 'lucide-react'
import { useState } from 'react'
import type { TabProps } from '../App'
import { Button, Card, inputCls, MoneyInput, SectionTitle, Segmented } from '../components/ui'
import { ask } from '../components/confirm'
import { eletricaSummary } from '../lib/calc'
import { brl, dateLabel, monthLabel, todayISO, toMonthKey } from '../lib/format'
import type { ExtraSource } from '../types'

export const sources: Record<ExtraSource, { label: string; short: string; icon: typeof Camera; tone: string }> = {
  midia_allana: { label: 'Mídia / Video Maker Allana', short: 'Mídia Allana', icon: Camera, tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-400' },
  uber_moto: { label: 'Uber Moto', short: 'Uber Moto', icon: Bike, tone: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' },
  outro: { label: 'Outro', short: 'Outro', icon: CircleDollarSign, tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' },
}

export default function Extra({ data, month, storage }: TabProps) {
  const defaultDate = month === toMonthKey() ? todayISO() : `${month}-01`
  const [amount, setAmount] = useState(0)
  const [source, setSource] = useState<ExtraSource>('midia_allana')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [scope, setScope] = useState<'month' | 'all'>('month')

  const el = eletricaSummary(data)
  const list = data.extraIncomes
    .filter((e) => scope === 'all' || e.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const monthTotal = data.extraIncomes.filter((e) => e.date.startsWith(month)).reduce((t, e) => t + e.amount, 0)
  const bySource = (Object.keys(sources) as ExtraSource[]).map((k) => ({
    k, total: list.filter((e) => e.source === k).reduce((t, e) => t + e.amount, 0),
  }))

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (amount <= 0) return
    await storage.addExtraIncome({ amount, source, description, date, createdBy: data.settings.currentUser })
    setAmount(0); setDescription('')
  }

  return (
    <div className="pt-2">
      <div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-5 text-white shadow-lg shadow-amber-500/20">
        <div className="flex items-center gap-2 text-sm text-white/85"><Zap size={16} /> Total acumulado · Elétrica da Casa</div>
        <p className="tabular mt-1 text-4xl font-bold tracking-tight">{brl(el.balance)}</p>
        <p className="mt-1 text-sm text-white/85">Neste mês: {brl(monthTotal)} · 100% destinado à elétrica</p>
      </div>

      <SectionTitle>Lançamento rápido</SectionTitle>
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <MoneyInput value={amount} onChange={setAmount} />
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(sources) as ExtraSource[]).map((k) => {
              const S = sources[k]; const active = source === k
              return (
                <button type="button" key={k} onClick={() => setSource(k)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium ring-2 transition ${
                    active ? 'bg-emerald-500/10 ring-emerald-500 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 ring-transparent text-slate-500 dark:bg-white/5'}`}>
                  <S.icon size={20} />{S.short}
                </button>
              )
            })}
          </div>
          <input className={inputCls} placeholder="Descrição (ex.: vídeo casamento)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          <Button type="submit" className="w-full" disabled={amount <= 0}><Plus size={18} /> Adicionar entrada</Button>
        </form>
      </Card>

      <SectionTitle>Histórico</SectionTitle>
      <Segmented value={scope} onChange={setScope}
        options={[{ value: 'month', label: monthLabel(month, true) }, { value: 'all', label: 'Todos os meses' }]} />

      <div className="mt-3 grid grid-cols-3 gap-2">
        {bySource.map(({ k, total }) => (
          <Card key={k} className="p-3">
            <p className="truncate text-[11px] text-slate-500">{sources[k].short}</p>
            <p className="tabular text-sm font-bold">{brl(total)}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-3 p-2">
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">Nenhuma entrada {scope === 'month' ? 'neste mês' : 'ainda'}.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {list.map((e) => {
              const S = sources[e.source]
              return (
                <li key={e.id} className="flex items-center gap-3 px-2 py-2.5">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${S.tone}`}><S.icon size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description || S.label}</p>
                    <p className="text-xs text-slate-500">{dateLabel(e.date)} · {S.short} · {e.createdBy}</p>
                  </div>
                  <p className="tabular text-sm font-semibold text-emerald-600 dark:text-emerald-400">+{brl(e.amount)}</p>
                  <button aria-label="Excluir" onClick={async () => (await ask('Excluir esta entrada?', { okLabel: 'Excluir', danger: true })) && storage.deleteExtraIncome(e.id)}
                    className="grid size-9 place-items-center rounded-full text-slate-400 active:bg-rose-500/10 active:text-rose-500"><Trash2 size={16} /></button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
