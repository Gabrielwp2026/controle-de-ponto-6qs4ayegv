/// Modal Sheet de detalhe de um agente do relatório.
/// Exibe totais do período em cards e a lista de dias com batidas expansíveis.
import React from 'react'
import { AlertCircle, Calendar, ChevronDown, Clock, Edit3, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { PUNCH_TYPE_LABELS } from '@/constants'
import { cn } from '@/lib/utils'
import { formatDateKeyLong, formatDuration, formatTimeInTz } from '@/utils/punches'
import type { AgentDayReport, AgentReportRow } from '@/utils/reports'

export interface AgentDetailSheetProps {
  row: AgentReportRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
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
  startDateKey,
  endDateKey,
}) => {
  const [expandedDays, setExpandedDays] = React.useState<Record<string, boolean>>({})

  // Limpa estados de expansão quando fecha ou troca de agente
  React.useEffect(() => {
    if (!open) {
      setExpandedDays({})
    }
  }, [open, row?.agent.id])

  if (!row) {
    return null
  }

  const toggleDay = (dateKey: string): void => {
    setExpandedDays((prev) => ({
      ...prev,
      [dateKey]: !prev[dateKey],
    }))
  }

  // Ordena os dias mais recentes primeiro
  const sortedDays = [...row.days].sort((a, b) => b.dateKey.localeCompare(a.dateKey))

  const periodLabel = `${formatDateBr(startDateKey)} a ${formatDateBr(endDateKey)}`

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl md:max-w-2xl p-0 flex flex-col h-full bg-background border-l border-border"
      >
        <SheetHeader className="p-5 sm:p-6 border-b border-border text-left relative pr-12">
          <SheetTitle className="font-heading text-xl font-semibold text-foreground truncate">
            {row.agent.name}
          </SheetTitle>
          <SheetDescription className="font-sans text-sm text-muted-foreground flex flex-col sm:flex-row sm:items-center sm:gap-2 gap-1 pt-1">
            <span className="truncate">{row.agent.email}</span>
            <span className="hidden sm:inline" aria-hidden="true">
              •
            </span>
            <span className="text-foreground/80 font-medium">{periodLabel}</span>
          </SheetDescription>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4 h-9 w-9 rounded-lg"
              aria-label="Fechar detalhes"
            >
              <X className="h-5 w-5" />
            </Button>
          </SheetClose>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Cards de Resumo */}
          <div>
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Totais do período
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-primary flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Tempo logado
                </span>
                <span className="font-mono text-lg font-bold text-foreground mt-2">
                  {formatDuration(row.totals.totalLoggedSeconds)}
                </span>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-muted-foreground">Pausa Café</span>
                <span className="font-mono text-base font-semibold text-foreground mt-2">
                  {formatDuration(row.totals.pausa_cafe)}
                </span>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-muted-foreground">Ajuda Admin.</span>
                <span className="font-mono text-base font-semibold text-foreground mt-2">
                  {formatDuration(row.totals.ajuda_administrativa)}
                </span>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-muted-foreground">Pessoal</span>
                <span className="font-mono text-base font-semibold text-foreground mt-2">
                  {formatDuration(row.totals.pessoal)}
                </span>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-muted-foreground">Almoço</span>
                <span className="font-mono text-base font-semibold text-foreground mt-2">
                  {formatDuration(row.totals.almoco)}
                </span>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between">
                <span className="text-xs font-medium text-muted-foreground">Pausa BH+</span>
                <span className="font-mono text-base font-semibold text-foreground mt-2">
                  {formatDuration(row.totals.pausa_bh_plus)}
                </span>
              </div>
            </div>
          </div>

          {/* Lista de Dias com batidas */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Dias com registros ({sortedDays.length})
              </h4>
              <span className="text-xs text-muted-foreground">Mais recentes primeiro</span>
            </div>

            {sortedDays.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground text-sm">
                Nenhuma batida registrada neste período.
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedDays.map((day) => {
                  const isExpanded = Boolean(expandedDays[day.dateKey])
                  return (
                    <DayAccordionItem
                      key={day.dateKey}
                      day={day}
                      isExpanded={isExpanded}
                      onToggle={() => toggleDay(day.dateKey)}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-border bg-card/50 flex justify-end">
          <SheetClose asChild>
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-[44px] px-5 rounded-xl font-semibold"
            >
              Fechar
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

interface DayAccordionItemProps {
  day: AgentDayReport
  isExpanded: boolean
  onToggle: () => void
}

const DayAccordionItem: React.FC<DayAccordionItemProps> = ({ day, isExpanded, onToggle }) => {
  const dateFormatted = formatDateKeyLong(day.dateKey)
  // Primeira letra da data em maiúsculo
  const capitalizedDate = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1)

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden transition-colors">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="font-heading text-sm font-semibold text-foreground truncate">
            {capitalizedDate}
          </span>
          {day.isMissingExit && (
            <Badge
              variant="outline"
              className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-transparent text-xs font-semibold px-2 py-0.5 shrink-0"
            >
              Sem saída
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span className="block text-[11px] text-muted-foreground font-normal">Logado</span>
            <span className="font-mono text-sm font-bold text-foreground">
              {formatDuration(day.summary.totalLoggedSeconds)}
            </span>
          </div>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform duration-200',
              isExpanded && 'rotate-180',
            )}
          />
        </div>
      </button>

      {isExpanded && (
        <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-1 border-t border-border/60 bg-muted/20">
          <div className="space-y-1.5 mt-2">
            {day.punches.map((punch, index) => {
              const timeStr = formatTimeInTz(punch.timestamp)
              const typeLabel = PUNCH_TYPE_LABELS[punch.type] ?? punch.type
              const isEdited = Boolean(punch.editedAt || punch.editReason)

              return (
                <div
                  key={punch.id || index}
                  className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-background/80 border border-border/40 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono font-semibold text-foreground">{timeStr}</span>
                    <span className="font-medium text-muted-foreground truncate">{typeLabel}</span>
                  </div>

                  {isEdited && (
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-semibold bg-muted text-muted-foreground hover:bg-muted/80 gap-1 cursor-help py-0.5 px-1.5"
                          >
                            <Edit3 className="h-2.5 w-2.5" />
                            Editada
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs text-xs">
                          {punch.editReason ? (
                            <span>Motivo: {punch.editReason}</span>
                          ) : (
                            <span>Batida ajustada pela liderança</span>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              )
            })}
          </div>

          {day.isMissingExit && (
            <p className="mt-2.5 text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              A última batida deste dia não foi uma saída. O tempo final não foi estimado.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
