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
  TypeSummaryCard,
  TimelineSkeleton,
  SummarySkeleton,
} from '@/components/punches/PunchShared'
import { PUNCH_TYPES, PUNCH_TYPE_LABELS } from '@/constants'
import { useAuth } from '@/hooks/use-auth'
import { punchesErrorMessage, usePunches, type PunchesState } from '@/hooks/usePunches'
import {
  calculateDaySummary,
  formatDuration,
  formatDateKeyLong,
  formatTimeInTz,
  getTodayDateKey,
  type DaySummary,
  type DurationPunchType,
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
    <span
      className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5"
      role="timer"
      aria-label="Relógio atual no fuso de Brasília"
    >
      <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
      <span className="font-mono text-sm font-semibold tabular-nums text-foreground">{time}</span>
    </span>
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
  }
}

const RegisterPunchSection: React.FC<{
  state: PunchesState
  selectedType: PunchType | null
  onSelectType: (type: PunchType | null) => void
  onSubmit: () => void
  submitting: boolean
}> = ({ state, selectedType, onSelectType, onSubmit, submitting }) => {
  const isLoading = state === 'loading' || state === 'idle'
  return (
    <Card className="rounded-xl border border-border/70 bg-card">
      <CardContent className="p-4 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-foreground">Registrar batida</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          O horário é registrado automaticamente pelo servidor.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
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
                className="h-11 min-h-[44px] w-full rounded-xl border-border bg-background text-sm focus-visible:ring-2 focus-visible:ring-ring"
              >
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {PUNCH_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {PUNCH_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isLoading || submitting || selectedType === null}
            className="h-11 min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
          >
            {submitting ? (
              <>
                <span
                  className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
                Registrando...
              </>
            ) : (
              'Registrar batida'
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
  if (state === 'loading' || state === 'idle') {
    return (
      <section aria-label="Linha do tempo do dia">
        <h2 className="font-heading text-base font-semibold text-foreground mb-3">
          Linha do tempo do dia
        </h2>
        <TimelineSkeleton />
      </section>
    )
  }

  if (state === 'error') {
    return (
      <section aria-label="Linha do tempo do dia">
        <h2 className="font-heading text-base font-semibold text-foreground mb-3">
          Linha do tempo do dia
        </h2>
        <div className="flex flex-col items-center justify-center text-center rounded-xl border border-border/70 bg-card py-10 px-6">
          <p className="font-heading text-lg font-semibold text-foreground mb-1.5">
            Algo deu errado
          </p>
          <p className="text-sm text-muted-foreground mb-5">{punchesErrorMessage(error)}</p>
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="h-11 min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            Tentar novamente
          </Button>
        </div>
      </section>
    )
  }

  if (punches.length === 0) {
    return (
      <section aria-label="Linha do tempo do dia">
        <h2 className="font-heading text-base font-semibold text-foreground mb-3">
          Linha do tempo do dia
        </h2>
        <EmptyState
          icon={<Clock className="h-12 w-12" aria-hidden="true" />}
          title="Nenhuma batida hoje"
          description="Selecione o tipo e registre sua primeira batida do dia."
        />
      </section>
    )
  }

  return (
    <section aria-label="Linha do tempo do dia">
      <h2 className="font-heading text-base font-semibold text-foreground mb-3">
        Linha do tempo do dia
      </h2>
      <div ref={timelineRef} className="flex gap-6 overflow-x-auto pb-2 snap-x">
        {punches.map((punch, index) => (
          <div key={punch.id} className="animate-page-enter">
            <PunchNode punch={punch} isLatest={index === punches.length - 1} />
          </div>
        ))}
      </div>
    </section>
  )
}

const MyPonto: React.FC = () => {
  const { user } = useAuth()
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

  const dayOpen = state === 'success' && summary.loggedInProgress
  const now = useNowTick(dayOpen)
  const liveSummary = useMemo<DaySummary>(() => {
    if (!dayOpen) return summary
    return calculateDaySummary(punches, now)
  }, [dayOpen, punches, now, summary])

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
      <PageHeader
        title="Meu Ponto"
        subtitle={formatDateKeyLong(dateKey)}
        action={<LiveClock />}
        titleClassName="font-heading text-[22px] sm:text-[28px] font-semibold tracking-tight text-foreground leading-tight"
        subtitleClassName="font-sans text-sm text-muted-foreground mt-1 leading-relaxed capitalize"
      />

      <RegisterPunchSection
        state={state}
        selectedType={selectedType}
        onSelectType={setSelectedType}
        onSubmit={() => void handleSubmit()}
        submitting={submitting}
      />

      <TimelineSection
        state={state}
        error={error}
        punches={punches}
        onRetry={refresh}
        timelineRef={timelineRef}
      />

      <section aria-label="Resumo do dia">
        <h2 className="font-heading text-base font-semibold text-foreground mb-3">Resumo do dia</h2>
        {state === 'loading' || state === 'idle' ? (
          <SummarySkeleton />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SummaryCard
                label="Tempo logado"
                value={formatDuration(liveSummary.totalLoggedSeconds)}
                hint={
                  liveSummary.loggedInProgress
                    ? 'em andamento'
                    : liveSummary.hasMissingReturn
                      ? 'sem retorno'
                      : undefined
                }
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
            </div>
            {durationEntries.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {durationEntries.map(([type, seconds]) => (
                  <TypeSummaryCard key={type} type={type} seconds={seconds} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export default MyPonto
