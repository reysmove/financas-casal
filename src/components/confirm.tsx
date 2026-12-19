import { useEffect, useState } from 'react'
import { Button, Sheet } from './ui'

type Req = { message: string; okLabel?: string; danger?: boolean; alertOnly?: boolean; resolve: (v: boolean) => void }
let push: ((r: Req) => void) | null = null

/** Substitui window.confirm (bloqueado em alguns ambientes e feio no celular). */
export const ask = (message: string, opts: { okLabel?: string; danger?: boolean } = {}) =>
  new Promise<boolean>((resolve) => (push ? push({ message, ...opts, resolve }) : resolve(window.confirm(message))))
export const notify = (message: string) =>
  new Promise<boolean>((resolve) => (push ? push({ message, alertOnly: true, resolve }) : resolve(true)))

export function ConfirmHost() {
  const [req, setReq] = useState<Req | null>(null)
  useEffect(() => { push = setReq; return () => { push = null } }, [])
  const done = (v: boolean) => { req?.resolve(v); setReq(null) }
  return (
    <Sheet open={!!req} onClose={() => done(false)} title={req?.alertOnly ? 'Aviso' : 'Confirmar'}>
      <p className="mb-5 text-[15px] text-slate-600 dark:text-slate-300">{req?.message}</p>
      <div className={`grid gap-2 ${req?.alertOnly ? '' : 'grid-cols-2'}`}>
        {!req?.alertOnly && <Button variant="ghost" onClick={() => done(false)}>Cancelar</Button>}
        <Button variant={req?.danger ? 'danger' : 'primary'} onClick={() => done(true)}>{req?.alertOnly ? 'OK' : req?.okLabel ?? 'Confirmar'}</Button>
      </div>
    </Sheet>
  )
}
