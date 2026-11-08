/// Hook usePunchEdit: gerencia a edição de batida pela liderança
/// com união discriminada idle/loading/success/error.
import { useCallback, useState } from 'react'

import { PunchesError, updatePunch as serviceUpdatePunch } from '@/services/punches'
import type { Punch, PunchType } from '@/types'

export type PunchEditState =
  | { status: 'idle'; data: null; error: null }
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: Punch; error: null }
  | { status: 'error'; data: null; error: string }

export interface UpdatePunchParams {
  punchId: string
  type: PunchType
  timestampIso: string
  editReason: string
}

export interface UsePunchEditReturn {
  state: PunchEditState
  updatePunch: (params: UpdatePunchParams) => Promise<Punch | null>
  reset: () => void
}

export function usePunchEdit(): UsePunchEditReturn {
  const [state, setState] = useState<PunchEditState>({
    status: 'idle',
    data: null,
    error: null,
  })

  const reset = useCallback((): void => {
    setState({
      status: 'idle',
      data: null,
      error: null,
    })
  }, [])

  const updatePunch = useCallback(async (params: UpdatePunchParams): Promise<Punch | null> => {
    setState({
      status: 'loading',
      data: null,
      error: null,
    })

    try {
      const updated = await serviceUpdatePunch(
        params.punchId,
        params.type,
        params.timestampIso,
        params.editReason,
      )

      setState({
        status: 'success',
        data: updated,
        error: null,
      })

      return updated
    } catch (err: unknown) {
      const message =
        err instanceof PunchesError
          ? err.message
          : err instanceof Error && err.message
            ? err.message
            : 'Não foi possível alterar a marcação. Tente novamente.'

      setState({
        status: 'error',
        data: null,
        error: message,
      })

      return null
    }
  }, [])

  return {
    state,
    updatePunch,
    reset,
  }
}
