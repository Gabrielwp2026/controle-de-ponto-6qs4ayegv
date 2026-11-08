import React, { useState } from 'react'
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
import { buttonVariants } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import type { Team } from '@/types'

// ---------------------------------------------------------------------------
// Confirmação de Aprovação
// ---------------------------------------------------------------------------
export interface ApproveTeamDialogProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (teamId: string) => Promise<void>
}

export const ApproveTeamDialog: React.FC<ApproveTeamDialogProps> = ({
  team,
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [loading, setLoading] = useState(false)

  const handleConfirm = async (): Promise<void> => {
    if (!team) return
    setLoading(true)
    try {
      await onConfirm(team.id)
      onOpenChange(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Aprovar equipe &ldquo;{team?.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            Ao aprovar, esta equipe passará a refletir nos relatórios. Você poderá reabri-la quando
            quiser.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Aprovar equipe
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// ---------------------------------------------------------------------------
// Confirmação de Reabertura como Rascunho
// ---------------------------------------------------------------------------
export interface ReopenTeamDialogProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (teamId: string) => Promise<void>
}

export const ReopenTeamDialog: React.FC<ReopenTeamDialogProps> = ({
  team,
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [loading, setLoading] = useState(false)

  const handleConfirm = async (): Promise<void> => {
    if (!team) return
    setLoading(true)
    try {
      await onConfirm(team.id)
      onOpenChange(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reabrir &ldquo;{team?.name}&rdquo; como rascunho?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta equipe deixará de aparecer nos relatórios até ser aprovada novamente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reabrir como rascunho
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// ---------------------------------------------------------------------------
// Confirmação de Exclusão Definitiva
// ---------------------------------------------------------------------------
export interface DeleteTeamDialogProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (teamId: string) => Promise<void>
}

export const DeleteTeamDialog: React.FC<DeleteTeamDialogProps> = ({
  team,
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [loading, setLoading] = useState(false)

  const handleConfirm = async (): Promise<void> => {
    if (!team) return
    setLoading(true)
    try {
      await onConfirm(team.id)
      onOpenChange(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir equipe</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação é permanente. Os agentes não serão excluídos, apenas a equipe.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            className={buttonVariants({ variant: 'destructive' })}
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Excluir definitivamente
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
