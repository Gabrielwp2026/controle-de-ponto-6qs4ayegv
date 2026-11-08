import React from 'react'
import type { LucideIcon } from 'lucide-react'

export type Role = 'usuario' | 'lideranca'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  subtitle?: string
}

export interface BreadcrumbItem {
  label: string
  path?: string
}

export type UserStatus = 'pendente' | 'ativo' | 'inativo'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  status: UserStatus
  /** Verdadeiro quando a pessoa entrou com senha temporária e precisa trocá-la. */
  mustChangePassword?: boolean
}

/** Resposta do endpoint de redefinição de senha (gerada pela liderança). */
export interface ResetPasswordResponse {
  userId: string
  temporaryPassword: string
}

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'

/** Tipos de batida armazenados na coleção punches. */
export type PunchType =
  | 'entrada'
  | 'saida'
  | 'pausa_cafe'
  | 'ajuda_administrativa'
  | 'pessoal'
  | 'almoco'
  | 'pausa_bh_plus'

/** Batida de ponto (coleção punches do PocketBase). */
export interface Punch {
  id: string
  userId: string
  type: PunchType
  /** Data/hora ISO gerada pelo servidor (horário do servidor, nunca do cliente). */
  timestamp: string
  /** Dia da batida no fuso America/Sao_Paulo (yyyy-MM-dd). */
  dateKey: string
  editedBy: string | null
  editedAt: string | null
  originalType: string | null
  originalTimestamp: string | null
  editReason: string | null
  isManual: boolean
  manualBy: string | null
  manualReason: string | null
}

/** Status de uma equipe. */
export type TeamStatus = 'rascunho' | 'aprovada'

/** Equipe de trabalho (coleção teams do PocketBase). */
export interface Team {
  id: string
  name: string
  leader: string
  members: string[]
  status: TeamStatus
  createdAt: string
}
