import { Car, Check, CreditCard, HeartPulse, Home, Plus, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import type { TabProps } from '../App'
import { Button, Card, inputCls, Label, MoneyInput, Progress, SectionTitle, Sheet } from '../components/ui'
import { ask } from '../components/confirm'
import { monthSummary } from '../lib/calc'
import { brl, dateLabel, todayISO, toMonthKey } from '../lib/format'
import type { BudgetGroup, BudgetItem } from '../types'

const groupIcons: Record<BudgetGroup['icon'], typeof Home> = { home: Home, card: CreditCard, heart: HeartPulse, car: Car }

export default function Budget({ data, month, storage }: TabProps) {
  const s = monthSummary(data, month)
  const [editing, setEditing] = useState<BudgetItem | null>(null)
  const [editValue, setEditValue] = useState(0)
  const [addOpen, setAddOpen] = useState(false)

  const groups = [...data.groups].sort((a, b) => a.order - b.order)
  const fixedItems = data.items.filter((i) => !i.isFreeMargin)
  const paidCount = fixedItems.filter((i) => s.paidIds.has(i.id)).length
  const paidValue = fixedItems.filter((i) => s.paidIds.has(i.id)).reduce((t, i) => t + i.amount, 0)
  const fixedTotal = fixedItems.reduce((t, i) => t + i.amount, 0)

  const toggle = (id: string) => storage.setPaymentStatus(month, id, !s.paidIds.has(id), data.settings.currentUser)

  return (
    <div className="pt-2">
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Contas pagas no mês</p>
            <p className="tabular text-2xl font-bold">{paidCount}<span className="text-base font-medium text-slate-400"> / {fixedItems.length}</span></p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Pago</p>
            <p className="tabular font-semibold">{brl(paidValue)}</p>
            <p className="tabular text-xs text-slate-500">pendente {brl(fixedTotal - paidValue)}</p>
          </div>
        </div>
        <div className="mt-3"><Progress value={paidValue} total={fixedTotal} /></div>
      </Card>

      {/* Margem Livre */}
      <SectionTitle>Margem Livre · teto com reposição</SectionTitle>
      <Card className="ring-amber-500/30 dark:ring-amber-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400"><Wallet size={20} /></span>
            <div>
              <p className="font-semibold">Imprevistos do dia a dia</p>
              <button className="text-xs text-slate-500 underline decoration-dotted" onClick={() => {
                const m = data.items.find((i) => i.isFreeMargin); if (m) { setEditing(m); setEditValue(m.amount) }
              }}>Teto {brl(s.marginCap)}</button>
            </div>
          </div>
          <p className={`tabular text-xl font-bold ${s.marginOver > 0 ? 'text-rose-500' : ''}`}>{brl(s.marginCap - s.marginUsed)}</p>
        </div>
        <div className="mt-3"><Progress value={s.marginUsed} total={s.marginCap} color={s.marginOver > 0 ? 'rose' : 'amber'} /></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Mini label="Usado no mês" value={s.marginUsed} />
          <Mini label="Reposição próx. mês" value={s.marginRefill} />
          <Mini label="Economizado" value={s.marginSaved} tone="text-emerald-600 dark:text-emerald-400" />
        </div>
        {s.marginOver > 0 && <p className="mt-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">Estourou {brl(s.marginOver)} — sai da sobra do mês.</p>}

        <Button className="mt-3 w-full" onClick={() => setAddOpen(true)}><Plus size={18} /> Lançar gasto</Button>

        {s.marginExpenses.length > 0 && (
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
            {[...s.marginExpenses].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.description || 'Gasto'}</p>
                  <p className="text-xs text-slate-500">{dateLabel(e.date)} · {e.createdBy}</p>
                </div>
                <p className="tabular text-sm font-semibold">{brl(e.amount)}</p>
                <button aria-label="Excluir" onClick={async () => (await ask('Excluir este gasto?', { okLabel: 'Excluir', danger: true })) && storage.deleteMarginExpense(e.id)}
                  className="grid size-9 place-items-center rounded-full text-slate-400 active:bg-rose-500/10 active:text-rose-500"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {groups.map((g) => {
        const items = data.items.filter((i) => i.groupId === g.id && !i.isFreeMargin).sort((a, b) => a.order - b.order)
        const total = data.items.filter((i) => i.groupId === g.id).reduce((t, i) => t + i.amount, 0)
        const Icon = groupIcons[g.icon]
        return (
          <div key={g.id}>
            <SectionTitle action={<span className="tabular text-xs font-semibold text-slate-500">{brl(total)}</span>}>
              <span className="flex items-center gap-1.5"><Icon size={14} />{g.name}</span>
            </SectionTitle>
            <Card className="p-1.5">
              {items.map((item) => {
                const paid = s.paidIds.has(item.id)
                return (
                  <div key={item.id} className="flex items-center gap-2 rounded-2xl px-1.5 py-1">
                    <button onClick={() => toggle(item.id)} aria-label={paid ? 'Marcar como pendente' : 'Marcar como pago'}
                      className={`grid size-11 shrink-0 place-items-center rounded-full border-2 transition ${
                        paid ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent dark:border-white/20'}`}>
                      <Check size={20} strokeWidth={3} />
                    </button>
                    <button className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 text-left"
                      onClick={() => { setEditing(item); setEditValue(item.amount) }}>
                      <div className="min-w-0">
                        <p className={`truncate text-[15px] font-medium ${paid ? 'text-slate-400 line-through' : ''}`}>{item.name}</p>
                        <p className={`text-xs ${paid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{paid ? 'Pago' : 'Pendente'}</p>
                      </div>
                      <p className="tabular shrink-0 font-semibold">{brl(item.amount)}</p>
                    </button>
                  </div>
                )
              })}
            </Card>
          </div>
        )
      })}

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing?.name ?? ''}>
        <Label>Valor planejado mensal</Label>
        <MoneyInput value={editValue} onChange={setEditValue} autoFocus />
        <p className="mt-2 px-1 text-xs text-slate-500">Altera o valor deste item daqui em diante.</p>
        <Button className="mt-4 w-full" onClick={async () => { if (editing) await storage.updateBudgetItem(editing.id, { amount: editValue }); setEditing(null) }}>Salvar</Button>
      </Sheet>

      <MarginForm key={month} open={addOpen} onClose={() => setAddOpen(false)} month={month}
        onSave={(e) => storage.addMarginExpense({ ...e, createdBy: data.settings.currentUser })} />
    </div>
  )
}

function Mini({ label, value, tone = '' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-1 py-2 dark:bg-white/5">
      <p className="text-[10px] leading-tight text-slate-500">{label}</p>
      <p className={`tabular mt-0.5 text-sm font-bold ${tone}`}>{brl(value)}</p>
    </div>
  )
}

function MarginForm({ open, onClose, onSave, month }: {
  open: boolean; onClose: () => void; month: string; onSave: (e: { date: string; description: string; amount: number }) => Promise<void>
}) {
  const defaultDate = month === toMonthKey() ? todayISO() : `${month}-01`
  const [amount, setAmount] = useState(0)
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(defaultDate)
  const close = () => { setAmount(0); setDescription(''); setDate(defaultDate); onClose() }
  return (
    <Sheet open={open} onClose={close} title="Gasto na Margem Livre">
      <form className="space-y-3" onSubmit={async (ev) => { ev.preventDefault(); if (amount <= 0) return; await onSave({ amount, description, date }); close() }}>
        <MoneyInput value={amount} onChange={setAmount} autoFocus />
        <input className={inputCls} placeholder="Descrição (ex.: farmácia)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        <Button type="submit" className="w-full" disabled={amount <= 0}>Lançar</Button>
      </form>
    </Sheet>
  )
}
