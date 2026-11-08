/// Seção 1 da página /calendario: Grade do mês, navegação e seleção de data.
import React, { useRef } from 'react'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, RefreshCw } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { MonthPunchesState } from '@/hooks/useMonthPunches'
import { buildMonthGrid, formatMonthHeading, type CalendarDay } from './calendarUtils'

interface CalendarSectionProps {
  currentMonthKey: string
  todayMonthKey: string
  selectedDateKey: string
  todayDateKey: string
  dateKeysWithPunches: string[]
  state: MonthPunchesState
  error: unknown
  onSelectDate: (dateKey: string) => void
  onPrevMonth: () => void
  onNextMonth: () => void
  onToday: () => void
  onRetryMonth: () => void
}

const WEEKDAY_HEADERS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export const CalendarSection: React.FC<CalendarSectionProps> = ({
  currentMonthKey,
  todayMonthKey,
  selectedDateKey,
  todayDateKey,
  dateKeysWithPunches,
  state,
  error,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onToday,
  onRetryMonth,
}) => {
  const gridContainerRef = useRef<HTMLDivElement | null>(null)
  const punchesSet = React.useMemo(() => new Set(dateKeysWithPunches), [dateKeysWithPunches])

  const gridDays = React.useMemo(
    () => buildMonthGrid(currentMonthKey, todayDateKey, punchesSet),
    [currentMonthKey, todayDateKey, punchesSet],
  )

  const isNextDisabled = currentMonthKey >= todayMonthKey

  // Gerenciamento de navegação por teclado (setas) na grade
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    day: CalendarDay,
    index: number,
  ): void => {
    let targetIndex: number | null = null

    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault()
        targetIndex = index - 1
        break
      case 'ArrowRight':
        e.preventDefault()
        targetIndex = index + 1
        break
      case 'ArrowUp':
        e.preventDefault()
        targetIndex = index - 7
        break
      case 'ArrowDown':
        e.preventDefault()
        targetIndex = index + 7
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (day.isCurrentMonth && !day.isFuture) {
          onSelectDate(day.dateKey)
        }
        return
      default:
        return
    }

    if (targetIndex !== null && gridContainerRef.current) {
      const buttons = gridContainerRef.current.querySelectorAll<HTMLButtonElement>(
        'button[data-calendar-day]',
      )
      // Encontrar botão elegível mais próximo
      if (buttons[targetIndex] && !buttons[targetIndex].disabled) {
        buttons[targetIndex].focus()
      }
    }
  }

  return (
    <Card className="rounded-[16px] border border-border bg-card shadow-sm transition-colors overflow-hidden">
      <CardContent className="p-4 sm:p-6">
        {/* Cabeçalho do mês + controles de navegação */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-border/60">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
            <h2
              className="font-heading text-[18px] sm:text-[20px] font-semibold text-foreground capitalize leading-snug"
              aria-live="polite"
            >
              {formatMonthHeading(currentMonthKey)}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToday}
              className="h-9 px-3 text-xs font-semibold rounded-[10px] min-h-[44px] sm:min-h-[36px]"
              title="Voltar para hoje"
            >
              Hoje
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onPrevMonth}
              aria-label="Mês anterior"
              className="h-9 w-9 rounded-[10px] min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onNextMonth}
              disabled={isNextDisabled}
              aria-label="Próximo mês"
              className="h-9 w-9 rounded-[10px] min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Estado de erro na carga do mês */}
        {state === 'error' ? (
          <div className="flex flex-col items-center justify-center text-center py-10 px-4">
            <p className="font-heading text-base font-semibold text-foreground mb-1">
              Não foi possível carregar o mês
            </p>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm">
              Ocorreu um erro ao buscar os registros de batidas deste mês.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={onRetryMonth}
              className="h-10 rounded-[12px] font-semibold text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Tentar novamente
            </Button>
          </div>
        ) : state === 'loading' || state === 'idle' ? (
          /* Estado LOADING com skeleton da grade do mês */
          <div className="pt-4" aria-hidden="true">
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center">
              {WEEKDAY_HEADERS.map((w) => (
                <span
                  key={w}
                  className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground py-1"
                >
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-11 sm:h-12 rounded-[12px] w-full" />
              ))}
            </div>
          </div>
        ) : (
          /* Grade do calendário */
          <div className="pt-4">
            {/* Cabeçalhos dos dias da semana */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center" role="row">
              {WEEKDAY_HEADERS.map((w) => (
                <div
                  key={w}
                  role="columnheader"
                  aria-label={w}
                  className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground py-1 select-none"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Células da grade */}
            <div
              ref={gridContainerRef}
              role="grid"
              aria-label={`Calendário de ${formatMonthHeading(currentMonthKey)}`}
              className="grid grid-cols-7 gap-1 sm:gap-2"
            >
              {gridDays.map((day, index) => {
                const isSelected = day.dateKey === selectedDateKey
                const isDisabled = !day.isCurrentMonth || day.isFuture

                // Construção do aria-label acessível:
                // "8 de novembro de 2026" + "com batidas" (se houver)
                const ariaLabel = `${day.labelLong}${day.hasPunches ? ' com batidas' : ''}${
                  day.isToday ? ', hoje' : ''
                }${isSelected ? ', selecionado' : ''}`

                return (
                  <div key={day.dateKey} role="gridcell" className="flex justify-center">
                    <button
                      type="button"
                      data-calendar-day
                      disabled={isDisabled}
                      onClick={() => onSelectDate(day.dateKey)}
                      onKeyDown={(e) => handleKeyDown(e, day, index)}
                      aria-label={ariaLabel}
                      aria-pressed={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      className={cn(
                        'relative flex flex-col items-center justify-center w-full min-h-[44px] sm:min-h-[48px] rounded-[12px] text-sm font-medium transition-all select-none',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        // Dias de outros meses
                        !day.isCurrentMonth &&
                          'text-muted-foreground/30 opacity-40 pointer-events-none',
                        // Dias futuros do mês atual
                        day.isCurrentMonth &&
                          day.isFuture &&
                          'text-muted-foreground/40 cursor-not-allowed opacity-50',
                        // Dias selecionáveis não selecionados
                        day.isCurrentMonth &&
                          !day.isFuture &&
                          !isSelected &&
                          'text-foreground hover:bg-accent/70 hover:text-accent-foreground cursor-pointer active:scale-95',
                        // Hoje (borda/marcador distinto se não selecionado)
                        day.isToday &&
                          !isSelected &&
                          'border-2 border-primary/60 font-bold text-primary',
                        // Dia selecionado destacado
                        isSelected &&
                          'bg-primary text-primary-foreground font-semibold shadow-sm hover:bg-primary/95',
                      )}
                    >
                      <span className="tabular-nums leading-none text-[14px]">{day.dayNumber}</span>

                      {/* Pontinho marcador de batidas (somente para dias do mês atual) */}
                      {day.isCurrentMonth && (
                        <span className="h-1.5 flex items-center justify-center mt-0.5">
                          {day.hasPunches && (
                            <span
                              aria-hidden="true"
                              className={cn(
                                'h-1.5 w-1.5 rounded-full transition-colors',
                                isSelected ? 'bg-primary-foreground' : 'bg-primary',
                              )}
                            />
                          )}
                        </span>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
