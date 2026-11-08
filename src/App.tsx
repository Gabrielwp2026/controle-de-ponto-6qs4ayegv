import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AppLayout } from '@/components/layout/AppLayout'
import { BareLayout } from '@/components/layout/BareLayout'
import { PageSkeleton } from '@/components/layout/PageSkeleton'
import {
  AuthGate,
  ForcePasswordChange,
  GuestOnly,
  HomeRedirect,
  RequireAuth,
  RequirePasswordChange,
  RequireRole,
} from '@/components/auth/RouteGuards'

// Lazy loading de todas as rotas
const MeuPonto = lazy(() => import('./pages/MeuPonto'))
const Calendario = lazy(() => import('./pages/Calendario'))
const Relatorios = lazy(() => import('./pages/Relatorios'))
const Aprovacoes = lazy(() => import('./pages/Aprovacoes'))
const MinhaEquipe = lazy(() => import('./pages/MinhaEquipe'))
const Login = lazy(() => import('./pages/Login'))
const Cadastro = lazy(() => import('./pages/Cadastro'))
const TrocarSenha = lazy(() => import('./pages/TrocarSenha'))
const NotFound = lazy(() => import('./pages/NotFound'))

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageSkeleton />}>
                <Routes>
                  {/* Sessão restaurada antes de qualquer rota (skeleton enquanto carrega) */}
                  <Route element={<AuthGate />}>
                    {/* Raiz redireciona para a home do papel (ou para /login) */}
                    <Route path="/" element={<HomeRedirect />} />

                    {/* Visitante: login e cadastro. Autenticado é levado para a home do papel */}
                    <Route element={<GuestOnly />}>
                      <Route element={<BareLayout />}>
                        <Route path="/login" element={<Login />} />
                        <Route path="/cadastro" element={<Cadastro />} />
                      </Route>
                    </Route>

                    {/* Troca obrigatória de senha: com mustChangePassword, qualquer rota leva aqui */}
                    <Route element={<RequirePasswordChange />}>
                      <Route element={<BareLayout />}>
                        <Route path="/trocar-senha" element={<TrocarSenha />} />
                      </Route>
                    </Route>

                    {/* Força o redirect para /trocar-senha em todas as demais rotas */}
                    <Route element={<ForcePasswordChange />}>
                      {/* Demais rotas exigem sessão */}
                      <Route element={<RequireAuth />}>
                        {/* Rotas com AppLayout (Header + Sidebar desktop + Sheet mobile) */}
                        <Route element={<AppLayout />}>
                          {/* Rotas do papel Usuário */}
                          <Route element={<RequireRole roles={['usuario']} />}>
                            <Route path="/meu-ponto" element={<MeuPonto />} />
                            <Route path="/calendario" element={<Calendario />} />
                          </Route>

                          {/* Rotas do papel Liderança */}
                          <Route element={<RequireRole roles={['lideranca']} />}>
                            <Route path="/relatorios" element={<Relatorios />} />
                            <Route path="/aprovacoes" element={<Aprovacoes />} />
                            <Route path="/minha-equipe" element={<MinhaEquipe />} />
                          </Route>
                        </Route>

                        {/* Rota não encontrada (sem header, sem sidebar) */}
                        <Route element={<BareLayout />}>
                          <Route path="*" element={<NotFound />} />
                        </Route>
                      </Route>
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
