import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { PageSkeleton } from '@/components/layout/PageSkeleton'
import { getDefaultRouteForRole } from '@/constants'
import { useAuth } from '@/hooks/use-auth'
import type { Role } from '@/types'

/** Mostra o skeleton enquanto a sessão é restaurada, antes de qualquer rota. */
export const AuthGate: React.FC = () => {
  const { status } = useAuth()
  if (status === 'idle' || status === 'loading') return <PageSkeleton />
  return <Outlet />
}

/** Exige sessão; visitante é levado ao login. */
export const RequireAuth: React.FC = () => {
  const { status } = useAuth()
  if (status !== 'authenticated') return <Navigate to="/login" replace />
  return <Outlet />
}

interface RequireRoleProps {
  roles: Role[]
}

/** Libera a rota só para os papéis indicados; outro papel volta para a home do próprio papel. */
export const RequireRole: React.FC<RequireRoleProps> = ({ roles }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />
  }
  return <Outlet />
}

/** Login e cadastro: usuário já autenticado vai para a home do seu papel. */
export const GuestOnly: React.FC = () => {
  const { status, user } = useAuth()
  if (status === 'authenticated' && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />
  }
  return <Outlet />
}

/**
 * Força a troca da senha temporária: com mustChangePassword ativo, qualquer
 * rota leva a /trocar-senha (inclusive login e cadastro já autenticados).
 */
export const ForcePasswordChange: React.FC = () => {
  const { status, user } = useAuth()
  if (status === 'authenticated' && user?.mustChangePassword) {
    return <Navigate to="/trocar-senha" replace />
  }
  return <Outlet />
}

/**
 * /trocar-senha: só para autenticados com senha temporária pendente.
 * Sem sessão vai ao login; com a senha já trocada, para a home do papel.
 */
export const RequirePasswordChange: React.FC = () => {
  const { status, user } = useAuth()
  if (status !== 'authenticated' || !user) return <Navigate to="/login" replace />
  if (!user.mustChangePassword) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />
  }
  return <Outlet />
}

/** Raiz: redireciona para a home do papel, ou para o login. */
export const HomeRedirect: React.FC = () => {
  const { user } = useAuth()
  return <Navigate to={user ? getDefaultRouteForRole(user.role) : '/login'} replace />
}
