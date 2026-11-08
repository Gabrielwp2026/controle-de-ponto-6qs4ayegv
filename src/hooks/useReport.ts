/// Hook useReport: gerencia a geração sob demanda do relatório de batidas.
/// Busca batidas SOMENTE quando executado explicitamente (sem busca automática ao editar filtros, sem realtime).
import { useCallback, useRef, useState } from 'react'

import { listPunchesForUserIdsAndDateRange, PunchesError } from '@/services/punches'
import type { User } from '@/types'
import { buildAgentReport, type TeamReportResult } from '@/utils/reports'

export interface ReportFilterInput {
  startDateKey: string
  endDateKey: string
  agents: User[]
  teamNameByAgentId: Record<string, string>
}

export type ReportState =
  | { status: 'idle'; data: null; error: null }
  | { status: 'loading'; data: TeamReportResult | null; error: null }
  | { status: 'success'; data: TeamReportResult; error: null }
  | { status: 'error'; data: TeamReportResult | null; error: string }

export interface UseReportReturn {
  state: ReportState
  generateReport: (input: ReportFilterInput) => Promise<TeamReportResult | null>
  refetch: () => Promise<TeamReportResult | null>
  reset: () => void
}

export function reportErrorMessage(error: unknown): string {
  if (error instanceof PunchesError) {
    return error.message
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Não foi possível gerar o relatório. Tente novamente.'
}

export function useReport(): UseReportReturn {
  const [state, setState] = useState<ReportState>({
    status: 'idle',
    data: null,
    error: null,
  })

  const lastInputRef = useRef<ReportFilterInput | null>(null)
  const reqIdRef = useRef(0)

  const generateReport = useCallback(
    async (input: ReportFilterInput): Promise<TeamReportResult | null> => {
      lastInputRef.current = input
      const currentReqId = ++reqIdRef.current

      setState((prev) => ({
        status: 'loading',
        data: prev.data,
        error: null,
      }))

      try {
        const userIds = input.agents.map((a) => a.id)
        const punches = await listPunchesForUserIdsAndDateRange(
          userIds,
          input.startDateKey,
          input.endDateKey,
        )

        if (currentReqId !== reqIdRef.current) {
          return null
        }

        const report = buildAgentReport(
          punches,
          input.agents,
          input.teamNameByAgentId,
          input.startDateKey,
          input.endDateKey,
        )

        setState({
          status: 'success',
          data: report,
          error: null,
        })

        return report
      } catch (err: unknown) {
        if (currentReqId !== reqIdRef.current) {
          return null
        }

        const message = reportErrorMessage(err)
        setState((prev) => ({
          status: 'error',
          data: prev.data,
          error: message,
        }))

        return null
      }
    },
    [],
  )

  const refetch = useCallback(async (): Promise<TeamReportResult | null> => {
    if (!lastInputRef.current) return null
    return generateReport(lastInputRef.current)
  }, [generateReport])

  const reset = useCallback((): void => {
    reqIdRef.current += 1
    lastInputRef.current = null
    setState({
      status: 'idle',
      data: null,
      error: null,
    })
  }, [])

  return {
    state,
    generateReport,
    refetch,
    reset,
  }
}
