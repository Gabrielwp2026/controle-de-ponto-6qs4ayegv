import React from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Compass } from 'lucide-react'
import { getDefaultRouteForRole } from '@/constants'
import { useAuth } from '@/hooks/use-auth'

const NotFound: React.FC = () => {
  const { user } = useAuth()
  const homeRoute = user ? getDefaultRouteForRole(user.role) : '/login'

  return (
    <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card text-center overflow-hidden">
      <CardContent className="p-8 sm:p-10 flex flex-col items-center">
        {/* Número 404 estilizado com gradiente primário */}
        <div className="relative mb-4">
          <span className="font-heading font-bold text-7xl sm:text-8xl tracking-tight bg-gradient-to-br from-primary via-accent to-primary bg-clip-text text-transparent select-none">
            404
          </span>
          <div className="absolute -bottom-2 -right-2 p-1.5 rounded-full bg-secondary text-primary border border-border">
            <Compass className="h-5 w-5 stroke-[2.25]" />
          </div>
        </div>

        <h1 className="font-heading font-semibold text-2xl sm:text-3xl text-foreground tracking-tight mb-2">
          Página não encontrada
        </h1>

        <p className="font-sans text-[15px] text-muted-foreground leading-relaxed max-w-sm mb-8">
          O endereço que você tentou acessar não existe ou foi movido.
        </p>

        <Button
          asChild
          className="w-full sm:w-auto h-11 min-h-[44px] px-6 rounded-xl font-heading font-semibold text-sm shadow-sm transition-transform active:scale-95"
        >
          <Link to={homeRoute} className="flex items-center gap-2 justify-center">
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar ao início</span>
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default NotFound
