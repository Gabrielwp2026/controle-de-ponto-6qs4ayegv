/// Serviço da coleção "teams" e listagem de agentes ativos.
/// Operações de liderança sobre equipes e mapeamento de vínculos cruzados.
import { ClientResponseError, type RecordModel } from 'pocketbase'

import pb from '@/lib/pocketbase/client'
import { toUserModel } from '@/services/usersAdmin'
import type { Team, TeamStatus, User } from '@/types'

const TEAMS_COLLECTION = 'teams'
const USERS_COLLECTION = 'users'

const LIST_FALLBACK_MESSAGE = 'Não foi possível carregar as equipes. Tente novamente.'
const ACTION_FALLBACK_MESSAGE = 'Não foi possível concluir a ação. Tente novamente.'
const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'

/** Erro específico de equipes com mensagem pronta para exibição em português. */
export class TeamsError extends Error {
  readonly code: 'network' | 'forbidden' | 'not_found' | 'backend'

  constructor(code: 'network' | 'forbidden' | 'not_found' | 'backend', message: string) {
    super(message)
    this.name = 'TeamsError'
    this.code = code
  }
}

export interface MovedAgentInfo {
  agentId: string
  agentName: string
  fromTeamName: string
}

export interface SetTeamMembersResult {
  movedCount: number
  moved: MovedAgentInfo[]
}

function readString(record: RecordModel, key: string): string {
  const value: unknown = record[key]
  return typeof value === 'string' ? value : ''
}

function readStringSlice(record: RecordModel, key: string): string[] {
  const value: unknown = record[key]
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string')
  }
  return []
}

function toTeamStatus(value: string): TeamStatus {
  return value === 'aprovada' ? 'aprovada' : 'rascunho'
}

/** Converte um registro PocketBase bruto no modelo Team tipado. */
export function toTeamModel(record: RecordModel): Team {
  return {
    id: readString(record, 'id'),
    name: readString(record, 'name'),
    leader: readString(record, 'leader'),
    members: readStringSlice(record, 'members'),
    status: toTeamStatus(readString(record, 'status')),
    createdAt: readString(record, 'createdAt') || readString(record, 'created'),
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof ClientResponseError) return error.status === 0
  return error instanceof TypeError
}

function backendMessage(error: unknown): string | null {
  if (error instanceof ClientResponseError) {
    // Tenta primeiro mensagem direta
    const raw: unknown = error.response?.message
    if (typeof raw === 'string' && raw.trim() !== '') return raw.trim()

    // Tenta detalhes dos campos (ex: name min 3)
    const data = error.response?.data
    if (data && typeof data === 'object') {
      for (const val of Object.values(data)) {
        if (
          val &&
          typeof val === 'object' &&
          'message' in val &&
          typeof (val as { message: unknown }).message === 'string'
        ) {
          const msg = (val as { message: string }).message
          if (msg.trim() !== '') return msg.trim()
        }
      }
    }
  }
  return null
}

function mapTeamsError(error: unknown, fallbackMessage: string): TeamsError {
  if (isNetworkError(error)) return new TeamsError('network', NETWORK_MESSAGE)

  const serverMsg = backendMessage(error)
  if (serverMsg) return new TeamsError('backend', serverMsg)

  if (error instanceof ClientResponseError) {
    if (error.status === 403) {
      return new TeamsError('forbidden', 'Você não tem permissão para esta ação.')
    }
    if (error.status === 404) {
      return new TeamsError('not_found', 'Equipe não encontrada.')
    }
  }

  return new TeamsError('backend', fallbackMessage)
}

/**
 * Lista as equipes lideradas pelo usuário autenticado, ordenadas por name.
 */
export async function listLeaderTeams(leaderId: string): Promise<Team[]> {
  try {
    const records = await pb.collection(TEAMS_COLLECTION).getFullList({
      filter: `leader = "${leaderId}"`,
      sort: 'name',
    })
    return records.map(toTeamModel)
  } catch (error: unknown) {
    throw mapTeamsError(error, LIST_FALLBACK_MESSAGE)
  }
}

/**
 * Lista TODAS as equipes visíveis para liderança (somente leitura).
 * Usado para mapear quais outras equipes contêm cada agente.
 */
export async function listAllTeams(): Promise<Team[]> {
  try {
    const records = await pb.collection(TEAMS_COLLECTION).getFullList({
      sort: 'name',
    })
    return records.map(toTeamModel)
  } catch (error: unknown) {
    throw mapTeamsError(error, LIST_FALLBACK_MESSAGE)
  }
}

/**
 * Lista os usuários que são agentes ativos (role = usuario && status = ativo), ordenados por name.
 */
export async function listActiveAgents(): Promise<User[]> {
  try {
    const records = await pb.collection(USERS_COLLECTION).getFullList({
      filter: 'role = "usuario" && status = "ativo"',
      sort: 'name',
    })
    return records.map(toUserModel)
  } catch (error: unknown) {
    throw mapTeamsError(error, 'Não foi possível carregar a lista de agentes.')
  }
}

/**
 * Cria uma nova equipe enviando SOMENTE o campo name.
 * O servidor PocketBase força leader = auth.id e status = rascunho via hook.
 */
export async function createTeam(name: string): Promise<Team> {
  const trimmed = name.trim()
  if (trimmed.length < 3) {
    throw new TeamsError('backend', 'A equipe precisa de um nome com ao menos 3 caracteres.')
  }
  try {
    const record = await pb.collection(TEAMS_COLLECTION).create({ name: trimmed })
    return toTeamModel(record)
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/**
 * Atualiza o nome de uma equipe.
 */
export async function renameTeam(teamId: string, name: string): Promise<Team> {
  const trimmed = name.trim()
  if (trimmed.length < 3) {
    throw new TeamsError('backend', 'A equipe precisa de um nome com ao menos 3 caracteres.')
  }
  try {
    const record = await pb.collection(TEAMS_COLLECTION).update(teamId, { name: trimmed })
    return toTeamModel(record)
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/**
 * Atualiza a lista de membros de uma equipe diretamente na coleção (legado).
 */
export async function updateTeamMembers(teamId: string, memberIds: string[]): Promise<Team> {
  try {
    const record = await pb.collection(TEAMS_COLLECTION).update(teamId, {
      members: memberIds,
    })
    return toTeamModel(record)
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

interface RawMovedAgent {
  id?: unknown
  name?: unknown
  teamName?: unknown
  agentId?: unknown
  agentName?: unknown
  fromTeamName?: unknown
}

interface RawSetTeamMembersResponse {
  movedCount?: unknown
  moved?: unknown
}

/**
 * Define os membros de uma equipe via endpoint customizado /backend/v1/teams/set-members.
 * Remove automaticamente os agentes de outras equipes e retorna os agentes transferidos.
 */
export async function setTeamMembers(
  teamId: string,
  memberIds: string[],
): Promise<SetTeamMembersResult> {
  try {
    const response = await pb.send<RawSetTeamMembersResponse>('/backend/v1/teams/set-members', {
      method: 'POST',
      body: {
        teamId,
        memberIds,
      },
    })

    const rawMoved = Array.isArray(response?.moved) ? (response.moved as RawMovedAgent[]) : []
    const moved: MovedAgentInfo[] = rawMoved.map((item) => ({
      agentId:
        typeof item.agentId === 'string'
          ? item.agentId
          : typeof item.id === 'string'
            ? item.id
            : '',
      agentName:
        typeof item.agentName === 'string'
          ? item.agentName
          : typeof item.name === 'string'
            ? item.name
            : '',
      fromTeamName:
        typeof item.fromTeamName === 'string'
          ? item.fromTeamName
          : typeof item.teamName === 'string'
            ? item.teamName
            : '',
    }))

    const movedCount = typeof response?.movedCount === 'number' ? response.movedCount : moved.length

    return {
      movedCount,
      moved,
    }
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/**
 * Atualiza o status de uma equipe (rascunho ou aprovada).
 */
export async function updateTeamStatus(teamId: string, status: TeamStatus): Promise<Team> {
  try {
    const record = await pb.collection(TEAMS_COLLECTION).update(teamId, { status })
    return toTeamModel(record)
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/**
 * Exclui definitivamente uma equipe.
 */
export async function deleteTeam(teamId: string): Promise<void> {
  try {
    await pb.collection(TEAMS_COLLECTION).delete(teamId)
  } catch (error: unknown) {
    throw mapTeamsError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/**
 * Constrói um mapa `agenteId -> string[]` com os nomes das outras equipes
 * que contêm o agente (excluindo opcionalmente a equipe atual).
 */
export function buildOtherTeamsMap(
  allTeams: Team[],
  currentTeamId?: string,
): Record<string, string[]> {
  const map: Record<string, string[]> = {}
  for (const team of allTeams) {
    if (currentTeamId && team.id === currentTeamId) {
      continue
    }
    for (const memberId of team.members) {
      if (!map[memberId]) {
        map[memberId] = []
      }
      if (!map[memberId].includes(team.name)) {
        map[memberId].push(team.name)
      }
    }
  }
  return map
}
