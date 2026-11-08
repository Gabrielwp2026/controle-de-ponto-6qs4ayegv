import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import { SidebarNav } from './SidebarNav'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet'
import { ROLE_LABELS } from '@/constants'
import { useAuth } from '@/hooks/use-auth'

export const AppLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { user } = useAuth()

  const roleBadge = user ? ROLE_LABELS[user.role] : ''

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased">
      {/* Header fixo no topo */}
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-card/95 backdrop-blur-md border-b border-border shadow-xs">
        <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Lado esquerdo: Botão mobile + Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Botão de menu drawer no mobile (<1024px) */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="lg:hidden min-h-[44px] min-w-[44px] h-11 w-11 rounded-lg text-foreground hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label="Abrir menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 sm:w-80 p-0 flex flex-col bg-card border-r border-border"
              >
                <SheetHeader className="p-5 border-b border-border text-left">
                  <SheetTitle asChild>
                    <div>
                      <Logo iconSize="sm" />
                    </div>
                  </SheetTitle>
                  <SheetDescription className="text-xs text-muted-foreground pt-1">
                    Painel do {roleBadge}
                  </SheetDescription>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-4 py-4">
                  <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                    Navegação
                  </p>
                  <SidebarNav onItemClick={() => setMobileMenuOpen(false)} />
                </div>
                <div className="p-4 border-t border-border bg-muted/30">
                  <p className="text-xs text-muted-foreground font-medium text-center">
                    Versão 0.1 — fundação visual
                  </p>
                </div>
              </SheetContent>
            </Sheet>

            <Logo />
          </div>

          {/* Lado direito: Theme toggle + User menu */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border">
              Papel: {roleBadge}
            </span>
            <ThemeToggle />
            <div className="h-6 w-px bg-border mx-1 hidden sm:block" aria-hidden="true" />
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Corpo: Sidebar fixa em desktop (≥1024px) + Área de conteúdo principal */}
      <div className="pt-16 flex-1 flex">
        {/* Sidebar desktop */}
        <aside
          className="hidden lg:flex fixed top-16 bottom-0 left-0 w-[260px] flex-col justify-between border-r border-border bg-card/60 backdrop-blur-xs z-30 p-4"
          aria-label="Menu lateral"
        >
          <div className="flex flex-col gap-3">
            <div className="px-2 pt-1 pb-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground font-heading">
                Menu Principal
              </p>
            </div>
            <SidebarNav />
          </div>

          <div className="pt-4 border-t border-border/80">
            <div className="px-3 py-2.5 rounded-xl bg-muted/40 border border-border/50 text-center">
              <p className="text-xs text-muted-foreground font-medium">
                Versão 0.1 — fundação visual
              </p>
            </div>
          </div>
        </aside>

        {/* Área de conteúdo principal (com margem esquerda no desktop) */}
        <main className="flex-1 lg:pl-[260px] flex flex-col min-w-0" role="main" id="main-content">
          <div className="flex-1 w-full max-w-[1120px] mx-auto px-6 sm:px-8 lg:px-10 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
