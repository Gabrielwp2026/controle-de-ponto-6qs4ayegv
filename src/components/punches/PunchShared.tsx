/// Componentes compartilhados da seção de batidas (reutilizados por
/// /meu-ponto e depois por /calendario): nós da linha do tempo, resumo
/// do dia e skeletons no formato do conteúdo.
import React from 'react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PUNCH_TYPE_LABELS } from '@/constants'
import {
  type DaySummary,
  type DurationPunchType,
  formatDuration,
  formatTimeInTz,
} from '@/utils/punches'
import type { Punch } from '@/types'
import { cn } from '@/lib/utils'

/** Nó de uma batida na linha do tempo (horário acima, rótulo abaixo). */
export const PunchNode: React.FC<{
  punch: Punch
  isLatest: boolean
}> = ({ punch, isLatest }) => {
  const label = PUNCH_TYPE_LABELS[punch.type]
  const edited = punch.editedBy !== null

  return (
    <div className="flex min-w-[96px] shrink-0 flex-col items-center gap-1.5">
      <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
        {formatTimeInTz(punch.timestamp)}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'h-4 w-4 rounded-full border-2',
          isLatest ? 'border-primary bg-primary' : 'border-primary/40 bg-card',
        )}
      />
      <span
        className={cn('text-xs font-medium', isLatest ? 'text-primary' : 'text-muted-foreground')}
      >
        {label}
      </span>
      <span className="flex items-center gap-1">
        {isLatest && (
          <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-[10px] font-semibold">
            Atual
          </Badge>
        )}
        {edited && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                className="cursor-help rounded-full px-2 py-0.5 text-[10px] font-semibold border-accent/40 text-accent"
              >
                Editada
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              Alterada pela liderança. Motivo: {punch.editReason ?? '—'}
            </TooltipContent>
          </Tooltip>
        )}
      </span>
    </div>
  )
}

/** Card simples do resumo do dia (rótulo + valor). */
export const SummaryCard: React.FC<{
  label: string
  value: string
  hint?: string
}> = ({ label, value, hint }) => (
  <Card className="rounded-xl border border-border/70 bg-card">
    <CardContent className="p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </CardContent>
  </Card>
)

/** Card por tipo de duração (rótulo do tipo + duração somada). */
export const TypeSummaryCard: React.FC<{
  type: DurationPunchType
  seconds: number
}> = ({ type, seconds }) => (
  <SummaryCard label={PUNCH_TYPE_LABELS[type]} value={formatDuration(seconds)} />
)

/** Skeleton da linha do tempo (nós no formato do conteúdo). */
export const TimelineSkeleton: React.FC = () => (
  <div className="flex gap-6 overflow-x-hidden pb-1" aria-hidden="true">
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="flex min-w-[96px] flex-col items-center gap-1.5">
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-3 w-16" />
      </div>
    ))}
  </div>
)

/** Skeleton dos cards do resumo. */
export const SummarySkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <Skeleton key={index} className="h-[88px] rounded-xl" />
    ))}
  </div>
)
