/// Página /relatorios (papel liderança): consulta dos tempos da equipe por período.
/// Filtros persistidos na URL, validação Zod, tabela no desktop, cards no mobile e Sheet de detalhe.
import React, { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Users,
} from 'lucide-react'

import { EmptyState, LoadErrorState } from '@/components/aprovacoes/UsersAdminShared'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/hooks/use-auth'
import { useReport } from '@/hooks/useReport'
import { formatDateBr, useReportFilters } from '@/hooks/useReportFilters'
import { useTeams } from '@/hooks/useTeams'
import { useToast } from '@/hooks/use-toast'
import type { User } from '@/types'
import { buildDetailedCsv, buildSummaryCsv, downloadCsv } from '@/utils/csvExport'
import type { AgentReportRow } from '@/utils/reports'

import { AgentDetailSheet } from '@/components/relatorios/AgentDetailSheet'
import { ReportFiltersCard } from '@/components/relatorios/ReportFiltersCard'
import {
  ReportCardsMobile,
  ReportSkeleton,
  ReportTableDesktop,
  type SortField,
  type SortOrder,
} from '@/components/relatorios/ReportTable'

export const Relatorios: React.FC = () => {
  const { user } = useAuth()
  const { toast } = useToast()

  const { teams, activeAgents, state: teamsState } = useTeams(user?.id)
  const { state: reportState, generateReport, reset: resetReport, refetch } = useReport()

  // Filtra SOMENTE equipes aprovadas do líder logado
  const approvedTeams = useMemo(() => {
    return teams.filter((t) => t.status === 'aprovada')
  }, [teams])

  // Mapa de nome da equipe por agente
  const teamNameByAgentId = useMemo(() => {
    const map: Record<string, string> = {}
    for (const team of approvedTeams) {
      for (const memberId of team.members) {
        if (!map[memberId]) {
          map[memberId] = team.name
        }
      }
    }
    return map
  }, [approvedTeams])

  // Ordenação do relatório
  const [sortField, setSortField] = useState<SortField>('agent')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  // Detalhe do agente selecionado
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  // Estado de exportação CSV
  const [isExporting, setIsExporting] = useState(false)

  // Função central de execução de filtro
  const executeFilter = useCallback(
    async (
      start: string,
      end: string,
      agentsToFilter: User[],
      _teamId: string,
      _agentIds: string[],
    ) => {
      const result = await generateReport({
        startDateKey: start,
        endDateKey: end,
        agents: agentsToFilter,
        teamNameByAgentId,
      })

      if (!result) {
        toast({
          title: 'Erro no relatório',
          description: 'Não foi possível gerar o relatório. Tente novamente.',
          variant: 'destructive',
          action: (
            <Button
              variant="outline"
              size="sm"
              onClick={() => executeFilter(start, end, agentsToFilter, _teamId, _agentIds)}
              className="text-xs h-8"
            >
              Repetir
            </Button>
          ),
        })
      }
    },
    [generateReport, teamNameByAgentId, toast],
  )

  const {
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    selectedTeamId,
    handleTeamChange,
    selectedAgentIds,
    setSelectedAgentIds,
    availableAgents,
    targetAgents,
    dateRangeError,
    applyUrlFilters,
    handleClear,
  } = useReportFilters({
    approvedTeams,
    activeAgents,
    teamsLoaded: teamsState === 'success',
    onExecuteFilter: executeFilter,
    onClearReport: resetReport,
  })

  const onUserClickFilter = (): void => {
    applyUrlFilters(startDate, endDate, selectedTeamId, selectedAgentIds)
    executeFilter(startDate, endDate, targetAgents, selectedTeamId, selectedAgentIds)
  }

  // Alterna ordenação
  const handleSortChange = (field: SortField): void => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  // Linhas ordenadas
  const sortedRows = useMemo(() => {
    if (!reportState.data) return []
    const rows = [...reportState.data.rows]
    return rows.sort((a, b) => {
      let cmp = 0
      if (sortField === 'agent') {
        cmp = a.agent.name.localeCompare(b.agent.name, 'pt-BR', { sensitivity: 'base' })
      } else {
        cmp = a.totals.totalLoggedSeconds - b.totals.totalLoggedSeconds
      }
      return sortOrder === 'asc' ? cmp : -cmp
    })
  }, [reportState.data, sortField, sortOrder])

  // Linha atual do agente selecionado (mantida sincronizada após refetch)
  const currentSelectedRow = useMemo(() => {
    if (!selectedAgentId || !reportState.data) return null
    return reportState.data.rows.find((r) => r.agent.id === selectedAgentId) ?? null
  }, [selectedAgentId, reportState.data])

  // Abrir detalhe do agente
  const handleSelectRow = (row: AgentReportRow): void => {
    setSelectedAgentId(row.agent.id)
    setSheetOpen(true)
  }

  const handleSheetOpenChange = (open: boolean): void => {
    setSheetOpen(open)
    if (!open) {
      setSelectedAgentId(null)
    }
  }

  // Exportação de CSV (Resumo ou Detalhado)
  const handleExportCsv = async (mode: 'resumo' | 'detalhado'): Promise<void> => {
    const reportData = reportState.data
    if (!reportData) return

    if (reportData.rows.length === 0) {
      toast({
        title: 'Exportação',
        description: 'Não há dados para exportar neste período.',
      })
      return
    }

    setIsExporting(true)

    // Pequeno atraso em microtask/requestAnimationFrame para garantir que o spinner renderize antes da CPU trabalhar no CSV
    await new Promise((resolve) => setTimeout(resolve, 30))

    try {
      const start = reportData.startDateKey
      const end = reportData.endDateKey
      let filename = ''
      let csvContent = ''

      if (mode === 'resumo') {
        filename = `relatorio-ponto-resumo_${start}_a_${end}.csv`
        csvContent = buildSummaryCsv(reportData, teamNameByAgentId)
      } else {
        filename = `relatorio-ponto-detalhado_${start}_a_${end}.csv`
        csvContent = buildDetailedCsv(reportData, teamNameByAgentId)
      }

      downloadCsv(filename, csvContent)

      toast({
        title: 'Arquivo exportado',
        description: `Arquivo exportado: ${filename}`,
      })
    } catch {
      toast({
        title: 'Erro na exportação',
        description: 'Não foi possível exportar o arquivo. Tente novamente.',
        variant: 'destructive',
        action: (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExportCsv(mode)}
            className="text-xs h-8"
          >
            Tentar novamente
          </Button>
        ),
      })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="animate-page-enter">
      {/* PAGE HEADER: Poppins 600, 28px desktop / 22px mobile. Subtitle Inter 400, 14px, muted-foreground, 4px below title. 24px space below */}
      <PageHeader
        title="Relatórios"
        subtitle="Consulte os tempos da sua equipe por período."
        titleClassName="font-heading font-semibold text-[22px] sm:text-[28px] text-foreground tracking-tight leading-tight"
        subtitleClassName="font-sans font-normal text-[14px] text-muted-foreground mt-1 leading-normal"
        className="mb-6"
      />

      {/* Card de Filtros */}
      <ReportFiltersCard
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        selectedTeamId={selectedTeamId}
        onTeamChange={handleTeamChange}
        approvedTeams={approvedTeams}
        availableAgents={availableAgents}
        selectedAgentIds={selectedAgentIds}
        onSelectedAgentsChange={setSelectedAgentIds}
        onFilter={onUserClickFilter}
        onClear={handleClear}
        isLoading={reportState.status === 'loading'}
        dateRangeError={dateRangeError}
      />

      {/* Barra de ação de exportação quando não há relatório aplicado ou está carregando */}
      {reportState.status !== 'success' &&
        approvedTeams.length > 0 &&
        availableAgents.length > 0 && (
          <div className="mt-4 mb-2 flex items-center justify-end px-0.5">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      variant="outline"
                      disabled
                      className="h-11 min-h-[44px] px-3.5 sm:px-4 rounded-xl font-medium gap-2 shadow-sm opacity-60 cursor-not-allowed"
                      aria-label="Exportar CSV"
                    >
                      <Download className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <span className="hidden sm:inline">Exportar CSV</span>
                      <span className="sm:hidden font-semibold text-xs">CSV</span>
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>Aplique um período para exportar</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}

      {/* Área de Resultados e Estados */}
      {teamsState === 'loading' ? (
        <ReportSkeleton />
      ) : approvedTeams.length === 0 ? (
        /* Estado Empty: Nenhuma equipe aprovada */
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-full bg-secondary text-primary flex items-center justify-center">
            <Users className="h-8 w-8" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="font-heading text-lg font-semibold text-foreground">
              Nenhuma equipe aprovada
            </h3>
            <p className="font-sans text-sm text-muted-foreground">
              Monte e aprove uma equipe em Minha Equipe para ver os relatórios.
            </p>
          </div>
          <div>
            <Button asChild className="h-11 min-h-[44px] px-5 rounded-xl font-semibold">
              <Link to="/minha-equipe">Ir para Minha Equipe</Link>
            </Button>
          </div>
        </div>
      ) : availableAgents.length === 0 ? (
        /* Estado Empty: Nenhum agente encontrado */
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <EmptyState
            icon={<Users className="h-12 w-12" />}
            title="Nenhum agente encontrado"
            description="Não há agentes ativos vinculados ao escopo selecionado."
          />
        </div>
      ) : reportState.status === 'idle' ? (
        /* Estado Empty: Antes do primeiro Filtrar */
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <EmptyState
            icon={<Calendar className="h-12 w-12" />}
            title="Escolha o período"
            description="Selecione as datas, a equipe e clique em Filtrar para ver os tempos."
          />
        </div>
      ) : reportState.status === 'loading' ? (
        /* Estado Loading */
        <ReportSkeleton />
      ) : reportState.status === 'error' ? (
        /* Estado Error */
        <div className="rounded-xl border border-border bg-card p-8">
          <LoadErrorState description={reportState.error} onRetry={() => refetch()} />
        </div>
      ) : reportState.status === 'success' && reportState.data ? (
        /* Estado Success: Cabeçalho de Resumo + Tabela / Cards */
        <div className="animate-fade-in">
          {/* RESULT HEADER: Period text Poppins 600, 18px, next to it a pill with agent count (secondary bg, primary text, 12px, 600, radius full). 24px space above, 12px below. */}
          <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-3 px-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading font-semibold text-[18px] text-foreground leading-tight flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                <span>
                  Período: {formatDateBr(reportState.data.startDateKey)} a{' '}
                  {formatDateBr(reportState.data.endDateKey)}
                </span>
              </h2>
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                {reportState.data.rows.length}{' '}
                {reportState.data.rows.length === 1 ? 'agente' : 'agentes'}
              </span>
            </div>

            {/* Dropdown de Exportação de CSV */}
            <div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={isExporting}
                    className="h-11 min-h-[44px] px-3.5 sm:px-4 rounded-xl font-medium gap-2 focus-visible:ring-2 focus-visible:ring-primary shadow-sm"
                    aria-label="Exportar CSV"
                  >
                    {isExporting ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                    ) : (
                      <Download className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Exportar CSV</span>
                    <span className="sm:hidden font-semibold text-xs">CSV</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 p-1.5 rounded-xl shadow-lg border-border"
                >
                  <DropdownMenuItem
                    onClick={() => handleExportCsv('resumo')}
                    disabled={isExporting}
                    className="min-h-[40px] cursor-pointer rounded-lg px-3 py-2 text-sm font-medium gap-2.5"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                    <span>Resumo por agente</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleExportCsv('detalhado')}
                    disabled={isExporting}
                    className="min-h-[40px] cursor-pointer rounded-lg px-3 py-2 text-sm font-medium gap-2.5"
                  >
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <span>Detalhado por batida</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <ReportTableDesktop
            rows={sortedRows}
            total={reportState.data.total}
            sortField={sortField}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onSelectRow={handleSelectRow}
          />

          <ReportCardsMobile
            rows={sortedRows}
            total={reportState.data.total}
            sortField={sortField}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onSelectRow={handleSelectRow}
          />
        </div>
      ) : null}

      {/* Sheet de Detalhe do Agente */}
      <AgentDetailSheet
        row={currentSelectedRow}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        onPunchUpdated={() => refetch()}
        isRefetching={reportState.status === 'loading'}
        startDateKey={reportState.data?.startDateKey ?? startDate}
        endDateKey={reportState.data?.endDateKey ?? endDate}
      />
    </div>
  )
}

export default Relatorios
