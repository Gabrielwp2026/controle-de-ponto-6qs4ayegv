/// Componentes compartilhados da seção de batidas (reutilizados por
/// /meu-ponto e depois por /calendario): nós da linha do tempo, resumo
/// do dia e skeletons no formato do conteúdo.
import React from 'react'
import { AlertCircle, Check, UserCheck } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PUNCH_TYPE_LABELS } from '@/constants'
import { type DurationPunchType, formatDuration, formatTimeInTz } from '@/utils/punches'
import type { Punch } from '@/types'
import { cn } from '@/lib/utils'

/** Nó de uma batida na linha do tempo (horário acima, nó no centro do trilho, rótulo abaixo). */
export const PunchNode: React.FC<{
  punch: Punch
  isLatest: boolean
  pausePhase?: 'inicio' | 'retorno' | null
}> = ({ punch, isLatest, pausePhase }) => {
  const baseLabel = PUNCH_TYPE_LABELS[punch.type]
  const edited = punch.editedBy !== null
  const themeClass = `punch-theme-${punch.type}`

  return (
    <div
      className={cn(
        'relative flex min-w-[120px] shrink-0 flex-col items-center snap-center text-center select-none',
        themeClass,
      )}
    >
      {/* Top area: badge Atual (se houver) + hora HH:mm:ss */}
      <div className="flex h-12 flex-col items-center justify-end pb-2">
        {isLatest ? (
          <span className="mb-1 inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm">
            Atual
          </span>
        ) : (
          <span className="h-4" aria-hidden="true" />
        )}
        <span className="font-sans text-[14px] font-semibold tabular-nums text-foreground tracking-tight">
          {formatTimeInTz(punch.timestamp)}
        </span>
      </div>

      {/* Middle area: nó centralizado na linha do trilho (linha passa no centro vertical) */}
      <div className="relative flex h-7 w-7 items-center justify-center">
        {/* Anel pulsante se for o nó atual: 1.6s ease-out infinite, opacity 0.5 a 0 */}
        {isLatest && (
          <span
            aria-hidden="true"
            className="absolute h-[22px] w-[22px] rounded-full animate-pulse-ring pointer-events-none"
            style={{ backgroundColor: 'var(--punch-solid)' }}
          />
        )}
        {/* Nó sólido do tipo: 22px se atual, 16px caso contrário, com anel de 3px na cor card */}
        <span
          aria-hidden="true"
          className={cn(
            'relative rounded-full ring-[3px] ring-card transition-all duration-200',
            isLatest ? 'h-[22px] w-[22px]' : 'h-4 w-4',
          )}
          style={{ backgroundColor: 'var(--punch-solid)' }}
        />
      </div>

      {/* Bottom area: rótulo do tipo em pílula a 15% + texto na cor sólida + badge Editada / Manual se houver */}
      <div className="flex flex-col items-center gap-1 pt-2">
        <span
          className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium leading-normal tracking-tight shadow-none border border-transparent"
          style={{
            backgroundColor: 'var(--punch-bg)',
            color: 'var(--punch-solid)',
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: 'var(--punch-solid)' }}
            aria-hidden="true"
          />
          <span>{baseLabel}</span>
          {pausePhase === 'inicio' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-muted-foreground select-none" aria-hidden="true">
                ·
              </span>
              <span className="text-[12px] font-semibold" style={{ color: 'var(--punch-solid)' }}>
                Início
              </span>
            </span>
          )}
          {pausePhase === 'retorno' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-muted-foreground select-none" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
                <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span>Retorno</span>
              </span>
            </span>
          )}
        </span>

        {(punch.isManual || edited) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {punch.isManual && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex cursor-help select-none items-center gap-1 rounded-full bg-accent/15 text-accent px-2 py-[3px] text-[11px] font-sans font-semibold">
                    <UserCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Manual</span>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-xs p-2">
                  <p className="font-semibold mb-0.5 text-accent">Lançamento manual</p>
                  <p className="text-muted-foreground">
                    {punch.manualReason || punch.editReason
                      ? `Motivo: "${punch.manualReason || punch.editReason}"`
                      : 'Batida inserida manualmente pela liderança.'}
                  </p>
                </TooltipContent>
              </Tooltip>
            )}

            {edited && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex cursor-help items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    Editada
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-xs p-2">
                  <p className="font-semibold mb-0.5 text-amber-700 dark:text-amber-300">
                    Registro alterado pela liderança
                  </p>
                  {punch.editReason && (
                    <p className="text-muted-foreground">Motivo: "{punch.editReason}"</p>
                  )}
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Card simples do resumo do dia (rótulo + valor). */
export const SummaryCard: React.FC<{
  label: string
  value: string
  hint?: string
}> = ({ label, value, hint }) => (
  <Card className="rounded-[12px] border border-border bg-card p-4 shadow-sm transition-colors">
    <CardContent className="p-0">
      <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-foreground leading-tight">
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] font-medium text-muted-foreground">{hint}</p>}
    </CardContent>
  </Card>
)

/** Card de destaque "Tempo logado" com degradê primary→accent (135 graus). */
export const FeaturedLoggedCard: React.FC<{
  value: string
  inProgress: boolean
  hasMissingReturn?: boolean
}> = ({ value, inProgress, hasMissingReturn }) => (
  <div
    className="relative overflow-hidden rounded-[12px] p-4 sm:p-5 text-primary-foreground shadow-sm transition-all col-span-2 sm:col-span-2 border border-primary/20"
    style={{
      background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
    }}
  >
    <div className="flex items-center justify-between gap-2">
      <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-white/90">
        Tempo logado
      </p>
      {inProgress && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
          em andamento
        </span>
      )}
      {!inProgress && hasMissingReturn && (
        <span className="inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">
          sem retorno
        </span>
      )}
    </div>
    <p className="mt-2 font-heading text-[36px] font-bold tabular-nums text-white leading-tight tracking-tight">
      {value}
    </p>
  </div>
)

/** Card por tipo de duração (borda esquerda de 4px na cor sólida do tipo e ponto colorido antes do rótulo). */
export const TypeSummaryCard: React.FC<{
  type: DurationPunchType
  seconds: number
  inProgress?: boolean
  semRetorno?: boolean
}> = ({ type, seconds, inProgress = false, semRetorno = false }) => {
  const themeClass = `punch-theme-${type}`
  const label = PUNCH_TYPE_LABELS[type]

  return (
    <div
      className={cn(
        'relative rounded-[12px] border border-border bg-card p-4 shadow-sm transition-colors',
        'border-l-4',
        themeClass,
      )}
      style={{
        borderLeftColor: 'var(--punch-solid)',
      }}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: 'var(--punch-solid)' }}
            aria-hidden="true"
          />
          <p className="truncate text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            {label}
          </p>
        </div>
        {inProgress && (
          <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[11px] font-medium">
            <span
              className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse"
              aria-hidden="true"
            />
            em andamento
          </span>
        )}
      </div>
      <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-foreground leading-tight">
        {formatDuration(seconds)}
      </p>
      {semRetorno && (
        <p className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-amber-700 dark:text-amber-400 leading-tight">
          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Sem retorno registrado</span>
        </p>
      )}
    </div>
  )
}

/** Skeleton da linha do tempo com trilho horizontal. */
export const TimelineSkeleton: React.FC = () => (
  <div className="relative flex items-center gap-12 overflow-x-hidden py-3" aria-hidden="true">
    <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 bg-border/60" />
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="relative z-10 flex min-w-[120px] flex-col items-center gap-2">
        <Skeleton className="h-4 w-16 rounded" />
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
    ))}
  </div>
)

/** Skeleton dos cards do resumo. */
export const SummarySkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden="true">
    <Skeleton className="col-span-2 h-[104px] rounded-[12px]" />
    <Skeleton className="h-[104px] rounded-[12px]" />
    <Skeleton className="h-[104px] rounded-[12px]" />
    {count > 4 &&
      Array.from({ length: count - 4 }).map((_, index) => (
        <Skeleton key={index} className="h-[96px] rounded-[12px]" />
      ))}
  </div>
)
