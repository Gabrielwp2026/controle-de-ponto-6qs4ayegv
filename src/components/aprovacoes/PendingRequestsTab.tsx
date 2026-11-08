import React, { useState } from 'react'
import { toast } from 'sonner'
import { Clock, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usersAdminErrorMessage, type PendingAction } from '@/hooks/useUsersAdmin'
import type { AdminUser } from '@/services/usersAdmin'
import {
  DestructiveAlertIcon,
  EmptyState,
  InitialsAvatar,
  LoadErrorState,
  RequestsSkeleton,
  formatRequestDateTime,
} from '@/components/aprovacoes/UsersAdminShared'
import type { Role, User } from '@/types'

interface PendingRequestsTabProps {
  requests: AdminUser[]
  requestsError: unknown
  isLoading: boolean
  pendingAction: PendingAction
  onApprove: (userId: string, role: Role) => Promise<void>
  onRefuse: (userId: string) => Promise<void>
  onRetry: () => void
}

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'usuario', label: 'Usuário' },
  { value: 'lideranca', label: 'Liderança' },
]

export const PendingRequestsTab: React.FC<PendingRequestsTabProps> = ({
  requests,
  requestsError,
  isLoading,
  pendingAction,
  onApprove,
  onRefuse,
  onRetry,
}) => {
  const [approveTarget, setApproveTarget] = useState<User | null>(null)
  const [refuseTarget, setRefuseTarget] = useState<User | null>(null)
  const [selectedRole, setSelectedRole] = useState<Role>('usuario')
  const [isConfirming, setIsConfirming] = useState(false)

  const openApprove = (user: User): void => {
    setSelectedRole('usuario')
    setApproveTarget(user)
  }

  const confirmApprove = async (): Promise<void> => {
    if (!approveTarget || isConfirming) return
    const target = approveTarget
    setIsConfirming(true)
    try {
      await onApprove(target.id, selectedRole)
      toast.success('Acesso aprovado.')
      setApproveTarget(null)
    } catch (error: unknown) {
      toast.error(usersAdminErrorMessage(error), {
        action: { label: 'Repetir', onClick: () => void confirmApprove() },
      })
    } finally {
      setIsConfirming(false)
    }
  }

  const confirmRefuse = async (): Promise<void> => {
    if (!refuseTarget || isConfirming) return
    const target = refuseTarget
    setIsConfirming(true)
    try {
      await onRefuse(target.id)
      toast.success('Solicitação recusada.')
      setRefuseTarget(null)
    } catch (error: unknown) {
      toast.error(usersAdminErrorMessage(error), {
        action: { label: 'Repetir', onClick: () => void confirmRefuse() },
      })
    } finally {
      setIsConfirming(false)
    }
  }

  if (isLoading) return <RequestsSkeleton />
  if (requestsError) return <LoadErrorState onRetry={onRetry} />
  if (requests.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="h-6 w-6" aria-hidden="true" />}
        title="Nenhuma solicitação pendente"
        description="Novos pedidos de acesso aparecerão aqui."
      />
    )
  }

  return (
    <div className="space-y-3 animate-page-enter">
      {requests.map((user) => (
        <div
          key={user.id}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-border/70 bg-card p-4 transition-colors duration-150 hover:border-primary/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <InitialsAvatar name={user.name || ''} />
            <div className="min-w-0">
              <p className="font-sans text-[15px] font-semibold text-foreground truncate">
                {user.name || 'Sem nome'}
              </p>
              <p className="text-[13px] text-muted-foreground break-all">{user.email}</p>
              <p className="text-xs text-muted-foreground/80 mt-1">
                Solicitado em {formatRequestDateTime(user.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={() => openApprove(user)}
              disabled={pendingAction?.userId === user.id}
              className="h-11 min-h-[44px] w-full sm:w-auto rounded-xl px-4 font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              {pendingAction?.userId === user.id && pendingAction.type === 'approve' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              Aprovar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRefuseTarget(user)}
              disabled={pendingAction?.userId === user.id}
              className="h-11 min-h-[44px] w-full sm:w-auto rounded-xl border-input px-4 font-semibold text-sm text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
            >
              Recusar
            </Button>
          </div>
        </div>
      ))}

      {/* Diálogo de aprovação */}
      <Dialog
        open={approveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirming) setApproveTarget(null)
        }}
      >
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-semibold text-foreground">
              Aprovar acesso
            </DialogTitle>
            <DialogDescription>
              Confirme o nível de acesso de {approveTarget?.name || 'sem nome'} (
              {approveTarget?.email}).
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-muted/50 px-4 py-3">
            <p className="text-sm font-semibold text-foreground truncate">
              {approveTarget?.name || 'Sem nome'}
            </p>
            <p className="text-[13px] text-muted-foreground break-all">{approveTarget?.email}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="nivel-acesso" className="text-xs font-semibold text-foreground/80">
              Nível de acesso
            </Label>
            <Select
              value={selectedRole}
              onValueChange={(value) =>
                setSelectedRole(value === 'lideranca' ? 'lideranca' : 'usuario')
              }
            >
              <SelectTrigger
                id="nivel-acesso"
                className="min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              >
                <SelectValue placeholder="Selecione o nível" />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveTarget(null)}
              disabled={isConfirming}
              className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void confirmApprove()}
              disabled={isConfirming}
              className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isConfirming && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Confirmar aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de recusa */}
      <AlertDialog
        open={refuseTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirming) setRefuseTarget(null)
        }}
      >
        <AlertDialogContent className="max-w-md rounded-2xl p-6">
          <AlertDialogHeader>
            <div className="mb-3">
              <DestructiveAlertIcon />
            </div>
            <AlertDialogTitle className="font-heading text-xl font-semibold text-foreground">
              Recusar solicitação
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta solicitação será excluída e a pessoa precisará se cadastrar novamente.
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
                void confirmRefuse()
              }}
              className="min-h-[44px] rounded-xl font-semibold text-sm bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isConfirming && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Recusar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default PendingRequestsTab
