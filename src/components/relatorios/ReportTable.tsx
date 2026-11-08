/// Componentes de tabela de resumo (desktop) e cards de resumo (mobile)
/// e skeletons de carregamento para a página de Relatórios.
import React from 'react'
import { AlertTriangle, ArrowUpDown, ChevronRight, Clock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { formatDuration } from '@/utils/punches'
import type { AgentReportRow, ReportSummaryTotal } from '@/utils/reports'

export type SortField = 'agent' | 'totalLogged'
export type SortOrder = 'asc' | 'desc'

export interface ReportTableProps {
  rows: AgentReportRow[]
  total: ReportSummaryTotal
  sortField: SortField
  sortOrder: SortOrder
  onSortChange: (field: SortField) => void
  onSelectRow: (row: AgentReportRow) => void
}

export const ReportTableDesktop: React.FC<ReportTableProps> = ({
  rows,
  total,
  sortField,
  sortOrder,
  onSortChange,
  onSelectRow,
}) => {
  return (
    <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/40 font-heading text-xs uppercase tracking-wider text-muted-foreground select-none">
              <th className="py-3.5 px-4 font-semibold">
                <button
                  type="button"
                  onClick={() => onSortChange('agent')}
                  className="flex items-center gap-1.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
                >
                  <span>Agente</span>
                  <ArrowUpDown className="h-3.5 w-3.5 opacity-70" />
                  {sortField === 'agent' && (
                    <span className="text-[10px] text-primary font-bold">
                      {sortOrder === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </button>
              </th>
              <th className="py-3.5 px-3 font-semibold">Equipe</th>
              <th className="py-3.5 px-3 font-semibold text-center">Dias c/ batida</th>
              <th className="py-3.5 px-3 font-semibold text-right">
                <button
                  type="button"
                  onClick={() => onSortChange('totalLogged')}
                  className="flex items-center gap-1.5 ml-auto hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
                >
                  <span>Tempo logado</span>
                  <ArrowUpDown className="h-3.5 w-3.5 opacity-70" />
                  {sortField === 'totalLogged' && (
                    <span className="text-[10px] text-primary font-bold">
                      {sortOrder === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </button>
              </th>
              <th className="py-3.5 px-3 font-semibold text-right">Pausa Café</th>
              <th className="py-3.5 px-3 font-semibold text-right">Ajuda Admin.</th>
              <th className="py-3.5 px-3 font-semibold text-right">Pessoal</th>
              <th className="py-3.5 px-3 font-semibold text-right">Almoço</th>
              <th className="py-3.5 px-3 font-semibold text-right">Pausa BH+</th>
              <th className="py-3.5 px-4 font-semibold text-center">Dias sem saída</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => {
              return (
                <tr
                  key={row.agent.id}
                  onClick={() => onSelectRow(row)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectRow(row)
                    }
                  }}
                  className="cursor-pointer hover:bg-muted/30 focus-visible:bg-muted/40 focus-visible:outline-none transition-colors"
                >
                  <td className="py-3.5 px-4 font-medium text-foreground">
                    <div className="font-semibold">{row.agent.name}</div>
                    <div className="text-xs text-muted-foreground">{row.agent.email}</div>
                  </td>
                  <td className="py-3.5 px-3 text-muted-foreground whitespace-nowrap">
                    <span className="inline-block max-w-[130px] truncate text-xs font-medium">
                      {row.teamName}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono text-xs text-muted-foreground">
                    {row.daysWithPunchesCount}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-sm font-bold text-foreground">
                    {formatDuration(row.totals.totalLoggedSeconds)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-xs text-muted-foreground">
                    {formatDuration(row.totals.pausa_cafe)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-xs text-muted-foreground">
                    {formatDuration(row.totals.ajuda_administrativa)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-xs text-muted-foreground">
                    {formatDuration(row.totals.pessoal)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-xs text-muted-foreground">
                    {formatDuration(row.totals.almoco)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-xs text-muted-foreground">
                    {formatDuration(row.totals.pausa_bh_plus)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {row.missingExitDaysCount > 0 ? (
                      <TooltipProvider delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge
                              variant="outline"
                              className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-transparent font-mono text-xs font-semibold px-2 py-0.5 cursor-help"
                            >
                              <AlertTriangle className="h-3 w-3 mr-1 inline" />
                              {row.missingExitDaysCount}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs text-xs">
                            Dias em que a última batida não foi uma saída. O tempo desses dias não é
                            estimado.
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <span className="font-mono text-xs text-muted-foreground">0</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-muted/50 font-semibold text-foreground">
              <td className="py-3.5 px-4" colSpan={2}>
                <span className="font-heading text-xs uppercase tracking-wider text-muted-foreground">
                  Total
                </span>
              </td>
              <td className="py-3.5 px-3 text-center font-mono text-xs text-muted-foreground">
                {total.totalDaysWithPunches}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-sm font-bold text-primary">
                {formatDuration(total.totalLoggedSeconds)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs">
                {formatDuration(total.pausa_cafe)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs">
                {formatDuration(total.ajuda_administrativa)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs">
                {formatDuration(total.pessoal)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs">
                {formatDuration(total.almoco)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono text-xs">
                {formatDuration(total.pausa_bh_plus)}
              </td>
              <td className="py-3.5 px-4 text-center font-mono text-xs">
                {total.totalMissingExitDays}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export const ReportCardsMobile: React.FC<ReportTableProps> = ({
  rows,
  total,
  sortField,
  sortOrder,
  onSortChange,
  onSelectRow,
}) => {
  return (
    <div className="md:hidden space-y-4">
      {/* Barra de Ordenação no Mobile */}
      <div className="flex items-center justify-between gap-2 p-3 bg-card border border-border rounded-xl text-xs">
        <span className="text-muted-foreground font-medium">Ordenar por:</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSortChange('agent')}
            className={`px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              sortField === 'agent'
                ? 'bg-primary/10 border-primary text-primary font-semibold'
                : 'border-border bg-background text-muted-foreground'
            }`}
          >
            Agente {sortField === 'agent' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
          <button
            type="button"
            onClick={() => onSortChange('totalLogged')}
            className={`px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              sortField === 'totalLogged'
                ? 'bg-primary/10 border-primary text-primary font-semibold'
                : 'border-border bg-background text-muted-foreground'
            }`}
          >
            Tempo logado {sortField === 'totalLogged' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
        </div>
      </div>

      {/* Lista de Cards */}
      <div className="space-y-3">
        {rows.map((row) => {
          return (
            <div
              key={row.agent.id}
              onClick={() => onSelectRow(row)}
              tabIndex={0}
              role="button"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectRow(row)
                }
              }}
              className="p-4 rounded-xl border border-border bg-card space-y-3 cursor-pointer hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-heading font-semibold text-foreground text-sm truncate">
                    {row.agent.name}
                  </h4>
                  <p className="text-xs text-muted-foreground truncate">{row.agent.email}</p>
                </div>
                <div className="flex items-center gap-1 text-primary shrink-0">
                  <span className="text-xs font-semibold">Ver detalhes</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                <span className="text-muted-foreground">Equipe:</span>
                <span className="font-medium text-foreground">{row.teamName}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-muted/30 text-xs">
                <div>
                  <span className="block text-muted-foreground text-[11px]">Tempo logado</span>
                  <span className="font-mono text-sm font-bold text-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    {formatDuration(row.totals.totalLoggedSeconds)}
                  </span>
                </div>
                <div>
                  <span className="block text-muted-foreground text-[11px]">Dias c/ batida</span>
                  <span className="font-mono text-sm font-semibold text-foreground mt-0.5 block">
                    {row.daysWithPunchesCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono text-muted-foreground pt-1">
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">Café</span>
                  {formatDuration(row.totals.pausa_cafe)}
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">Ajuda</span>
                  {formatDuration(row.totals.ajuda_administrativa)}
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">Pessoal</span>
                  {formatDuration(row.totals.pessoal)}
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">Almoço</span>
                  {formatDuration(row.totals.almoco)}
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">BH+</span>
                  {formatDuration(row.totals.pausa_bh_plus)}
                </div>
                <div>
                  <span className="block text-[10px] text-muted-foreground/80">Sem saída</span>
                  {row.missingExitDaysCount > 0 ? (
                    <span className="text-amber-700 dark:text-amber-400 font-bold">
                      {row.missingExitDaysCount}
                    </span>
                  ) : (
                    <span>0</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Card de Total no Mobile */}
      <div className="p-4 rounded-xl border-2 border-primary/30 bg-primary/5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-heading text-xs font-semibold uppercase tracking-wider text-primary">
            Total da Equipe
          </span>
          <span className="text-xs font-mono font-medium text-muted-foreground">
            {total.totalDaysWithPunches} dias somados
          </span>
        </div>
        <div className="flex items-baseline justify-between pt-1">
          <span className="text-xs font-medium text-foreground">Tempo logado total:</span>
          <span className="font-mono text-base font-bold text-primary">
            {formatDuration(total.totalLoggedSeconds)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono text-muted-foreground pt-2 border-t border-primary/10">
          <div>
            <span className="block text-[10px]">Café:</span>
            {formatDuration(total.pausa_cafe)}
          </div>
          <div>
            <span className="block text-[10px]">Ajuda:</span>
            {formatDuration(total.ajuda_administrativa)}
          </div>
          <div>
            <span className="block text-[10px]">Pessoal:</span>
            {formatDuration(total.pessoal)}
          </div>
          <div>
            <span className="block text-[10px]">Almoço:</span>
            {formatDuration(total.almoco)}
          </div>
          <div>
            <span className="block text-[10px]">BH+:</span>
            {formatDuration(total.pausa_bh_plus)}
          </div>
          <div>
            <span className="block text-[10px]">Sem saída:</span>
            {total.totalMissingExitDays}
          </div>
        </div>
      </div>
    </div>
  )
}

export const ReportSkeleton: React.FC = () => {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="hidden md:block rounded-xl border border-border bg-card p-4 space-y-3">
        <Skeleton className="h-8 w-full" />
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 py-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>

      <div className="md:hidden space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="p-4 rounded-xl border border-border bg-card space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
