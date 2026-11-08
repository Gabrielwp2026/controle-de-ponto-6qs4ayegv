/// Página /meu-ponto: registro de batidas, linha do tempo do dia e resumo
/// recalculado a cada segundo enquanto o dia estiver aberto. O horário é
/// sempre o do servidor; o cliente envia apenas o tipo da batida.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Clock } from 'lucide-react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/aprovacoes/UsersAdminShared'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  PunchNode,
  SummaryCard,
  FeaturedLoggedCard,
  TypeSummaryCard,
  TimelineSkeleton,
  SummarySkeleton,
} from '@/components/punches/PunchShared'
import { PUNCH_TYPES, PUNCH_TYPE_LABELS } from '@/constants'
import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
import { cn } from '@/lib/utils'
import { punchesErrorMessage, usePunches, type PunchesState } from '@/hooks/usePunches'
import {
  calculateDaySummary,
  formatDuration,
  formatDateKeyLong,
  formatTimeInTz,
  getTodayDateKey,
  isPauseType,
  type DaySummary,
  type DurationPunchType,
  type OpenPause,
} from '@/utils/punches'
import type { Punch, PunchType } from '@/types'

function LiveClock(): React.JSX.Element {
  const [now, setNow] = useState<Date>(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const time = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(now)
  return (
    <div
      className="inline-flex items-center justify-center rounded-full bg-secondary px-5 py-2 shadow-sm transition-colors border border-border/40"
      role="timer"
      aria-label="Relógio atual no fuso de Brasília"
    >
      <span className="font-heading text-[28px] sm:text-[32px] font-semibold tabular-nums text-primary leading-none tracking-tight">
        {time}
      </span>
    </div>
  )
}

function useNowTick(enabled: boolean): number {
  const [now, setNow] = useState<number>(() => Date.now())
  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [enabled])
  return now
}

/** Resumo com valores padrão (sem batidas ou ainda carregando). */
function emptySummary(): DaySummary {
  return {
    totalLoggedSeconds: 0,
    loggedInProgress: false,
    durationByType: {},
    hasMissingReturn: false,
    firstEntryAt: null,
    lastExitAt: null,
    punchCount: 0,
    emAndamento: {
      pausa_cafe: false,
      ajuda_administrativa: false,
      pessoal: false,
      almoco: false,
      pausa_bh_plus: false,
    },
    semRetorno: {
      pausa_cafe: false,
      ajuda_administrativa: false,
      pessoal: false,
      almoco: false,
      pausa_bh_plus: false,
    },
    openPauses: [],
  }
}

const RegisterPunchSection: React.FC<{
  state: PunchesState
  selectedType: PunchType | null
  onSelectType: (type: PunchType | null) => void
  onSubmit: () => void
  submitting: boolean
  activeOpenPauses: OpenPause[]
}> = ({ state, selectedType, onSelectType, onSubmit, submitting, activeOpenPauses }) => {
  const isLoading = state === 'loading' || state === 'idle'
  return (
    <Card className="rounded-[16px] border border-border bg-card p-6 shadow-sm transition-colors">
      <CardContent className="p-0">
        <h2 className="font-heading text-[18px] font-semibold text-foreground leading-snug">
          Registrar batida
        </h2>
        <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
          O horário é registrado automaticamente pelo servidor.
        </p>

        <div
          className={cn(
            'grid transition-all duration-150 ease-out',
            activeOpenPauses.length > 0
              ? 'grid-rows-[1fr] opacity-100 mb-4'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none mb-0',
          )}
          aria-hidden={activeOpenPauses.length === 0}
        >
          <div className="overflow-hidden">
            <div
              role="status"
              className="mt-4 flex w-full items-start gap-2.5 rounded-[12px] bg-primary/[0.08] px-4 py-3 text-[13px] text-foreground border border-primary/20"
            >
              <Clock className="h-4 w-4 shrink-0 text-primary mt-0.5" aria-hidden="true" />
              <div className="flex-1 space-y-1.5 min-w-0">
                {activeOpenPauses.map((pause) => (
                  <div key={`${pause.type}-${pause.startedAt}`} className="leading-snug">
                    Você está em pausa:{' '}
                    <strong className="font-semibold">{PUNCH_TYPE_LABELS[pause.type]}</strong> desde{' '}
                    <span className="tabular-nums font-semibold">
                      {formatTimeInTz(pause.startedAt)}
                    </span>
                    . Registre {PUNCH_TYPE_LABELS[pause.type]} novamente para retornar.
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5 flex-1">
            <Label htmlFor="tipo-batida" className="text-xs font-semibold text-foreground/80">
              Tipo de batida
            </Label>
            <Select
              value={selectedType ?? ''}
              onValueChange={(value) => onSelectType(value as PunchType)}
              disabled={isLoading || submitting}
            >
              <SelectTrigger
                id="tipo-batida"
                className="h-12 w-full rounded-[12px] border-border bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring transition-colors"
              >
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {PUNCH_TYPES.map((type) => {
                  const colors = PUNCH_TYPE_COLORS[type]
                  return (
                    <SelectItem key={type} value={type}>
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: colors.solid }}
                          aria-hidden="true"
                        />
                        <span>{PUNCH_TYPE_LABELS[type]}</span>
                      </span>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isLoading || submitting || selectedType === null}
            className="h-12 rounded-[12px] bg-primary text-primary-foreground font-semibold text-sm transition-all duration-150 hover:brightness-95 disabled:opacity-50 sm:w-[220px] shrink-0 inline-flex items-center justify-center gap-2 shadow-sm"
          >
            {submitting ? (
              <>
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
                Registrando...
              </>
            ) : (
              <>
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                Registrar batida
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const TimelineSection: React.FC<{
  state: PunchesState
  error: unknown
  punches: Punch[]
  onRetry: () => void
  timelineRef: React.RefObject<HTMLDivElement | null>
}> = ({ state, error, punches, onRetry, timelineRef }) => {
  return (
    <Card className="rounded-[16px] border border-border bg-card p-6 shadow-sm transition-colors">
      <CardContent className="p-0">
        <h2 className="font-heading text-[18px] font-semibold text-foreground leading-snug mb-4">
          Linha do tempo
        </h2>

        {state === 'loading' || state === 'idle' ? (
          <TimelineSkeleton />
        ) : state === 'error' ? (
          <div className="flex flex-col items-center justify-center text-center py-8 px-4">
            <p className="font-heading text-base font-semibold text-foreground mb-1">
              Algo deu errado
            </p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              {punchesErrorMessage(error)}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={onRetry}
              className="h-10 rounded-[12px] font-semibold text-sm"
            >
              Tentar novamente
            </Button>
          </div>
        ) : punches.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 px-4">
            <div
              className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-secondary text-primary mb-4"
              aria-hidden="true"
            >
              <Clock className="h-12 w-12" />
            </div>
            <h3 className="font-heading text-[18px] font-semibold text-foreground">
              Nenhuma batida hoje
            </h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Selecione o tipo e registre sua primeira batida do dia.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Gradientes de fade de 16px nas pontas no mobile / scroll */}
            <div
              className="pointer-events-none absolute left-0 top-0 bottom-0 w-4 z-10 bg-gradient-to-r from-card to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute right-0 top-0 bottom-0 w-4 z-10 bg-gradient-to-l from-card to-transparent"
              aria-hidden="true"
            />

            {/* Trilho horizontal com nós */}
            <div
              ref={timelineRef}
              className="relative flex items-center overflow-x-auto py-4 px-4 snap-x snap-mandatory no-scrollbar"
            >
              {/* Linha horizontal contínua de 2px no centro vertical dos nós */}
              <div
                className="absolute left-6 right-6 top-[62px] h-[2px] -translate-y-1/2 bg-border pointer-events-none"
                aria-hidden="true"
              />

              {/* Nós com snap individual, mínimo 120px de espaço e fade-in + scale na batida nova */}
              <div className="flex items-center gap-8 min-w-full">
                {punches.map((punch, index) => {
                  const isLatest = index === punches.length - 1
                  let pausePhase: 'inicio' | 'retorno' | null = null
                  if (isPauseType(punch.type)) {
                    let sameTypeCount = 0
                    for (let i = 0; i <= index; i += 1) {
                      if (punches[i].type === punch.type) {
                        sameTypeCount += 1
                      }
                    }
                    pausePhase = sameTypeCount % 2 === 1 ? 'inicio' : 'retorno'
                  }
                  return (
                    <div
                      key={punch.id}
                      className={cn(
                        'shrink-0 snap-center transition-all min-w-[120px]',
                        isLatest ? 'animate-punch-enter' : 'animate-page-enter',
                      )}
                    >
                      <PunchNode punch={punch} isLatest={isLatest} pausePhase={pausePhase} />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const MyPonto: React.FC = () => {
  const [dateKey, setDateKey] = useState<string>(() => getTodayDateKey())
  const [selectedType, setSelectedType] = useState<PunchType | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const lastTypeRef = useRef<PunchType | null>(null)
  const timelineRef = useRef<HTMLDivElement | null>(null)
  const punchCountRef = useRef(0)

  const { state, punches, error, registerPunch, refresh } = usePunches(dateKey)

  const summary = useMemo<DaySummary>(() => {
    if (state !== 'success' && state !== 'error') return emptySummary()
    return calculateDaySummary(punches, Date.now())
  }, [punches, state])

  const hasAnyPauseInProgress = useMemo(() => {
    return Object.values(summary.emAndamento).some(Boolean)
  }, [summary.emAndamento])

  const needsLiveTick = state === 'success' && (summary.loggedInProgress || hasAnyPauseInProgress)
  const now = useNowTick(needsLiveTick)
  const liveSummary = useMemo<DaySummary>(() => {
    if (!needsLiveTick) return summary
    return calculateDaySummary(punches, now)
  }, [needsLiveTick, punches, now, summary])

  // Pausas abertas em andamento no dia de hoje
  const activeOpenPauses = useMemo(() => {
    return liveSummary.openPauses.filter((p) => liveSummary.emAndamento[p.type])
  }, [liveSummary.openPauses, liveSummary.emAndamento])

  // Rola ao final da linha quando chega batida nova.
  useEffect(() => {
    if (punches.length > punchCountRef.current) {
      timelineRef.current?.scrollTo({ left: timelineRef.current.scrollWidth, behavior: 'smooth' })
    }
    punchCountRef.current = punches.length
  }, [punches])

  const handleSubmit = async (): Promise<void> => {
    if (selectedType === null || submitting) return
    const typeToRegister = selectedType
    lastTypeRef.current = typeToRegister
    setSubmitting(true)
    try {
      const punch = await registerPunch(typeToRegister)
      toast.success(
        `Batida registrada: ${PUNCH_TYPE_LABELS[punch.type]} às ${formatTimeInTz(punch.timestamp)}`,
      )
      setSelectedType(null)
    } catch (submitError: unknown) {
      const message = punchesErrorMessage(submitError)
      toast.error(message, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void (async () => {
              if (lastTypeRef.current === null) return
              try {
                const punch = await registerPunch(lastTypeRef.current)
                toast.success(
                  `Batida registrada: ${PUNCH_TYPE_LABELS[punch.type]} às ${formatTimeInTz(punch.timestamp)}`,
                )
                setSelectedType(null)
              } catch (retryError: unknown) {
                toast.error(punchesErrorMessage(retryError))
              }
            })()
          },
        },
      })
    } finally {
      setSubmitting(false)
    }
  }

  const durationEntries = Object.entries(liveSummary.durationByType) as Array<
    [DurationPunchType, number]
  >

  return (
    <div className="animate-page-enter space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-heading text-[22px] sm:text-[28px] font-semibold text-foreground leading-tight">
            Meu Ponto
          </h1>
          <p className="font-sans text-[14px] text-muted-foreground leading-relaxed capitalize">
            {formatDateKeyLong(dateKey)}
          </p>
        </div>
        <div className="self-start sm:self-auto">
          <LiveClock />
        </div>
      </div>

      <RegisterPunchSection
        state={state}
        selectedType={selectedType}
        onSelectType={setSelectedType}
        onSubmit={() => void handleSubmit()}
        submitting={submitting}
        activeOpenPauses={activeOpenPauses}
      />

      <TimelineSection
        state={state}
        error={error}
        punches={punches}
        onRetry={refresh}
        timelineRef={timelineRef}
      />

      <section aria-label="Resumo do dia" className="space-y-3">
        <h2 className="font-heading text-[18px] font-semibold text-foreground leading-snug">
          Resumo do dia
        </h2>
        {state === 'loading' || state === 'idle' ? (
          <SummarySkeleton />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4">
            <FeaturedLoggedCard
              value={formatDuration(liveSummary.totalLoggedSeconds)}
              inProgress={liveSummary.loggedInProgress}
              hasMissingReturn={liveSummary.hasMissingReturn}
            />
            <SummaryCard
              label="Primeira entrada"
              value={liveSummary.firstEntryAt ? formatTimeInTz(liveSummary.firstEntryAt) : '—'}
            />
            <SummaryCard
              label="Última saída"
              value={liveSummary.lastExitAt ? formatTimeInTz(liveSummary.lastExitAt) : '—'}
            />
            <SummaryCard label="Total de batidas" value={String(liveSummary.punchCount)} />
            {durationEntries.map(([type, seconds]) => (
              <TypeSummaryCard
                key={type}
                type={type}
                seconds={seconds}
                inProgress={liveSummary.emAndamento[type]}
                semRetorno={liveSummary.semRetorno[type]}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default MyPonto
