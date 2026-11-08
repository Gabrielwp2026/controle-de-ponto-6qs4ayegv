/// Componente de MultiSelect de agentes com busca, checkboxes e contador.
import React, { useMemo, useState } from 'react'
import { Check, ChevronsUpDown, Search, Users, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { User } from '@/types'

export interface AgentMultiSelectProps {
  agents: User[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
}

export const AgentMultiSelect: React.FC<AgentMultiSelectProps> = ({
  agents,
  selectedIds,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return agents
    return agents.filter(
      (agent) => agent.name.toLowerCase().includes(q) || agent.email.toLowerCase().includes(q),
    )
  }, [agents, search])

  const toggleAgent = (id: string): void => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id))
    } else {
      onChange([...selectedIds, id])
    }
  }

  const handleSelectAll = (): void => {
    onChange(agents.map((a) => a.id))
  }

  const handleClear = (): void => {
    onChange([])
  }

  const buttonLabel = useMemo(() => {
    if (selectedIds.length === 0) {
      return 'Todos os agentes'
    }
    if (selectedIds.length === 1) {
      const found = agents.find((a) => a.id === selectedIds[0])
      return found ? found.name : '1 selecionado'
    }
    return `${selectedIds.length} selecionados`
  }, [selectedIds, agents])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || agents.length === 0}
          className="w-full h-12 flex items-center justify-between rounded-[12px] border border-border bg-background px-3 py-2 text-[14px] font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-shadow"
        >
          <span className="flex items-center gap-2 truncate">
            <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{buttonLabel}</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {selectedIds.length > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {selectedIds.length}
              </span>
            )}
            <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] sm:w-[360px] p-0 rounded-[12px]" align="start">
        <div className="p-2.5 border-b border-border flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground shrink-0 ml-1" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar agente..."
            className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-1 text-muted-foreground hover:text-foreground rounded"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="p-2 border-b border-border/60 flex items-center justify-between text-xs text-muted-foreground bg-muted/20">
          <span>{filteredAgents.length} encontrados</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-primary hover:underline font-medium"
            >
              Marcar todos
            </button>
            <span aria-hidden="true">•</span>
            <button
              type="button"
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="max-h-60 overflow-y-auto p-1.5 divide-y divide-border/40">
          {filteredAgents.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              Nenhum agente encontrado com este termo.
            </div>
          ) : (
            filteredAgents.map((agent) => {
              const isSelected = selectedIds.includes(agent.id)
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => toggleAgent(agent.id)}
                  className="w-full flex items-center justify-between p-2 rounded-lg text-left text-xs hover:bg-muted/40 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-foreground truncate">{agent.name}</div>
                    <div className="text-muted-foreground truncate text-[11px]">{agent.email}</div>
                  </div>
                  <div
                    className={`h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-border bg-background'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </button>
              )
            })
          )}
        </div>

        <div className="p-2 border-t border-border bg-muted/20 flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="h-9 px-4 text-xs rounded-[10px] font-semibold"
          >
            Pronto
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
