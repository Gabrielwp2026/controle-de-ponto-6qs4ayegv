import { PUNCH_TYPE_LABELS } from '@/constants'
import type { Punch, PunchType } from '@/types'
import { formatDuration, formatTimeInTz } from '@/utils/punches'
import type { TeamReportResult } from '@/utils/reports'

/**
 * Sanitiza valores de texto contra formula injection em planilhas (Excel, Calc, Sheets).
 * Se o texto começar com '=', '+', '-' ou '@', prefixa com apóstrofo (').
 */
export function sanitizeCell(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return ''
  }
  const str = String(value)
  if (
    str.length > 0 &&
    (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@'))
  ) {
    return `'${str}`
  }
  return str
}

/**
 * Converte dataKey yyyy-MM-dd em dd/MM/yyyy.
 */
function formatDateKeyBr(dateKey: string): string {
  const parts = dateKey.split('-')
  if (parts.length === 3) {
    const [year, month, day] = parts
    return `${day}/${month}/${year}`
  }
  return dateKey
}

/**
 * Converte timestamp ISO em dd/MM/yyyy HH:mm:ss no fuso America/Sao_Paulo (UTC-3).
 */
export function formatDateTimeInTz(iso: string): string {
  const ms = new Date(iso).getTime()
  if (Number.isNaN(ms)) return ''
  const TZ_OFFSET_MS = -3 * 60 * 60 * 1000
  const local = new Date(ms + TZ_OFFSET_MS)

  const pad = (v: number): string => String(v).padStart(2, '0')
  const day = pad(local.getUTCDate())
  const month = pad(local.getUTCMonth() + 1)
  const year = local.getUTCFullYear()
  const hours = pad(local.getUTCHours())
  const minutes = pad(local.getUTCMinutes())
  const seconds = pad(local.getUTCSeconds())

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`
}

/**
 * Escapa uma célula individual para o padrão CSV RFC 4180:
 * Se contiver ponto e vírgula, aspas duplas, quebras de linha ou espaços no início/fim,
 * envolve em aspas duplas e dobra as aspas internas.
 */
function escapeCsvCell(raw: string): string {
  if (raw.includes(';') || raw.includes('"') || raw.includes('\n') || raw.includes('\r')) {
    return `"${raw.replace(/"/g, '""')}"`
  }
  return raw
}

/**
 * Constrói texto CSV delimitado por ponto e vírgula e quebra CRLF (\r\n)
 * com BOM UTF-8 (\uFEFF) para garantir abertura correta no Excel brasileiro.
 */
function toCsvText(rows: string[][]): string {
  const lines = rows.map((row) => row.map(escapeCsvCell).join(';'))
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

/**
 * Constrói o CSV de Resumo por Agente.
 *
 * Colunas nesta ordem:
 * Agente;E-mail;Equipe;Dias com batida;Tempo logado;Pausa Café;Ajuda Administrativa;Pessoal;Almoço;Pausa BH+;Dias sem saída
 *
 * Inclui uma linha final com "Total" na primeira coluna, E-mail e Equipe vazios, e a soma das outras colunas.
 */
export function buildSummaryCsv(
  report: TeamReportResult,
  teamNamesByAgent?: Record<string, string>,
): string {
  const headers = [
    'Agente',
    'E-mail',
    'Equipe',
    'Dias com batida',
    'Tempo logado',
    'Pausa Café',
    'Ajuda Administrativa',
    'Pessoal',
    'Almoço',
    'Pausa BH+',
    'Dias sem saída',
  ]

  const dataRows: string[][] = report.rows.map((row) => {
    const teamName = teamNamesByAgent?.[row.agent.id] ?? row.teamName ?? 'Sem equipe'
    return [
      sanitizeCell(row.agent.name),
      sanitizeCell(row.agent.email),
      sanitizeCell(teamName),
      String(row.daysWithPunchesCount),
      formatDuration(row.totals.totalLoggedSeconds),
      formatDuration(row.totals.pausa_cafe),
      formatDuration(row.totals.ajuda_administrativa),
      formatDuration(row.totals.pessoal),
      formatDuration(row.totals.almoco),
      formatDuration(row.totals.pausa_bh_plus),
      String(row.missingExitDaysCount),
    ]
  })

  // Linha final Total
  const totalRow: string[] = [
    'Total',
    '',
    '',
    String(report.total.totalDaysWithPunches),
    formatDuration(report.total.totalLoggedSeconds),
    formatDuration(report.total.pausa_cafe),
    formatDuration(report.total.ajuda_administrativa),
    formatDuration(report.total.pessoal),
    formatDuration(report.total.almoco),
    formatDuration(report.total.pausa_bh_plus),
    String(report.total.totalMissingExitDays),
  ]

  return toCsvText([headers, ...dataRows, totalRow])
}

interface FlattenedPunchRow {
  agentName: string
  agentEmail: string
  teamName: string
  punch: Punch
}

/**
 * Constrói o CSV Detalhado por Batida.
 *
 * Colunas nesta ordem:
 * Data;Agente;E-mail;Equipe;Tipo;Hora;Editada;Motivo da edição;Tipo original;Horário original;Lançamento manual;Motivo do lançamento
 *
 * Ordenado por Agente ascendente, depois por data e hora ascendente.
 * Agentes sem batidas não entram neste arquivo.
 */
export function buildDetailedCsv(
  report: TeamReportResult,
  teamNamesByAgent?: Record<string, string>,
): string {
  const headers = [
    'Data',
    'Agente',
    'E-mail',
    'Equipe',
    'Tipo',
    'Hora',
    'Editada',
    'Motivo da edição',
    'Tipo original',
    'Horário original',
    'Lançamento manual',
    'Motivo do lançamento',
  ]

  const items: FlattenedPunchRow[] = []

  for (const row of report.rows) {
    const teamName = teamNamesByAgent?.[row.agent.id] ?? row.teamName ?? 'Sem equipe'
    for (const day of row.days) {
      for (const punch of day.punches) {
        items.push({
          agentName: row.agent.name,
          agentEmail: row.agent.email,
          teamName,
          punch,
        })
      }
    }
  }

  // Ordenar por Agente asc, depois por dataKey/timestamp asc
  items.sort((a, b) => {
    const cmpAgent = a.agentName.localeCompare(b.agentName, 'pt-BR', { sensitivity: 'base' })
    if (cmpAgent !== 0) return cmpAgent
    return a.punch.timestamp.localeCompare(b.punch.timestamp)
  })

  const dataRows: string[][] = items.map((item) => {
    const punch = item.punch
    const dateFormatted = formatDateKeyBr(punch.dateKey)
    const timeFormatted = formatTimeInTz(punch.timestamp)

    const typeLabel = PUNCH_TYPE_LABELS[punch.type] ?? punch.type
    const isEdited = Boolean(punch.editedBy || punch.editedAt || punch.editReason)

    let editReasonStr = ''
    let originalTypeStr = ''
    let originalTimeStr = ''

    if (isEdited) {
      editReasonStr = sanitizeCell(punch.editReason ?? '')
      if (punch.originalType) {
        originalTypeStr = PUNCH_TYPE_LABELS[punch.originalType as PunchType] ?? punch.originalType
      }
      if (punch.originalTimestamp) {
        originalTimeStr = formatDateTimeInTz(punch.originalTimestamp)
      }
    }

    const isManual = Boolean(punch.isManual)
    const manualReasonStr = isManual ? sanitizeCell(punch.manualReason ?? '') : ''

    return [
      dateFormatted,
      sanitizeCell(item.agentName),
      sanitizeCell(item.agentEmail),
      sanitizeCell(item.teamName),
      typeLabel,
      timeFormatted,
      isEdited ? 'Sim' : 'Não',
      editReasonStr,
      originalTypeStr,
      originalTimeStr,
      isManual ? 'Sim' : 'Não',
      manualReasonStr,
    ]
  })

  return toCsvText([headers, ...dataRows])
}

/**
 * Dispara o download de um arquivo CSV no navegador através de um Blob UTF-8 com BOM
 * e link temporário, revogando o Object URL ao término.
 */
export function downloadCsv(filename: string, csvText: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}
