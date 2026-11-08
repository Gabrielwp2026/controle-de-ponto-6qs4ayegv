/// Hook para listar as batidas de um mês e expor os dateKeys que possuem
/// pelo menos uma batida no mês selecionado.
/// Usa useRealtime na coleção punches (INSERT/UPDATE atualizam o estado local;
/// cancela inscrição no unmount; sem polling).
import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'

import { useRealtime } from '@/hooks/use-realtime'
import { listPunchesForMonth, PunchesError, toPunchModel } from '@/services/punches'
import type { Punch } from '@/types'

/** Estado da carga do mês: idle | loading | success | error. */
export type MonthPunchesState = 'idle' | 'loading' | 'success' | 'error'

export interface MonthPunchesResult {
  state: MonthPunchesState
  dateKeysWithPunches: string[]
  monthPunches: Punch[]
  error: unknown
  refetch: () => void
}

function isPunchesError(error: unknown): error is PunchesError {
  return error instanceof PunchesError
}

/** Mensagem amigável de erro em português. */
export function monthPunchesErrorMessage(error: unknown): string {
  if (isPunchesError(error)) return error.message
  return 'Não foi possível carregar suas batidas. Tente novamente.'
}

export function useMonthPunches(monthKey: string): MonthPunchesResult {
  const [state, setState] = useState<MonthPunchesState>('idle')
  const [punches, setPunches] = useState<Punch[]>([])
  const [error, setError] = useState<unknown>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const loadingRef = useRef(0)

  const refetch = useCallback((): void => {
    setReloadToken((prev) => prev + 1)
  }, [])

  useEffect(() => {
    const loadId = ++loadingRef.current
    let cancelled = false
    setState('loading')
    setError(null)

    listPunchesForMonth(monthKey)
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
  }, [monthKey, reloadToken])

  // Realtime: escutar INSERT e UPDATE na coleção punches sem polling.
  // Converte RecordModel bruto usando toPunchModel.
  useRealtime('punches', (data: RecordSubscription<RecordModel>) => {
    const record = data.record
    if (!record || typeof record.id !== 'string') return

    if (data.action === 'update') {
      const updated = toPunchModel(record)
      setPunches((prev) => {
        const exists = prev.some((p) => p.id === updated.id)
        if (exists) {
          // Se o dateKey mudou e não pertence mais a este mês, remove
          if (!updated.dateKey.startsWith(monthKey)) {
            return prev.filter((p) => p.id !== updated.id)
          }
          return prev
            .map((p) => (p.id === updated.id ? updated : p))
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        }
        // Se foi editado e agora pertence ao mês
        if (updated.dateKey.startsWith(monthKey)) {
          const next = [...prev, updated]
          return next.sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
          )
        }
        return prev
      })
      return
    }

    if (data.action === 'insert') {
      const punch = toPunchModel(record)
      if (!punch.dateKey.startsWith(monthKey)) return

      setPunches((prev) => {
        if (prev.some((p) => p.id === punch.id)) return prev
        const next = [...prev, punch]
        return next.sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        )
      })
      setState((prev) => (prev === 'error' ? 'success' : prev))
    }
  })

  // Conjunto de dateKeys únicos que têm pelo menos uma batida no mês
  const dateKeysWithPunches = Array.from(new Set(punches.map((p) => p.dateKey))).sort()

  return {
    state,
    dateKeysWithPunches,
    monthPunches: punches,
    error,
    refetch,
  }
}
