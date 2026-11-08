import { ClientResponseError, type RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import type { User, UserStatus } from '@/types'

/** Coleção de autenticação do Skip Cloud usada para acesso dos colaboradores. */
const AUTH_COLLECTION = 'users'

const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'
const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.'
const REGISTER_FALLBACK_MESSAGE = 'Não foi possível enviar o cadastro. Tente novamente.'
const LOGIN_FALLBACK_MESSAGE = 'Não foi possível entrar. Tente novamente.'
const CURRENT_PASSWORD_MESSAGE = 'Senha atual incorreta.'
const CHANGE_FALLBACK_MESSAGE = 'Não foi possível trocar a senha. Tente novamente.'

/** Mensagens genéricas do PocketBase que não devem ser exibidas ao usuário. */
const GENERIC_BACKEND_MESSAGES = ['Failed to authenticate.', 'Failed to create record.']

export type AuthErrorCode = 'network' | 'invalid_credentials' | 'email_taken' | 'backend'

/** Erro de autenticação com mensagem já pronta para o usuário (em português). */
export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode, message: string) {
    super(message)
    this.name = 'AuthError'
    this.code = code
  }
}

export interface RegisterAccessInput {
  name: string
  email: string
  password: string
}

function readString(record: RecordModel, key: string): string {
  const value: unknown = record[key]
  return typeof value === 'string' ? value : ''
}

function toStatus(value: string): UserStatus {
  if (value === 'ativo' || value === 'inativo') return value
  return 'pendente'
}

function toUser(record: RecordModel): User {
  return {
    id: readString(record, 'id'),
    name: readString(record, 'name'),
    email: readString(record, 'email'),
    role: readString(record, 'role') === 'lideranca' ? 'lideranca' : 'usuario',
    status: toStatus(readString(record, 'status')),
    mustChangePassword: record.mustChangePassword === true,
  }
}

function isRecordLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof ClientResponseError) return error.status === 0
  return error instanceof TypeError
}

function usableBackendMessage(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed === '' || GENERIC_BACKEND_MESSAGES.includes(trimmed)) return null
  return trimmed
}

function mapLoginError(error: unknown): AuthError {
  if (isNetworkError(error)) return new AuthError('network', NETWORK_MESSAGE)
  if (error instanceof ClientResponseError) {
    const backendMessage = usableBackendMessage(error.response?.message)
    if (backendMessage) return new AuthError('backend', backendMessage)
    if (error.status === 400 || error.status === 401) {
      return new AuthError('invalid_credentials', INVALID_CREDENTIALS_MESSAGE)
    }
  }
  return new AuthError('backend', LOGIN_FALLBACK_MESSAGE)
}

function hasDuplicateEmail(data: unknown): boolean {
  if (!isRecordLike(data)) return false
  const email = data.email
  return isRecordLike(email) && email.code === 'validation_not_unique'
}

function firstFieldMessage(data: unknown): string | null {
  if (!isRecordLike(data)) return null
  for (const detail of Object.values(data)) {
    if (isRecordLike(detail)) {
      const message = usableBackendMessage(detail.message)
      if (message) return message
    }
  }
  return null
}

function mapRegisterError(error: unknown): AuthError {
  if (error instanceof ClientResponseError) {
    const data: unknown = error.response?.data
    if (hasDuplicateEmail(data)) {
      return new AuthError('email_taken', 'Este e-mail já possui cadastro.')
    }
    const fieldMessage = firstFieldMessage(data)
    if (fieldMessage) return new AuthError('backend', fieldMessage)
    const backendMessage = usableBackendMessage(error.response?.message)
    if (backendMessage) return new AuthError('backend', backendMessage)
  }
  return new AuthError('backend', REGISTER_FALLBACK_MESSAGE)
}

/** Lê o usuário da sessão atual do SDK, se houver. */
export function getStoredUser(): User | null {
  const record = pb.authStore.record
  if (!pb.authStore.isValid || !record) return null
  return toUser(record)
}

/**
 * Restaura a sessão existente ao carregar a página, renovando o token no backend.
 * Nunca rejeita: devolve null quando não há sessão válida.
 */
export async function restoreSession(): Promise<User | null> {
  const record = pb.authStore.record
  if (!pb.authStore.isValid || !record) {
    pb.authStore.clear()
    return null
  }
  try {
    const result = await pb.collection(AUTH_COLLECTION).authRefresh()
    return toUser(result.record)
  } catch (error: unknown) {
    // Sem conexão mantém a sessão local; qualquer outra falha encerra a sessão.
    if (isNetworkError(error)) return toUser(record)
    pb.authStore.clear()
    return null
  }
}

/** Entra com e-mail e senha. Lança AuthError com mensagem pronta para exibir. */
export async function signInWithPassword(email: string, password: string): Promise<User> {
  try {
    const result = await pb.collection(AUTH_COLLECTION).authWithPassword(email, password)
    return toUser(result.record)
  } catch (error: unknown) {
    throw mapLoginError(error)
  }
}

/**
 * Solicita acesso. Não autentica o usuário: o cadastro aguarda aprovação da liderança.
 * Lança AuthError com mensagem pronta para exibir.
 */
export async function registerAccess(input: RegisterAccessInput): Promise<void> {
  try {
    await pb.collection(AUTH_COLLECTION).create({
      name: input.name,
      email: input.email,
      password: input.password,
      passwordConfirm: input.password,
      role: 'usuario',
      status: 'pendente',
    })
  } catch (error: unknown) {
    throw mapRegisterError(error)
  }
}

/** Encerra a sessão local do SDK. */
export function endSession(): void {
  pb.authStore.clear()
}

export interface ChangeOwnPasswordInput {
  userId: string
  currentPassword: string
  newPassword: string
}

/**
 * Troca a própria senha em uma única chamada: nova senha, senha atual e a
 * marca de senha temporária desativada. A troca invalida a sessão atual.
 * Lança AuthError com mensagem pronta para exibir.
 */
export async function changeOwnPassword(input: ChangeOwnPasswordInput): Promise<void> {
  try {
    await pb.collection(AUTH_COLLECTION).update(input.userId, {
      password: input.newPassword,
      oldPassword: input.currentPassword,
      mustChangePassword: false,
    })
  } catch (error: unknown) {
    if (isNetworkError(error)) throw new AuthError('network', NETWORK_MESSAGE)
    // Credencial antiga inválida: PocketBase responde 400 na validação do oldPassword.
    if (error instanceof ClientResponseError && error.status === 400) {
      throw new AuthError('invalid_credentials', CURRENT_PASSWORD_MESSAGE)
    }
    throw new AuthError('backend', CHANGE_FALLBACK_MESSAGE)
  }
}
