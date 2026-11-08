import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Role, UserStatus } from '@/types'

export const ROLE_BADGE_LABELS: Record<Role, string> = {
  usuario: 'Usuário',
  lideranca: 'Liderança',
}

export const STATUS_BADGE_LABELS: Record<UserStatus, string> = {
  pendente: 'Pendente',
  ativo: 'Ativo',
  inativo: 'Inativo',
}

/** Badge do nível de acesso (Usuario/Liderança). */
export const RoleBadge: React.FC<{ role: Role }> = ({ role }) => (
  <Badge variant="secondary" className="rounded-full text-[11px] font-medium w-fit">
    {ROLE_BADGE_LABELS[role]}
  </Badge>
)

/** Badge do status (Ativo/Inativo). */
export const StatusBadge: React.FC<{ status: UserStatus }> = ({ status }) => (
  <Badge
    variant={status === 'ativo' ? 'default' : 'outline'}
    className={cn(
      'rounded-full text-[11px] font-medium w-fit',
      status === 'ativo' && 'bg-primary/15 text-primary border-primary/30 hover:bg-primary/15',
      status === 'inativo' && 'text-muted-foreground border-border',
    )}
  >
    {STATUS_BADGE_LABELS[status]}
  </Badge>
)

/** Estado vazio centralizado com ícone, título e descrição. */
export const EmptyState: React.FC<{
  icon: React.ReactNode
  title: string
  description: string
}> = ({ icon, title, description }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 border border-primary/20">
      {icon}
    </div>
    <h3 className="font-heading font-semibold text-lg text-foreground mb-1.5">{title}</h3>
    <p className="text-sm text-muted-foreground max-w-sm leading-relaxed font-sans">
      {description}
    </p>
  </div>
)

/** Bloco de erro da carga inicial com botão Tentar novamente. */
export const LoadErrorState: React.FC<{
  description?: string
  onRetry: () => void
}> = ({ description = 'Não foi possível carregar os dados. Verifique sua conexão.', onRetry }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="h-12 w-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-4 border border-destructive/20">
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    </div>
    <h3 className="font-heading font-semibold text-lg text-foreground mb-1.5">Algo deu errado</h3>
    <p className="text-sm text-muted-foreground max-w-sm leading-relaxed font-sans mb-5">
      {description}
    </p>
    <Button
      type="button"
      variant="outline"
      onClick={onRetry}
      className="min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
    >
      Tentar novamente
    </Button>
  </div>
)

/** Skeletons no formato das linhas da lista de solicitações. */
export const RequestsSkeleton: React.FC = () => (
  <div className="space-y-3" aria-hidden="true">
    {Array.from({ length: 3 }).map((_, index) => (
      <div
        key={index}
        className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-4"
      >
        <div className="space-y-2 min-w-0">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-56" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="flex gap-2 shrink-0">
          <Skeleton className="h-10 w-24 rounded-xl" />
          <Skeleton className="h-10 w-24 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
)

/** Skeletons no formato das linhas da tabela/cards de usuários. */
export const MembersSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <div className="space-y-3" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-4"
      >
        <div className="space-y-2 min-w-0">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-52" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
)

/** Formata data/hora no padrão dd/MM/yyyy HH:mm. */
export function formatRequestDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}
