/// Componentes de tabela de resumo (desktop) e cards de resumo (mobile)
/// e skeletons de carregamento para a página de Relatórios.
import React from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, ChevronUp, Clock } from 'lucide-react'

import { InitialsAvatar } from '@/components/aprovacoes/UsersAdminShared'
import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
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
    <div className="hidden md:block rounded-[16px] border border-border bg-card overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse min-w-[900px]">
          <thead>
            <tr className="h-12 border-b border-border bg-muted text-[12px] uppercase tracking-[0.04em] font-medium text-muted-foreground select-none">
              {/* Sticky first column on horizontal scroll */}
              <th className="sticky left-0 z-20 bg-muted px-4 font-medium border-r border-border">
                <button
                  type="button"
                  onClick={() => onSortChange('agent')}
                  className={`flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 -ml-1 transition-colors ${
                    sortField === 'agent' ? 'text-primary font-semibold' : 'hover:text-foreground'
                  }`}
                >
                  <span>Agente</span>
                  {sortField === 'agent' ? (
                    sortOrder === 'asc' ? (
                      <ChevronUp className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-primary shrink-0" />
                    )
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 opacity-40 shrink-0" />
                  )}
                </button>
              </th>
              <th className="px-3 font-medium">Equipe</th>
              <th className="px-3 font-medium text-center">Dias c/ batida</th>
              <th className="px-3 font-medium text-right">
                <button
                  type="button"
                  onClick={() => onSortChange('totalLogged')}
                  className={`flex items-center gap-1.5 ml-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 -mr-1 transition-colors ${
                    sortField === 'totalLogged'
                      ? 'text-primary font-semibold'
                      : 'hover:text-foreground'
                  }`}
                >
                  <span>Tempo logado</span>
                  {sortField === 'totalLogged' ? (
                    sortOrder === 'asc' ? (
                      <ChevronUp className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-primary shrink-0" />
                    )
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 opacity-40 shrink-0" />
                  )}
                </button>
              </th>
              <th className="px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1.5 justify-end">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: PUNCH_TYPE_COLORS.pausa_cafe.solid }}
                    aria-hidden="true"
                  />
                  <span>Pausa Café</span>
                </span>
              </th>
              <th className="px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1.5 justify-end">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: PUNCH_TYPE_COLORS.ajuda_administrativa.solid }}
                    aria-hidden="true"
                  />
                  <span>Ajuda Admin.</span>
                </span>
              </th>
              <th className="px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1.5 justify-end">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: PUNCH_TYPE_COLORS.pessoal.solid }}
                    aria-hidden="true"
                  />
                  <span>Pessoal</span>
                </span>
              </th>
              <th className="px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1.5 justify-end">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: PUNCH_TYPE_COLORS.almoco.solid }}
                    aria-hidden="true"
                  />
                  <span>Almoço</span>
                </span>
              </th>
              <th className="px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1.5 justify-end">
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: PUNCH_TYPE_COLORS.pausa_bh_plus.solid }}
                    aria-hidden="true"
                  />
                  <span>Pausa BH+</span>
                </span>
              </th>
              <th className="px-4 font-medium text-center">Dias sem saída</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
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
                  className="h-[60px] cursor-pointer hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors group"
                >
                  {/* Sticky left agent column with card background and right border */}
                  <td className="sticky left-0 z-10 bg-card group-hover:bg-muted/50 group-focus-visible:bg-muted/50 px-4 border-r border-border transition-colors">
                    <div className="flex items-center gap-3">
                      <InitialsAvatar
                        name={row.agent.name}
                        className="h-8 w-8 text-xs shrink-0 rounded-full bg-secondary text-primary font-semibold"
                      />
                      <div className="min-w-0">
                        <div className="font-sans font-semibold text-[14px] text-foreground truncate">
                          {row.agent.name}
                        </div>
                        <div className="font-sans text-[12px] text-muted-foreground truncate">
                          {row.teamName}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 text-muted-foreground whitespace-nowrap">
                    <span className="inline-block max-w-[130px] truncate text-[12px] font-medium font-sans">
                      {row.teamName}
                    </span>
                  </td>
                  <td className="px-3 text-center font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {row.daysWithPunchesCount}
                  </td>
                  {/* Tempo logado column: Inter 600 foreground, right aligned, tabular */}
                  <td className="px-3 text-right font-sans font-semibold text-[14px] tabular-nums text-foreground">
                    {formatDuration(row.totals.totalLoggedSeconds)}
                  </td>
                  {/* Other time cells: Inter 500, 14px, tabular numbers, right aligned */}
                  <td className="px-3 text-right font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {formatDuration(row.totals.pausa_cafe)}
                  </td>
                  <td className="px-3 text-right font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {formatDuration(row.totals.ajuda_administrativa)}
                  </td>
                  <td className="px-3 text-right font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {formatDuration(row.totals.pessoal)}
                  </td>
                  <td className="px-3 text-right font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {formatDuration(row.totals.almoco)}
                  </td>
                  <td className="px-3 text-right font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                    {formatDuration(row.totals.pausa_bh_plus)}
                  </td>
                  <td className="px-4 text-center">
                    {row.missingExitDaysCount > 0 ? (
                      <TooltipProvider delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-[10px] py-1 text-[12px] font-semibold cursor-help">
                              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span className="tabular-nums">{row.missingExitDaysCount}</span>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs text-xs">
                            Dias em que a última batida não foi uma saída. O tempo desses dias não é
                            estimado.
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <span className="font-sans font-medium text-[14px] tabular-nums text-muted-foreground">
                        0
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            {/* Total row: primary 6% background, Inter 700 values, 2px top border primary */}
            <tr className="border-t-2 border-primary bg-primary/[0.06] text-foreground font-sans font-bold">
              <td className="sticky left-0 z-10 bg-[hsl(var(--card))] [background-color:color-mix(in_srgb,hsl(var(--primary))_6%,hsl(var(--card)))] px-4 py-4 border-r border-border">
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.04em] text-foreground">
                  Total
                </span>
              </td>
              <td className="px-3 py-4 text-[12px] font-bold text-muted-foreground">—</td>
              <td className="px-3 py-4 text-center font-sans font-bold text-[14px] tabular-nums text-muted-foreground">
                {total.totalDaysWithPunches}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-primary">
                {formatDuration(total.totalLoggedSeconds)}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-foreground">
                {formatDuration(total.pausa_cafe)}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-foreground">
                {formatDuration(total.ajuda_administrativa)}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-foreground">
                {formatDuration(total.pessoal)}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-foreground">
                {formatDuration(total.almoco)}
              </td>
              <td className="px-3 py-4 text-right font-sans font-bold text-[14px] tabular-nums text-foreground">
                {formatDuration(total.pausa_bh_plus)}
              </td>
              <td className="px-4 py-4 text-center font-sans font-bold text-[14px] tabular-nums text-foreground">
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
    <div className="md:hidden space-y-3">
      {/* Barra de Ordenação no Mobile */}
      <div className="flex items-center justify-between gap-2 p-3 bg-card border border-border rounded-[12px] text-xs">
        <span className="text-muted-foreground font-medium font-sans">Ordenar por:</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSortChange('agent')}
            className={`px-2.5 py-1.5 rounded-[8px] border font-medium transition-colors ${
              sortField === 'agent'
                ? 'bg-primary/15 border-primary text-primary font-semibold'
                : 'border-border bg-background text-muted-foreground'
            }`}
          >
            Agente {sortField === 'agent' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
          <button
            type="button"
            onClick={() => onSortChange('totalLogged')}
            className={`px-2.5 py-1.5 rounded-[8px] border font-medium transition-colors ${
              sortField === 'totalLogged'
                ? 'bg-primary/15 border-primary text-primary font-semibold'
                : 'border-border bg-background text-muted-foreground'
            }`}
          >
            Tempo logado {sortField === 'totalLogged' && (sortOrder === 'asc' ? '↑' : '↓')}
          </button>
        </div>
      </div>

      {/* MOBILE CARDS — Per agent: 16px padding, 1px border, radius 12px, 12px gap. Top: avatar, name, team, Tempo logado on right Poppins 600 18px primary. Below: 2-column grid of other times, 12px uppercase muted labels, Inter 600 values, warning badge when applicable. */}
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
              className="p-4 rounded-[12px] border border-border bg-card flex flex-col gap-3 cursor-pointer hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
            >
              {/* Top row: Avatar, name, team, Tempo logado on right Poppins 600 18px primary */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <InitialsAvatar
                    name={row.agent.name}
                    className="h-8 w-8 text-xs shrink-0 rounded-full bg-secondary text-primary font-semibold"
                  />
                  <div className="min-w-0">
                    <h4 className="font-sans font-semibold text-foreground text-[14px] truncate leading-tight">
                      {row.agent.name}
                    </h4>
                    <p className="font-sans text-[12px] text-muted-foreground truncate leading-tight mt-0.5">
                      {row.teamName}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="block font-sans text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                    Tempo logado
                  </span>
                  <span className="font-heading font-semibold text-[18px] text-primary tabular-nums leading-tight block">
                    {formatDuration(row.totals.totalLoggedSeconds)}
                  </span>
                </div>
              </div>

              {/* Below: 2-column grid of other times, 12px uppercase muted labels, Inter 600 values, warning badge when applicable */}
              <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-border">
                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans">
                    Dias c/ batida
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {row.daysWithPunchesCount}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PUNCH_TYPE_COLORS.pausa_cafe.solid }}
                      aria-hidden="true"
                    />
                    Pausa Café
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {formatDuration(row.totals.pausa_cafe)}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PUNCH_TYPE_COLORS.ajuda_administrativa.solid }}
                      aria-hidden="true"
                    />
                    Ajuda Admin.
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {formatDuration(row.totals.ajuda_administrativa)}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PUNCH_TYPE_COLORS.pessoal.solid }}
                      aria-hidden="true"
                    />
                    Pessoal
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {formatDuration(row.totals.pessoal)}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PUNCH_TYPE_COLORS.almoco.solid }}
                      aria-hidden="true"
                    />
                    Almoço
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {formatDuration(row.totals.almoco)}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PUNCH_TYPE_COLORS.pausa_bh_plus.solid }}
                      aria-hidden="true"
                    />
                    Pausa BH+
                  </span>
                  <span className="font-sans font-semibold text-[14px] text-foreground tabular-nums">
                    {formatDuration(row.totals.pausa_bh_plus)}
                  </span>
                </div>

                <div className="col-span-2 flex items-center justify-between pt-1">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-sans">
                    Dias sem saída
                  </span>
                  {row.missingExitDaysCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-[10px] py-1 text-[12px] font-semibold">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">{row.missingExitDaysCount}</span>
                    </span>
                  ) : (
                    <span className="font-sans font-semibold text-[14px] text-muted-foreground tabular-nums">
                      0
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Last card Total: primary 6% background, 16px padding, 1px border, radius 12px */}
      <div className="p-4 rounded-[12px] border-2 border-primary/40 bg-primary/[0.06] flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-sans text-[12px] font-bold uppercase tracking-[0.04em] text-primary">
            Total da Equipe
          </span>
          <span className="font-sans text-[12px] font-semibold text-muted-foreground tabular-nums">
            {total.totalDaysWithPunches} dias somados
          </span>
        </div>

        <div className="flex items-baseline justify-between pt-0.5">
          <span className="font-sans text-[13px] font-semibold text-foreground">
            Tempo logado total:
          </span>
          <span className="font-heading font-semibold text-[20px] text-primary tabular-nums">
            {formatDuration(total.totalLoggedSeconds)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-primary/20">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Pausa Café:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {formatDuration(total.pausa_cafe)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Ajuda Admin.:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {formatDuration(total.ajuda_administrativa)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Pessoal:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {formatDuration(total.pessoal)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Almoço:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {formatDuration(total.almoco)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Pausa BH+:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {formatDuration(total.pausa_bh_plus)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
              Dias sem saída:
            </span>
            <span className="font-sans font-bold text-[13px] text-foreground tabular-nums">
              {total.totalMissingExitDays}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export const ReportSkeleton: React.FC = () => {
  return (
    <div className="mt-6 space-y-4" aria-hidden="true">
      {/* Desktop table skeleton: keeps 16px radius, 48px header, 60px rows */}
      <div className="hidden md:block rounded-[16px] border border-border bg-card overflow-hidden shadow-sm">
        <div className="h-12 bg-muted/60 border-b border-border flex items-center px-4 gap-4">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-28 ml-auto rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
        </div>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[60px] border-b border-border flex items-center px-4 gap-4">
            <div className="flex items-center gap-3 w-48">
              <Skeleton className="h-8 w-8 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3.5 w-28 rounded-md" />
                <Skeleton className="h-3 w-16 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-3.5 w-20 rounded-md" />
            <Skeleton className="h-3.5 w-16 mx-auto rounded-md" />
            <Skeleton className="h-4 w-24 ml-auto rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
            <Skeleton className="h-3.5 w-12 mx-auto rounded-md" />
          </div>
        ))}
      </div>

      {/* Mobile cards skeleton: keeps 12px radius, 16px padding */}
      <div className="md:hidden space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="p-4 rounded-[12px] border border-border bg-card flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28 rounded-md" />
                  <Skeleton className="h-3 w-16 rounded-md" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
            <div className="pt-2 border-t border-border grid grid-cols-2 gap-2">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
