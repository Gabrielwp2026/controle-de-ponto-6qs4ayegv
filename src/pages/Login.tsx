import React from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Lock, Mail, Info } from 'lucide-react'

const Login: React.FC = () => {
  return (
    <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card">
      <CardHeader className="space-y-1.5 text-center pb-4">
        <CardTitle className="font-heading font-semibold text-2xl tracking-tight text-foreground">
          Entrar
        </CardTitle>
        <CardDescription className="font-sans text-[15px] text-muted-foreground">
          Acesse sua conta para registrar seu ponto.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Aviso de Fase 1 */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-secondary/80 border border-border text-xs text-foreground/80">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            O login será implementado na próxima fase. Esta tela representa a fundação visual da
            aplicação.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-xs font-semibold text-foreground/80">
            E-mail
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              placeholder="seu.email@empresa.com.br"
              disabled
              className="pl-9 h-11 rounded-xl bg-muted/30 border-border text-sm opacity-80"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-semibold text-foreground/80">
              Senha
            </Label>
            <span className="text-xs text-muted-foreground cursor-not-allowed">Esqueceu?</span>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              disabled
              className="pl-9 h-11 rounded-xl bg-muted/30 border-border text-sm opacity-80"
            />
          </div>
        </div>

        <Button
          type="button"
          disabled
          className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm transition-transform opacity-75 cursor-not-allowed shadow-sm"
        >
          Entrar
        </Button>
      </CardContent>

      <CardFooter className="flex flex-col items-center justify-center pt-2 pb-6 border-t border-border/60">
        <Link
          to="/cadastro"
          className="text-sm font-medium text-primary hover:text-primary/90 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md p-1 min-h-[44px] flex items-center justify-center"
        >
          Não tem acesso? Criar conta
        </Link>
      </CardFooter>
    </Card>
  )
}

export default Login
