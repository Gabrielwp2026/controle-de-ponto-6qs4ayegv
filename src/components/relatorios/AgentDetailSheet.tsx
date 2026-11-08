/// Modal Sheet de detalhe de um agente do relatório.
/// Exibe totais do período em cards e a lista de dias com batidas expansíveis.
import React from 'react'
import { AlertCircle, Calendar, ChevronDown, Clock, Edit3, X } from 'lucide-react'

import { InitialsAvatar } from '@/components/aprovacoes/UsersAdminShared'
import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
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
        className="w-full sm:max-w-[560px] md:max-w-[560px] p-0 flex flex-col h-full bg-background border-l border-border"
      >
        {/* Header: 48px avatar, name Poppins 600 20px, e-mail 14px muted-foreground, period in muted pill */}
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

          <div className="pt-2 flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground font-sans">
              Período: {periodLabel}
            </span>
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
          {/* Summary cards grid 2 cols mobile / 3 desktop, 12px gap */}
          <div>
            <h4 className="font-sans text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground mb-3">
              Resumo do período
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Tempo logado card highlighted with primary→accent gradient (135deg), primary-foreground text, Poppins 700 28px */}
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

              {/* Type cards get 4px left border in type color */}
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
                style={{ borderLeftWidth: '4px', borderLeftColor: PUNCH_TYPE_COLORS.pessoal.solid }}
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
                style={{ borderLeftWidth: '4px', borderLeftColor: PUNCH_TYPE_COLORS.almoco.solid }}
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
    <div className="rounded-[12px] border border-border bg-card overflow-hidden transition-all">
      {/* Collapsed row: 56px high, date Inter 600 14px, Tempo logado tabular right, chevron rotating 180° (150ms), warning "Sem saída" as small amber pill */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full h-14 px-4 flex items-center justify-between gap-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="font-sans text-[14px] font-semibold text-foreground truncate">
            {capitalizedDate}
          </span>
          {day.isMissingExit && (
            <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[11px] font-semibold shrink-0">
              Sem saída
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-sans text-[14px] font-semibold tabular-nums text-foreground">
            {formatDuration(day.summary.totalLoggedSeconds)}
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-transform duration-150 shrink-0',
              isExpanded && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {/* Expanded content: muted 40% bg, 12px padding, 40px lines: time Inter 600 tabular, 10px dot in type color, type label, badge "Editada" as amber pill */}
      {isExpanded && (
        <div className="p-3 border-t border-border bg-muted/40 flex flex-col gap-1.5 transition-all duration-200 ease-out">
          {day.punches.map((punch, index) => {
            const timeStr = formatTimeInTz(punch.timestamp)
            const typeLabel = PUNCH_TYPE_LABELS[punch.type] ?? punch.type
            const isEdited = Boolean(punch.editedAt || punch.editReason)
            const typeDotColor =
              PUNCH_TYPE_COLORS[punch.type as keyof typeof PUNCH_TYPE_COLORS]?.solid ??
              'hsl(var(--primary))'

            return (
              <div
                key={punch.id || index}
                className="h-10 px-3 rounded-[8px] bg-background border border-border flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-sans text-[13px] font-semibold tabular-nums text-foreground">
                    {timeStr}
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: typeDotColor }}
                    aria-hidden="true"
                  />
                  <span className="font-sans text-[13px] text-muted-foreground truncate">
                    {typeLabel}
                  </span>
                </div>

                {isEdited && (
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-semibold cursor-help shrink-0">
                          <Edit3 className="h-2.5 w-2.5" />
                          <span>Editada</span>
                        </span>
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

          {day.isMissingExit && (
            <p className="pt-1 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                A última batida deste dia não foi uma saída. O tempo final não foi estimado.
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
