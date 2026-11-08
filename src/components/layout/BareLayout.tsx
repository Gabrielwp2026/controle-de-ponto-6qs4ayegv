import React from 'react'
import { Outlet } from 'react-router-dom'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export const BareLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased relative">
      {/* Botão de alternar tema no canto superior direito */}
      <header className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8" role="main">
        <div className="w-full max-w-[420px] flex flex-col items-center gap-6 animate-page-enter">
          <div className="flex flex-col items-center text-center">
            <Logo iconSize="lg" />
          </div>

          <div className="w-full">
            <Outlet />
          </div>

          <footer className="text-center text-xs text-muted-foreground pt-2">
            Controle de Ponto — Fundação Visual 0.1
          </footer>
        </div>
      </main>
    </div>
  )
}
