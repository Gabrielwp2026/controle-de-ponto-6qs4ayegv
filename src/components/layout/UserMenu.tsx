import React from 'react'
import { ChevronDown, User, LogOut } from 'lucide-react'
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

export const UserMenu: React.FC = () => {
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
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">CP</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline-block font-sans text-sm font-medium text-foreground/90 max-w-[120px] truncate">
            Colaborador
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1.5 rounded-xl">
        <DropdownMenuLabel className="font-normal px-2.5 py-2">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold leading-none font-heading text-foreground">
              Colaborador
            </p>
            <p className="text-xs leading-none text-muted-foreground">colaborador@empresa.com.br</p>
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
          disabled
          className="flex items-center gap-2 px-2.5 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span>Sair</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
