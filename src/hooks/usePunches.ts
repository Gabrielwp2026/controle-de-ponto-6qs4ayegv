/// Hook da página Meu Ponto: batidas do dia + estado discriminado + registro.
/// Usa useRealtime na coleção punches (INSERT/UPDATE atualizam o estado local;
/// cancela a inscrição no unmount; sem polling).
import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'

import { useRealtime } from '@/hooks/use-realtime'
import { createPunch, listPunchesForDateKey, PunchesError, toPunchModel } from '@/services/punches'
import type { Punch, PunchType } from '@/types'

/** Estado da carga do dia: idle | loading | success | error. */
export type PunchesState = 'idle' | 'loading' | 'success' | 'error'

function isPunchesError(error: unknown): error is PunchesError {
  return error instanceof PunchesError
}

/** Mensagem pronta para exibir a partir de qualquer falha conhecida. */
export function punchesErrorMessage(error: unknown): string {
  if (isPunchesError(error)) return error.message
  return 'Não foi possível concluir a ação. Tente novamente.'
}

function insertSorted(current: Punch[], punch: Punch): Punch[] {
  const next = [...current, punch]
  return next.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
}

/**
 * Batidas do dia para um dateKey, com atualização em tempo real e registro.
 * `now` vem de fora (relógio da página) para o resumo recalcular a cada segundo.
 */
export function usePunches(dateKey: string): {
  state: PunchesState
  punches: Punch[]
  error: unknown
  registerPunch: (type: PunchType) => Promise<Punch>
  refresh: () => void
} {
  const [state, setState] = useState<PunchesState>('idle')
  const [punches, setPunches] = useState<Punch[]>([])
  const [error, setError] = useState<unknown>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const loadingRef = useRef(0)

  const refresh = useCallback((): void => {
    setReloadToken((prev) => prev + 1)
  }, [])

  // Carga inicial (e recarga manual) das batidas do dia.
  useEffect(() => {
    const loadId = ++loadingRef.current
    let cancelled = false
    setState('loading')
    setError(null)

    listPunchesForDateKey(dateKey)
      .then((items) => {
        if (cancelled || loadId !== loadingRef.current) return
        setPunches(items)
        setState('success')
      })
      .catch((loadError: unknown) => {
        if (cancelled || loadId !== loadingRef.current) return
        setError(loadError)
        setState('error')
      })

    return () => {
      cancelled = true
    }
  }, [dateKey, reloadToken])

  // Tempo real: INSERT/UPDATE na coleção punches (sem polling).
  type PunchRecord = Punch & RecordModel

  useRealtime<PunchRecord>('punches', (data: RecordSubscription<PunchRecord>) => {
    const record = data.record
    if (!record || typeof record.id !== 'string') return

    if (data.action === 'update') {
      setPunches((prev) => {
        if (!prev.some((item) => item.id === record.id)) return prev
        const updated = toPunchModel(record as unknown as RecordModel)
        return prev
          .map((item) => (item.id === record.id ? updated : item))
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      })
      return
    }

    if (data.action === 'insert') {
      const punch = toPunchModel(record as unknown as RecordModel)
      if (punch.dateKey !== dateKey) return
      setPunches((prev) => insertSorted(prev, punch))
      // Uma batida nova chega com sucesso: limpa erro de carga anterior.
      setState((prev) => (prev === 'error' ? 'success' : prev))
    }
  })

  const registerPunch = useCallback(async (type: PunchType): Promise<Punch> => {
    const punch = await createPunch(type)
    setPunches((prev) => {
      if (prev.some((item) => item.id === punch.id)) return prev
      return insertSorted(prev, punch)
    })
    setState('success')
    return punch
  }, [])

  return { state, punches, error, registerPunch, refresh }
}
