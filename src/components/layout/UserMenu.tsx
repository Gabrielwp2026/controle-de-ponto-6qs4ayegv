import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, User, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ROLE_LABELS } from '@/constants'
import { useAuth } from '@/hooks/use-auth'

/** Iniciais do nome: primeira letra do primeiro e do último nome (ex.: "Maria da Silva" → "MS"). */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  const first = parts[0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : ''
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
}

export const UserMenu: React.FC = () => {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const name = user?.name ?? ''
  const initials = getInitials(name)

  const handleSignOut = (): void => {
    signOut()
    navigate('/login', { replace: true })
    toast.success('Você saiu do sistema.')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="min-h-[44px] h-11 px-2 gap-2 rounded-xl text-foreground hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-transform active:scale-95"
          aria-label="Menu do usuário"
        >
          <Avatar className="h-8 w-8 rounded-lg border border-primary/20 bg-primary/10 text-primary font-heading font-semibold text-xs">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline-block font-sans text-sm font-medium text-foreground/90 max-w-[120px] truncate">
            {name}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1.5 rounded-xl">
        <DropdownMenuLabel className="font-normal px-2.5 py-2">
          <div className="flex flex-col space-y-1.5">
            <p className="text-sm font-semibold leading-none font-heading text-foreground">
              {name}
            </p>
            <p className="text-xs leading-none text-muted-foreground break-all">{user?.email}</p>
            {user && (
              <Badge variant="secondary" className="w-fit rounded-full text-[11px] font-medium">
                {ROLE_LABELS[user.role]}
              </Badge>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />
        <DropdownMenuItem
          disabled
          className="flex items-center gap-2 px-2.5 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-60"
        >
          <User className="h-4 w-4" />
          <span>Meu perfil</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={handleSignOut}
          className="flex items-center gap-2 px-2.5 py-2 text-sm cursor-pointer min-h-[44px]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sair</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
