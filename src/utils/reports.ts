/// Utilitário puro de agregação de relatórios de batidas de equipe.
/// Reutiliza calculateDaySummary e getTodayDateKey sem alterar regras de negócio.
import type { Punch, User } from '@/types'
import {
  calculateDaySummary,
  getTodayDateKey,
  type DaySummary,
  type DurationPunchType,
} from '@/utils/punches'

/** Um dia com batidas para o agente. */
export interface AgentDayReport {
  dateKey: string
  summary: DaySummary
  punches: Punch[]
  /** Verdadeiro se for dia passado e a última batida não foi 'saida'. */
  isMissingExit: boolean
}

/** Totais de tempo agregados. */
export interface DurationTotals {
  totalLoggedSeconds: number
  pausa_cafe: number
  ajuda_administrativa: number
  pessoal: number
  almoco: number
  pausa_bh_plus: number
}

/** Linha de relatório de um agente. */
export interface AgentReportRow {
  agent: User
  teamName: string
  days: AgentDayReport[]
  totals: DurationTotals
  daysWithPunchesCount: number
  missingExitDaysCount: number
}

/** Linha final de totais somando todos os agentes do relatório. */
export interface ReportSummaryTotal {
  totalLoggedSeconds: number
  pausa_cafe: number
  ajuda_administrativa: number
  pessoal: number
  almoco: number
  pausa_bh_plus: number
  totalDaysWithPunches: number
  totalMissingExitDays: number
}

/** Resultado estruturado do relatório da equipe. */
export interface TeamReportResult {
  rows: AgentReportRow[]
  total: ReportSummaryTotal
  startDateKey: string
  endDateKey: string
  generatedAt: number
}

const DURATION_KEYS: readonly DurationPunchType[] = [
  'pausa_cafe',
  'ajuda_administrativa',
  'pessoal',
  'almoco',
  'pausa_bh_plus',
]

function createEmptyTotals(): DurationTotals {
  return {
    totalLoggedSeconds: 0,
    pausa_cafe: 0,
    ajuda_administrativa: 0,
    pessoal: 0,
    almoco: 0,
    pausa_bh_plus: 0,
  }
}

/**
 * Constrói o relatório agrupado por agente e por dia.
 *
 * Para cada agente:
 * - Agrupa as batidas por dateKey (ordenadas por timestamp asc)
 * - Aplica calculateDaySummary a cada dia com batidas
 * - Dias passados cuja última batida NÃO for 'saida' são contabilizados como "dias sem saída"
 *   (o tempo desses dias não é estimado ou inventado).
 * - Agentes sem batidas no período entram com listas vazias e totais zerados.
 * - Retorna também a linha `total` somando todos os agentes.
 */
export function buildAgentReport(
  punches: Punch[],
  agents: User[],
  teamNameByAgentId: Record<string, string>,
  startDateKey: string,
  endDateKey: string,
  now: number = Date.now(),
): TeamReportResult {
  const todayKey = getTodayDateKey()

  // Agrupa batidas por userId e depois por dateKey
  const punchesByAgentAndDate = new Map<string, Map<string, Punch[]>>()

  for (const punch of punches) {
    if (punch.dateKey < startDateKey || punch.dateKey > endDateKey) {
      continue
    }
    let agentMap = punchesByAgentAndDate.get(punch.userId)
    if (!agentMap) {
      agentMap = new Map<string, Punch[]>()
      punchesByAgentAndDate.set(punch.userId, agentMap)
    }
    let dayPunches = agentMap.get(punch.dateKey)
    if (!dayPunches) {
      dayPunches = []
      agentMap.set(punch.dateKey, dayPunches)
    }
    dayPunches.push(punch)
  }

  const rows: AgentReportRow[] = []

  const totalSummary: ReportSummaryTotal = {
    totalLoggedSeconds: 0,
    pausa_cafe: 0,
    ajuda_administrativa: 0,
    pessoal: 0,
    almoco: 0,
    pausa_bh_plus: 0,
    totalDaysWithPunches: 0,
    totalMissingExitDays: 0,
  }

  for (const agent of agents) {
    const agentMap = punchesByAgentAndDate.get(agent.id)
    const days: AgentDayReport[] = []
    const agentTotals = createEmptyTotals()
    let missingExitDaysCount = 0

    if (agentMap) {
      // Ordena as chaves de data cronologicamente ascendente para cálculo e depois podemos ordenar
      const sortedDateKeys = Array.from(agentMap.keys()).sort((a, b) => a.localeCompare(b))

      for (const dateKey of sortedDateKeys) {
        const dayPunchesRaw = agentMap.get(dateKey) ?? []
        const dayPunches = [...dayPunchesRaw].sort((a, b) => a.timestamp.localeCompare(b.timestamp))

        const summary = calculateDaySummary(dayPunches, now)

        // Verifica se é dia passado cuja última batida não é 'saida'
        const isPastDay = dateKey < todayKey
        const lastPunch = dayPunches[dayPunches.length - 1]
        const isMissingExit = isPastDay && lastPunch !== undefined && lastPunch.type !== 'saida'

        if (isMissingExit) {
          missingExitDaysCount += 1
        }

        // Soma durações
        agentTotals.totalLoggedSeconds += summary.totalLoggedSeconds
        for (const typeKey of DURATION_KEYS) {
          const typeDuration = summary.durationByType[typeKey] ?? 0
          agentTotals[typeKey] += typeDuration
        }

        days.push({
          dateKey,
          summary,
          punches: dayPunches,
          isMissingExit,
        })
      }
    }

    const daysWithPunchesCount = days.length

    // Acumula no Total Geral
    totalSummary.totalLoggedSeconds += agentTotals.totalLoggedSeconds
    totalSummary.pausa_cafe += agentTotals.pausa_cafe
    totalSummary.ajuda_administrativa += agentTotals.ajuda_administrativa
    totalSummary.pessoal += agentTotals.pessoal
    totalSummary.almoco += agentTotals.almoco
    totalSummary.pausa_bh_plus += agentTotals.pausa_bh_plus
    totalSummary.totalDaysWithPunches += daysWithPunchesCount
    totalSummary.totalMissingExitDays += missingExitDaysCount

    const teamName = teamNameByAgentId[agent.id] ?? 'Sem equipe'

    rows.push({
      agent,
      teamName,
      days,
      totals: agentTotals,
      daysWithPunchesCount,
      missingExitDaysCount,
    })
  }

  return {
    rows,
    total: totalSummary,
    startDateKey,
    endDateKey,
    generatedAt: now,
  }
}
