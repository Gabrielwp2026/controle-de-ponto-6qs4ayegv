/// Hook useTeams: gerencia o ciclo de vida e operações de equipes do líder autenticado.
/// Atualização via useRealtime (INSERT, UPDATE, DELETE) na coleção teams sem polling.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RecordModel, RecordSubscription } from 'pocketbase'

import { useRealtime } from '@/hooks/use-realtime'
import {
  buildOtherTeamsMap,
  createTeam as createTeamService,
  deleteTeam as deleteTeamService,
  listActiveAgents,
  listAllTeams,
  listLeaderTeams,
  renameTeam as renameTeamService,
  setTeamMembers as setTeamMembersService,
  SetTeamMembersResult,
  TeamsError,
  toTeamModel,
  updateTeamStatus as updateTeamStatusService,
} from '@/services/teams'
import type { Team, User } from '@/types'

export type TeamsState = 'idle' | 'loading' | 'success' | 'error'

export function teamsErrorMessage(error: unknown): string {
  if (error instanceof TeamsError) {
    return error.message
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Não foi possível concluir a ação. Tente novamente.'
}

export interface UseTeamsReturn {
  state: TeamsState
  teams: Team[]
  allTeams: Team[]
  activeAgents: User[]
  otherTeamsByAgent: Record<string, string[]>
  error: unknown
  refresh: () => void
  createTeam: (name: string) => Promise<Team>
  renameTeam: (teamId: string, name: string) => Promise<Team>
  saveMembers: (teamId: string, memberIds: string[]) => Promise<SetTeamMembersResult>
  approveTeam: (teamId: string) => Promise<Team>
  reopenTeam: (teamId: string) => Promise<Team>
  deleteTeam: (teamId: string) => Promise<void>
}

export function useTeams(leaderId: string | undefined): UseTeamsReturn {
  const [state, setState] = useState<TeamsState>('idle')
  const [teams, setTeams] = useState<Team[]>([])
  const [allTeams, setAllTeams] = useState<Team[]>([])
  const [activeAgents, setActiveAgents] = useState<User[]>([])
  const [error, setError] = useState<unknown>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const loadingRef = useRef(0)

  const refresh = useCallback((): void => {
    setReloadToken((prev) => prev + 1)
  }, [])

  // Carga inicial e manual
  useEffect(() => {
    if (!leaderId) {
      setState('idle')
      setTeams([])
      setAllTeams([])
      setActiveAgents([])
      return
    }

    const loadId = ++loadingRef.current
    let cancelled = false
    setState('loading')
    setError(null)

    Promise.all([listLeaderTeams(leaderId), listAllTeams(), listActiveAgents()])
      .then(([myTeams, all, agents]) => {
        if (cancelled || loadId !== loadingRef.current) return
        setTeams(myTeams)
        setAllTeams(all)
        setActiveAgents(agents)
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
  }, [leaderId, reloadToken])

  // Inscrição em tempo real na coleção "teams"
  useRealtime(
    'teams',
    (data: RecordSubscription<RecordModel>) => {
      const record = data.record
      if (!record || typeof record.id !== 'string') return

      if (data.action === 'insert') {
        const newTeam = toTeamModel(record)
        // Atualiza lista global de equipes
        setAllTeams((prev) => {
          if (prev.some((t) => t.id === newTeam.id)) return prev
          return [...prev, newTeam].sort((a, b) => a.name.localeCompare(b.name))
        })
        // Atualiza equipes do líder se pertencer a ele
        if (newTeam.leader === leaderId) {
          setTeams((prev) => {
            if (prev.some((t) => t.id === newTeam.id)) return prev
            return [...prev, newTeam].sort((a, b) => a.name.localeCompare(b.name))
          })
          setState((prev) => (prev === 'error' ? 'success' : prev))
        }
        return
      }

      if (data.action === 'update') {
        const updated = toTeamModel(record)
        // Atualiza em allTeams
        setAllTeams((prev) => {
          if (!prev.some((t) => t.id === updated.id)) {
            return [...prev, updated].sort((a, b) => a.name.localeCompare(b.name))
          }
          return prev
            .map((t) => (t.id === updated.id ? updated : t))
            .sort((a, b) => a.name.localeCompare(b.name))
        })
        // Atualiza nas equipes do líder
        if (updated.leader === leaderId) {
          setTeams((prev) => {
            if (!prev.some((t) => t.id === updated.id)) {
              return [...prev, updated].sort((a, b) => a.name.localeCompare(b.name))
            }
            return prev
              .map((t) => (t.id === updated.id ? updated : t))
              .sort((a, b) => a.name.localeCompare(b.name))
          })
        } else {
          // Se o líder mudou (não deve acontecer pelas regras), remove da lista do líder
          setTeams((prev) => prev.filter((t) => t.id !== updated.id))
        }
        return
      }

      if (data.action === 'delete') {
        const targetId = record.id
        setAllTeams((prev) => prev.filter((t) => t.id !== targetId))
        setTeams((prev) => prev.filter((t) => t.id !== targetId))
      }
    },
    Boolean(leaderId),
  )

  // Mapa de equipes por agente (todas as equipes no sistema)
  const otherTeamsByAgent = useMemo(() => {
    return buildOtherTeamsMap(allTeams)
  }, [allTeams])

  // Ações
  const createTeam = useCallback(async (name: string): Promise<Team> => {
    const created = await createTeamService(name)
    setTeams((prev) => {
      if (prev.some((t) => t.id === created.id)) return prev
      return [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    })
    setAllTeams((prev) => {
      if (prev.some((t) => t.id === created.id)) return prev
      return [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    })
    setState('success')
    return created
  }, [])

  const renameTeam = useCallback(async (teamId: string, name: string): Promise<Team> => {
    const updated = await renameTeamService(teamId, name)
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    setAllTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    return updated
  }, [])

  const saveMembers = useCallback(
    async (teamId: string, memberIds: string[]): Promise<SetTeamMembersResult> => {
      const result = await setTeamMembersService(teamId, memberIds)

      // Atualiza o estado local imediatamente com base no conjunto final de membros:
      // 1. A equipe alvo passa a ter exatamente memberIds
      // 2. Outras equipes têm os memberIds selecionados removidos de sua lista de members
      const newMemberIdsSet = new Set(memberIds)

      setTeams((prev) =>
        prev
          .map((t) => {
            if (t.id === teamId) {
              return { ...t, members: memberIds }
            }
            // Remove da equipe local se tiver agentes que foram movidos
            const filtered = t.members.filter((m) => !newMemberIdsSet.has(m))
            return filtered.length === t.members.length ? t : { ...t, members: filtered }
          })
          .sort((a, b) => a.name.localeCompare(b.name)),
      )

      setAllTeams((prev) =>
        prev
          .map((t) => {
            if (t.id === teamId) {
              return { ...t, members: memberIds }
            }
            const filtered = t.members.filter((m) => !newMemberIdsSet.has(m))
            return filtered.length === t.members.length ? t : { ...t, members: filtered }
          })
          .sort((a, b) => a.name.localeCompare(b.name)),
      )

      return result
    },
    [],
  )

  const approveTeam = useCallback(async (teamId: string): Promise<Team> => {
    const updated = await updateTeamStatusService(teamId, 'aprovada')
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    setAllTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    return updated
  }, [])

  const reopenTeam = useCallback(async (teamId: string): Promise<Team> => {
    const updated = await updateTeamStatusService(teamId, 'rascunho')
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    setAllTeams((prev) =>
      prev.map((t) => (t.id === teamId ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    )
    return updated
  }, [])

  const deleteTeam = useCallback(async (teamId: string): Promise<void> => {
    await deleteTeamService(teamId)
    setTeams((prev) => prev.filter((t) => t.id !== teamId))
    setAllTeams((prev) => prev.filter((t) => t.id !== targetTeamId(t, teamId)))
  }, [])

  return {
    state,
    teams,
    allTeams,
    activeAgents,
    otherTeamsByAgent,
    error,
    refresh,
    createTeam,
    renameTeam,
    saveMembers,
    approveTeam,
    reopenTeam,
    deleteTeam,
  }
}

function targetTeamId(t: Team, idToRemove: string): string {
  return t.id === idToRemove ? '' : t.id
}
