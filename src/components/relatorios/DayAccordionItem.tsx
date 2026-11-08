import React from 'react'
import { AlertCircle, Calendar, ChevronDown, Edit3, FileSignature, Pencil } from 'lucide-react'

import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { PUNCH_TYPE_LABELS } from '@/constants'
import { cn } from '@/lib/utils'
import type { Punch } from '@/types'
import { formatDateKeyLong, formatDuration, formatTimeInTz } from '@/utils/punches'
import type { AgentDayReport } from '@/utils/reports'

export interface DayAccordionItemProps {
  day: AgentDayReport
  isExpanded: boolean
  onToggle: () => void
  highlightedPunchId: string | null
  onEditPunch: (punch: Punch, dayPunches: Punch[]) => void
  onRequestManualPunch?: (dateKey: string) => void
}

export const DayAccordionItem: React.FC<DayAccordionItemProps> = ({
  day,
  isExpanded,
  onToggle,
  highlightedPunchId,
  onEditPunch,
  onRequestManualPunch,
}) => {
  const dateFormatted = formatDateKeyLong(day.dateKey)
  const capitalizedDate = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1)

  return (
    <div className="rounded-[12px] border border-border bg-card overflow-hidden transition-all">
      {/* Collapsed row: 56px high, date Inter 600 14px, Tempo logado tabular right, chevron rotating 180° */}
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

      {/* Expanded content */}
      {isExpanded && (
        <div className="p-3 border-t border-border bg-muted/40 flex flex-col gap-1.5 transition-all duration-200 ease-out">
          {day.punches.map((punch, index) => {
            const timeStr = formatTimeInTz(punch.timestamp)
            const typeLabel = PUNCH_TYPE_LABELS[punch.type] ?? punch.type
            const isEdited = Boolean(punch.editedAt || punch.editReason)
            const isManual = Boolean(punch.isManual)
            const isHighlighted = punch.id === highlightedPunchId
            const typeDotColor =
              PUNCH_TYPE_COLORS[punch.type as keyof typeof PUNCH_TYPE_COLORS]?.solid ??
              'hsl(var(--primary))'

            return (
              <div
                key={punch.id || index}
                className={cn(
                  'h-11 px-3 rounded-[8px] bg-background border border-border flex items-center justify-between gap-2.5 transition-all duration-500',
                  isHighlighted &&
                    'ring-2 ring-primary bg-primary/10 border-primary/40 shadow-sm animate-pulse',
                )}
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

                  {isManual && (
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex cursor-help items-center gap-1 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                            <FileSignature className="h-2.5 w-2.5" />
                            <span>Manual</span>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs text-xs">
                          <span>
                            Lançada pela liderança. Motivo:{' '}
                            {punch.manualReason ? punch.manualReason : '—'}
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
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

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onEditPunch(punch, day.punches)}
                    className="h-8 w-8 min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] rounded-[8px] text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Editar batida"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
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

          {onRequestManualPunch && (
            <div className="pt-1 flex justify-start">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRequestManualPunch(day.dateKey)}
                className="h-8 min-h-[32px] px-2.5 text-[12px] font-medium text-primary hover:text-primary hover:bg-primary/10 rounded-md"
              >
                + Lançar batida neste dia
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
