import React, { useEffect, useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useIsMobile } from '@/hooks/use-mobile'
import { Loader2, Search, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Team, User } from '@/types'

export interface ManageMembersProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  activeAgents: User[]
  otherTeamsByAgent: Record<string, string[]>
  onSave: (teamId: string, memberIds: string[]) => Promise<void>
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return '—'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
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
    <div className="flex flex-col flex-1 min-h-0 space-y-3.5">
      {/* Toolbar: busca 48px de altura */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="search"
          placeholder="Buscar por nome ou e-mail..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-12 pl-10 rounded-[12px] border-border text-sm placeholder:text-muted-foreground"
          autoFocus={!isMobile}
        />
      </div>

      {/* Barra com contador "N selecionados" em pill primário 15% e botões em texto primário 13px */}
      <div className="flex items-center justify-between text-xs pt-0.5">
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/15 text-primary">
          {selectedIds.length} {selectedIds.length === 1 ? 'selecionado' : 'selecionados'}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="text-[13px] font-medium text-primary hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed transition-colors"
            onClick={handleSelectAllFiltered}
            disabled={filteredAgents.length === 0}
          >
            Selecionar todos
          </button>
          <button
            type="button"
            className="text-[13px] font-medium text-primary hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed transition-colors"
            onClick={handleClearSelection}
            disabled={selectedIds.length === 0}
          >
            Limpar seleção
          </button>
        </div>
      </div>

      {/* Checklist com scroll: max height 420px desktop, preenche restante no mobile, 1px border, radius 12px */}
      <div className="flex-1 min-h-[240px] max-h-[420px] rounded-[12px] border border-border bg-card overflow-hidden">
        <ScrollArea className="h-full">
          {filteredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Users className="h-8 w-8 text-muted-foreground/60 mb-2" />
              <p className="font-heading text-sm font-semibold text-foreground">
                Nenhum agente encontrado
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                Ajuste a busca ou aguarde novos agentes aprovados.
              </p>
            </div>
          ) : (
            <div>
              {filteredAgents.map((agent) => {
                const isChecked = selectedIds.includes(agent.id)
                const rawOther = otherTeamsByAgent[agent.id] ?? []
                const otherTeams = rawOther.filter((name) => name !== team?.name)

                return (
                  <label
                    key={agent.id}
                    htmlFor={`agent-check-${agent.id}`}
                    className={cn(
                      'group flex items-center gap-3 px-4 h-16 border-b border-border last:border-b-0 cursor-pointer select-none transition-colors hover:bg-muted/50',
                      isChecked ? 'bg-primary/[0.06]' : 'bg-transparent',
                    )}
                  >
                    {/* 24px checkbox */}
                    <div className="flex items-center justify-center w-6 h-6 shrink-0">
                      <Checkbox
                        id={`agent-check-${agent.id}`}
                        checked={isChecked}
                        onCheckedChange={() => handleToggle(agent.id)}
                        className="h-5 w-5 rounded-[6px]"
                      />
                    </div>

                    {/* 36px avatar com iniciais */}
                    <div className="h-9 w-9 rounded-full bg-secondary text-primary font-heading font-semibold text-xs flex items-center justify-center shrink-0">
                      {getInitials(agent.name)}
                    </div>

                    {/* Nome Inter 600 14px, e-mail 13px muted-foreground, Badge Também em 11px */}
                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                      <span className="font-sans font-semibold text-sm text-foreground truncate leading-snug">
                        {agent.name}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="text-[13px] text-muted-foreground truncate leading-tight">
                          {agent.email}
                        </span>
                        {otherTeams.length > 0 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-normal leading-none bg-muted text-muted-foreground shrink-0">
                            Também em: {otherTeams.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  )

  const footerButtons = (
    <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 w-full">
      <Button
        type="button"
        variant="outline"
        disabled={saving}
        className="h-11 rounded-[12px] border-border font-semibold text-sm px-5"
        onClick={() => onOpenChange(false)}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        disabled={saving || !hasChanges}
        className="h-11 rounded-[12px] bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-sm px-5 shadow-sm"
        onClick={() => void handleSave()}
      >
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Salvar membros
      </Button>
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="h-full max-h-screen inset-x-0 bottom-0 top-0 rounded-none flex flex-col p-6 border-none"
        >
          <SheetHeader className="text-left pb-2">
            <SheetTitle className="font-heading font-semibold text-[20px] text-foreground truncate">
              {team?.name}
            </SheetTitle>
            <SheetDescription className="font-sans font-normal text-sm text-muted-foreground">
              Selecione os agentes que fazem parte desta equipe.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 min-h-0 py-2 flex flex-col">{contentNode}</div>
          <div className="sticky bottom-0 bg-background pt-3 pb-1 border-t border-border mt-2 shrink-0">
            {footerButtons}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] w-full p-6 rounded-[16px] max-h-[90vh] flex flex-col border border-border shadow-lg">
        <DialogHeader className="text-left">
          <DialogTitle className="font-heading font-semibold text-[20px] text-foreground truncate">
            {team?.name}
          </DialogTitle>
          <DialogDescription className="font-sans font-normal text-sm text-muted-foreground">
            Selecione os agentes que fazem parte desta equipe.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 flex-1 min-h-0 flex flex-col">{contentNode}</div>

        <div className="sticky bottom-0 bg-background pt-4 border-t border-border mt-2 shrink-0">
          {footerButtons}
        </div>
      </DialogContent>
    </Dialog>
  )
}
