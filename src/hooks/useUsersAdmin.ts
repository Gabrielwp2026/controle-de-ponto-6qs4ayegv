import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecordSubscription } from 'pocketbase'
import { useRealtime } from '@/hooks/use-realtime'
import {
  deleteUser,
  listAllUsers,
  resetUserPassword,
  updateUser,
  UsersAdminError,
  type AdminUser,
} from '@/services/usersAdmin'
import type { ResetPasswordResponse, Role, User } from '@/types'

/** Estado de carga da listagem: idle | loading | success | error. */
export type UsersAdminState = 'idle' | 'loading' | 'success' | 'error'

/** Ação em andamento identificada pelo usuário alvo + tipo (para spinner no botão). */
export type PendingAction = {
  type: 'approve' | 'deactivate' | 'reactivate' | 'delete' | 'reset-password'
  userId: string
} | null

const PENDING_FILTER = "status='pendente'"
const MEMBERS_FILTER = "(status='ativo' || status='inativo')"

function isUsersAdminError(error: unknown): error is UsersAdminError {
  return error instanceof UsersAdminError
}

/** Mensagem pronta para exibir a partir de qualquer falha conhecida. */
export function usersAdminErrorMessage(error: unknown): string {
  if (isUsersAdminError(error)) return error.message
  return 'Não foi possível concluir a ação. Tente novamente.'
}

/**
 * Hook de gestão de acessos e usuários: pendentes + membros, ações de
 * aprovar/desativar/reativar/excluir e atualização em tempo real.
 */
export function useUsersAdmin(): {
  state: UsersAdminState
  requests: AdminUser[]
  members: User[]
  requestsError: unknown
  membersError: unknown
  pendingAction: PendingAction
  refresh: () => void
  approveUser: (userId: string, role: Role) => Promise<void>
  deactivateUser: (userId: string) => Promise<void>
  reactivateUser: (userId: string) => Promise<void>
  deleteUser: (userId: string) => Promise<void>
  resetUserPasswordAction: (userId: string) => Promise<ResetPasswordResponse>
} {
  const [state, setState] = useState<UsersAdminState>('idle')
  const [requests, setRequests] = useState<AdminUser[]>([])
  const [members, setMembers] = useState<User[]>([])
  const [requestsError, setRequestsError] = useState<unknown>(null)
  const [membersError, setMembersError] = useState<unknown>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const loadingRef = useRef(0)

  const refresh = useCallback((): void => {
    setReloadToken((prev) => prev + 1)
  }, [])

  // Carga inicial (e recarga manual) das duas listas.
  useEffect(() => {
    const loadId = ++loadingRef.current
    let cancelled = false
    setState('loading')
    setRequestsError(null)
    setMembersError(null)

    const loadRequests = listAllUsers(PENDING_FILTER, '-createdAt')
      .then((items) => {
        if (cancelled || loadId !== loadingRef.current) return
        setRequests(items)
      })
      .catch((error: unknown) => {
        if (cancelled || loadId !== loadingRef.current) return
        setRequestsError(error)
      })

    const loadMembers = listAllUsers(MEMBERS_FILTER, '-createdAt')
      .then((items) => {
        if (cancelled || loadId !== loadingRef.current) return
        setMembers(items)
      })
      .catch((error: unknown) => {
        if (cancelled || loadId !== loadingRef.current) return
        setMembersError(error)
      })

    void Promise.all([loadRequests, loadMembers]).then(() => {
      if (cancelled || loadId !== loadingRef.current) return
      setState((prev) => {
        // Mantém success quando só recarregou em segundo plano com dados na tela.
        if (prev === 'success' && !requestsError && !membersError) return 'success'
        return requestsError || membersError ? 'error' : 'success'
      })
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken])

  // Tempo real: INSERT/UPDATE/DELETE na coleção users (sem polling).
  useRealtime('users', (data: RecordSubscription) => {
    const record = data.record as Record<string, unknown> | undefined
    if (!record || typeof record.id !== 'string') return
    const id: string = record.id
    const action = data.action

    const toUser = (raw: Record<string, unknown>): User => ({
      id,
      name: typeof raw.name === 'string' ? raw.name : '',
      email: typeof raw.email === 'string' ? raw.email : '',
      role: raw.role === 'lideranca' ? 'lideranca' : 'usuario',
      status:
        raw.status === 'ativo' || raw.status === 'inativo' ? raw.status : ('pendente' as const),
    })

    if (action === 'delete') {
      setRequests((prev) => prev.filter((item) => item.id !== id))
      setMembers((prev) => prev.filter((item) => item.id !== id))
      return
    }

    const user = toUser(record)
    if (user.status === 'pendente') {
      setMembers((prev) => prev.filter((item) => item.id !== id))
      const createdAt = typeof record.createdAt === 'string' ? record.createdAt : ''
      setRequests((prev) => {
        if (prev.some((item) => item.id === id)) {
          return prev.map((item) =>
            item.id === id ? { ...item, ...user, createdAt: item.createdAt || createdAt } : item,
          )
        }
        if (action === 'insert') {
          return [{ ...user, createdAt }, ...prev]
        }
        return prev
      })
      return
    }

    setRequests((prev) => prev.filter((item) => item.id !== id))
    setMembers((prev) => {
      if (prev.some((item) => item.id === id)) {
        return prev.map((item) => (item.id === id ? user : item))
      }
      return [user, ...prev]
    })
  })

  const runAction = useCallback(
    async (
      type: NonNullable<PendingAction>['type'],
      userId: string,
      action: () => Promise<void>,
    ): Promise<void> => {
      setPendingAction({ type, userId })
      try {
        await action()
      } finally {
        setPendingAction(null)
      }
    },
    [],
  )

  const approveUser = useCallback(
    async (userId: string, role: Role): Promise<void> => {
      await runAction('approve', userId, async () => {
        await updateUser({ userId, role, status: 'ativo' })
        setRequests((prev) => prev.filter((item) => item.id !== userId))
      })
    },
    [runAction],
  )

  const deactivateUser = useCallback(
    async (userId: string): Promise<void> => {
      await runAction('deactivate', userId, async () => {
        await updateUser({ userId, status: 'inativo' })
        setMembers((prev) =>
          prev.map((item) => (item.id === userId ? { ...item, status: 'inativo' as const } : item)),
        )
      })
    },
    [runAction],
  )

  const reactivateUser = useCallback(
    async (userId: string): Promise<void> => {
      await runAction('reactivate', userId, async () => {
        await updateUser({ userId, status: 'ativo' })
        setMembers((prev) =>
          prev.map((item) => (item.id === userId ? { ...item, status: 'ativo' as const } : item)),
        )
      })
    },
    [runAction],
  )

  const removeUser = useCallback(
    async (userId: string): Promise<void> => {
      await runAction('delete', userId, async () => {
        await deleteUser(userId)
        setRequests((prev) => prev.filter((item) => item.id !== userId))
        setMembers((prev) => prev.filter((item) => item.id !== userId))
      })
    },
    [runAction],
  )

  const resetPassword = useCallback(async (userId: string): Promise<ResetPasswordResponse> => {
    setPendingAction({ type: 'reset-password', userId })
    try {
      return await resetUserPassword(userId)
    } finally {
      setPendingAction(null)
    }
  }, [])

  return {
    state,
    requests,
    members,
    requestsError,
    membersError,
    pendingAction,
    refresh,
    approveUser,
    deactivateUser,
    reactivateUser,
    deleteUser: removeUser,
    resetUserPasswordAction: resetPassword,
  }
}

export default useUsersAdmin
