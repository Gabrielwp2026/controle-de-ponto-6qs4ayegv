/// Modal Sheet de detalhe de um agente do relatório.
/// Exibe totais do período em cards e a lista de dias com batidas expansíveis.
/// Permite à liderança editar marcações de qualquer dia.
import React, { useState } from 'react'
import { Loader2, Plus, X } from 'lucide-react'

import { InitialsAvatar } from '@/components/aprovacoes/UsersAdminShared'
import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useManualPunch } from '@/hooks/useManualPunch'
import { usePunchEdit } from '@/hooks/usePunchEdit'
import { useToast } from '@/hooks/use-toast'
import type { Punch, PunchType, User } from '@/types'
import { formatDuration, formatTimeInTz } from '@/utils/punches'
import type { AgentDayReport, AgentReportRow } from '@/utils/reports'
import { CreateManualPunchDialog } from './CreateManualPunchDialog'
import { DayAccordionItem } from './DayAccordionItem'
import { EditPunchDialog } from './EditPunchDialog'

export interface AgentDetailSheetProps {
  row: AgentReportRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onPunchUpdated?: () => Promise<unknown> | void
  isRefetching?: boolean
  startDateKey: string
  endDateKey: string
}

function formatDateBr(key: string): string {
  const parts = key.split('-')
  if (parts.length !== 3) return key
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export const AgentDetailSheet: React.FC<AgentDetailSheetProps> = ({
  row,
  open,
  onOpenChange,
  onPunchUpdated,
  isRefetching = false,
  startDateKey,
  endDateKey,
}) => {
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({})

  // Estado para o diálogo de edição de batida
  const [editingPunch, setEditingPunch] = useState<Punch | null>(null)
  const [editingDayPunches, setEditingDayPunches] = useState<Punch[]>([])
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  // Estado para o diálogo de lançamento manual de batida
  const [manualDialogOpen, setManualDialogOpen] = useState(false)
  const [manualInitialDateKey, setManualInitialDateKey] = useState<string | null>(null)

  const [highlightedPunchId, setHighlightedPunchId] = useState<string | null>(null)

  const { toast } = useToast()
  const { state: editState, updatePunch, reset: resetEdit } = usePunchEdit()
  const {
    state: manualState,
    createManualPunch: submitManualPunch,
    reset: resetManual,
  } = useManualPunch()

  // Limpa estados de expansão quando fecha ou troca de agente
  React.useEffect(() => {
    if (!open) {
      setExpandedDays({})
      setEditingPunch(null)
      setEditDialogOpen(false)
      setManualDialogOpen(false)
      setManualInitialDateKey(null)
      setHighlightedPunchId(null)
      resetEdit()
      resetManual()
    }
  }, [open, row?.agent.id, resetEdit, resetManual])

  if (!row) {
    return null
  }

  const toggleDay = (dateKey: string): void => {
    setExpandedDays((prev) => ({
      ...prev,
      [dateKey]: !prev[dateKey],
    }))
  }

  // Abrir diálogo de edição
  const handleOpenEdit = (punch: Punch, dayPunches: Punch[]): void => {
    setEditingPunch(punch)
    setEditingDayPunches(dayPunches)
    setEditDialogOpen(true)
    resetEdit()
  }

  // Abrir diálogo de lançamento manual
  const handleOpenManual = (initialDateKey?: string): void => {
    setManualInitialDateKey(initialDateKey ?? null)
    setManualDialogOpen(true)
    resetManual()
  }

  // Submissão de lançamento manual
  const handleSaveManual = async (params: {
    userId: string
    type: PunchType
    dateKey: string
    time: string
    reason: string
  }): Promise<void> => {
    const result = await submitManualPunch(params)
    if (result.ok) {
      const punchId = result.punchId
      // Garante que o dia da nova batida continue expandido
      setExpandedDays((prev) => ({
        ...prev,
        [params.dateKey]: true,
      }))

      setManualDialogOpen(false)
      setManualInitialDateKey(null)

      // Toast de sucesso
      toast({
        title: 'Batida lançada.',
      })

      // Recalcula relatório via refetch
      if (onPunchUpdated) {
        await onPunchUpdated()
      }

      // Destaque sutil (fade) na nova linha por 2 segundos
      setHighlightedPunchId(punchId)
      setTimeout(() => {
        setHighlightedPunchId(null)
      }, 2000)
    } else {
      // Toast de erro (mensagem real do backend, retornada pela chamada)
      const errMsg: string = result.error || 'Não foi possível lançar a batida. Tente novamente.'

      toast({
        variant: 'destructive',
        title: 'Erro ao lançar batida',
        description: errMsg,
        action: (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleSaveManual(params)}
            className="text-xs h-8"
          >
            Tentar novamente
          </Button>
        ),
      })
    }
  }

  // Submissão da alteração de batida
  const handleSaveEdit = async (params: {
    punchId: string
    type: PunchType
    timestampIso: string
    editReason: string
  }): Promise<void> => {
    const result = await updatePunch(params)
    if (result.ok) {
      const updated = result.punch
      setEditDialogOpen(false)
      setEditingPunch(null)

      // Toast de sucesso
      toast({
        title: 'Marcação alterada.',
        description: 'A batida foi atualizada com sucesso no histórico.',
      })

      // Destaque sutil (fade) na linha editada por 2 segundos
      setHighlightedPunchId(updated.id)
      setTimeout(() => {
        setHighlightedPunchId(null)
      }, 2000)

      // Recalcula relatório via refetch
      if (onPunchUpdated) {
        await onPunchUpdated()
      }
    } else {
      // Toast de erro com retry (mensagem real do backend, retornada pela chamada)
      const errMsg: string = result.error || 'Não foi possível alterar a marcação. Tente novamente.'

      toast({
        variant: 'destructive',
        title: 'Erro ao alterar marcação',
        description: errMsg,
        action: (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSaveEdit(params)}
            className="text-xs h-8"
          >
            Tentar novamente
          </Button>
        ),
      })
    }
  }

  // Ordena os dias mais recentes primeiro
  const sortedDays = [...row.days].sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  const periodLabel = `${formatDateBr(startDateKey)} a ${formatDateBr(endDateKey)}`

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[560px] md:max-w-[560px] p-0 flex flex-col h-full bg-background border-l border-border"
        >
          {/* Header */}
          <SheetHeader className="p-6 border-b border-border bg-card text-left relative pr-14">
            <div className="flex items-center gap-3.5">
              <InitialsAvatar
                name={row.agent.name}
                className="h-12 w-12 text-base shrink-0 rounded-full bg-secondary text-primary font-semibold"
              />
              <div className="min-w-0 flex-1">
                <SheetTitle className="font-heading text-[20px] font-semibold text-foreground truncate leading-tight">
                  {row.agent.name}
                </SheetTitle>
                <SheetDescription className="font-sans text-[14px] text-muted-foreground truncate leading-tight mt-1">
                  {row.agent.email}
                </SheetDescription>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground font-sans">
                  Período: {periodLabel}
                </span>
                {isRefetching && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-primary animate-pulse font-medium">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Atualizando dados...</span>
                  </span>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenManual()}
                className="w-full sm:w-auto h-[44px] px-4 rounded-[12px] text-[13px] font-semibold gap-2 border border-primary/40 text-primary hover:bg-primary/[0.08] hover:text-primary shrink-0 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Lançar batida esquecida</span>
              </Button>
            </div>

            <SheetClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-4 top-5 h-9 w-9 rounded-[10px] text-muted-foreground hover:text-foreground"
                aria-label="Fechar detalhes"
              >
                <X className="h-5 w-5" />
              </Button>
            </SheetClose>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Summary cards grid */}
            <div>
              <h4 className="font-sans text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground mb-3">
                Resumo do período
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div
                  className="col-span-2 sm:col-span-3 p-4 rounded-[12px] shadow-sm text-primary-foreground space-y-1"
                  style={{
                    background:
                      'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-primary-foreground/80 font-sans block">
                    Tempo logado total
                  </span>
                  <span className="font-heading font-bold text-[28px] text-primary-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.totalLoggedSeconds)}
                  </span>
                </div>

                <div
                  className="p-4 rounded-[12px] border border-border bg-card space-y-1 shadow-sm"
                  style={{
                    borderLeftWidth: '4px',
                    borderLeftColor: PUNCH_TYPE_COLORS.pausa_cafe.solid,
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans block truncate">
                    Pausa Café
                  </span>
                  <span className="font-heading font-semibold text-[22px] text-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.pausa_cafe)}
                  </span>
                </div>

                <div
                  className="p-4 rounded-[12px] border border-border bg-card space-y-1 shadow-sm"
                  style={{
                    borderLeftWidth: '4px',
                    borderLeftColor: PUNCH_TYPE_COLORS.ajuda_administrativa.solid,
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans block truncate">
                    Ajuda Admin.
                  </span>
                  <span className="font-heading font-semibold text-[22px] text-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.ajuda_administrativa)}
                  </span>
                </div>

                <div
                  className="p-4 rounded-[12px] border border-border bg-card space-y-1 shadow-sm"
                  style={{
                    borderLeftWidth: '4px',
                    borderLeftColor: PUNCH_TYPE_COLORS.pessoal.solid,
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans block truncate">
                    Pessoal
                  </span>
                  <span className="font-heading font-semibold text-[22px] text-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.pessoal)}
                  </span>
                </div>

                <div
                  className="p-4 rounded-[12px] border border-border bg-card space-y-1 shadow-sm"
                  style={{
                    borderLeftWidth: '4px',
                    borderLeftColor: PUNCH_TYPE_COLORS.almoco.solid,
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans block truncate">
                    Almoço
                  </span>
                  <span className="font-heading font-semibold text-[22px] text-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.almoco)}
                  </span>
                </div>

                <div
                  className="p-4 rounded-[12px] border border-border bg-card space-y-1 shadow-sm"
                  style={{
                    borderLeftWidth: '4px',
                    borderLeftColor: PUNCH_TYPE_COLORS.pausa_bh_plus.solid,
                  }}
                >
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans block truncate">
                    Pausa BH+
                  </span>
                  <span className="font-heading font-semibold text-[22px] text-foreground block tabular-nums leading-tight">
                    {formatDuration(row.totals.pausa_bh_plus)}
                  </span>
                </div>
              </div>
            </div>

            {/* Lista de Dias com batidas */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-sans text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                  Batidas por dia ({sortedDays.length})
                </h4>
                <span className="font-sans text-[12px] text-muted-foreground">
                  Mais recentes primeiro
                </span>
              </div>

              {sortedDays.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-border p-8 text-center text-muted-foreground text-[14px]">
                  Nenhuma batida registrada neste período.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {sortedDays.map((day) => {
                    const isExpanded = Boolean(expandedDays[day.dateKey])
                    return (
                      <DayAccordionItem
                        key={day.dateKey}
                        day={day}
                        isExpanded={isExpanded}
                        onToggle={() => toggleDay(day.dateKey)}
                        highlightedPunchId={highlightedPunchId}
                        onEditPunch={handleOpenEdit}
                        onRequestManualPunch={(dateKey) => handleOpenManual(dateKey)}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-border bg-card flex justify-end">
            <SheetClose asChild>
              <Button
                type="button"
                variant="outline"
                className="h-12 px-6 rounded-[12px] font-semibold text-[14px]"
              >
                Fechar
              </Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>

      {/* Diálogo Alterar marcação */}
      <EditPunchDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        punch={editingPunch}
        agent={row.agent}
        dayPunches={editingDayPunches}
        isSubmitting={editState.status === 'loading'}
        backendError={editState.status === 'error' ? editState.error : null}
        onSubmit={handleSaveEdit}
      />

      {/* Diálogo Lançar batida esquecida */}
      <CreateManualPunchDialog
        open={manualDialogOpen}
        onOpenChange={(val) => {
          setManualDialogOpen(val)
          if (!val) {
            setManualInitialDateKey(null)
            resetManual()
          }
        }}
        agent={row.agent}
        startDateKey={startDateKey}
        endDateKey={endDateKey}
        initialDateKey={manualInitialDateKey}
        isSubmitting={manualState.status === 'loading'}
        backendError={manualState.status === 'error' ? manualState.error : null}
        onSubmit={handleSaveManual}
      />
    </>
  )
}
