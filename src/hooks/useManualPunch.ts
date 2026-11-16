/// Hook useManualPunch: gerencia o lançamento manual de batida pela liderança
/// com união discriminada idle/loading/success/error.
import { useCallback, useState } from 'react'

import { createManualPunch as serviceCreateManualPunch, PunchesError } from '@/services/punches'
import type { PunchType } from '@/types'

export type ManualPunchState =
  | { status: 'idle'; punchId: null; error: null }
  | { status: 'loading'; punchId: null; error: null }
  | { status: 'success'; punchId: string; error: null }
  | { status: 'error'; punchId: null; error: string }

export interface CreateManualPunchParams {
  userId: string
  type: PunchType
  dateKey: string
  time: string
  reason: string
}

/**
 * Resultado imediato da chamada (o state do React só atualiza no próximo
 * render, então o handler precisa do resultado direto para exibir o erro
 * exato do backend no toast).
 */
export interface ManualPunchResult {
  ok: boolean
  punchId: string
  error: string
}

export interface UseManualPunchReturn {
  state: ManualPunchState
  createManualPunch: (params: CreateManualPunchParams) => Promise<ManualPunchResult>
  reset: () => void
}

export function useManualPunch(): UseManualPunchReturn {
  const [state, setState] = useState<ManualPunchState>({
    status: 'idle',
    punchId: null,
    error: null,
  })

  const reset = useCallback((): void => {
    setState({
      status: 'idle',
      punchId: null,
      error: null,
    })
  }, [])

  const createManualPunch = useCallback(
    async (params: CreateManualPunchParams): Promise<ManualPunchResult> => {
      setState({
        status: 'loading',
        punchId: null,
        error: null,
      })

      try {
        const result = await serviceCreateManualPunch(
          params.userId,
          params.type,
          params.dateKey,
          params.time,
          params.reason,
        )

        setState({
          status: 'success',
          punchId: result.punchId,
          error: null,
        })

        return { ok: true, punchId: result.punchId, error: '' }
      } catch (err: unknown) {
        const message =
          err instanceof PunchesError
            ? err.message
            : err instanceof Error && err.message
              ? err.message
              : 'Não foi possível lançar a batida. Tente novamente.'

        setState({
          status: 'error',
          punchId: null,
          error: message,
        })

        return { ok: false, punchId: '', error: message }
      }
    },
    [],
  )

  return {
    state,
    createManualPunch,
    reset,
  }
}
