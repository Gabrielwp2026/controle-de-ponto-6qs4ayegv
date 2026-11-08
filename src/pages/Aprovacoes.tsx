import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PendingRequestsTab } from '@/components/aprovacoes/PendingRequestsTab'
import { UsersTab } from '@/components/aprovacoes/UsersTab'
import { useUsersAdmin } from '@/hooks/useUsersAdmin'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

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
    resetUserPasswordAction,
  } = useUsersAdmin()

  const isLoading = state === 'loading' || state === 'idle'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aprovações"
        subtitle="Gerencie solicitações de acesso e usuários do sistema."
        titleClassName="font-heading text-[22px] sm:text-[28px] font-semibold tracking-tight text-foreground leading-tight"
        subtitleClassName="font-sans text-sm text-muted-foreground mt-1 leading-relaxed"
      />

      <Tabs defaultValue="pendentes" className="space-y-6">
        <TabsList className="h-auto w-full sm:w-fit grid grid-cols-2 sm:inline-flex gap-1 rounded-xl bg-muted p-1">
          <TabsTrigger
            value="pendentes"
            className="min-h-[44px] rounded-lg gap-2 px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-soft"
          >
            Solicitações pendentes
            <span
              className={cn(
                'inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold leading-5',
                requests.length > 0
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              {requests.length}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="usuarios"
            className="min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-soft"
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
            onResetPassword={resetUserPasswordAction}
            onRetry={refresh}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default Aprovacoes
