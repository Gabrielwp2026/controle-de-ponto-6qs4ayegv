import React, { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { KeyRound, MoreVertical, Search, Shield, UserRound, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usersAdminErrorMessage, type PendingAction } from '@/hooks/useUsersAdmin'
import { ResetPasswordDialog } from '@/components/aprovacoes/ResetPasswordDialog'
import {
  DestructiveAlertIcon,
  EmptyState,
  InitialsAvatar,
  LoadErrorState,
  MembersSkeleton,
  RoleBadge,
  StatusBadge,
} from '@/components/aprovacoes/UsersAdminShared'
import type { Role, User } from '@/types'

const SELF_ACTION_TOOLTIP = 'Você não pode alterar o próprio acesso'
const PAGE_SIZE = 20

type RoleFilter = 'all' | Role
type StatusFilter = 'all' | 'ativo' | 'inativo'

interface UsersTabProps {
  members: User[]
  membersError: unknown
  isLoading: boolean
  pendingAction: PendingAction
  currentUserId: string | null
  onDeactivate: (userId: string) => Promise<void>
  onReactivate: (userId: string) => Promise<void>
  onDelete: (userId: string) => Promise<void>
  onResetPassword: (userId: string) => Promise<{ temporaryPassword: string }>
  onRetry: () => void
}

export const UsersTab: React.FC<UsersTabProps> = ({
  members,
  membersError,
  isLoading,
  pendingAction,
  currentUserId,
  onDeactivate,
  onReactivate,
  onDelete,
  onResetPassword,
  onRetry,
}) => {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  // Debounce de 300ms no campo de busca.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const filtered = useMemo<User[]>(() => {
    const result = members.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false
      if (statusFilter !== 'all' && user.status !== statusFilter) return false
      if (debouncedSearch) {
        const haystack = `${user.name} ${user.email}`.toLowerCase()
        if (!haystack.includes(debouncedSearch)) return false
      }
      return true
    })
    return result
  }, [members, roleFilter, statusFilter, debouncedSearch])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = useMemo<User[]>(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, safePage])

  const runConfirm = async (action: () => Promise<void>, successMessage: string): Promise<void> => {
    if (isConfirming) return
    setIsConfirming(true)
    try {
      await action()
      toast.success(successMessage)
    } catch (error: unknown) {
      toast.error(usersAdminErrorMessage(error), {
        action: { label: 'Repetir', onClick: () => void action() },
      })
    } finally {
      setIsConfirming(false)
    }
  }

  const confirmDeactivate = (): Promise<void> =>
    runConfirm(
      () => onDeactivate(deleteTarget?.id ?? '').then(() => undefined),
      'Acesso desativado.',
    )

  const isActionRunning = (userId: string, type: NonNullable<PendingAction>['type']): boolean =>
    pendingAction?.userId === userId && pendingAction.type === type

  const isSelf = (user: User): boolean => currentUserId !== null && user.id === currentUserId

  if (isLoading) return <MembersSkeleton />

  if (membersError) return <LoadErrorState onRetry={onRetry} />

  return (
    <div className="animate-page-enter">
      {/* Filtros */}
      <div className="flex flex-col md:flex-row md:items-end gap-3 mb-5">
        <div className="space-y-1.5 flex-1 min-w-0">
          <Label htmlFor="busca-usuarios" className="text-xs font-semibold text-foreground/80">
            Buscar
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="busca-usuarios"
              type="search"
              placeholder="Buscar por nome ou e-mail"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="h-11 min-h-[44px] rounded-xl border-border bg-card pl-9 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:flex md:items-end">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground/80">Nível</Label>
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setRoleFilter(
                  value === 'lideranca' ? 'lideranca' : value === 'usuario' ? 'usuario' : 'all',
                )
                setPage(1)
              }}
            >
              <SelectTrigger className="h-11 min-h-[44px] w-full rounded-xl border-border bg-card text-sm focus-visible:ring-2 focus-visible:ring-ring md:w-[140px]">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="usuario">Usuário</SelectItem>
                <SelectItem value="lideranca">Liderança</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground/80">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as StatusFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-11 min-h-[44px] w-full rounded-xl border-border bg-card text-sm focus-visible:ring-2 focus-visible:ring-ring md:w-[140px]">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="ativo">Ativo</SelectItem>
                <SelectItem value="inativo">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title="Nenhum usuário encontrado"
          description="Ajuste os filtros ou aguarde novos acessos."
        />
      ) : (
        <>
          {/* Tabela (desktop) */}
          <div className="hidden md:block rounded-xl border border-border/70 bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-b border-border bg-muted">
                  <TableHead className="h-12 px-4 text-left align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Nome
                  </TableHead>
                  <TableHead className="h-12 px-4 text-left align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    E-mail
                  </TableHead>
                  <TableHead className="h-12 px-4 text-left align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Nível
                  </TableHead>
                  <TableHead className="h-12 px-4 text-left align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="h-12 px-4 text-right align-middle text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((user) => (
                  <TableRow
                    key={user.id}
                    className="h-14 border-b border-border/70 transition-colors duration-150 hover:bg-muted/50"
                  >
                    <TableCell className="px-4 py-0 align-middle font-sans text-sm font-semibold text-foreground">
                      {user.name || 'Sem nome'}
                    </TableCell>
                    <TableCell className="px-4 py-0 align-middle text-sm text-muted-foreground break-all">
                      {user.email}
                    </TableCell>
                    <TableCell className="px-4 py-0 align-middle">
                      <RoleBadge role={user.role} />
                    </TableCell>
                    <TableCell className="px-4 py-0 align-middle">
                      <StatusBadge status={user.status} />
                    </TableCell>
                    <TableCell className="px-4 py-0 text-right align-middle">
                      <UserRowActions
                        user={user}
                        isSelf={isSelf(user)}
                        isActionRunning={isActionRunning}
                        onDeactivate={() =>
                          void runConfirm(
                            () => onDeactivate(user.id).then(() => undefined),
                            'Acesso desativado.',
                          )
                        }
                        onReactivate={() =>
                          void runConfirm(
                            () => onReactivate(user.id).then(() => undefined),
                            'Acesso reativado.',
                          )
                        }
                        onDelete={() => setDeleteTarget(user)}
                        onResetPassword={() => setResetTarget(user)}
                        setDeactivateTarget={setDeactivateTarget}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Cards (mobile) */}
          <div className="md:hidden space-y-3">
            {pageItems.map((user) => (
              <div
                key={user.id}
                className="rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-colors duration-150 hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <InitialsAvatar name={user.name || ''} />
                    <div className="min-w-0">
                      <p className="font-sans text-[15px] font-semibold text-foreground truncate">
                        {user.name || 'Sem nome'}
                      </p>
                      <p className="text-[13px] text-muted-foreground break-all">{user.email}</p>
                    </div>
                  </div>
                  <UserRowActions
                    user={user}
                    isSelf={isSelf(user)}
                    isActionRunning={isActionRunning}
                    onDeactivate={() =>
                      void runConfirm(
                        () => onDeactivate(user.id).then(() => undefined),
                        'Acesso desativado.',
                      )
                    }
                    onReactivate={() =>
                      void runConfirm(
                        () => onReactivate(user.id).then(() => undefined),
                        'Acesso reativado.',
                      )
                    }
                    onDelete={() => setDeleteTarget(user)}
                    onResetPassword={() => setResetTarget(user)}
                    setDeactivateTarget={setDeactivateTarget}
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <RoleBadge role={user.role} />
                  <StatusBadge status={user.status} />
                </div>
              </div>
            ))}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <nav
              aria-label="Paginação de usuários"
              className="flex items-center justify-center gap-3 mt-6"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1 || isConfirming}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="min-h-[44px] min-w-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Página anterior"
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {safePage} de {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages || isConfirming}
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                className="min-h-[44px] min-w-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Próxima página"
              >
                Próxima
              </Button>
            </nav>
          )}
        </>
      )}

      {/* Confirmação de desativação */}
      <AlertDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirming) setDeactivateTarget(null)
        }}
      >
        <AlertDialogContent className="rounded-2xl max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading font-semibold text-foreground">
              Desativar acesso
            </AlertDialogTitle>
            <AlertDialogDescription>
              Este usuário não poderá mais entrar no sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel
              disabled={isConfirming}
              className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isConfirming}
              onClick={(event) => {
                event.preventDefault()
                const target = deactivateTarget
                setDeactivateTarget(null)
                if (target) {
                  void runConfirm(
                    () => onDeactivate(target.id).then(() => undefined),
                    'Acesso desativado.',
                  )
                }
              }}
              className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              Desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de exclusão */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirming) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent className="rounded-2xl max-w-md">
          <AlertDialogHeader>
            <div className="mb-3">
              <DestructiveAlertIcon />
            </div>
            <AlertDialogTitle className="font-heading font-semibold text-foreground">
              Excluir usuário
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é permanente e não pode ser desfeita. Os dados de ponto deste usuário também
              poderão ser afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel
              disabled={isConfirming}
              className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isConfirming}
              onClick={(event) => {
                event.preventDefault()
                const target = deleteTarget
                setDeleteTarget(null)
                if (target) {
                  void runConfirm(
                    () => onDelete(target.id).then(() => undefined),
                    'Usuário excluído.',
                  )
                }
              }}
              className="min-h-[44px] rounded-xl font-semibold text-sm bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Excluir definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Redefinição de senha: confirmação + view de resultado com a senha temporária */}
      <ResetPasswordDialog
        target={resetTarget}
        onReset={onResetPassword}
        onClose={() => setResetTarget(null)}
      />
    </div>
  )
}

interface UserRowActionsProps {
  user: User
  isSelf: boolean
  isActionRunning: (userId: string, type: NonNullable<PendingAction>['type']) => boolean
  onDeactivate: () => void
  onReactivate: () => void
  onDelete: () => void
  onResetPassword: () => void
  setDeactivateTarget: (user: User) => void
}

/** Menu de ações da linha (dropdown com aria-label "Ações do usuário"). */
const UserRowActions: React.FC<UserRowActionsProps> = ({
  user,
  isSelf,
  isActionRunning,
  onDeactivate,
  onReactivate,
  onDelete,
  onResetPassword,
  setDeactivateTarget,
}) => {
  const running =
    isActionRunning(user.id, 'deactivate') ||
    isActionRunning(user.id, 'reactivate') ||
    isActionRunning(user.id, 'delete') ||
    isActionRunning(user.id, 'reset-password')

  const menuContent = (
    <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5">
      <DropdownMenuItem
        disabled={isSelf || running}
        onSelect={onResetPassword}
        className="flex items-center gap-2 px-2.5 py-2 text-sm cursor-pointer min-h-[44px]"
      >
        <KeyRound className="h-4 w-4" />
        <span>Redefinir senha</span>
      </DropdownMenuItem>
      {user.status === 'ativo' ? (
        <DropdownMenuItem
          disabled={isSelf || running}
          onSelect={() => {
            setDeactivateTarget(user)
          }}
          className="flex items-center gap-2 px-2.5 py-2 text-sm cursor-pointer min-h-[44px]"
        >
          <UserRound className="h-4 w-4" />
          <span>Desativar acesso</span>
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem
          disabled={isSelf || running}
          onSelect={onReactivate}
          className="flex items-center gap-2 px-2.5 py-2 text-sm cursor-pointer min-h-[44px]"
        >
          <Shield className="h-4 w-4" />
          <span>Reativar acesso</span>
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator className="my-1" />
      <DropdownMenuItem
        disabled={isSelf || running}
        onSelect={onDelete}
        className="flex items-center gap-2 px-2.5 py-2 text-sm cursor-pointer min-h-[44px] text-destructive focus:text-destructive"
      >
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
        <span>Excluir usuário</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  )

  if (isSelf) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            role="button"
            aria-label="Ações do usuário"
            className="inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-transparent text-muted-foreground cursor-not-allowed opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </span>
        </TooltipTrigger>
        <TooltipContent>{SELF_ACTION_TOOLTIP}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={running}
          aria-label="Ações do usuário"
          className="min-h-[44px] min-w-[44px] h-10 w-10 p-0 rounded-xl text-muted-foreground hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      {menuContent}
    </DropdownMenu>
  )
}

export default UsersTab
