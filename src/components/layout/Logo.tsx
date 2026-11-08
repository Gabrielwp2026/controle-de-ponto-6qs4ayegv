import React from 'react'
import { Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getDefaultRouteForRole } from '@/constants'
import { useAuth } from '@/hooks/use-auth'

interface LogoProps {
  className?: string
  iconSize?: 'sm' | 'md' | 'lg'
}

export const Logo: React.FC<LogoProps> = ({ className = '', iconSize = 'md' }) => {
  const { user } = useAuth()
  const homePath = user ? getDefaultRouteForRole(user.role) : '/login'

  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  }

  const iconClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  }

  return (
    <Link
      to={homePath}
      className={`group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg py-1 px-1.5 -ml-1.5 transition-opacity hover:opacity-90 ${className}`}
      aria-label="Controle de Ponto - Página inicial"
    >
      <div
        className={`${sizeClasses[iconSize]} rounded-xl bg-primary/10 dark:bg-primary/20 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105`}
      >
        <Clock className={`${iconClasses[iconSize]} stroke-[2.25]`} />
      </div>
      <span className="font-heading font-semibold text-lg md:text-xl tracking-tight text-foreground">
        Controle de Ponto
      </span>
    </Link>
  )
}
