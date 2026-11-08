import { Clock, Calendar, BarChart3, CheckCircle2, Users } from 'lucide-react'
import type { NavItem, PunchType, Role } from './types'

export const ROLE_LABELS: Record<Role, string> = {
  usuario: 'Usuário',
  lideranca: 'Liderança',
}

/** Rótulos em português dos tipos de batida (valores armazenados no backend). */
export const PUNCH_TYPE_LABELS: Record<PunchType, string> = {
  entrada: 'Entrada',
  saida: 'Saída',
  pausa_cafe: 'Pausa Café',
  ajuda_administrativa: 'Ajuda Administrativa',
  pessoal: 'Pessoal',
  almoco: 'Almoço',
  pausa_bh_plus: 'Pausa BH+',
}

/** Tipos de batida na ordem exibida na interface. */
export const PUNCH_TYPES: PunchType[] = [
  'entrada',
  'saida',
  'pausa_cafe',
  'ajuda_administrativa',
  'pessoal',
  'almoco',
  'pausa_bh_plus',
]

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
