import React from 'react'
import { NavLink } from 'react-router-dom'
import { getNavItemsForRole } from '@/constants'
import { useAuth } from '@/hooks/use-auth'

interface SidebarNavProps {
  onItemClick?: () => void
  className?: string
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ onItemClick, className = '' }) => {
  const { user } = useAuth()
  const navItems = user ? getNavItemsForRole(user.role) : []

  return (
    <nav className={`flex flex-col gap-2 ${className}`} aria-label="Navegação principal">
      {navItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onItemClick}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 px-3.5 py-3 rounded-xl min-h-[44px] text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                isActive
                  ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary font-semibold shadow-sm'
                  : 'text-foreground/75 hover:text-foreground hover:bg-muted/80'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex items-center justify-center h-8 w-8 rounded-lg shrink-0 transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground group-hover:text-foreground group-hover:bg-background'
                  }`}
                >
                  <Icon className="h-4 w-4 stroke-[2.25]" />
                </span>
                <span className="truncate tracking-tight">{item.label}</span>
                {isActive && (
                  <span
                    className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                )}
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
