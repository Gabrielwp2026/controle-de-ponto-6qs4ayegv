import React, { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState, LoadErrorState } from '@/components/aprovacoes/UsersAdminShared'
import { TeamCard } from '@/components/equipes/TeamCard'
import { TeamsGridSkeleton } from '@/components/equipes/TeamCardSkeleton'
import { CreateTeamDialog } from '@/components/equipes/CreateTeamDialog'
import { RenameTeamDialog } from '@/components/equipes/RenameTeamDialog'
import { ManageMembersDialog } from '@/components/equipes/ManageMembersDialog'
import {
  ApproveTeamDialog,
  DeleteTeamDialog,
  ReopenTeamDialog,
} from '@/components/equipes/TeamActionDialogs'

import { useAuth } from '@/hooks/use-auth'
import { teamsErrorMessage, useTeams } from '@/hooks/useTeams'
import type { Team } from '@/types'

const MinhaEquipe: React.FC = () => {
  const { user } = useAuth()
  const {
    state,
    teams,
    activeAgents,
    otherTeamsByAgent,
    refresh,
    createTeam,
    renameTeam,
    saveMembers,
    approveTeam,
    reopenTeam,
    deleteTeam,
  } = useTeams(user?.id)

  // Diálogos
  const [createOpen, setCreateOpen] = useState(false)
  const [editingMembersTeam, setEditingMembersTeam] = useState<Team | null>(null)
  const [renamingTeam, setRenamingTeam] = useState<Team | null>(null)
  const [approvingTeam, setApprovingTeam] = useState<Team | null>(null)
  const [reopeningTeam, setReopeningTeam] = useState<Team | null>(null)
  const [deletingTeam, setDeletingTeam] = useState<Team | null>(null)

  // 1. Criar equipe
  const handleCreateTeam = async (name: string): Promise<void> => {
    try {
      const created = await createTeam(name)
      toast.success('Equipe criada.')
      // Após criar, abre o diálogo Gerenciar membros da nova equipe
      setEditingMembersTeam(created)
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleCreateTeam(name)
          },
        },
      })
      throw error
    }
  }

  // 2. Renomear equipe
  const handleRenameTeam = async (teamId: string, name: string): Promise<void> => {
    try {
      await renameTeam(teamId, name)
      toast.success('Equipe renomeada.')
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleRenameTeam(teamId, name)
          },
        },
      })
      throw error
    }
  }

  // 3. Salvar membros
  const handleSaveMembers = async (teamId: string, memberIds: string[]): Promise<boolean> => {
    try {
      const result = await saveMembers(teamId, memberIds)
      if (result.movedCount > 0) {
        const movedText =
          result.movedCount === 1
            ? '1 agente movido de outra equipe.'
            : `${result.movedCount} agentes movidos de outras equipes.`
        toast.success(`Membros atualizados. ${movedText}`)
      } else {
        toast.success('Membros atualizados.')
      }
      return true
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleSaveMembers(teamId, memberIds)
          },
        },
      })
      return false
    }
  }

  // 4. Aprovar equipe
  const handleApproveTeam = async (teamId: string): Promise<void> => {
    try {
      await approveTeam(teamId)
      toast.success('Equipe aprovada.')
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleApproveTeam(teamId)
          },
        },
      })
      throw error
    }
  }

  // 5. Reabrir como rascunho
  const handleReopenTeam = async (teamId: string): Promise<void> => {
    try {
      await reopenTeam(teamId)
      toast.success('Equipe reaberta como rascunho.')
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleReopenTeam(teamId)
          },
        },
      })
      throw error
    }
  }

  // 6. Excluir equipe
  const handleDeleteTeam = async (teamId: string): Promise<void> => {
    try {
      await deleteTeam(teamId)
      toast.success('Equipe excluída.')
    } catch (error: unknown) {
      const msg = teamsErrorMessage(error)
      toast.error(msg, {
        action: {
          label: 'Repetir',
          onClick: () => {
            void handleDeleteTeam(teamId)
          },
        },
      })
      throw error
    }
  }

  // Sincroniza o editingMembersTeam quando o state de teams mudar
  const currentEditingTeam = editingMembersTeam
    ? teams.find((t) => t.id === editingMembersTeam.id) || editingMembersTeam
    : null

  return (
    <div className="animate-page-enter">
      {/* Header da página com espaçamento de 24px até a lista/conteúdo */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-heading font-semibold text-[22px] sm:text-[28px] text-foreground leading-tight tracking-tight">
              Minha Equipe
            </h1>
            <p className="font-sans font-normal text-sm text-muted-foreground mt-1 max-w-[560px] leading-relaxed">
              Monte seu time. Apenas equipes aprovadas aparecem nos relatórios.
            </p>
          </div>
          <div className="w-full sm:w-auto shrink-0">
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-12 w-full sm:w-auto font-semibold rounded-[12px] bg-primary text-primary-foreground px-5 shadow-sm hover:bg-primary/90 transition-colors"
            >
              <Plus className="mr-2 h-4 w-4 shrink-0" />
              Nova equipe
            </Button>
          </div>
        </div>
      </div>

      {/* Estados da Lista */}
      {state === 'loading' || state === 'idle' ? (
        <TeamsGridSkeleton count={4} />
      ) : state === 'error' ? (
        <div className="rounded-2xl border border-border bg-card p-6">
          <LoadErrorState
            description="Não foi possível carregar as equipes. Verifique sua conexão e tente novamente."
            onRetry={refresh}
          />
        </div>
      ) : teams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 flex flex-col items-center justify-center text-center py-12 px-6">
          {/* Círculo 72px com fundo secondary e ícone primary 48px */}
          <div className="h-[72px] w-[72px] rounded-full bg-secondary flex items-center justify-center mb-4 shrink-0">
            <Users className="h-12 w-12 text-primary" strokeWidth={1.75} />
          </div>
          <h3 className="font-heading font-semibold text-[18px] text-foreground leading-tight mb-1.5">
            Você ainda não tem equipes
          </h3>
          <p className="font-sans font-normal text-sm text-muted-foreground max-w-[380px] leading-relaxed">
            Crie sua primeira equipe e selecione os agentes que fazem parte dela.
          </p>
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-5 h-12 font-semibold rounded-[12px] bg-primary text-primary-foreground px-5 shadow-sm hover:bg-primary/90 transition-colors"
          >
            <Plus className="mr-2 h-4 w-4 shrink-0" />
            Nova equipe
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              activeAgents={activeAgents}
              onManageMembers={(target) => setEditingMembersTeam(target)}
              onApprove={(target) => setApprovingTeam(target)}
              onReopen={(target) => setReopeningTeam(target)}
              onRename={(target) => setRenamingTeam(target)}
              onDelete={(target) => setDeletingTeam(target)}
            />
          ))}
        </div>
      )}

      {/* Diálogos modais */}
      <CreateTeamDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreateTeam}
      />

      <RenameTeamDialog
        team={renamingTeam}
        open={Boolean(renamingTeam)}
        onOpenChange={(open) => {
          if (!open) setRenamingTeam(null)
        }}
        onSubmit={handleRenameTeam}
      />

      <ManageMembersDialog
        team={currentEditingTeam}
        open={Boolean(editingMembersTeam)}
        onOpenChange={(open) => {
          if (!open) setEditingMembersTeam(null)
        }}
        activeAgents={activeAgents}
        otherTeamsByAgent={otherTeamsByAgent}
        onSave={handleSaveMembers}
      />

      <ApproveTeamDialog
        team={approvingTeam}
        open={Boolean(approvingTeam)}
        onOpenChange={(open) => {
          if (!open) setApprovingTeam(null)
        }}
        onConfirm={handleApproveTeam}
      />

      <ReopenTeamDialog
        team={reopeningTeam}
        open={Boolean(reopeningTeam)}
        onOpenChange={(open) => {
          if (!open) setReopeningTeam(null)
        }}
        onConfirm={handleReopenTeam}
      />

      <DeleteTeamDialog
        team={deletingTeam}
        open={Boolean(deletingTeam)}
        onOpenChange={(open) => {
          if (!open) setDeletingTeam(null)
        }}
        onConfirm={handleDeleteTeam}
      />
    </div>
  )
}

export default MinhaEquipe
