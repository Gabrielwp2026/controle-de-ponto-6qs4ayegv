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
