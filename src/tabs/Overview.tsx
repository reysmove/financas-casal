import { ArrowDownRight, ArrowUpRight, Pencil, PiggyBank, ShieldCheck, Target, Wallet, Zap } from 'lucide-react'
import { useState } from 'react'
import type { TabProps } from '../App'
import { Button, Card, Label, MoneyInput, Progress, SectionTitle, Sheet } from '../components/ui'
import { eletricaSummary, monthSummary } from '../lib/calc'
import { brl, pct } from '../lib/format'

export default function Overview({ data, month, storage, goTo }: TabProps) {
  const s = monthSummary(data, month)
  const el = eletricaSummary(data)
  const { emergencyBalance, emergencyTarget, eletricaTarget, eletricaSpent } = data.goals
  const [editReserve, setEditReserve] = useState(false)
  const [editEletrica, setEditEletrica] = useState(false)
  const [reserveVal, setReserveVal] = useState(emergencyBalance)
  const [elTarget, setElTarget] = useState(eletricaTarget)
  const [elSpent, setElSpent] = useState(eletricaSpent)

  return (
    <div className="pt-2">
      {/* Destaque: sobra */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white shadow-lg shadow-emerald-500/20">
        <div className="flex items-center gap-2 text-sm text-white/80"><PiggyBank size={16} /> Sobra do mês · Reserva & Investimentos</div>
        <p className="tabular mt-1 text-4xl font-bold tracking-tight">{brl(s.surplus)}</p>
        <p className="mt-1 text-sm text-white/80">
          Base {brl(s.baseSurplus)}
          {s.marginSaved > 0 && <> + {brl(s.marginSaved)} da Margem Livre</>}
          {s.marginOver > 0 && <> − {brl(s.marginOver)} estouro da margem</>}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat icon={<ArrowUpRight size={16} />} label="Renda fixa" value={s.income} tone="text-emerald-600 dark:text-emerald-400" />
        <Stat icon={<Target size={16} />} label="Planejado" value={s.plannedTotal} tone="text-sky-600 dark:text-sky-400" />
        <Stat icon={<ArrowDownRight size={16} />} label="Gasto até agora" value={s.spent} tone="text-rose-600 dark:text-rose-400"
          foot={<Progress value={s.spent} total={s.plannedTotal} color="rose" />} />
        <Stat icon={<Wallet size={16} />} label="Margem livre" value={s.marginCap - s.marginUsed} tone="text-amber-600 dark:text-amber-400"
          foot={<p className="text-xs text-slate-500">usado {brl(s.marginUsed)}</p>} onClick={() => goTo('orcamento')} />
      </div>

      <SectionTitle>Metas do casal</SectionTitle>
      <Card>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"><ShieldCheck size={20} /></span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Fase 1</p>
              <p className="font-semibold">Reserva de Emergência</p>
            </div>
          </div>
          <IconBtn onClick={() => { setReserveVal(emergencyBalance); setEditReserve(true) }} />
        </div>
        <div className="mt-4 flex items-end justify-between">
          <p className="tabular text-2xl font-bold">{brl(emergencyBalance)}</p>
          <p className="tabular text-sm text-slate-500">de {brl(emergencyTarget)}</p>
        </div>
        <div className="mt-2"><Progress value={emergencyBalance} total={emergencyTarget} /></div>
        <p className="mt-2 text-xs text-slate-500">
          {pct(emergencyBalance, emergencyTarget).toFixed(0)}% · faltam {brl(Math.max(0, emergencyTarget - emergencyBalance))}
        </p>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400"><Zap size={20} /></span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Renda Extra</p>
              <p className="font-semibold">Elétrica da Casa</p>
            </div>
          </div>
          <IconBtn onClick={() => { setElTarget(eletricaTarget); setElSpent(eletricaSpent); setEditEletrica(true) }} />
        </div>
        <div className="mt-4 flex items-end justify-between">
          <p className="tabular text-2xl font-bold">{brl(el.balance)}</p>
          {eletricaTarget > 0 && <p className="tabular text-sm text-slate-500">de {brl(eletricaTarget)}</p>}
        </div>
        {eletricaTarget > 0 && <div className="mt-2"><Progress value={el.balance} total={eletricaTarget} color="amber" /></div>}
        <p className="mt-2 text-xs text-slate-500">
          Recebido {brl(el.received)}{el.spent > 0 && <> · usado {brl(el.spent)}</>} · 100% mídia Allana + extras
        </p>
      </Card>

      <Sheet open={editReserve} onClose={() => setEditReserve(false)} title="Saldo da Reserva">
        <Label>Saldo atual da reserva de emergência</Label>
        <MoneyInput value={reserveVal} onChange={setReserveVal} autoFocus />
        <Button className="mt-4 w-full" onClick={async () => { await storage.updateGoals({ emergencyBalance: reserveVal }); setEditReserve(false) }}>Salvar</Button>
      </Sheet>

      <Sheet open={editEletrica} onClose={() => setEditEletrica(false)} title="Elétrica da Casa">
        <Label>Meta (orçamento da obra) — opcional</Label>
        <MoneyInput value={elTarget} onChange={setElTarget} />
        <div className="mt-4"><Label>Já gasto com a elétrica</Label></div>
        <MoneyInput value={elSpent} onChange={setElSpent} />
        <Button className="mt-4 w-full" onClick={async () => { await storage.updateGoals({ eletricaTarget: elTarget, eletricaSpent: elSpent }); setEditEletrica(false) }}>Salvar</Button>
      </Sheet>
    </div>
  )
}

function Stat({ icon, label, value, tone, foot, onClick }: {
  icon: React.ReactNode; label: string; value: number; tone: string; foot?: React.ReactNode; onClick?: () => void
}) {
  return (
    <Card className={onClick ? 'cursor-pointer active:scale-[.98] transition' : ''}>
      <div onClick={onClick}>
        <div className={`flex items-center gap-1.5 text-xs font-medium ${tone}`}>{icon}{label}</div>
        <p className="tabular mt-1.5 text-lg font-bold">{brl(value)}</p>
        {foot && <div className="mt-2">{foot}</div>}
      </div>
    </Card>
  )
}

const IconBtn = ({ onClick }: { onClick: () => void }) => (
  <button onClick={onClick} aria-label="Editar" className="grid size-10 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-white/5">
    <Pencil size={16} />
  </button>
)
