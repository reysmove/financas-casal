import { useCallback, useEffect, useState } from 'react'
import * as storage from '../services/storage'
import type { AppData } from '../types'

export function useFinance() {
  const [data, setData] = useState<AppData | null>(null)
  const refresh = useCallback(() => { storage.loadAll().then(setData) }, [])

  useEffect(() => {
    refresh()
    return storage.subscribe(refresh)
  }, [refresh])

  return { data, storage }
}
