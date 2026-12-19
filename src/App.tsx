import { ChevronLeft, ChevronRight, Home, Moon, Settings as Cog, Sparkles, Sun, TrendingUp, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ask, ConfirmHost, notify } from './components/confirm'
import { Button, Label, MoneyInput, Segmented, Sheet } from './components/ui'
import { monthLabel, shiftMonth, toMonthKey } from './lib/format'
import { useFinance } from './lib/useFinance'
import Overview from './tabs/Overview'
import Budget from './tabs/Budget'
import Extra from './tabs/Extra'
import Future from './tabs/Future'
import type { AppData, MonthKey, Person } from './types'
import type * as Storage from './services/storage'

export type TabProps = { data: AppData; month: MonthKey; storage: typeof Storage; goTo: (t: Tab) => void }
type Tab = 'inicio' | 'orcamento' | 'extra' | 'futuro'

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'orcamento', label: 'Orçamento', icon: Wallet },
  { id: 'extra', label: 'Renda Extra', icon: Sparkles },
  { id: 'futuro', label: 'Futuro', icon: TrendingUp },
]

export default function App() {
  const { data, storage } = useFinance()
  const [tab, setTab] = useState<Tab>('inicio')
  const [month, setMonth] = useState<MonthKey>(toMonthKey())
  const [settingsOpen, setSettingsOpen] = useState(false)

  const theme = data?.settings.theme ?? 'dark'
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b0f14' : '#f1f5f9')
  }, [theme])

  useEffect(() => { window.scrollTo({ top: 0 }) }, [tab])

  if (!data) return null
  const props: TabProps = { data, month, storage, goTo: setTab }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <header className="pt-safe sticky top-0 z-30 bg-slate-100/85 backdrop-blur-xl dark:bg-[#0b0f14]/85">
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Olá, {data.settings.currentUser} 👋</p>
            <h1 className="text-lg font-bold leading-tight">Alex & Allana</h1>
          </div>
          <div className="flex gap-2">
            <button aria-label="Alternar tema"
              onClick={() => storage.updateSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}
              className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10">
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button aria-label="Ajustes" onClick={() => setSettingsOpen(true)}
              className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10">
              <Cog size={19} />
            </button>
          </div>
        </div>
        {(
          <div className="flex items-center justify-between px-2 pb-2">
            <button aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))} className="grid size-11 place-items-center rounded-full active:bg-black/5 dark:active:bg-white/10"><ChevronLeft /></button>
            <button onClick={() => setMonth(toMonthKey())} className="text-sm font-semibold">
              {monthLabel(month)}
              {month !== toMonthKey() && <span className="ml-2 text-xs font-normal text-emerald-600 dark:text-emerald-400">voltar ao atual</span>}
            </button>
            <button aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))} className="grid size-11 place-items-center rounded-full active:bg-black/5 dark:active:bg-white/10"><ChevronRight /></button>
          </div>
        )}
      </header>

      <main className="flex-1 px-4 pb-28">
        {tab === 'inicio' && <Overview {...props} />}
        {tab === 'orcamento' && <Budget {...props} />}
        {tab === 'extra' && <Extra key={month} {...props} />}
        {tab === 'futuro' && <Future key={month} {...props} />}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur-xl dark:border-white/5 dark:bg-[#0b0f14]/90">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button key={id} onClick={() => setTab(id)}
                className={`flex flex-col items-center gap-1 pb-1 pt-2.5 text-[11px] font-medium transition ${active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition ${active ? 'bg-emerald-500/15' : ''}`}>
                  <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                </span>
                {label}
              </button>
            )
          })}
        </div>
      </nav>

      <ConfirmHost />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} data={data} storage={storage} />
    </div>
  )
}

function SettingsSheet({ open, onClose, data, storage }: { open: boolean; onClose: () => void; data: AppData; storage: typeof Storage }) {
  const [income, setIncome] = useState(data.settings.mainIncome)
  useEffect(() => { if (open) setIncome(data.settings.mainIncome) }, [open]) // eslint-disable-line

  const exportJson = async () => {
    const blob = new Blob([await storage.exportBackup()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `financas-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const importJson = () => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = 'application/json'
    input.onchange = async () => {
      const f = input.files?.[0]; if (!f) return
      if (!(await ask('Substituir todos os dados atuais pelo backup?', { okLabel: 'Substituir', danger: true }))) return
      try { await storage.importBackup(await f.text()); onClose() } catch { notify('Arquivo inválido.') }
    }
    input.click()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Ajustes">
      <div className="space-y-5">
        <div>
          <Label>Quem está usando este celular?</Label>
          <Segmented<Person> value={data.settings.currentUser} onChange={(v) => storage.updateSettings({ currentUser: v })}
            options={[{ value: 'Alex', label: 'Alex' }, { value: 'Allana', label: 'Allana' }]} />
        </div>
        <div>
          <Label>Renda principal fixa</Label>
          <MoneyInput value={income} onChange={setIncome} />
          <Button className="mt-2 w-full" variant="ghost" disabled={income === data.settings.mainIncome}
            onClick={() => storage.updateSettings({ mainIncome: income })}>Salvar renda</Button>
        </div>
        <div>
          <Label>Backup dos dados</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={exportJson}>Exportar</Button>
            <Button variant="ghost" onClick={importJson}>Importar</Button>
          </div>
          <p className="mt-2 px-1 text-xs text-slate-500">Os dados ficam salvos neste aparelho. A sincronização entre os celulares virá com o Supabase.</p>
        </div>
      </div>
    </Sheet>
  )
}
