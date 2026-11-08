import React, { useState } from 'react'
import { toast } from 'sonner'
import { Check, Copy, KeyRound, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { usersAdminErrorMessage } from '@/hooks/useUsersAdmin'
import type { User } from '@/types'

const COPY_SUCCESS_MESSAGE = 'Senha copiada'
const GENERIC_ERROR_MESSAGE = 'Não foi possível redefinir a senha. Tente novamente.'
const COPY_FALLBACK_MESSAGE = 'Não foi possível copiar a senha. Tente novamente.'

const WARNING_TEXT =
  'Esta senha será exibida apenas uma vez. Repasse ao usuário por um canal seguro.'

interface ResetPasswordDialogProps {
  /** Usuário alvo da redefinição, ou null com o diálogo fechado. */
  target: User | null
  onReset: (userId: string) => Promise<{ temporaryPassword: string }>
  onClose: () => void
}

/**
 * Diálogo de redefinição de senha: confirmação, chamada ao backend e a view
 * de resultado com a senha temporária. No resultado, o diálogo só fecha pelo
 * botão Fechar (fora/Escape ignorados) e a senha vive só em estado local.
 */
export const ResetPasswordDialog: React.FC<ResetPasswordDialogProps> = ({
  target,
  onReset,
  onClose,
}) => {
  const [result, setResult] = useState<{ name: string; temporaryPassword: string } | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [copied, setCopied] = useState(false)

  const open = target !== null

  const handleOpenChange = (next: boolean): void => {
    // No resultado, fechar só pelo botão Fechar (clique fora/Escape ignorados).
    if (!next && result) return
    if (!next && isRunning) return
    if (!next) handleClose()
  }

  const handleClose = (): void => {
    setResult(null)
    setCopied(false)
    onClose()
  }

  const runReset = async (): Promise<void> => {
    if (!target || isRunning) return
    const name = target.name || 'Sem nome'
    setIsRunning(true)
    try {
      const response = await onReset(target.id)
      setResult({ name, temporaryPassword: response.temporaryPassword })
    } catch (error: unknown) {
      toast.error(usersAdminErrorMessage(error) || GENERIC_ERROR_MESSAGE, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void runReset()
          },
        },
      })
    } finally {
      setIsRunning(false)
    }
  }

  const handleCopy = async (): Promise<void> => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.temporaryPassword)
      setCopied(true)
      toast.success(COPY_SUCCESS_MESSAGE)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(COPY_FALLBACK_MESSAGE)
    }
  }

  // View de resultado
  if (result) {
    return (
      <Dialog open onOpenChange={handleOpenChange}>
        <DialogContent
          className="rounded-2xl max-w-md"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="font-heading font-semibold text-foreground">
              Senha temporária gerada
            </DialogTitle>
            <DialogDescription>Guardue-a agora: ela não será exibida novamente.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Usuário</p>
              <p className="text-sm font-semibold text-foreground">{result.name}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground">Senha temporária</p>
              <div className="mt-1 flex items-center gap-2">
                <code
                  className="flex-1 min-w-0 rounded-xl border border-border bg-muted/40 px-3 py-2.5 font-mono text-sm text-foreground break-all"
                  aria-label="Senha temporária"
                >
                  {result.temporaryPassword}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopy()}
                  className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  Copiar
                </Button>
              </div>
            </div>

            <p className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-sm text-foreground">
              {WARNING_TEXT}
            </p>
          </div>

          <DialogFooter className="gap-3">
            <Button
              type="button"
              onClick={handleClose}
              className="min-h-[44px] w-full rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  // View de confirmação
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading font-semibold text-foreground">
            Redefinir senha
          </DialogTitle>
          <DialogDescription>
            Será gerada uma senha temporária para {target?.name || 'Sem nome'}. A senha atual
            deixará de funcionar e a pessoa precisará criar uma nova senha no próximo acesso.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={isRunning}
            onClick={handleClose}
            className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={isRunning}
            onClick={() => void runReset()}
            className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isRunning && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Gerar senha temporária
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ResetPasswordDialog
