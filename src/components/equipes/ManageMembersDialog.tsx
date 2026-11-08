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
import { ArrowLeftRight, Loader2, Search, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Team, User } from '@/types'

export interface ManageMembersProps {
  team: Team | null
  open: boolean
  onOpenChange: (open: boolean) => void
  activeAgents: User[]
  otherTeamsByAgent: Record<string, string[]>
  onSave: (teamId: string, memberIds: string[]) => Promise<boolean | void>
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

  // Conta quantos agentes atualmente marcados pertencem a outras equipes (excluindo a equipe atual)
  const movedAgentsCount = useMemo(() => {
    let count = 0
    for (const agentId of selectedIds) {
      const rawOther = otherTeamsByAgent[agentId] ?? []
      const otherTeams = rawOther.filter((name) => name !== team?.name)
      if (otherTeams.length > 0) {
        count += 1
      }
    }
    return count
  }, [selectedIds, otherTeamsByAgent, team?.name])

  const handleSave = async (): Promise<void> => {
    if (!team) return
    setSaving(true)
    try {
      const result = await onSave(team.id, selectedIds)
      // Se onSave retornar false, indica que houve erro e o diálogo não deve fechar
      if (result !== false) {
        onOpenChange(false)
      }
    } catch {
      // Se onSave rejeitar, o diálogo permanece aberto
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
            disabled={saving || filteredAgents.length === 0}
          >
            Selecionar todos
          </button>
          <button
            type="button"
            className="text-[13px] font-medium text-primary hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed transition-colors"
            onClick={handleClearSelection}
            disabled={saving || selectedIds.length === 0}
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

                const willBeMoved = isChecked && otherTeams.length > 0

                return (
                  <label
                    key={agent.id}
                    htmlFor={`agent-check-${agent.id}`}
                    className={cn(
                      'group flex items-center gap-3 px-4 min-h-16 py-2.5 border-b border-border last:border-b-0 select-none transition-colors hover:bg-muted/50',
                      isChecked ? 'bg-primary/[0.06]' : 'bg-transparent',
                      willBeMoved ? 'border-l-[3px] border-l-amber-500' : 'border-l-0',
                      saving ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                    )}
                  >
                    {/* 24px checkbox */}
                    <div className="flex items-center justify-center w-6 h-6 shrink-0">
                      <Checkbox
                        id={`agent-check-${agent.id}`}
                        checked={isChecked}
                        disabled={saving}
                        onCheckedChange={() => {
                          if (!saving) handleToggle(agent.id)
                        }}
                        className="h-5 w-5 rounded-[6px]"
                      />
                    </div>

                    {/* 36px avatar com iniciais */}
                    <div className="h-9 w-9 rounded-full bg-secondary text-primary font-heading font-semibold text-xs flex items-center justify-center shrink-0">
                      {getInitials(agent.name)}
                    </div>

                    {/* Nome Inter 600 14px, e-mail 13px muted-foreground, Badge informativo */}
                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                      <span className="font-sans font-semibold text-sm text-foreground truncate leading-snug">
                        {agent.name}
                      </span>
                      <span className="text-[13px] text-muted-foreground truncate leading-tight">
                        {agent.email}
                      </span>
                      {otherTeams.length > 0 && (
                        <div className="mt-1">
                          <span
                            key={isChecked ? 'moved' : 'also'}
                            className={cn(
                              'inline-flex items-center rounded-full px-2 py-[3px] text-[11px] font-semibold leading-normal pointer-events-none select-none transition-opacity duration-150 animate-in fade-in max-w-full',
                              isChecked
                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 gap-1.5'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {isChecked && (
                              <ArrowLeftRight
                                className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-400"
                                aria-hidden="true"
                              />
                            )}
                            <span className="break-words">
                              {isChecked
                                ? `Será movido de: ${otherTeams.join(', ')}`
                                : `Também em: ${otherTeams.join(', ')}`}
                            </span>
                          </span>
                        </div>
                      )}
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
    <div className="flex flex-col gap-3 w-full">
      {/* Aviso informativo quando pelo menos um agente marcado pertence a outra equipe */}
      <div
        className={cn(
          'grid transition-all duration-150 ease-out',
          movedAgentsCount > 0
            ? 'grid-rows-[1fr] opacity-100 mb-3'
            : 'grid-rows-[0fr] opacity-0 mb-0 pointer-events-none',
        )}
      >
        <div className="overflow-hidden">
          {movedAgentsCount > 0 && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[12px] bg-amber-500/15 border border-amber-500/30 px-4 py-3 text-[13px] text-foreground"
            >
              <ArrowLeftRight
                className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5"
                aria-hidden="true"
              />
              <p className="font-sans leading-relaxed flex-1">
                {movedAgentsCount === 1
                  ? '1 agente será movido de outra equipe e deixará de fazer parte dela.'
                  : `${movedAgentsCount} agentes serão movidos de outras equipes e deixarão de fazer parte delas.`}
              </p>
            </div>
          )}
        </div>
      </div>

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
