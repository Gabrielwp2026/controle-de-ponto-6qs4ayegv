/// Utilitários puros de batidas: fuso de exibição, durações e resumo do dia.
/// Não dependem de React, de páginas nem de serviços — reutilizados por
/// /meu-ponto e depois por /calendario.
import type { Punch } from '@/types'

/** Fuso de exibição do app: America/Sao_Paulo = UTC-3 (Brasil, sem horário de verão). */
const TZ_OFFSET_MS = -3 * 60 * 60 * 1000

/** Tipos que iniciam um período de tempo por tipo (até a próxima batida). */
const DURATION_TYPES = [
  'pausa_cafe',
  'ajuda_administrativa',
  'pessoal',
  'almoco',
  'pausa_bh_plus',
] as const

/** Tipos com tempo somado no resumo. */
export type DurationPunchType = (typeof DURATION_TYPES)[number]

/** Resumo calculado a partir das batidas do dia. */
export interface DaySummary {
  /** Tempo logado em segundos (entradas até as próximas saídas). */
  totalLoggedSeconds: number
  /** Verdadeiro quando a última entrada não tem saída e o dia é hoje. */
  loggedInProgress: boolean
  /** Tempo somado por tipo, em segundos (apenas tipos com tempo > 0). */
  durationByType: Partial<Record<DurationPunchType, number>>
  /** Verdadeiro quando algum período por tipo ficou aberto num dia passado. */
  hasMissingReturn: boolean
  /** Horário ISO da primeira entrada, quando existir. */
  firstEntryAt: string | null
  /** Horário ISO da última saída, quando existir. */
  lastExitAt: string | null
  /** Total de batidas do dia. */
  punchCount: number
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function parseTimestamp(iso: string): number | null {
  const ms = new Date(iso).getTime()
  return Number.isNaN(ms) ? null : ms
}

/** Hoje como yyyy-MM-dd no fuso America/Sao_Paulo (UTC-3). */
export function getTodayDateKey(): string {
  const local = new Date(Date.now() + TZ_OFFSET_MS)
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`
}

/** Converte um dateKey yyyy-MM-dd para o instante UTC de 00:00 no fuso do app. */
export function dateKeyToUtcMs(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00Z`) - TZ_OFFSET_MS
}

/** Segundos desde 00:00 (fuso do app) até o momento atual. */
export function secondsSinceDayStart(dateKey: string, now: number): number {
  return Math.max(0, Math.floor((now - dateKeyToUtcMs(dateKey)) / 1000))
}

/** Formata um total de segundos como HH:mm:ss. */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

/** Horário HH:mm:ss de um timestamp ISO no fuso America/Sao_Paulo. */
export function formatTimeInTz(iso: string): string {
  const ms = parseTimestamp(iso)
  if (ms === null) return '--:--:--'
  const local = new Date(ms + TZ_OFFSET_MS)
  return `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}`
}

/** Data longa em português (ex.: "domingo, 8 de novembro de 2026") para um dateKey. */
export function formatDateKeyLong(dateKey: string): string {
  const [year, month, day] = dateKey.split('-')
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  const label = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
  return label
}

/** Data longa em português para hoje. */
export function formatTodayLong(): string {
  return formatDateKeyLong(getTodayDateKey())
}

/**
 * Calcula o resumo do dia a partir das batidas ordenadas por timestamp.
 *
 * Tempo logado: tempo entre cada entrada e a próxima saída. Uma saída sem
 * entrada anterior é ignorada. Última entrada sem saída num dia de hoje conta
 * até o momento atual e marca o resumo como "em andamento".
 *
 * Tempo por tipo: cada batida de pausa_cafe, ajuda_administrativa, pessoal,
 * almoco ou pausa_bh_plus inicia um período até a próxima batida de qualquer
 * tipo (ou até agora, se for a última de hoje; zero se for a última de um dia
 * passado — marcado como "sem retorno").
 */
export function calculateDaySummary(punches: Punch[], now: number): DaySummary {
  const summary: DaySummary = {
    totalLoggedSeconds: 0,
    loggedInProgress: false,
    durationByType: {},
    hasMissingReturn: false,
    firstEntryAt: null,
    lastExitAt: null,
    punchCount: punches.length,
  }

  if (punches.length === 0) return summary

  const ordered = [...punches].sort((a, b) => {
    const aMs = parseTimestamp(a.timestamp) ?? 0
    const bMs = parseTimestamp(b.timestamp) ?? 0
    return aMs - bMs
  })

  const lastKey = ordered.length - 1

  let firstEntryMs: number | null = null
  let lastExitMs: number | null = null
  let lastEntryMs: number | null = null

  for (let i = 0; i < ordered.length; i += 1) {
    const punch = ordered[i]
    const punchMs = parseTimestamp(punch.timestamp)
    if (punchMs === null) continue

    if (punch.type === 'entrada') {
      if (firstEntryMs === null) firstEntryMs = punchMs
      lastEntryMs = punchMs
    }

    if (punch.type === 'saida') {
      lastExitMs = punchMs
      // Tempo logado: só soma quando há entrada anterior aberta.
      if (lastEntryMs !== null && punchMs > lastEntryMs) {
        summary.totalLoggedSeconds += Math.floor((punchMs - lastEntryMs) / 1000)
        lastEntryMs = null
      }
    }

    // Períodos por tipo: de uma batida de duração até a próxima batida.
    const durationType = DURATION_TYPES.find((candidate) => candidate === punch.type)
    if (durationType) {
      const next = ordered[i + 1]
      const nextMs = next ? parseTimestamp(next.timestamp) : null
      if (nextMs !== null) {
        addDuration(summary, durationType, Math.max(0, Math.floor((nextMs - punchMs) / 1000)))
      } else if (i === lastKey) {
        const nowSeconds = secondsSinceDayStart(punch.dateKey, now)
        const punchSeconds = Math.floor(punchMs / 1000)
        const dayStartSeconds = Math.floor(dateKeyToUtcMs(punch.dateKey) / 1000)
        const elapsed = nowSeconds - (punchSeconds - dayStartSeconds)
        if (elapsed > 0) {
          addDuration(summary, durationType, Math.floor(elapsed))
        } else {
          summary.hasMissingReturn = true
        }
      }
    }
  }

  // Última entrada sem saída: se o dia é hoje, conta até agora e fica "em andamento".
  if (lastEntryMs !== null) {
    const punchSeconds = Math.floor(lastEntryMs / 1000)
    const dayStartSeconds = Math.floor(dateKeyToUtcMs(ordered[0].dateKey) / 1000)
    const nowSeconds = secondsSinceDayStart(ordered[0].dateKey, now)
    const elapsed = nowSeconds - (punchSeconds - dayStartSeconds)
    if (elapsed > 0) {
      summary.totalLoggedSeconds += Math.floor(elapsed)
      summary.loggedInProgress = true
    }
  }

  summary.firstEntryAt = firstEntryMs !== null ? new Date(firstEntryMs).toISOString() : null
  summary.lastExitAt = lastExitMs !== null ? new Date(lastExitMs).toISOString() : null
  return summary
}

function addDuration(summary: DaySummary, type: DurationPunchType, seconds: number): void {
  summary.durationByType[type] = (summary.durationByType[type] ?? 0) + seconds
}
