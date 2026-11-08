/// Página /relatorios (papel liderança): consulta dos tempos da equipe por período.
/// Filtros persistidos na URL, validação Zod, tabela no desktop, cards no mobile e Sheet de detalhe.
import React, { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Calendar, Users } from 'lucide-react'

import { EmptyState, LoadErrorState } from '@/components/aprovacoes/UsersAdminShared'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { useReport } from '@/hooks/useReport'
import { formatDateBr, useReportFilters } from '@/hooks/useReportFilters'
import { useTeams } from '@/hooks/useTeams'
import { useToast } from '@/hooks/use-toast'
import type { User } from '@/types'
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
  const [selectedRow, setSelectedRow] = useState<AgentReportRow | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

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

  // Abrir detalhe do agente
  const handleSelectRow = (row: AgentReportRow): void => {
    setSelectedRow(row)
    setSheetOpen(true)
  }

  return (
    <div className="animate-page-enter space-y-6">
      <PageHeader title="Relatórios" subtitle="Consulte os tempos da sua equipe por período." />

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
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-sm text-foreground font-medium">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span>
                Período:{' '}
                <strong className="font-semibold text-foreground">
                  {formatDateBr(reportState.data.startDateKey)} a{' '}
                  {formatDateBr(reportState.data.endDateKey)}
                </strong>
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              Mostrando{' '}
              <strong className="font-semibold text-foreground">
                {reportState.data.rows.length}
              </strong>{' '}
              {reportState.data.rows.length === 1 ? 'agente' : 'agentes'}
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
        row={selectedRow}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        startDateKey={reportState.data?.startDateKey ?? startDate}
        endDateKey={reportState.data?.endDateKey ?? endDate}
      />
    </div>
  )
}

export default Relatorios
