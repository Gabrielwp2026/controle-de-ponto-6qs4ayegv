/// Helpers para a navegação do mês e geração de dias da grade do calendário
/// no fuso America/Sao_Paulo (UTC-3).

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export interface MonthInfo {
  year: number
  month: number // 1-12
  key: string // "yyyy-MM"
}

export interface CalendarDay {
  dateKey: string // "yyyy-MM-dd"
  dayNumber: number
  isCurrentMonth: boolean
  isToday: boolean
  isFuture: boolean
  hasPunches: boolean
  labelLong: string // ex: "8 de novembro de 2026"
}

/** Retorna { year, month, key } a partir de um mês "yyyy-MM". */
export function parseMonthKey(monthKey: string): MonthInfo {
  const parts = monthKey.split('-')
  const year = parseInt(parts[0], 10)
  const month = parseInt(parts[1], 10)
  if (Number.isNaN(year) || Number.isNaN(month) || month < 1 || month > 12) {
    const now = new Date(Date.now() - 3 * 3600 * 1000)
    const y = now.getUTCFullYear()
    const m = now.getUTCMonth() + 1
    return { year: y, month: m, key: `${y}-${pad(m)}` }
  }
  return { year, month, key: `${year}-${pad(month)}` }
}

/** Retorna o mês anterior no formato "yyyy-MM". */
export function getPrevMonthKey(currentKey: string): string {
  const { year, month } = parseMonthKey(currentKey)
  if (month === 1) {
    return `${year - 1}-12`
  }
  return `${year}-${pad(month - 1)}`
}

/** Retorna o próximo mês no formato "yyyy-MM". */
export function getNextMonthKey(currentKey: string): string {
  const { year, month } = parseMonthKey(currentKey)
  if (month === 12) {
    return `${year + 1}-01`
  }
  return `${year}-${pad(month + 1)}`
}

/** Formata o mês em português: tipo "novembro de 2026". */
export function formatMonthHeading(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey)
  const d = new Date(Date.UTC(year, month - 1, 1))
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
  return formatted
}

/** Formata a data completa para aria-label: ex "8 de novembro de 2026". */
export function formatDayAriaLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1, day))
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

/**
 * Constrói a matriz da grade do mês (semanas de domingo a sábado).
 * Dias fora do mês atual vêm com `isCurrentMonth: false`.
 */
export function buildMonthGrid(
  monthKey: string,
  todayKey: string,
  punchesSet: Set<string>,
): CalendarDay[] {
  const { year, month } = parseMonthKey(monthKey)
  const firstDay = new Date(Date.UTC(year, month - 1, 1))
  const startDayOfWeek = firstDay.getUTCDay() // 0 = Domingo, 1 = Segunda, ...

  // Total de dias no mês
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

  // Dias no mês anterior
  const daysInPrevMonth = new Date(Date.UTC(year, month - 1, 0)).getUTCDate()

  const grid: CalendarDay[] = []

  // Preencher dias do mês anterior
  for (let i = startDayOfWeek - 1; i >= 0; i -= 1) {
    const prevDayNum = daysInPrevMonth - i
    const prevMonth = month === 1 ? 12 : month - 1
    const prevYear = month === 1 ? year - 1 : year
    const dKey = `${prevYear}-${pad(prevMonth)}-${pad(prevDayNum)}`
    grid.push({
      dateKey: dKey,
      dayNumber: prevDayNum,
      isCurrentMonth: false,
      isToday: dKey === todayKey,
      isFuture: dKey > todayKey,
      hasPunches: punchesSet.has(dKey),
      labelLong: formatDayAriaLabel(dKey),
    })
  }

  // Preencher dias do mês atual
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dKey = `${year}-${pad(month)}-${pad(d)}`
    grid.push({
      dateKey: dKey,
      dayNumber: d,
      isCurrentMonth: true,
      isToday: dKey === todayKey,
      isFuture: dKey > todayKey,
      hasPunches: punchesSet.has(dKey),
      labelLong: formatDayAriaLabel(dKey),
    })
  }

  // Preencher dias do próximo mês para fechar a última semana (múltiplo de 7)
  const remainder = grid.length % 7
  if (remainder !== 0) {
    const nextDaysNeeded = 7 - remainder
    const nextMonth = month === 12 ? 1 : month + 1
    const nextYear = month === 12 ? year + 1 : year
    for (let d = 1; d <= nextDaysNeeded; d += 1) {
      const dKey = `${nextYear}-${pad(nextMonth)}-${pad(d)}`
      grid.push({
        dateKey: dKey,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: dKey === todayKey,
        isFuture: dKey > todayKey,
        hasPunches: punchesSet.has(dKey),
        labelLong: formatDayAriaLabel(dKey),
      })
    }
  }

  return grid
}
