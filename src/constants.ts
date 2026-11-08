import { Clock, Calendar, BarChart3, CheckCircle2, Users } from 'lucide-react'
import type { NavItem, Role } from './types'

/**
 * Papel ativo atual na aplicação (fundação visual - Fase 1).
 * Alterne entre "usuario" e "lideranca" para visualizar as diferentes rotas e navegações.
 * Na Fase 2 este valor virá do backend/autenticação.
 */
export const CURRENT_ROLE: Role = 'usuario'

export const NAV_ITEMS_USUARIO: NavItem[] = [
  {
    path: '/meu-ponto',
    label: 'Meu Ponto',
    icon: Clock,
    subtitle: 'Registre e acompanhe seus horários de trabalho.',
  },
  {
    path: '/calendario',
    label: 'Calendário',
    icon: Calendar,
    subtitle: 'Visualize seus dias, feriados e registros do mês.',
  },
]

export const NAV_ITEMS_LIDERANCA: NavItem[] = [
  {
    path: '/relatorios',
    label: 'Relatórios',
    icon: BarChart3,
    subtitle: 'Acompanhe horas, pendências e resumos da equipe.',
  },
  {
    path: '/aprovacoes',
    label: 'Aprovações',
    icon: CheckCircle2,
    subtitle: 'Valide solicitações e ajustes de ponto da equipe.',
  },
  {
    path: '/minha-equipe',
    label: 'Minha Equipe',
    icon: Users,
    subtitle: 'Gerencie os membros e a escala da sua equipe.',
  },
]

export const getNavItemsForRole = (role: Role): NavItem[] => {
  return role === 'lideranca' ? NAV_ITEMS_LIDERANCA : NAV_ITEMS_USUARIO
}

export const getDefaultRouteForRole = (role: Role): string => {
  return role === 'lideranca' ? '/relatorios' : '/meu-ponto'
}
