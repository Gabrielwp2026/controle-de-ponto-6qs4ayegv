import React, { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { CheckCircle2, FileEdit, MoreVertical, Pencil, Trash2, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Team, User } from '@/types'

export interface TeamCardProps {
  team: Team
  activeAgents: User[]
  onManageMembers: (team: Team) => void
  onApprove: (team: Team) => void
  onReopen: (team: Team) => void
  onRename: (team: Team) => void
  onDelete: (team: Team) => void
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return '—'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const TeamCard: React.FC<TeamCardProps> = ({
  team,
  activeAgents,
  onManageMembers,
  onApprove,
  onReopen,
  onRename,
  onDelete,
}) => {
  // Mapeia os dados dos agentes membros
  const membersList = useMemo(() => {
    const agentMap = new Map(activeAgents.map((a) => [a.id, a]))
    return (team.members || [])
      .map((id) => agentMap.get(id))
      .filter((agent): agent is User => Boolean(agent))
  }, [team.members, activeAgents])

  const memberNames = useMemo(() => {
    return membersList.map((m) => m.name)
  }, [membersList])

  const memberCount = team.members ? team.members.length : 0
  const isDraft = team.status === 'rascunho'
  const canApprove = isDraft && memberCount > 0

  // Formata a prévia de nomes em até duas linhas
  const membersPreview = useMemo(() => {
    if (memberCount === 0) {
      return 'Nenhum agente vinculado'
    }
    if (memberNames.length === 0) {
      return `${memberCount} ${memberCount === 1 ? 'agente' : 'agentes'}`
    }
    return memberNames.join(', ')
  }, [memberCount, memberNames])

  // Lista dos primeiros 4 avatares + contagem excedente
  const displayedAvatars = membersList.slice(0, 4)
  const remainingAvatarsCount = memberCount - displayedAvatars.length

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-border bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-150 hover:border-primary/40 hover:shadow-md animate-fade-in">
      {/* Barra de acento de 4px na borda superior interna: primary para Aprovada, muted para Rascunho */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 h-1',
          isDraft ? 'bg-muted-foreground/30' : 'bg-primary',
        )}
        aria-hidden="true"
      />

      {/* Conteúdo superior */}
      <div className="space-y-3.5">
        {/* Linha superior: Nome da equipe e Status Badge */}
        <div className="flex items-start justify-between gap-3 pt-1">
          <h3
            title={team.name}
            className="font-heading font-semibold text-[18px] text-foreground truncate flex-1 leading-snug"
          >
            {team.name}
          </h3>

          {/* Badge: verde 15% / verde para Aprovada; âmbar 15% / âmbar para Rascunho; 12px, 600 weight, radius full, 4px 10px padding, leading dot */}
          {isDraft ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
              Rascunho
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
              Aprovada
            </span>
          )}
        </div>

        {/* Abaixo: Contagem de membros com ícone users 16px */}
        <div className="flex items-center gap-1.5 font-sans font-semibold text-sm text-foreground">
          <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span>
            {memberCount} {memberCount === 1 ? 'membro' : 'membros'}
          </span>
        </div>

        {/* Prévia de nomes: 13px muted-foreground, até 2 linhas */}
        <p className="font-sans text-[13px] text-muted-foreground line-clamp-2 leading-relaxed min-h-[2.5rem]">
          {membersPreview}
        </p>

        {/* Linha de avatares sobrepostos: até 4 círculos de 28px, iniciais em fundo secondary com texto primary, anel de 2px no fundo do card, overlap de -8px (-space-x-2) + círculo +N */}
        <div className="flex items-center pt-1 min-h-[32px]">
          {displayedAvatars.length === 0 ? (
            <div className="h-7 w-7 rounded-full bg-muted/60 border border-dashed border-border flex items-center justify-center text-[10px] text-muted-foreground font-medium">
              0
            </div>
          ) : (
            <div className="flex items-center -space-x-2">
              {displayedAvatars.map((agent) => (
                <div
                  key={agent.id}
                  title={agent.name}
                  className="relative flex h-7 w-7 select-none items-center justify-center rounded-full bg-secondary font-heading text-[11px] font-semibold text-primary ring-2 ring-card"
                >
                  {getInitials(agent.name)}
                </div>
              ))}
              {remainingAvatarsCount > 0 && (
                <div
                  title={`+${remainingAvatarsCount} membros`}
                  className="relative flex h-7 w-7 select-none items-center justify-center rounded-full bg-muted font-sans text-[10px] font-semibold text-muted-foreground ring-2 ring-card"
                >
                  +{remainingAvatarsCount}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Linha de ações separada por borda superior de 1px, padding-top de 16px */}
      <div className="mt-5 pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          {/* Gerenciar membros = outline com users icon, 44px de altura */}
          <Button
            type="button"
            variant="outline"
            className="h-11 font-medium text-sm rounded-[10px] border-border hover:bg-muted/60 px-3.5"
            onClick={() => onManageMembers(team)}
          >
            <Users className="mr-2 h-4 w-4 shrink-0" />
            Gerenciar membros
          </Button>

          {/* Aprovar equipe / Reabrir como rascunho, 44px de altura */}
          {isDraft ? (
            canApprove ? (
              <Button
                type="button"
                className="h-11 font-medium text-sm rounded-[10px] bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 shadow-sm"
                onClick={() => onApprove(team)}
              >
                <CheckCircle2 className="mr-2 h-4 w-4 shrink-0" />
                Aprovar equipe
              </Button>
            ) : (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="inline-flex w-full sm:w-auto">
                      <Button
                        type="button"
                        disabled
                        className="h-11 w-full sm:w-auto font-medium text-sm rounded-[10px] bg-primary text-primary-foreground opacity-50 cursor-not-allowed pointer-events-none px-3.5"
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4 shrink-0" />
                        Aprovar equipe
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Adicione ao menos um agente para aprovar</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="h-11 font-medium text-sm rounded-[10px] text-muted-foreground hover:text-foreground hover:bg-muted/60 px-3.5"
              onClick={() => onReopen(team)}
            >
              <FileEdit className="mr-2 h-4 w-4 shrink-0" />
              Reabrir como rascunho
            </Button>
          )}
        </div>

        {/* Dropdown trigger "Ações da equipe" = 44px ghost icon button right-aligned */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-[10px] text-muted-foreground hover:text-foreground hover:bg-muted/60 shrink-0 self-end sm:self-auto"
              aria-label="Ações da equipe"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-xl border border-border shadow-md"
          >
            <DropdownMenuItem
              onClick={() => onRename(team)}
              className="cursor-pointer font-medium text-sm"
            >
              <Pencil className="mr-2 h-4 w-4" />
              Renomear
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(team)}
              className="cursor-pointer font-medium text-sm text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir equipe
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
