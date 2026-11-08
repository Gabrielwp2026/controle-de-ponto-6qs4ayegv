import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { toast } from 'sonner'
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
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
import { useAuth } from '@/hooks/use-auth'
import { AuthError } from '@/services/auth'

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.'
const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'

const loginSchema = z.object({
  email: z.email({ error: 'Informe um e-mail válido.' }),
  password: z.string().min(1, { error: 'Informe sua senha.' }),
})

type LoginField = 'email' | 'password'

const Login: React.FC = () => {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState<Record<LoginField, boolean>>({
    email: false,
    password: false,
  })
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const parsed = loginSchema.safeParse({ email, password })
  const isValid = parsed.success

  const fieldError = (field: LoginField): string | null => {
    if (!touched[field] || parsed.success) return null
    const issue = parsed.error.issues.find((item) => item.path[0] === field)
    return issue ? issue.message : null
  }

  const emailError = fieldError('email')
  const passwordError = fieldError('password')

  const attemptLogin = async (loginEmail: string, loginPassword: string): Promise<void> => {
    setSubmitError(null)
    setIsSubmitting(true)
    try {
      // Em caso de sucesso, o contexto muda para autenticado e a rota de login redireciona.
      await signIn(loginEmail, loginPassword)
    } catch (error: unknown) {
      setIsSubmitting(false)
      if (error instanceof AuthError && error.code === 'network') {
        toast.error(NETWORK_MESSAGE, {
          action: {
            label: 'Tentar novamente',
            onClick: () => {
              void attemptLogin(loginEmail, loginPassword)
            },
          },
        })
        return
      }
      if (error instanceof AuthError) {
        setSubmitError(error.message)
        return
      }
      setSubmitError(INVALID_CREDENTIALS_MESSAGE)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched({ email: true, password: true })
    if (!parsed.success || isSubmitting) return
    void attemptLogin(parsed.data.email, parsed.data.password)
  }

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

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 text-sm text-destructive"
            >
              {submitError}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email" className="text-xs font-semibold text-foreground/80">
              E-mail
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu.email@wepink.com.br"
                value={email}
                disabled={isSubmitting}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? 'email-error' : undefined}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                className="pl-9 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {emailError && (
              <p id="email-error" className="text-xs text-destructive">
                {emailError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-xs font-semibold text-foreground/80">
              Senha
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha"
                value={password}
                disabled={isSubmitting}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? 'password-error' : undefined}
                onChange={(event) => setPassword(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                className="pl-9 pr-11 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordError && (
              <p id="password-error" className="text-xs text-destructive">
                {passwordError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Entrar
          </Button>
        </CardContent>
      </form>

      <CardFooter className="flex flex-col items-center justify-center pt-2 pb-6 border-t border-border/60">
        <Link
          to="/cadastro"
          className="text-sm font-medium text-primary hover:text-primary/90 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md p-1 min-h-[44px] flex items-center justify-center"
        >
          Criar acesso
        </Link>
      </CardFooter>
    </Card>
  )
}

export default Login
