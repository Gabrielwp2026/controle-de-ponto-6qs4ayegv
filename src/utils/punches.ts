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

/** Pausa aberta (última batida ímpar de um tipo de pausa). */
export interface OpenPause {
  type: DurationPunchType
  startedAt: string
}

/** Resumo calculado a partir das batidas do dia. */
export interface DaySummary {
  /** Tempo logado em segundos (entradas até as próximas saídas). */
  totalLoggedSeconds: number
  /** Verdadeiro quando a última entrada não tem saída e o dia é hoje. */
  loggedInProgress: boolean
  /** Tempo somado por tipo, em segundos (apenas tipos com tempo > 0). */
  durationByType: Partial<Record<DurationPunchType, number>>
  /** Verdadeiro quando algum período por tipo ficou aberto num dia passado (ou sem retorno). */
  hasMissingReturn: boolean
  /** Horário ISO da primeira entrada, quando existir. */
  firstEntryAt: string | null
  /** Horário ISO da última saída, quando existir. */
  lastExitAt: string | null
  /** Total de batidas do dia. */
  punchCount: number
  /** Indica se a pausa do tipo está aberta hoje e sem saída posterior. */
  emAndamento: Record<DurationPunchType, boolean>
  /** Indica se a pausa do tipo ficou aberta em dia passado ou com saída registrada posterior. */
  semRetorno: Record<DurationPunchType, boolean>
  /** Lista de pausas abertas (tipo e timestamp ISO de início). */
  openPauses: OpenPause[]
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

/** Retorna se o tipo de batida é um tipo de pausa. */
export function isPauseType(type: string): type is DurationPunchType {
  return (DURATION_TYPES as readonly string[]).includes(type)
}

/**
 * Calcula a fase de pausa de uma batida ('inicio' | 'retorno' | null) baseado
 * na contagem sequencial de batidas do mesmo tipo de pausa no dia até aquela batida.
 */
export function getPausePhase(
  punches: Punch[],
  targetPunchId: string,
): 'inicio' | 'retorno' | null {
  const target = punches.find((p) => p.id === targetPunchId)
  if (!target || !isPauseType(target.type)) return null

  // Ordena por timestamp
  const orderedSameType = punches
    .filter((p) => p.type === target.type)
    .sort((a, b) => {
      const aMs = parseTimestamp(a.timestamp) ?? 0
      const bMs = parseTimestamp(b.timestamp) ?? 0
      return aMs - bMs
    })

  const index = orderedSameType.findIndex((p) => p.id === targetPunchId)
  if (index === -1) return null
  return index % 2 === 0 ? 'inicio' : 'retorno'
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
  const emAndamento: Record<DurationPunchType, boolean> = {
    pausa_cafe: false,
    ajuda_administrativa: false,
    pessoal: false,
    almoco: false,
    pausa_bh_plus: false,
  }

  const semRetorno: Record<DurationPunchType, boolean> = {
    pausa_cafe: false,
    ajuda_administrativa: false,
    pessoal: false,
    almoco: false,
    pausa_bh_plus: false,
  }

  const summary: DaySummary = {
    totalLoggedSeconds: 0,
    loggedInProgress: false,
    durationByType: {},
    hasMissingReturn: false,
    firstEntryAt: null,
    lastExitAt: null,
    punchCount: punches.length,
    emAndamento,
    semRetorno,
    openPauses: [],
  }

  if (punches.length === 0) return summary

  const ordered = [...punches].sort((a, b) => {
    const aMs = parseTimestamp(a.timestamp) ?? 0
    const bMs = parseTimestamp(b.timestamp) ?? 0
    return aMs - bMs
  })

  let firstEntryMs: number | null = null
  let lastExitMs: number | null = null
  let lastEntryMs: number | null = null

  // 1. Cálculo de tempo logado, firstEntryAt, lastExitAt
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
  }

  const dayDateKey = ordered[0].dateKey
  const isToday = dayDateKey === getTodayDateKey()

  // Última entrada sem saída: se o dia é hoje, conta até agora e fica "em andamento".
  if (lastEntryMs !== null && isToday) {
    const punchSeconds = Math.floor(lastEntryMs / 1000)
    const dayStartSeconds = Math.floor(dateKeyToUtcMs(dayDateKey) / 1000)
    const nowSeconds = secondsSinceDayStart(dayDateKey, now)
    const elapsed = nowSeconds - (punchSeconds - dayStartSeconds)
    if (elapsed > 0) {
      summary.totalLoggedSeconds += Math.floor(elapsed)
      summary.loggedInProgress = true
    }
  }

  summary.firstEntryAt = firstEntryMs !== null ? new Date(firstEntryMs).toISOString() : null
  summary.lastExitAt = lastExitMs !== null ? new Date(lastExitMs).toISOString() : null

  // 2. Cálculo das pausas por tipo (pares 1-2, 3-4, ... e última ímpar)
  const openPauses: OpenPause[] = []

  for (const durationType of DURATION_TYPES) {
    const punchesOfType = ordered.filter((p) => p.type === durationType)
    if (punchesOfType.length === 0) continue

    let totalTypeSeconds = 0

    // Pares fechados: (0,1), (2,3), etc.
    const closedCount = Math.floor(punchesOfType.length / 2) * 2
    for (let i = 0; i < closedCount; i += 2) {
      const startMs = parseTimestamp(punchesOfType[i].timestamp)
      const endMs = parseTimestamp(punchesOfType[i + 1].timestamp)
      if (startMs !== null && endMs !== null && endMs >= startMs) {
        totalTypeSeconds += Math.floor((endMs - startMs) / 1000)
      }
    }

    // Se houver batida ímpar desemparelhada, é uma pausa aberta
    if (punchesOfType.length % 2 === 1) {
      const openPunch = punchesOfType[punchesOfType.length - 1]
      const openMs = parseTimestamp(openPunch.timestamp)
      openPauses.push({
        type: durationType,
        startedAt: openPunch.timestamp,
      })

      // Verifica se existe alguma batida de 'saida' posterior à batida da pausa aberta
      const hasSaidaAfter = lastExitMs !== null && openMs !== null ? lastExitMs > openMs : false

      if (isToday && !hasSaidaAfter && openMs !== null) {
        // Pausa aberta em andamento hoje
        summary.emAndamento[durationType] = true
        const nowSeconds = secondsSinceDayStart(dayDateKey, now)
        const punchSeconds = Math.floor(openMs / 1000)
        const dayStartSeconds = Math.floor(dateKeyToUtcMs(dayDateKey) / 1000)
        const elapsed = nowSeconds - (punchSeconds - dayStartSeconds)
        if (elapsed > 0) {
          totalTypeSeconds += Math.floor(elapsed)
        }
      } else {
        // Dia passado OU houve saída posterior: sem retorno registrado, não inventa tempo
        summary.semRetorno[durationType] = true
        summary.hasMissingReturn = true
      }
    }

    if (totalTypeSeconds > 0) {
      summary.durationByType[durationType] = totalTypeSeconds
    }
  }

  summary.openPauses = openPauses
  return summary
}
