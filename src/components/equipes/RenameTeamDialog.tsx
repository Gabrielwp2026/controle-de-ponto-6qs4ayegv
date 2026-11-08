import React, { useEffect, useId, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2 } from 'lucide-react'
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
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>Renomear equipe</DialogTitle>
            <DialogDescription>
              Altere o nome da equipe. Isso será atualizado imediatamente nos relatórios e visões do
              líder.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-4">
            <Label htmlFor={inputId}>Nome da equipe</Label>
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
              className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? `${inputId}-error` : undefined}
            />
            {error && (
              <p id={`${inputId}-error`} className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
