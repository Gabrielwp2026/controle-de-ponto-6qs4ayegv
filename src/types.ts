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
}

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'
