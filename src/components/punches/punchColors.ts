import type { PunchType } from '@/types'

/** Cores por tipo de batida conforme especificação:
 * - entrada: hsl(142 70% 40%) / dark: hsl(142 70% 48%)
 * - saida: hsl(0 72% 51%) / dark: hsl(0 72% 59%)
 * - pausa_cafe: hsl(32 95% 48%) / dark: hsl(32 95% 56%)
 * - ajuda_administrativa: hsl(270 70% 62%) / dark: hsl(270 70% 70%)
 * - pessoal: hsl(210 80% 52%) / dark: hsl(210 80% 60%)
 * - almoco: hsl(18 85% 52%) / dark: hsl(18 85% 60%)
 * - pausa_bh_plus: hsl(174 70% 36%) / dark: hsl(174 70% 44%)
 */
export interface PunchColorConfig {
  /** hsl string base */
  hsl: string
  /** hsl clareado em 8% para modo escuro */
  hslDark: string
  /** CSS inline variables para usar de forma reativa e compatível com Tailwind / CSS */
  solidVar: string
  bgVar: string
}

export const PUNCH_TYPE_COLORS: Record<
  PunchType,
  {
    solid: string
    solidDark: string
    bg15: string
    bgDark15: string
  }
> = {
  entrada: {
    solid: 'hsl(142 70% 40%)',
    solidDark: 'hsl(142 70% 48%)',
    bg15: 'hsl(142 70% 40% / 0.15)',
    bgDark15: 'hsl(142 70% 48% / 0.15)',
  },
  saida: {
    solid: 'hsl(0 72% 51%)',
    solidDark: 'hsl(0 72% 59%)',
    bg15: 'hsl(0 72% 51% / 0.15)',
    bgDark15: 'hsl(0 72% 59% / 0.15)',
  },
  pausa_cafe: {
    solid: 'hsl(32 95% 48%)',
    solidDark: 'hsl(32 95% 56%)',
    bg15: 'hsl(32 95% 48% / 0.15)',
    bgDark15: 'hsl(32 95% 56% / 0.15)',
  },
  ajuda_administrativa: {
    solid: 'hsl(270 70% 62%)',
    solidDark: 'hsl(270 70% 70%)',
    bg15: 'hsl(270 70% 62% / 0.15)',
    bgDark15: 'hsl(270 70% 70% / 0.15)',
  },
  pessoal: {
    solid: 'hsl(210 80% 52%)',
    solidDark: 'hsl(210 80% 60%)',
    bg15: 'hsl(210 80% 52% / 0.15)',
    bgDark15: 'hsl(210 80% 60% / 0.15)',
  },
  almoco: {
    solid: 'hsl(18 85% 52%)',
    solidDark: 'hsl(18 85% 60%)',
    bg15: 'hsl(18 85% 52% / 0.15)',
    bgDark15: 'hsl(18 85% 60% / 0.15)',
  },
  pausa_bh_plus: {
    solid: 'hsl(174 70% 36%)',
    solidDark: 'hsl(174 70% 44%)',
    bg15: 'hsl(174 70% 36% / 0.15)',
    bgDark15: 'hsl(174 70% 44% / 0.15)',
  },
}
