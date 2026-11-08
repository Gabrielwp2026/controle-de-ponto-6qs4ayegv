/// Utilitários puros de conversão e validação de data/hora no fuso America/Sao_Paulo (UTC-3).
/// Não depende do DOM nem do PocketBase.

const TZ_OFFSET_HOURS = -3
const TZ_OFFSET_MS = TZ_OFFSET_HOURS * 60 * 60 * 1000

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Converte um dateKey (yyyy-MM-dd) e um horário HH:mm:ss digitado no fuso America/Sao_Paulo
 * (UTC-3, Brasil sem horário de verão) em uma string timestamp ISO em UTC (somando 3 horas).
 *
 * Exemplo:
 * dateTimeInTzToUtcIso('2026-11-08', '14:30:15')
 *   -> '2026-11-08T17:30:15.000Z'
 */
export function dateTimeInTzToUtcIso(dateKey: string, timeHms: string): string {
  const [yearStr, monthStr, dayStr] = dateKey.split('-')
  const [hourStr, minuteStr, secondStr] = timeHms.split(':')

  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  const hour = Number(hourStr)
  const minute = Number(minuteStr)
  const second = Number(secondStr ?? 0)

  // Em UTC-3: instante = Date.UTC(year, month - 1, day, hour + 3, minute, second)
  const utcMs = Date.UTC(year, month - 1, day, hour + 3, minute, second)
  return new Date(utcMs).toISOString()
}

/**
 * Retorna o horário atual HH:mm:ss no fuso America/Sao_Paulo (UTC-3).
 */
export function getCurrentTimeInTz(nowMs: number = Date.now()): string {
  const local = new Date(nowMs + TZ_OFFSET_MS)
  return `${pad2(local.getUTCHours())}:${pad2(local.getUTCMinutes())}:${pad2(local.getUTCSeconds())}`
}

/**
 * Valida se uma string está no formato estrito HH:mm:ss com limites válidos:
 * horas 00..23, minutos 00..59, segundos 00..59.
 */
export function isValidTimeHms(timeHms: string): boolean {
  if (!/^\d{2}:\d{2}:\d{2}$/.test(timeHms)) {
    return false
  }
  const [hh, mm, ss] = timeHms.split(':').map(Number)
  if (hh < 0 || hh > 23) return false
  if (mm < 0 || mm > 59) return false
  if (ss < 0 || ss > 59) return false
  return true
}

/**
 * Compara dois horários HH:mm:ss.
 * Retorna > 0 se timeA > timeB, < 0 se timeA < timeB, 0 se iguais.
 */
export function compareTimeHms(timeA: string, timeB: string): number {
  return timeA.localeCompare(timeB)
}
