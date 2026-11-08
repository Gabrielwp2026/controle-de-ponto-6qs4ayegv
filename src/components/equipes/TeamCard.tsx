import React, { useMemo } from 'react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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

export const TeamCard: React.FC<TeamCardProps> = ({
  team,
  activeAgents,
  onManageMembers,
  onApprove,
  onReopen,
  onRename,
  onDelete,
}) => {
  // Mapeia os nomes dos agentes a partir de activeAgents
  const memberNames = useMemo(() => {
    const agentMap = new Map(activeAgents.map((a) => [a.id, a.name]))
    return (team.members || [])
      .map((id) => agentMap.get(id))
      .filter((name): name is string => Boolean(name))
  }, [team.members, activeAgents])

  const memberCount = team.members ? team.members.length : 0
  const isDraft = team.status === 'rascunho'
  const canApprove = isDraft && memberCount > 0

  // Formata o resumo de membros (ex.: "Ana, Carlos e mais 2")
  const membersPreview = useMemo(() => {
    if (memberCount === 0) {
      return 'Nenhum agente vinculado'
    }
    const displayed = memberNames.slice(0, 3)
    if (displayed.length === 0) {
      return `${memberCount} ${memberCount === 1 ? 'agente' : 'agentes'}`
    }
    const remaining = memberCount - displayed.length
    if (remaining > 0) {
      return `${displayed.join(', ')} e mais ${remaining}`
    }
    return displayed.join(', ')
  }, [memberCount, memberNames])

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md animate-fade-in border-border/70">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="space-y-1.5 min-w-0 pr-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-heading text-lg font-semibold text-foreground truncate max-w-[220px] sm:max-w-[280px]">
              {team.name}
            </h3>
            {isDraft ? (
              <Badge
                variant="outline"
                className="border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-xs font-medium"
              >
                Rascunho
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-xs font-medium"
              >
                Aprovada
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
            <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
            <span>
              {memberCount} {memberCount === 1 ? 'agente' : 'agentes'}
            </span>
          </p>
        </div>

        {/* Dropdown com ações secundárias */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Ações da equipe"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => onRename(team)}>
              <Pencil className="mr-2 h-4 w-4" />
              Renomear
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(team)}
              className="text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir equipe
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent className="pb-4">
        <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground block mb-0.5">Integrantes:</span>
          <span className="line-clamp-2 leading-relaxed">{membersPreview}</span>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 font-medium"
          onClick={() => onManageMembers(team)}
        >
          <Users className="mr-2 h-3.5 w-3.5" />
          Gerenciar membros
        </Button>

        {isDraft ? (
          canApprove ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="h-9 font-medium bg-primary text-primary-foreground"
              onClick={() => onApprove(team)}
            >
              <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
              Aprovar equipe
            </Button>
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="inline-flex">
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      disabled
                      className="h-9 font-medium pointer-events-none opacity-50"
                    >
                      <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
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
            size="sm"
            className="h-9 font-medium text-muted-foreground hover:text-foreground"
            onClick={() => onReopen(team)}
          >
            <FileEdit className="mr-2 h-3.5 w-3.5" />
            Reabrir como rascunho
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
