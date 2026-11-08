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
    <div className="rounded-[16px] border border-border bg-card p-6 shadow-sm">
      {/* Field grid: 4 columns desktop, 2 tablet, 1 mobile, 16px gap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Data Inicial */}
        <div className="flex flex-col">
          <label
            htmlFor={startId}
            className="block text-[13px] font-medium text-foreground mb-[6px] font-sans"
          >
            Data inicial
          </label>
          <input
            id={startId}
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="w-full h-12 rounded-[12px] border border-border bg-background px-3 py-2 text-[14px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-shadow"
          />
        </div>

        {/* Data Final */}
        <div className="flex flex-col">
          <label
            htmlFor={endId}
            className="block text-[13px] font-medium text-foreground mb-[6px] font-sans"
          >
            Data final
          </label>
          <input
            id={endId}
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="w-full h-12 rounded-[12px] border border-border bg-background px-3 py-2 text-[14px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-shadow"
          />
        </div>

        {/* Equipe */}
        <div className="flex flex-col">
          <label
            htmlFor={teamId}
            className="block text-[13px] font-medium text-foreground mb-[6px] font-sans"
          >
            Equipe
          </label>
          <Select value={selectedTeamId} onValueChange={onTeamChange}>
            <SelectTrigger
              id={teamId}
              className="h-12 rounded-[12px] bg-background border-border text-[14px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <SelectValue placeholder="Selecione a equipe" />
            </SelectTrigger>
            <SelectContent className="rounded-[12px]">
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
        <div className="flex flex-col">
          <label className="block text-[13px] font-medium text-foreground mb-[6px] font-sans">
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

      {/* Inline errors: 13px destructive with small alert icon */}
      {dateRangeError && (
        <div className="mt-3 text-[13px] text-destructive font-medium flex items-center gap-1.5 bg-destructive/10 px-3 py-2 rounded-[10px] border border-destructive/20">
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{dateRangeError}</span>
        </div>
      )}

      {/* Footer row: 1px border-top, 16px padding-top, helper 13px muted left, buttons right (stacked full width mobile), both 48px, radius 12px, hover darkens 6%, disabled 50% opacity, transition 150ms */}
      <div className="mt-4 pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground font-sans">
          Somente equipes aprovadas em Minha Equipe aparecem aqui.
        </p>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            disabled={isLoading}
            className="w-full sm:w-auto h-12 px-4 rounded-[12px] text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/80 disabled:opacity-50 transition-all duration-150 flex items-center justify-center gap-2"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>Limpar filtros</span>
          </Button>

          <Button
            type="button"
            onClick={onFilter}
            disabled={isFilterDisabled}
            className="w-full sm:w-auto h-12 px-6 rounded-[12px] text-[14px] font-semibold bg-primary text-primary-foreground hover:brightness-95 disabled:opacity-50 transition-all duration-150 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>Carregando...</span>
              </>
            ) : (
              <>
                <Filter className="h-4 w-4 shrink-0" />
                <span>Filtrar</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
