import React, { useState } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle, CheckCircle2, FileEdit, Loader2 } from 'lucide-react'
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
      <AlertDialogContent className="sm:max-w-md w-full p-6 rounded-[16px] border border-border shadow-lg">
        {/* Ícone em círculo primary 12% acima do título */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="h-12 w-12 rounded-full bg-primary/[0.12] text-primary flex items-center justify-center mb-3 shrink-0">
            <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
          </div>

          <AlertDialogHeader className="text-center sm:text-left space-y-1.5 p-0">
            <AlertDialogTitle className="font-heading font-semibold text-[20px] text-foreground leading-snug">
              Aprovar equipe &ldquo;{team?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-sans font-normal text-sm text-muted-foreground leading-relaxed">
              Ao aprovar, esta equipe passará a refletir nos relatórios. Você poderá reabri-la
              quando quiser.
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            className="h-11 rounded-[12px] border-border font-semibold text-sm px-5"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={loading}
            className="h-11 rounded-[12px] bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-sm px-5 shadow-sm"
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Aprovar equipe
          </Button>
        </div>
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
      <AlertDialogContent className="sm:max-w-md w-full p-6 rounded-[16px] border border-border shadow-lg">
        {/* Ícone em círculo primary 12% acima do título */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="h-12 w-12 rounded-full bg-primary/[0.12] text-primary flex items-center justify-center mb-3 shrink-0">
            <FileEdit className="h-6 w-6" strokeWidth={2} />
          </div>

          <AlertDialogHeader className="text-center sm:text-left space-y-1.5 p-0">
            <AlertDialogTitle className="font-heading font-semibold text-[20px] text-foreground leading-snug">
              Reabrir &ldquo;{team?.name}&rdquo; como rascunho?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-sans font-normal text-sm text-muted-foreground leading-relaxed">
              Esta equipe deixará de aparecer nos relatórios até ser aprovada novamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            className="h-11 rounded-[12px] border-border font-semibold text-sm px-5"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={loading}
            className="h-11 rounded-[12px] bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-sm px-5 shadow-sm"
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reabrir como rascunho
          </Button>
        </div>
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
      <AlertDialogContent className="sm:max-w-md w-full p-6 rounded-[16px] border border-border shadow-lg">
        {/* Ícone de alerta em círculo destrutivo 12% acima do título */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="h-12 w-12 rounded-full bg-destructive/[0.12] text-destructive flex items-center justify-center mb-3 shrink-0">
            <AlertTriangle className="h-6 w-6" strokeWidth={2} />
          </div>

          <AlertDialogHeader className="text-center sm:text-left space-y-1.5 p-0">
            <AlertDialogTitle className="font-heading font-semibold text-[20px] text-foreground leading-snug">
              Excluir equipe
            </AlertDialogTitle>
            <AlertDialogDescription className="font-sans font-normal text-sm text-muted-foreground leading-relaxed">
              Esta ação é permanente. Os agentes não serão excluídos, apenas a equipe.
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            className="h-11 rounded-[12px] border-border font-semibold text-sm px-5"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={loading}
            className="h-11 rounded-[12px] font-semibold text-sm px-5 shadow-sm"
            onClick={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Excluir definitivamente
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
