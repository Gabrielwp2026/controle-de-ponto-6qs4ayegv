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
    <Card className="rounded-[16px] border border-border bg-card p-5 shadow-sm transition-colors">
      <CardContent className="p-0">
        {/* Top bar com título do mês/ano centralizado entre os botões de navegação */}
        <div className="flex items-center justify-between gap-2">
          {/* Botão Mês anterior: 40x40 visual, 44x44 touch, radius 12px, ghost, hover muted */}
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mês anterior"
            className="flex items-center justify-center h-11 w-11 rounded-[12px] text-foreground transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="flex items-center justify-center h-10 w-10 rounded-[12px] hover:bg-muted active:scale-95 transition-colors">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </span>
          </button>

          {/* Título do mês e ano em Poppins 600, 18px, primeira letra maiúscula */}
          <h2
            className="font-heading text-[18px] font-semibold text-foreground capitalize text-center select-none"
            aria-live="polite"
          >
            {formatMonthHeading(currentMonthKey)}
          </h2>

          {/* Botão Próximo mês: disabled at 40% opacity */}
          <button
            type="button"
            onClick={onNextMonth}
            disabled={isNextDisabled}
            aria-label="Próximo mês"
            className="flex items-center justify-center h-11 w-11 rounded-[12px] text-foreground transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span
              className={cn(
                'flex items-center justify-center h-10 w-10 rounded-[12px] transition-colors',
                !isNextDisabled && 'hover:bg-muted active:scale-95',
              )}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </span>
          </button>
        </div>

        {/* Botão Hoje sob a top bar: small outline pill (radius full, 32px high, primary text), alinhado à direita */}
        <div className="flex justify-end mt-2 mb-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToday}
            className="h-8 px-3.5 rounded-full border-border text-primary hover:text-primary hover:bg-primary/10 text-xs font-medium transition-colors"
          >
            Hoje
          </Button>
        </div>

        {/* Estado de erro na carga do mês */}
        {state === 'error' ? (
          <div className="flex flex-col items-center justify-center text-center py-8 px-2">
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
              className="h-9 rounded-[12px] font-semibold text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Tentar novamente
            </Button>
          </div>
        ) : state === 'loading' || state === 'idle' ? (
          /* Estado LOADING com skeleton: weekday labels visíveis e 35 células quadradas */
          <div aria-hidden="true">
            {/* Weekday header row: 12px uppercase labels, 0.04em letter spacing, muted-foreground, 8px bottom padding */}
            <div className="grid grid-cols-7 gap-1 text-center pb-2">
              {WEEKDAY_HEADERS.map((w) => (
                <span
                  key={w}
                  className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground select-none"
                >
                  {w}
                </span>
              ))}
            </div>
            {/* 35 square skeleton cells with aspect ratio 1 and 12px radius */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="aspect-square min-w-[44px] min-h-[44px] w-full rounded-[12px]"
                />
              ))}
            </div>
          </div>
        ) : (
          /* Grade do calendário */
          <div>
            {/* Weekday header row: 12px uppercase labels, 0.04em letter spacing, muted-foreground, 8px bottom padding */}
            <div className="grid grid-cols-7 gap-1 text-center pb-2" role="row">
              {WEEKDAY_HEADERS.map((w) => (
                <div
                  key={w}
                  role="columnheader"
                  aria-label={w}
                  className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground select-none"
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Day grid: 7 columns, 4px gap (gap-1) */}
            <div
              ref={gridContainerRef}
              role="grid"
              aria-label={`Calendário de ${formatMonthHeading(currentMonthKey)}`}
              className="grid grid-cols-7 gap-1"
            >
              {gridDays.map((day, index) => {
                // Células vazias antes/depois do mês atual: em branco e não focáveis
                if (!day.isCurrentMonth) {
                  return (
                    <div
                      key={day.dateKey}
                      role="gridcell"
                      aria-hidden="true"
                      className="aspect-square min-w-[44px] min-h-[44px] w-full pointer-events-none"
                    />
                  )
                }

                const isSelected = day.dateKey === selectedDateKey
                const isDisabled = day.isFuture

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
                        'relative aspect-square min-w-[44px] min-h-[44px] w-full rounded-[12px] text-[14px] font-sans tabular-nums transition-all duration-150 select-none flex items-center justify-center',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        // Disabled future day: muted-foreground at 40% opacity, no hover, cursor not allowed
                        isDisabled &&
                          'text-muted-foreground opacity-40 cursor-not-allowed pointer-events-none',
                        // Non-selected, non-today active day
                        !isDisabled &&
                          !isSelected &&
                          !day.isToday &&
                          'font-medium text-foreground hover:bg-muted cursor-pointer',
                        // Today: 1px border in primary color and primary text color, Inter 600
                        !isDisabled &&
                          !isSelected &&
                          day.isToday &&
                          'border border-primary text-primary font-semibold hover:bg-primary/10 cursor-pointer',
                        // Selected day: solid primary background, primary-foreground text, Inter 600, soft shadow
                        isSelected &&
                          !day.isToday &&
                          'bg-primary text-primary-foreground font-semibold shadow-sm hover:bg-primary/95 cursor-pointer',
                        // Selected day that is also today: same as selected, keeping a 2px ring of primary at 30% opacity
                        isSelected &&
                          day.isToday &&
                          'bg-primary text-primary-foreground font-semibold shadow-sm ring-2 ring-primary/30 hover:bg-primary/95 cursor-pointer',
                      )}
                    >
                      <span>{day.dayNumber}</span>

                      {/* Day with punches: 6px dot in primary color centered 6px from bottom; turns primary-foreground when selected */}
                      {day.hasPunches && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute bottom-[6px] left-1/2 -translate-x-1/2 h-[6px] w-[6px] rounded-full transition-colors',
                            isSelected ? 'bg-primary-foreground' : 'bg-primary',
                          )}
                        />
                      )}
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Small legend under the grid in 12px muted-foreground: primary dot followed by "Com batidas", bordered square followed by "Hoje" */}
            <div className="flex items-center justify-center gap-5 mt-4 pt-3 border-t border-border/40 text-[12px] text-muted-foreground select-none">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-[6px] w-[6px] rounded-full bg-primary shrink-0"
                  aria-hidden="true"
                />
                <span>Com batidas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="h-3 w-3 rounded-[3px] border border-primary shrink-0"
                  aria-hidden="true"
                />
                <span>Hoje</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
