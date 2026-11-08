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
