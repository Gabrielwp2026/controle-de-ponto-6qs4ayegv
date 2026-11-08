/// Página /calendario: Calendário mensal de batidas e detalhes do dia selecionado.
/// Acesso restrito ao papel "usuario".
/// URL compartilha dia selecionado via parâmetro `?data=yyyy-MM-dd`.
import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { PageHeader } from '@/components/layout/PageHeader'
import { usePunches } from '@/hooks/usePunches'
import { useMonthPunches, monthPunchesErrorMessage } from '@/hooks/useMonthPunches'
import { getTodayDateKey } from '@/utils/punches'
import { CalendarSection } from '@/components/calendario/CalendarSection'
import { SelectedDaySection } from '@/components/calendario/SelectedDaySection'
import {
  getNextMonthKey,
  getPrevMonthKey,
  parseMonthKey,
} from '@/components/calendario/calendarUtils'

/** Valida se a string tem formato estrito yyyy-MM-dd e é uma data real. */
function isValidDateKey(val: string | null): val is string {
  if (!val) return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false
  const [y, m, d] = val.split('-').map(Number)
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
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

const Calendario: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  const todayKey = useMemo(() => getTodayDateKey(), [])
  const todayMonthKey = todayKey.slice(0, 7)

  // 1. Dia selecionado via search param `data`
  const paramDate = searchParams.get('data')
  const validSelectedDate = isValidDateKey(paramDate) ? paramDate : todayKey

  // 2. Mês visível no calendário (yyyy-MM). Inicia com o mês do dia selecionado
  const [currentMonthKey, setCurrentMonthKey] = useState<string>(() =>
    validSelectedDate.slice(0, 7),
  )

  // Hook de batidas do mês visível
  const {
    state: monthState,
    dateKeysWithPunches,
    error: monthError,
    refetch: refetchMonth,
  } = useMonthPunches(currentMonthKey)

  // Hook de batidas do dia selecionado
  const {
    state: dayState,
    punches: dayPunches,
    error: dayError,
    refresh: refreshDay,
  } = usePunches(validSelectedDate)

  const isTodaySelected = validSelectedDate === todayKey

  // Recálculo ao vivo apenas se for hoje
  const now = useNowTick(isTodaySelected)

  // Toasts de erro com retry se houver falha de rede ou backend
  useEffect(() => {
    if (monthState === 'error') {
      toast.error('Não foi possível carregar suas batidas. Tente novamente.', {
        id: `month-error-${currentMonthKey}`,
        action: {
          label: 'Tentar novamente',
          onClick: () => refetchMonth(),
        },
      })
    }
  }, [monthState, currentMonthKey, refetchMonth])

  useEffect(() => {
    if (dayState === 'error') {
      toast.error('Não foi possível carregar suas batidas. Tente novamente.', {
        id: `day-error-${validSelectedDate}`,
        action: {
          label: 'Tentar novamente',
          onClick: () => refreshDay(),
        },
      })
    }
  }, [dayState, validSelectedDate, refreshDay])

  // Ações de navegação do calendário
  const handleSelectDate = (newDateKey: string): void => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('data', newDateKey)
        return next
      },
      { replace: false },
    )
  }

  const handlePrevMonth = (): void => {
    setCurrentMonthKey((prev) => getPrevMonthKey(prev))
  }

  const handleNextMonth = (): void => {
    setCurrentMonthKey((prev) => {
      // Bloquear avanço além do mês atual
      if (prev >= todayMonthKey) return prev
      return getNextMonthKey(prev)
    })
  }

  const handleToday = (): void => {
    setCurrentMonthKey(todayMonthKey)
    handleSelectDate(todayKey)
  }

  return (
    <div className="animate-page-enter space-y-6">
      <PageHeader title="Calendário" subtitle="Consulte suas batidas e tempos por dia." />

      {/* Layout responsivo:
          Mobile: coluna única (calendário em cima, dia selecionado embaixo).
          Desktop (lg): duas colunas (calendário à esquerda ~420px, dia selecionado à direita flex-1).
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SEÇÃO 1: Calendário */}
        <section
          aria-label="Grade do mês"
          className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-4"
        >
          <CalendarSection
            currentMonthKey={currentMonthKey}
            todayMonthKey={todayMonthKey}
            selectedDateKey={validSelectedDate}
            todayDateKey={todayKey}
            dateKeysWithPunches={dateKeysWithPunches}
            state={monthState}
            error={monthError}
            onSelectDate={handleSelectDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onToday={handleToday}
            onRetryMonth={refetchMonth}
          />
        </section>

        {/* SEÇÃO 2: Dia selecionado */}
        <section
          key={validSelectedDate}
          aria-label="Detalhes do dia selecionado"
          className="lg:col-span-7 xl:col-span-8 animate-page-enter"
        >
          <SelectedDaySection
            dateKey={validSelectedDate}
            isToday={isTodaySelected}
            state={dayState}
            punches={dayPunches}
            error={dayError}
            now={now}
            onRetry={refreshDay}
          />
        </section>
      </div>
    </div>
  )
}

export default Calendario
