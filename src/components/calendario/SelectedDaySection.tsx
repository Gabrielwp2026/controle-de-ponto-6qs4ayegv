/// Seção 2 da página /calendario: Detalhes do dia selecionado.
/// Linha do tempo de batidas (somente leitura) e resumo de horas calculadas.
import React, { useMemo } from 'react'
import { AlertCircle, Clock, RefreshCw } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  PunchNode,
  SummaryCard,
  FeaturedLoggedCard,
  TypeSummaryCard,
  TimelineSkeleton,
  SummarySkeleton,
} from '@/components/punches/PunchShared'
import type { PunchesState } from '@/hooks/usePunches'
import type { Punch } from '@/types'
import {
  calculateDaySummary,
  formatDateKeyLong,
  formatDuration,
  formatTimeInTz,
  type DaySummary,
  type DurationPunchType,
} from '@/utils/punches'

interface SelectedDaySectionProps {
  dateKey: string
  isToday: boolean
  state: PunchesState
  punches: Punch[]
  error: unknown
  now: number
  onRetry: () => void
}

function emptySummary(): DaySummary {
  return {
    totalLoggedSeconds: 0,
    loggedInProgress: false,
    durationByType: {},
    hasMissingReturn: false,
    firstEntryAt: null,
    lastExitAt: null,
    punchCount: 0,
  }
}

export const SelectedDaySection: React.FC<SelectedDaySectionProps> = ({
  dateKey,
  isToday,
  state,
  punches,
  error,
  now,
  onRetry,
}) => {
  // Para dias passados, o resumo não fica "em andamento" e não recálcula ao vivo com relógio
  const summary = useMemo<DaySummary>(() => {
    if (state !== 'success' && state !== 'error') return emptySummary()
    const raw = calculateDaySummary(punches, isToday ? now : 0)
    if (!isToday) {
      // Dia passado: sem marca "em andamento"
      return {
        ...raw,
        loggedInProgress: false,
      }
    }
    return raw
  }, [punches, state, isToday, now])

  // Verificação de dia passado sem saída registrada:
  // Se for um dia passado com pelo menos uma batida e a última batida não for 'saida'
  const isPastDay = !isToday
  const hasPunches = punches.length > 0
  const lastPunch = hasPunches ? punches[punches.length - 1] : null
  const isPastDayMissingExit = isPastDay && hasPunches && lastPunch?.type !== 'saida'

  const durationEntries = Object.entries(summary.durationByType) as Array<
    [DurationPunchType, number]
  >

  return (
    <div className="space-y-6">
      {/* Cabeçalho do dia selecionado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-heading text-[18px] sm:text-[22px] font-semibold text-foreground capitalize leading-snug">
            {formatDateKeyLong(dateKey)}
          </h2>
          {isToday && (
            <Badge
              variant="default"
              className="bg-primary text-primary-foreground font-semibold text-xs px-2.5 py-0.5 rounded-full"
            >
              Hoje
            </Badge>
          )}
        </div>
      </div>

      {/* Linha do tempo das batidas do dia */}
      <Card className="rounded-[16px] border border-border bg-card p-4 sm:p-6 shadow-sm transition-colors">
        <CardContent className="p-0">
          <h3 className="font-heading text-[16px] sm:text-[18px] font-semibold text-foreground leading-snug mb-4">
            Linha do tempo
          </h3>

          {state === 'loading' || state === 'idle' ? (
            <TimelineSkeleton />
          ) : state === 'error' ? (
            <div className="flex flex-col items-center justify-center text-center py-8 px-4">
              <p className="font-heading text-base font-semibold text-foreground mb-1">
                Algo deu errado
              </p>
              <p className="text-sm text-muted-foreground mb-4 max-w-md">
                Não foi possível carregar as batidas deste dia.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={onRetry}
                className="h-10 rounded-[12px] font-semibold text-sm inline-flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Tentar novamente
              </Button>
            </div>
          ) : punches.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4">
              <div
                className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-secondary text-primary mb-4"
                aria-hidden="true"
              >
                <Clock className="h-10 w-10 sm:h-12 sm:w-12" />
              </div>
              <h4 className="font-heading text-[18px] font-semibold text-foreground">
                Nenhuma batida neste dia
              </h4>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Não há registros de ponto para esta data.
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Fade gradients laterais */}
              <div
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-4 z-10 bg-gradient-to-r from-card to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-4 z-10 bg-gradient-to-l from-card to-transparent"
                aria-hidden="true"
              />

              {/* Trilho horizontal */}
              <div className="relative flex items-center overflow-x-auto py-4 px-2 sm:px-4 snap-x snap-mandatory no-scrollbar">
                {/* Linha horizontal contínua de 2px no centro vertical dos nós */}
                <div
                  className="absolute left-6 right-6 top-[62px] h-[2px] -translate-y-1/2 bg-border pointer-events-none"
                  aria-hidden="true"
                />

                <div className="flex items-center gap-8 min-w-full">
                  {punches.map((punch, index) => {
                    // O nó marcado "Atual" aparece SOMENTE quando o dia selecionado é hoje
                    const isLatest = isToday && index === punches.length - 1
                    return (
                      <div
                        key={punch.id}
                        className="shrink-0 snap-center transition-all min-w-[120px]"
                      >
                        <PunchNode punch={punch} isLatest={isLatest} />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alerta para dia passado sem saída */}
      {isPastDayMissingExit && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200"
        >
          <AlertCircle
            className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm">
            <span className="font-semibold block">Dia sem saída registrada</span>
            <span>Procure sua liderança para ajustar.</span>
          </div>
        </div>
      )}

      {/* Resumo do dia */}
      <section aria-label="Resumo do dia" className="space-y-3">
        <h3 className="font-heading text-[16px] sm:text-[18px] font-semibold text-foreground leading-snug">
          Resumo do dia
        </h3>

        {state === 'loading' || state === 'idle' ? (
          <SummarySkeleton count={4 + durationEntries.length} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4">
            <FeaturedLoggedCard
              value={formatDuration(summary.totalLoggedSeconds)}
              inProgress={summary.loggedInProgress}
              hasMissingReturn={summary.hasMissingReturn}
            />
            <SummaryCard
              label="Primeira entrada"
              value={summary.firstEntryAt ? formatTimeInTz(summary.firstEntryAt) : '—'}
            />
            <SummaryCard
              label="Última saída"
              value={summary.lastExitAt ? formatTimeInTz(summary.lastExitAt) : '—'}
            />
            <SummaryCard label="Total de batidas" value={String(summary.punchCount)} />

            {durationEntries.map(([type, seconds]) => (
              <TypeSummaryCard key={type} type={type} seconds={seconds} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
