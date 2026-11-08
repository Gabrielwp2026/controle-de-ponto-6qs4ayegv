/// Serviço da coleção "punches": listar as batidas do usuário autenticado
/// para um dia (dateKey) e registrar uma nova batida. O servidor força
/// userId, timestamp e dateKey — o cliente envia SOMENTE o campo type.
import { ClientResponseError, type RecordModel } from 'pocketbase'

import pb from '@/lib/pocketbase/client'
import type { Punch, PunchType } from '@/types'

const PUNCHES_COLLECTION = 'punches'

const LIST_FALLBACK_MESSAGE = 'Não foi possível carregar as batidas. Tente novamente.'
const CREATE_FALLBACK_MESSAGE = 'Não foi possível registrar a batida. Tente novamente.'
const UPDATE_FALLBACK_MESSAGE = 'Não foi possível alterar a marcação. Tente novamente.'
const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'

const PUNCH_TYPES: readonly string[] = [
  'entrada',
  'saida',
  'pausa_cafe',
  'ajuda_administrativa',
  'pessoal',
  'almoco',
  'pausa_bh_plus',
]

/** Erro de batidas com mensagem já pronta para o usuário (em português). */
export class PunchesError extends Error {
  readonly code: 'network' | 'forbidden' | 'backend'

  constructor(code: 'network' | 'forbidden' | 'backend', message: string) {
    super(message)
    this.name = 'PunchesError'
    this.code = code
  }
}

function readString(record: RecordModel, key: string): string | null {
  const value: unknown = record[key]
  if (typeof value !== 'string') return null
  return value === '' ? null : value
}

function toType(value: string): PunchType {
  return PUNCH_TYPES.includes(value) ? (value as PunchType) : 'entrada'
}

/** Converte um registro bruto do PocketBase no tipo Punch do app. */
function readBoolean(record: RecordModel, key: string): boolean {
  const value: unknown = record[key]
  if (typeof value === 'boolean') return value
  return false
}

/** Converte um registro bruto do PocketBase no tipo Punch do app. */
export function toPunchModel(record: RecordModel): Punch {
  return {
    id: readString(record, 'id') ?? '',
    userId: readString(record, 'userId') ?? '',
    type: toType(readString(record, 'type') ?? ''),
    timestamp: readString(record, 'timestamp') ?? '',
    dateKey: readString(record, 'dateKey') ?? '',
    editedBy: readString(record, 'editedBy'),
    editedAt: readString(record, 'editedAt'),
    originalType: readString(record, 'originalType'),
    originalTimestamp: readString(record, 'originalTimestamp'),
    editReason: readString(record, 'editReason'),
    isManual: readBoolean(record, 'isManual'),
    manualBy: readString(record, 'manualBy'),
    manualReason: readString(record, 'manualReason'),
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof ClientResponseError) return error.status === 0
  return error instanceof TypeError
}

function mapPunchesError(error: unknown, fallbackMessage: string): PunchesError {
  if (isNetworkError(error)) return new PunchesError('network', NETWORK_MESSAGE)
  if (error instanceof ClientResponseError && error.status === 403) {
    return new PunchesError('forbidden', 'Você não tem permissão para esta ação.')
  }
  return new PunchesError('backend', fallbackMessage)
}

/** Lista as batidas do usuário autenticado para um dateKey, ordenadas por timestamp. */
export async function listPunchesForDateKey(dateKey: string): Promise<Punch[]> {
  const filter = `dateKey='${dateKey}'`
  try {
    const records = await pb.collection(PUNCHES_COLLECTION).getFullList({
      filter,
      sort: 'timestamp',
    })
    return records.map(toPunchModel)
  } catch (error: unknown) {
    throw mapPunchesError(error, LIST_FALLBACK_MESSAGE)
  }
}

/**
 * Lista as batidas do usuário autenticado num mês (chave yyyy-MM):
 * filtra por dateKey começando com o mês, ordena por timestamp ascendente
 * e pagina internamente com getFullList até carregar todos os registros do mês.
 */
export async function listPunchesForMonth(monthKey: string): Promise<Punch[]> {
  // Filtro no PocketBase: dateKey ~ 'yyyy-MM' ou dateKey >= 'yyyy-MM-01' && dateKey <= 'yyyy-MM-31'
  // Usamos operador ~ (contains/prefix) ou comparação por faixa para garantir index scan
  const filter = `dateKey ~ '${monthKey}'`
  try {
    const records = await pb.collection(PUNCHES_COLLECTION).getFullList({
      filter,
      sort: 'timestamp',
    })
    return records.map(toPunchModel)
  } catch (error: unknown) {
    throw mapPunchesError(error, LIST_FALLBACK_MESSAGE)
  }
}

/**
 * Lista as batidas de uma lista de userIds entre um dateKey inicial e final (inclusivos),
 * ordenadas por timestamp ascendente. Pagina internamente com getFullList até carregar tudo.
 * Se a lista de userIds estiver vazia, retorna array vazio imediatamente sem chamar o backend.
 */
export async function listPunchesForUserIdsAndDateRange(
  userIds: string[],
  startDateKey: string,
  endDateKey: string,
): Promise<Punch[]> {
  if (userIds.length === 0) {
    return []
  }

  // Monta o filtro: dateKey >= '...' && dateKey <= '...' && (userId = '...' || userId = '...')
  // Para evitar filtros gigantescos caso haja muitos IDs, fatiamos em lotes de 50 se necessário.
  const BATCH_SIZE = 50
  const allPunches: Punch[] = []

  try {
    for (let i = 0; i < userIds.length; i += BATCH_SIZE) {
      const slice = userIds.slice(i, i + BATCH_SIZE)
      const usersFilter = slice.map((id) => `userId = "${id}"`).join(' || ')
      const filter = `dateKey >= "${startDateKey}" && dateKey <= "${endDateKey}" && (${usersFilter})`

      const records = await pb.collection(PUNCHES_COLLECTION).getFullList({
        filter,
        sort: 'timestamp',
      })
      allPunches.push(...records.map(toPunchModel))
    }

    // Garante ordenação cronológica se houver múltiplos lotes
    if (userIds.length > BATCH_SIZE) {
      allPunches.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    }

    return allPunches
  } catch (error: unknown) {
    throw mapPunchesError(error, LIST_FALLBACK_MESSAGE)
  }
}

/** Mensagem exata do backend quando a resposta traz um texto utilizável. */
function backendMessage(error: unknown): string | null {
  if (error instanceof ClientResponseError) {
    const raw: unknown = error.response?.message
    if (typeof raw === 'string' && raw.trim() !== '') return raw.trim()
  }
  return null
}

/**
 * Registra uma batida enviando apenas o campo type (userId, timestamp e
 * dateKey são forçados pelo servidor). Lança PunchesError com a mensagem
 * exata do backend quando existir (ex.: "Tipo de batida inválido.").
 */
export async function createPunch(type: PunchType): Promise<Punch> {
  try {
    const record = await pb.collection(PUNCHES_COLLECTION).create({ type })
    return toPunchModel(record)
  } catch (error: unknown) {
    const message = backendMessage(error)
    if (message) throw new PunchesError('backend', message)
    throw mapPunchesError(error, CREATE_FALLBACK_MESSAGE)
  }
}

/**
 * Atualiza SOMENTE os campos type, timestamp e editReason de uma batida existente.
 * Usado exclusivamente pela liderança no painel de relatórios.
 * Retorna o registro convertido para o tipo Punch do app.
 */
export async function updatePunch(
  punchId: string,
  type: PunchType,
  timestampIso: string,
  editReason: string,
): Promise<Punch> {
  try {
    const record = await pb.collection(PUNCHES_COLLECTION).update(punchId, {
      type,
      timestamp: timestampIso,
      editReason,
    })
    return toPunchModel(record)
  } catch (error: unknown) {
    const message = backendMessage(error)
    if (message) throw new PunchesError('backend', message)
    throw mapPunchesError(error, UPDATE_FALLBACK_MESSAGE)
  }
}

/**
 * Cria uma batida manual para um agente específico chamando o endpoint
 * customizado POST /backend/v1/punches/manual.
 * Usado exclusivamente pela liderança no painel de relatórios.
 * Retorna o punchId gerado pelo servidor.
 */
export async function createManualPunch(
  userId: string,
  type: PunchType,
  dateKey: string,
  time: string,
  reason: string,
): Promise<{ punchId: string }> {
  try {
    const res = await pb.send<{ punchId: string }>('/backend/v1/punches/manual', {
      method: 'POST',
      body: {
        userId,
        type,
        dateKey,
        time,
        reason,
      },
    })
    return res
  } catch (error: unknown) {
    const message = backendMessage(error)
    if (message) throw new PunchesError('backend', message)
    throw mapPunchesError(error, 'Não foi possível lançar a batida. Tente novamente.')
  }
}
