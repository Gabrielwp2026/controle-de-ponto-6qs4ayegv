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
  <Badge
    variant="secondary"
    className={cn(
      'rounded-full w-fit px-2.5 py-1 text-xs font-semibold border-transparent',
      role === 'lideranca' ? 'bg-accent/15 text-accent' : 'bg-secondary text-primary',
    )}
  >
    {ROLE_BADGE_LABELS[role]}
  </Badge>
)

/** Badge do status (Ativo/Inativo). */
export const StatusBadge: React.FC<{ status: UserStatus }> = ({ status }) => (
  <Badge
    variant="outline"
    className={cn(
      'rounded-full w-fit px-2.5 py-1 text-xs font-semibold',
      status === 'ativo'
        ? 'border-transparent bg-[hsl(145_63%_49%)]/15 text-[hsl(145_63%_32%)] dark:bg-[hsl(145_63%_49%)]/20 dark:text-[hsl(145_55%_62%)]'
        : 'border-transparent bg-muted text-muted-foreground',
    )}
  >
    {STATUS_BADGE_LABELS[status]}
  </Badge>
)

/** Avatar circular com as iniciais do nome (fundo secundário, texto primário). */
export const InitialsAvatar: React.FC<{ name: string; className?: string }> = ({
  name,
  className,
}) => {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-full bg-secondary font-heading text-sm font-semibold text-primary',
        className,
      )}
    >
      {initials || '—'}
    </div>
  )
}

/** Estado vazio centralizado com ícone, título e descrição. */
export const EmptyState: React.FC<{
  icon: React.ReactNode
  title: string
  description: string
}> = ({ icon, title, description }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6">
    <div className="h-[72px] w-[72px] rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
      <span className="flex h-12 w-12 items-center justify-center [&_svg]:h-12 [&_svg]:w-12">
        {icon}
      </span>
    </div>
    <h3 className="font-heading text-[18px] font-semibold leading-tight text-foreground mb-1.5">
      {title}
    </h3>
    <p className="font-sans text-sm text-muted-foreground max-w-sm leading-relaxed">
      {description}
    </p>
  </div>
)

/** Bloco de erro da carga inicial com botão Tentar novamente. */
export const LoadErrorState: React.FC<{
  description?: string
  onRetry: () => void
}> = ({ description = 'Não foi possível carregar os dados. Verifique sua conexão.', onRetry }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6">
    <div className="h-[72px] w-[72px] rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
      <svg
        className="h-12 w-12 p-2.5"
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
    <h3 className="font-heading text-[18px] font-semibold leading-tight text-foreground mb-1.5">
      Algo deu errado
    </h3>
    <p className="font-sans text-sm text-muted-foreground max-w-sm leading-relaxed mb-5">
      {description}
    </p>
    <Button
      type="button"
      variant="outline"
      onClick={onRetry}
      className="h-11 min-h-[44px] rounded-xl font-semibold text-sm focus-visible:ring-2 focus-visible:ring-ring"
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
        className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-card p-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Skeleton className="h-10 w-10 rounded-full shrink-0" />
          <div className="space-y-2 min-w-0">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Skeleton className="h-11 w-24 rounded-xl" />
          <Skeleton className="h-11 w-24 rounded-xl" />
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
        className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-card p-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Skeleton className="h-10 w-10 rounded-full shrink-0" />
          <div className="space-y-2 min-w-0">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-52" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
    ))}
  </div>
)

/** Ícone de alerta dentro de um círculo destrutivo de 12%, para confirmações destrutivas. */
export const DestructiveAlertIcon: React.FC = () => (
  <div className="mx-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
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
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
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
