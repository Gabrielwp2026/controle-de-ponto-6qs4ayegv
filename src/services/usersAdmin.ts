import { ClientResponseError, type RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import type { ResetPasswordResponse, Role, User, UserStatus } from '@/types'

/** Coleção de autenticação do Skip Cloud usada para gestão de acessos. */
const USERS_COLLECTION = 'users'

const LIST_FALLBACK_MESSAGE = 'Não foi possível carregar os usuários. Tente novamente.'
const ACTION_FALLBACK_MESSAGE = 'Não foi possível concluir a ação. Tente novamente.'
const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'

/** Tamanho da página usado na listagem de usuários. */
export const USERS_PAGE_SIZE = 20

/** Erro de gestão de usuários com mensagem já pronta para o usuário (em português). */
export class UsersAdminError extends Error {
  readonly code: 'network' | 'forbidden' | 'not_found' | 'backend'

  constructor(code: 'network' | 'forbidden' | 'not_found' | 'backend', message: string) {
    super(message)
    this.name = 'UsersAdminError'
    this.code = code
  }
}

function readString(record: RecordModel, key: string): string {
  const value: unknown = record[key]
  return typeof value === 'string' ? value : ''
}

function toStatus(value: string): UserStatus {
  if (value === 'ativo' || value === 'inativo') return value
  return 'pendente'
}

function toRole(value: string): Role {
  return value === 'lideranca' ? 'lideranca' : 'usuario'
}

/** Usuário com o carimbo de quando o registro foi criado (autodate createdAt). */
export interface AdminUser extends User {
  createdAt: string
}

/** Converte um registro bruto do PocketBase no tipo User do app. */
export function toUserModel(record: RecordModel): User {
  return {
    id: readString(record, 'id'),
    name: readString(record, 'name'),
    email: readString(record, 'email'),
    role: toRole(readString(record, 'role')),
    status: toStatus(readString(record, 'status')),
    mustChangePassword: record.mustChangePassword === true,
  }
}

/** Converte um registro bruto incluindo o carimbo de criação. */
export function toAdminUserModel(record: RecordModel): AdminUser {
  return {
    ...toUserModel(record),
    createdAt: readString(record, 'createdAt'),
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof ClientResponseError) return error.status === 0
  return error instanceof TypeError
}

function mapUsersAdminError(error: unknown, fallbackMessage: string): UsersAdminError {
  if (isNetworkError(error)) return new UsersAdminError('network', NETWORK_MESSAGE)
  if (error instanceof ClientResponseError) {
    if (error.status === 403) {
      return new UsersAdminError('forbidden', 'Você não tem permissão para esta ação.')
    }
    if (error.status === 404) {
      return new UsersAdminError('not_found', 'Este usuário não foi encontrado. Atualize a lista.')
    }
  }
  return new UsersAdminError('backend', fallbackMessage)
}

export interface ListUsersOptions {
  page?: number
  filter?: string
  sort?: string
}

export interface ListUsersResult {
  items: User[]
  totalItems: number
}

/** Lista usuários da coleção Auth com filtro opcional (sintaxe PocketBase). */
export async function listUsers(options: ListUsersOptions = {}): Promise<ListUsersResult> {
  const page = options.page ?? 1
  const filter = options.filter ?? ''
  const sort = options.sort ?? '-createdAt'
  try {
    const result = await pb.collection(USERS_COLLECTION).getList(page, USERS_PAGE_SIZE, {
      filter,
      sort,
    })
    return {
      items: result.items.map(toUserModel),
      totalItems: result.totalItems,
    }
  } catch (error: unknown) {
    throw mapUsersAdminError(error, LIST_FALLBACK_MESSAGE)
  }
}

/** Lista todos os usuários (percorre as páginas) com o carimbo de criação. */
export async function listAllUsers(filter: string, sort = '-createdAt'): Promise<AdminUser[]> {
  try {
    const result = await pb.collection(USERS_COLLECTION).getFullList({
      filter,
      sort,
    })
    return result.map(toAdminUserModel)
  } catch (error: unknown) {
    throw mapUsersAdminError(error, LIST_FALLBACK_MESSAGE)
  }
}

export interface UpdateUserInput {
  userId: string
  role?: Role
  status?: UserStatus
}

/** Atualiza papel e/ou status de um usuário. */
export async function updateUser(input: UpdateUserInput): Promise<User> {
  const data: { role?: Role; status?: UserStatus } = {}
  if (input.role !== undefined) data.role = input.role
  if (input.status !== undefined) data.status = input.status
  try {
    const record = await pb.collection(USERS_COLLECTION).update(input.userId, data)
    return toUserModel(record)
  } catch (error: unknown) {
    throw mapUsersAdminError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/** Exclui definitivamente o registro de um usuário. */
export async function deleteUser(userId: string): Promise<void> {
  try {
    await pb.collection(USERS_COLLECTION).delete(userId)
  } catch (error: unknown) {
    throw mapUsersAdminError(error, ACTION_FALLBACK_MESSAGE)
  }
}

/** Mensagem do backend quando a própria resposta traz um texto utilizável. */
function backendMessage(error: unknown): string | null {
  if (error instanceof ClientResponseError) {
    const raw: unknown = error.response?.message
    if (typeof raw === 'string' && raw.trim() !== '') return raw.trim()
  }
  return null
}

/**
 * Gera uma senha temporária para o usuário (endpoint custom da liderança).
 * Lança UsersAdminError com a mensagem exata do backend quando existir
 * (ex.: "Aprove o acesso antes de redefinir a senha.").
 */
export async function resetUserPassword(userId: string): Promise<ResetPasswordResponse> {
  try {
    const response = await pb.send<ResetPasswordResponse>('/backend/v1/users/reset-password', {
      method: 'POST',
      body: { userId },
    })
    return {
      userId: typeof response.userId === 'string' ? response.userId : userId,
      temporaryPassword:
        typeof response.temporaryPassword === 'string' ? response.temporaryPassword : '',
    }
  } catch (error: unknown) {
    const message = backendMessage(error)
    if (message) throw new UsersAdminError('backend', message)
    throw mapUsersAdminError(error, ACTION_FALLBACK_MESSAGE)
  }
}
