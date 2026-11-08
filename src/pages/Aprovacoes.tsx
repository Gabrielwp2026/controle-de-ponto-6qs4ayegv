import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { PendingRequestsTab } from '@/components/aprovacoes/PendingRequestsTab'
import { UsersTab } from '@/components/aprovacoes/UsersTab'
import { useUsersAdmin } from '@/hooks/useUsersAdmin'
import { useAuth } from '@/hooks/use-auth'

export const Aprovacoes: React.FC = () => {
  const { user } = useAuth()
  const {
    state,
    requests,
    members,
    requestsError,
    membersError,
    pendingAction,
    refresh,
    approveUser,
    deactivateUser,
    reactivateUser,
    deleteUser,
  } = useUsersAdmin()

  const isLoading = state === 'loading' || state === 'idle'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aprovações"
        subtitle="Gerencie solicitações de acesso e usuários do sistema."
      />

      <Tabs defaultValue="pendentes" className="space-y-6">
        <TabsList className="rounded-xl p-1 h-auto w-full sm:w-fit grid grid-cols-2 sm:inline-flex gap-1 bg-muted">
          <TabsTrigger
            value="pendentes"
            className="min-h-[44px] rounded-lg gap-2 px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            Solicitações pendentes
            <Badge
              variant={requests.length > 0 ? 'default' : 'secondary'}
              className="rounded-full min-w-[20px] h-5 px-1.5 text-[11px] font-semibold"
            >
              {requests.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="usuarios"
            className="min-h-[44px] rounded-lg px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            Usuários
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pendentes" className="mt-0">
          <PendingRequestsTab
            requests={requests}
            requestsError={requestsError}
            isLoading={isLoading}
            pendingAction={pendingAction}
            onApprove={approveUser}
            onRefuse={deleteUser}
            onRetry={refresh}
          />
        </TabsContent>

        <TabsContent value="usuarios" className="mt-0">
          <UsersTab
            members={members}
            membersError={membersError}
            isLoading={isLoading}
            pendingAction={pendingAction}
            currentUserId={user?.id ?? null}
            onDeactivate={deactivateUser}
            onReactivate={reactivateUser}
            onDelete={deleteUser}
            onRetry={refresh}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default Aprovacoes
