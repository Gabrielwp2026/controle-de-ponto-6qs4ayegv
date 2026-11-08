/// Hook com a lógica de filtros da tela de relatórios.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { z } from 'zod'

import type { Team, User } from '@/types'
import { getTodayDateKey } from '@/utils/punches'

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/

const filterSchema = z.object({
  inicio: z.string().regex(dateKeyRegex),
  fim: z.string().regex(dateKeyRegex),
  equipe: z.string().min(1).default('todas'),
  agentes: z.string().optional(),
})

export function getFirstDayOfMonthKey(): string {
  const today = getTodayDateKey()
  const parts = today.split('-')
  return `${parts[0]}-${parts[1]}-01`
}

export function formatDateBr(key: string): string {
  const parts = key.split('-')
  if (parts.length !== 3) return key
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function calculateDateRangeDifferenceDays(startKey: string, endKey: string): number {
  const startMs = Date.parse(`${startKey}T00:00:00Z`)
  const endMs = Date.parse(`${endKey}T00:00:00Z`)
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0
  const diffMs = endMs - startMs
  return Math.floor(diffMs / (24 * 60 * 60 * 1000)) + 1
}

export interface UseReportFiltersOptions {
  approvedTeams: Team[]
  activeAgents: User[]
  teamsLoaded: boolean
  onExecuteFilter: (
    start: string,
    end: string,
    agents: User[],
    teamId: string,
    agentIds: string[],
  ) => void
  onClearReport: () => void
}

export function useReportFilters({
  approvedTeams,
  activeAgents,
  teamsLoaded,
  onExecuteFilter,
  onClearReport,
}: UseReportFiltersOptions) {
  const [searchParams, setSearchParams] = useSearchParams()

  const [startDate, setStartDate] = useState<string>(() => getFirstDayOfMonthKey())
  const [endDate, setEndDate] = useState<string>(() => getTodayDateKey())
  const [selectedTeamId, setSelectedTeamId] = useState<string>('todas')
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([])

  const initializedFromUrlRef = useRef(false)

  const dateRangeError = useMemo(() => {
    if (!startDate || !endDate) return null
    const today = getTodayDateKey()

    if (endDate > today) {
      return 'A data final não pode ser posterior a hoje.'
    }
    if (endDate < startDate) {
      return 'A data final não pode ser anterior à data inicial.'
    }
    const daysDiff = calculateDateRangeDifferenceDays(startDate, endDate)
    if (daysDiff > 92) {
      return 'O período máximo é de 92 dias.'
    }
    return null
  }, [startDate, endDate])

  const availableAgents = useMemo(() => {
    if (approvedTeams.length === 0) return []

    if (selectedTeamId === 'todas') {
      const allApprovedMemberIds = new Set<string>()
      for (const t of approvedTeams) {
        for (const mId of t.members) {
          allApprovedMemberIds.add(mId)
        }
      }
      return activeAgents.filter((a) => allApprovedMemberIds.has(a.id))
    }

    const team = approvedTeams.find((t) => t.id === selectedTeamId)
    if (!team) return []
    const memberIds = new Set(team.members)
    return activeAgents.filter((a) => memberIds.has(a.id))
  }, [approvedTeams, selectedTeamId, activeAgents])

  const handleTeamChange = (newTeamId: string): void => {
    setSelectedTeamId(newTeamId)
    setSelectedAgentIds([])
  }

  const targetAgents = useMemo(() => {
    if (selectedAgentIds.length === 0) {
      return availableAgents
    }
    const set = new Set(selectedAgentIds)
    return availableAgents.filter((a) => set.has(a.id))
  }, [availableAgents, selectedAgentIds])

  const applyUrlFilters = useCallback(
    (start: string, end: string, teamId: string, agentIds: string[]): void => {
      const params = new URLSearchParams()
      params.set('inicio', start)
      params.set('fim', end)
      params.set('equipe', teamId)
      if (agentIds.length > 0) {
        params.set('agentes', agentIds.join(','))
      }
      setSearchParams(params, { replace: true })
    },
    [setSearchParams],
  )

  const handleClear = useCallback((): void => {
    const defaultStart = getFirstDayOfMonthKey()
    const defaultEnd = getTodayDateKey()
    setStartDate(defaultStart)
    setEndDate(defaultEnd)
    setSelectedTeamId('todas')
    setSelectedAgentIds([])
    onClearReport()
    setSearchParams(new URLSearchParams(), { replace: true })
  }, [onClearReport, setSearchParams])

  // Carga e validação a partir da URL
  useEffect(() => {
    if (!teamsLoaded) return
    if (initializedFromUrlRef.current) return

    const rawInicio = searchParams.get('inicio')
    const rawFim = searchParams.get('fim')
    const rawEquipe = searchParams.get('equipe')
    const rawAgentes = searchParams.get('agentes')

    if (!rawInicio && !rawFim) {
      initializedFromUrlRef.current = true
      return
    }

    const parseResult = filterSchema.safeParse({
      inicio: rawInicio ?? '',
      fim: rawFim ?? '',
      equipe: rawEquipe ?? 'todas',
      agentes: rawAgentes ?? undefined,
    })

    if (!parseResult.success) {
      initializedFromUrlRef.current = true
      return
    }

    const { inicio, fim, equipe, agentes } = parseResult.data
    const today = getTodayDateKey()
    if (fim > today || fim < inicio || calculateDateRangeDifferenceDays(inicio, fim) > 92) {
      initializedFromUrlRef.current = true
      return
    }

    setStartDate(inicio)
    setEndDate(fim)
    setSelectedTeamId(equipe)

    let parsedAgentIds: string[] = []
    if (agentes) {
      parsedAgentIds = agentes.split(',').filter(Boolean)
      setSelectedAgentIds(parsedAgentIds)
    }

    initializedFromUrlRef.current = true

    let scopedAgents: User[] = []
    if (equipe === 'todas') {
      const allApprovedMemberIds = new Set<string>()
      for (const t of approvedTeams) {
        for (const mId of t.members) {
          allApprovedMemberIds.add(mId)
        }
      }
      scopedAgents = activeAgents.filter((a) => allApprovedMemberIds.has(a.id))
    } else {
      const team = approvedTeams.find((t) => t.id === equipe)
      if (team) {
        const memberIds = new Set(team.members)
        scopedAgents = activeAgents.filter((a) => memberIds.has(a.id))
      }
    }

    let finalAgents = scopedAgents
    if (parsedAgentIds.length > 0) {
      const idSet = new Set(parsedAgentIds)
      finalAgents = scopedAgents.filter((a) => idSet.has(a.id))
    }

    if (finalAgents.length > 0) {
      onExecuteFilter(inicio, fim, finalAgents, equipe, parsedAgentIds)
    }
  }, [teamsLoaded, searchParams, approvedTeams, activeAgents, onExecuteFilter])

  return {
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    selectedTeamId,
    handleTeamChange,
    selectedAgentIds,
    setSelectedAgentIds,
    availableAgents,
    targetAgents,
    dateRangeError,
    applyUrlFilters,
    handleClear,
  }
}
