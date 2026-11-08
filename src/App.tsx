import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppLayout } from '@/components/layout/AppLayout'
import { BareLayout } from '@/components/layout/BareLayout'
import { PageSkeleton } from '@/components/layout/PageSkeleton'
import { CURRENT_ROLE, getDefaultRouteForRole } from '@/constants'

// Lazy loading de todas as rotas
const MeuPonto = lazy(() => import('./pages/MeuPonto'))
const Calendario = lazy(() => import('./pages/Calendario'))
const Relatorios = lazy(() => import('./pages/Relatorios'))
const Aprovacoes = lazy(() => import('./pages/Aprovacoes'))
const MinhaEquipe = lazy(() => import('./pages/MinhaEquipe'))
const Login = lazy(() => import('./pages/Login'))
const Cadastro = lazy(() => import('./pages/Cadastro'))
const NotFound = lazy(() => import('./pages/NotFound'))

const App: React.FC = () => {
  const defaultRoute = getDefaultRouteForRole(CURRENT_ROLE)

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                {/* Redirecionamento da raiz conforme CURRENT_ROLE */}
                <Route path="/" element={<Navigate to={defaultRoute} replace />} />

                {/* Rotas com AppLayout (Header + Sidebar desktop + Sheet mobile) */}
                <Route element={<AppLayout />}>
                  {/* Rotas do papel Usuário */}
                  <Route path="/meu-ponto" element={<MeuPonto />} />
                  <Route path="/calendario" element={<Calendario />} />

                  {/* Rotas do papel Liderança */}
                  <Route path="/relatorios" element={<Relatorios />} />
                  <Route path="/aprovacoes" element={<Aprovacoes />} />
                  <Route path="/minha-equipe" element={<MinhaEquipe />} />
                </Route>

                {/* Rotas com BareLayout (sem header, sem sidebar, card centralizado + theme toggle) */}
                <Route element={<BareLayout />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/cadastro" element={<Cadastro />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
