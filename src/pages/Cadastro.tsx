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
import { Lock, Mail, User, Info } from 'lucide-react'

const Cadastro: React.FC = () => {
  return (
    <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card">
      <CardHeader className="space-y-1.5 text-center pb-4">
        <CardTitle className="font-heading font-semibold text-2xl tracking-tight text-foreground">
          Criar acesso
        </CardTitle>
        <CardDescription className="font-sans text-[15px] text-muted-foreground">
          Crie sua conta para começar a usar o Controle de Ponto.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Aviso de Fase 1 */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-secondary/80 border border-border text-xs text-foreground/80">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            O cadastro será integrado na próxima fase com validação corporativa.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="nome" className="text-xs font-semibold text-foreground/80">
            Nome completo
          </Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="nome"
              type="text"
              placeholder="Maria da Silva"
              disabled
              className="pl-9 h-11 rounded-xl bg-muted/30 border-border text-sm opacity-80"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email-cadastro" className="text-xs font-semibold text-foreground/80">
            E-mail corporativo
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="email-cadastro"
              type="email"
              placeholder="maria.silva@empresa.com.br"
              disabled
              className="pl-9 h-11 rounded-xl bg-muted/30 border-border text-sm opacity-80"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password-cadastro" className="text-xs font-semibold text-foreground/80">
            Senha
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="password-cadastro"
              type="password"
              placeholder="Mínimo 8 caracteres"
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
          Criar conta
        </Button>
      </CardContent>

      <CardFooter className="flex flex-col items-center justify-center pt-2 pb-6 border-t border-border/60">
        <Link
          to="/login"
          className="text-sm font-medium text-primary hover:text-primary/90 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md p-1 min-h-[44px] flex items-center justify-center"
        >
          Já tem conta? Entrar
        </Link>
      </CardFooter>
    </Card>
  )
}

export default Cadastro
