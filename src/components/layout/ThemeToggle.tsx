import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/contexts/ThemeContext'
import { Button } from '@/components/ui/button'

interface ThemeToggleProps {
  className?: string
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar modo claro' : 'Alternar tema escuro'}
      className={`min-h-[44px] min-w-[44px] h-11 w-11 rounded-lg text-foreground/80 hover:text-foreground hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-transform active:scale-95 ${className}`}
    >
      <div className="relative h-5 w-5 flex items-center justify-center">
        <Sun
          className={`h-5 w-5 transition-all duration-200 transform ${
            isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100 text-amber-500'
          }`}
        />
        <Moon
          className={`absolute h-5 w-5 transition-all duration-200 transform ${
            isDark ? 'rotate-0 scale-100 opacity-100 text-primary' : '-rotate-90 scale-0 opacity-0'
          }`}
        />
      </div>
      <span className="sr-only">{isDark ? 'Ativar modo claro' : 'Alternar tema escuro'}</span>
    </Button>
  )
}
