/// Card de Filtros da página de Relatórios.
/// Validação de datas (intervalo máx 92 dias, não aceita data futura nem fim < início).
/// Sincronização com Zod e controles acessíveis.
import React, { useId } from 'react'
import { Calendar, Filter, RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Team, User } from '@/types'
import { AgentMultiSelect } from './AgentMultiSelect'

export interface ReportFiltersProps {
  startDate: string
  endDate: string
  onStartDateChange: (value: string) => void
  onEndDateChange: (value: string) => void
  selectedTeamId: string
  onTeamChange: (teamId: string) => void
  approvedTeams: Team[]
  availableAgents: User[]
  selectedAgentIds: string[]
  onSelectedAgentsChange: (ids: string[]) => void
  onFilter: () => void
  onClear: () => void
  isLoading: boolean
  dateRangeError: string | null
}

export const ReportFiltersCard: React.FC<ReportFiltersProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  selectedTeamId,
  onTeamChange,
  approvedTeams,
  availableAgents,
  selectedAgentIds,
  onSelectedAgentsChange,
  onFilter,
  onClear,
  isLoading,
  dateRangeError,
}) => {
  const startId = useId()
  const endId = useId()
  const teamId = useId()

  const isFilterDisabled = isLoading || Boolean(dateRangeError) || !startDate || !endDate

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Data Inicial */}
        <div className="space-y-1.5">
          <label
            htmlFor={startId}
            className="block text-xs font-semibold text-foreground uppercase tracking-wide font-heading"
          >
            Data inicial
          </label>
          <div className="relative">
            <input
              id={startId}
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="w-full h-11 min-h-[44px] rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Data Final */}
        <div className="space-y-1.5">
          <label
            htmlFor={endId}
            className="block text-xs font-semibold text-foreground uppercase tracking-wide font-heading"
          >
            Data final
          </label>
          <div className="relative">
            <input
              id={endId}
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="w-full h-11 min-h-[44px] rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Equipe */}
        <div className="space-y-1.5">
          <label
            htmlFor={teamId}
            className="block text-xs font-semibold text-foreground uppercase tracking-wide font-heading"
          >
            Equipe
          </label>
          <Select value={selectedTeamId} onValueChange={onTeamChange}>
            <SelectTrigger
              id={teamId}
              className="h-11 min-h-[44px] rounded-xl bg-background border-border text-sm"
            >
              <SelectValue placeholder="Selecione a equipe" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="todas">Todas as equipes</SelectItem>
              {approvedTeams.map((team) => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Agentes */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground uppercase tracking-wide font-heading">
            Agentes
          </label>
          <AgentMultiSelect
            agents={availableAgents}
            selectedIds={selectedAgentIds}
            onChange={onSelectedAgentsChange}
            disabled={isLoading || availableAgents.length === 0}
          />
        </div>
      </div>

      {/* Erro inline de data */}
      {dateRangeError && (
        <div className="text-xs text-destructive font-medium flex items-center gap-1.5 bg-destructive/10 p-2.5 rounded-lg border border-destructive/20">
          <Calendar className="h-4 w-4 shrink-0" />
          <span>{dateRangeError}</span>
        </div>
      )}

      {/* Ações e aviso */}
      <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Somente equipes aprovadas em Minha Equipe aparecem aqui.
        </p>

        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
          <Button
            type="button"
            variant="outline"
            onClick={onClear}
            disabled={isLoading}
            className="h-11 min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Limpar filtros</span>
          </Button>

          <Button
            type="button"
            onClick={onFilter}
            disabled={isFilterDisabled}
            className="h-11 min-h-[44px] px-6 rounded-xl text-sm font-semibold flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>Carregando...</span>
              </>
            ) : (
              <>
                <Filter className="h-4 w-4" />
                <span>Filtrar</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
