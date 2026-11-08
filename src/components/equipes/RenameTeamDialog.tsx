import React, { useEffect, useId, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, Loader2 } from 'lucide-react'
import type { Team } from '@/types'

export interface RenameTeamDialogProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (teamId: string, name: string) => Promise<void>
}

export const RenameTeamDialog: React.FC<RenameTeamDialogProps> = ({
  team,
  open,
  onOpenChange,
  onSubmit,
}) => {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const inputId = useId()

  useEffect(() => {
    if (team) {
      setName(team.name)
      setError(null)
    }
  }, [team])

  const handleOpenChange = (nextOpen: boolean): void => {
    if (!nextOpen) {
      setError(null)
      setLoading(false)
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!team) return

    const trimmed = name.trim()
    if (trimmed.length < 3) {
      setError('A equipe precisa de um nome com ao menos 3 caracteres.')
      return
    }

    setError(null)
    setLoading(true)
    try {
      await onSubmit(team.id, trimmed)
      handleOpenChange(false)
    } catch (err: unknown) {
      if (err instanceof Error && err.message) {
        setError(err.message)
      } else {
        setError('Não foi possível renomear a equipe. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md w-full p-6 rounded-[16px] border border-border shadow-lg">
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <DialogHeader className="text-left space-y-1.5">
            <DialogTitle className="font-heading font-semibold text-[20px] text-foreground">
              Renomear equipe
            </DialogTitle>
            <DialogDescription className="font-sans font-normal text-sm text-muted-foreground leading-relaxed">
              Altere o nome da equipe. Isso será atualizado imediatamente nos relatórios e visões do
              líder.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-1">
            <Label htmlFor={inputId} className="font-sans text-sm font-medium text-foreground">
              Nome da equipe
            </Label>
            <Input
              id={inputId}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              autoFocus
              disabled={loading}
              className={`h-12 rounded-[12px] border-border text-sm ${
                error ? 'border-destructive focus-visible:ring-destructive' : ''
              }`}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? `${inputId}-error` : undefined}
            />
            {error && (
              <p
                id={`${inputId}-error`}
                className="flex items-center gap-1.5 text-[13px] font-medium text-destructive mt-1.5"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              className="h-11 rounded-[12px] border-border font-semibold text-sm px-5"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-11 rounded-[12px] bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-sm px-5 shadow-sm"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
