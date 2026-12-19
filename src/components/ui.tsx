import { X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { moneyToInput, parseMoney, pct } from '../lib/format'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-white/5 dark:shadow-none ${className}`}>
      {children}
    </div>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-center justify-between px-1">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{children}</h2>
      {action}
    </div>
  )
}

const barColors = {
  emerald: 'bg-emerald-500', amber: 'bg-amber-500', sky: 'bg-sky-500', rose: 'bg-rose-500', violet: 'bg-violet-500',
}
export function Progress({ value, total, color = 'emerald' }: { value: number; total: number; color?: keyof typeof barColors }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
      <div className={`h-full rounded-full ${barColors[color]} transition-all duration-500`} style={{ width: `${pct(value, total)}%` }} />
    </div>
  )
}

export function MoneyInput({ value, onChange, autoFocus, className = '' }: {
  value: number; onChange: (v: number) => void; autoFocus?: boolean; className?: string
}) {
  const [text, setText] = useState(moneyToInput(value))
  useEffect(() => { if (parseMoney(text) !== value) setText(moneyToInput(value)) }, [value]) // eslint-disable-line
  return (
    <div className={`flex items-center rounded-2xl bg-slate-100 px-4 ring-1 ring-transparent focus-within:ring-emerald-500 dark:bg-white/5 ${className}`}>
      <span className="text-slate-400">R$</span>
      <input
        inputMode="decimal" autoFocus={autoFocus} placeholder="0,00" value={text}
        onChange={(e) => { setText(e.target.value); onChange(parseMoney(e.target.value)) }}
        className="tabular w-full bg-transparent py-3.5 pl-2 text-lg font-semibold outline-none"
      />
    </div>
  )
}

export const inputCls =
  'w-full rounded-2xl bg-slate-100 px-4 py-3.5 text-base outline-none ring-1 ring-transparent focus:ring-emerald-500 dark:bg-white/5'

export function Button({ children, onClick, variant = 'primary', className = '', disabled, type = 'button' }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost' | 'danger'; className?: string; disabled?: boolean; type?: 'button' | 'submit'
}) {
  const v = {
    primary: 'bg-emerald-500 text-white active:bg-emerald-600 disabled:opacity-40',
    ghost: 'bg-slate-100 text-slate-700 active:bg-slate-200 dark:bg-white/5 dark:text-slate-200 dark:active:bg-white/10',
    danger: 'bg-rose-500/10 text-rose-600 active:bg-rose-500/20 dark:text-rose-400',
  }[variant]
  return (
    <button type={type} disabled={disabled} onClick={onClick}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-base font-semibold transition ${v} ${className}`}>
      {children}
    </button>
  )
}

export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void
}) {
  return (
    <div className="flex gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`min-h-11 flex-1 rounded-xl px-2 text-sm font-medium transition ${
            value === o.value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="pb-safe relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 dark:bg-slate-900 sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20 sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-slate-100 dark:bg-white/5" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1.5 block px-1 text-sm font-medium text-slate-500 dark:text-slate-400">{children}</label>
}
