import React, { useEffect, useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useIsMobile } from '@/hooks/use-mobile'
import { Loader2, Search, Users } from 'lucide-react'
import type { Team, User } from '@/types'

export interface ManageMembersProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  activeAgents: User[]
  otherTeamsByAgent: Record<string, string[]>
  onSave: (teamId: string, memberIds: string[]) => Promise<void>
}

export const ManageMembersDialog: React.FC<ManageMembersProps> = ({
  team,
  open,
  onOpenChange,
  activeAgents,
  otherTeamsByAgent,
  onSave,
}) => {
  const isMobile = useIsMobile()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [initialIds, setInitialIds] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [saving, setSaving] = useState(false)

  // Sincroniza membros atuais quando o diálogo abre ou troca de equipe
  useEffect(() => {
    if (team && open) {
      const current = team.members ? [...team.members] : []
      setSelectedIds(current)
      setInitialIds(current)
      setSearch('')
      setDebouncedSearch('')
    }
  }, [team, open])

  // Debounce de 300ms na busca
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
    }, 300)
    return () => clearTimeout(handler)
  }, [search])

  // Filtragem de agentes pelo debouncedSearch (nome ou e-mail)
  const filteredAgents = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase()
    if (!term) return activeAgents
    return activeAgents.filter(
      (agent) =>
        agent.name.toLowerCase().includes(term) || agent.email.toLowerCase().includes(term),
    )
  }, [activeAgents, debouncedSearch])

  // Verifica se houve alteração na seleção
  const hasChanges = useMemo(() => {
    if (selectedIds.length !== initialIds.length) return true
    const set = new Set(initialIds)
    return selectedIds.some((id) => !set.has(id))
  }, [selectedIds, initialIds])

  const handleToggle = (agentId: string): void => {
    setSelectedIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId],
    )
  }

  const handleSelectAllFiltered = (): void => {
    const idsToAdd = filteredAgents.map((a) => a.id)
    setSelectedIds((prev) => {
      const set = new Set(prev)
      for (const id of idsToAdd) set.add(id)
      return Array.from(set)
    })
  }

  const handleClearSelection = (): void => {
    setSelectedIds([])
  }

  const handleSave = async (): Promise<void> => {
    if (!team) return
    setSaving(true)
    try {
      await onSave(team.id, selectedIds)
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  const contentNode = (
    <div className="flex flex-col h-full space-y-4">
      {/* Busca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="search"
          placeholder="Buscar por nome ou e-mail..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          autoFocus={!isMobile}
        />
      </div>

      {/* Barra de seleção rápida e contagem */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
        <span className="font-medium text-foreground">
          {selectedIds.length} {selectedIds.length === 1 ? 'selecionado' : 'selecionados'}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={handleSelectAllFiltered}
            disabled={filteredAgents.length === 0}
          >
            Selecionar todos
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={handleClearSelection}
            disabled={selectedIds.length === 0}
          >
            Limpar seleção
          </Button>
        </div>
      </div>

      {/* Lista de agentes com scroll */}
      <ScrollArea className="flex-1 min-h-[260px] max-h-[380px] border rounded-lg p-2">
        {filteredAgents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <Users className="h-8 w-8 text-muted-foreground/60 mb-2" />
            <p className="font-heading text-sm font-semibold text-foreground">
              Nenhum agente encontrado
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              Ajuste a busca ou aguarde novos agentes aprovados.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredAgents.map((agent) => {
              const isChecked = selectedIds.includes(agent.id)
              // Outras equipes em que este agente está (excluindo a atual)
              const rawOther = otherTeamsByAgent[agent.id] ?? []
              const otherTeams = rawOther.filter((name) => name !== team?.name)

              return (
                <label
                  key={agent.id}
                  htmlFor={`agent-check-${agent.id}`}
                  className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/60 cursor-pointer transition-colors border border-transparent hover:border-border"
                >
                  <Checkbox
                    id={`agent-check-${agent.id}`}
                    checked={isChecked}
                    onCheckedChange={() => handleToggle(agent.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-foreground leading-none">
                        {agent.name}
                      </span>
                      {otherTeams.length > 0 && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 font-normal leading-relaxed text-muted-foreground bg-muted"
                        >
                          Também em: {otherTeams.join(', ')}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{agent.email}</p>
                  </div>
                </label>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[90vh] flex flex-col p-6">
          <SheetHeader className="text-left">
            <SheetTitle className="truncate">{team?.name}</SheetTitle>
            <SheetDescription>Selecione os agentes que fazem parte desta equipe.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-hidden py-2">{contentNode}</div>
          <SheetFooter className="flex-row justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={saving || !hasChanges}
              onClick={() => void handleSave()}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar membros
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="truncate">{team?.name}</DialogTitle>
          <DialogDescription>Selecione os agentes que fazem parte desta equipe.</DialogDescription>
        </DialogHeader>

        <div className="py-2 flex-1 overflow-hidden">{contentNode}</div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="button" disabled={saving || !hasChanges} onClick={() => void handleSave()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar membros
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
