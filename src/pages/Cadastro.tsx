import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { toast } from 'sonner'
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react'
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

const CORPORATE_EMAIL_PATTERN = /^[a-z]+\.[a-z]+@wepink\.com\.br$/
const CORPORATE_EMAIL_MESSAGE = 'Use seu e-mail corporativo no formato nome.sobrenome@wepink.com.br'
const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'
const FALLBACK_MESSAGE = 'Não foi possível enviar o cadastro. Tente novamente.'

const cadastroSchema = z
  .object({
    name: z.string().trim().min(3, { error: 'O nome deve ter pelo menos 3 caracteres.' }),
    email: z.string().regex(CORPORATE_EMAIL_PATTERN, { error: CORPORATE_EMAIL_MESSAGE }),
    password: z.string().min(8, { error: 'A senha deve ter pelo menos 8 caracteres.' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })

type CadastroField = 'name' | 'email' | 'password' | 'confirmPassword'

const EMPTY_TOUCHED: Record<CadastroField, boolean> = {
  name: false,
  email: false,
  password: false,
  confirmPassword: false,
}

const Cadastro: React.FC = () => {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState<Record<CadastroField, boolean>>(EMPTY_TOUCHED)
  const [serverErrors, setServerErrors] = useState<Partial<Record<CadastroField, string>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const parsed = cadastroSchema.safeParse({ name, email, password, confirmPassword })
  const isValid = parsed.success

  const fieldError = (field: CadastroField): string | null => {
    if (serverErrors[field]) return serverErrors[field] ?? null
    if (!touched[field] || parsed.success) return null
    const issue = parsed.error.issues.find((item) => item.path[0] === field)
    return issue ? issue.message : null
  }

  const nameError = fieldError('name')
  const emailError = fieldError('email')
  const passwordError = fieldError('password')
  const confirmError = fieldError('confirmPassword')

  const touch = (field: CadastroField): void => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const changeField = (field: CadastroField, value: string): void => {
    setServerErrors((prev) => ({ ...prev, [field]: undefined }))
    if (field === 'name') setName(value)
    if (field === 'email') setEmail(value)
    if (field === 'password') setPassword(value)
    if (field === 'confirmPassword') setConfirmPassword(value)
  }

  const attemptSignUp = async (data: {
    name: string
    email: string
    password: string
  }): Promise<void> => {
    setSubmitError(null)
    setIsSubmitting(true)
    try {
      await signUp(data)
      setIsSubmitting(false)
      setSubmitted(true)
    } catch (error: unknown) {
      setIsSubmitting(false)
      if (error instanceof AuthError && error.code === 'email_taken') {
        setServerErrors({ email: 'Este e-mail já possui cadastro.' })
        return
      }
      if (error instanceof AuthError && error.code === 'network') {
        toast.error(NETWORK_MESSAGE, {
          action: {
            label: 'Tentar novamente',
            onClick: () => {
              void attemptSignUp(data)
            },
          },
        })
        return
      }
      setSubmitError(error instanceof AuthError ? error.message : FALLBACK_MESSAGE)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched({ name: true, email: true, password: true, confirmPassword: true })
    if (!parsed.success || isSubmitting) return
    void attemptSignUp({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
    })
  }

  if (submitted) {
    return (
      <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card animate-page-enter">
        <CardHeader className="space-y-1.5 text-center pb-4">
          <CardTitle className="font-heading font-semibold text-2xl tracking-tight text-foreground">
            Cadastro enviado
          </CardTitle>
          <CardDescription className="font-sans text-[15px] text-muted-foreground">
            Seu acesso foi solicitado e está aguardando aprovação da liderança. Você poderá entrar
            assim que for aprovado.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-col items-center justify-center pt-2 pb-6">
          <Button
            asChild
            className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Link to="/login">Voltar para o login</Link>
          </Button>
        </CardFooter>
      </Card>
    )
  }

  return (
    <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card">
      <CardHeader className="space-y-1.5 text-center pb-4">
        <CardTitle className="font-heading font-semibold text-2xl tracking-tight text-foreground">
          Criar acesso
        </CardTitle>
        <CardDescription className="font-sans text-[15px] text-muted-foreground">
          Solicite seu acesso ao Controle de Ponto.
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
            <Label htmlFor="nome" className="text-xs font-semibold text-foreground/80">
              Nome completo
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="nome"
                type="text"
                autoComplete="name"
                placeholder="Maria da Silva"
                value={name}
                disabled={isSubmitting}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? 'nome-error' : undefined}
                onChange={(event) => changeField('name', event.target.value)}
                onBlur={() => touch('name')}
                className="pl-9 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {nameError && (
              <p id="nome-error" className="text-xs text-destructive">
                {nameError}
              </p>
            )}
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
                autoComplete="email"
                placeholder="maria.silva@wepink.com.br"
                value={email}
                disabled={isSubmitting}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? 'email-cadastro-error' : 'email-cadastro-help'}
                onChange={(event) => changeField('email', event.target.value)}
                onBlur={() => touch('email')}
                className="pl-9 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {emailError ? (
              <p id="email-cadastro-error" className="text-xs text-destructive">
                {emailError}
              </p>
            ) : (
              <p id="email-cadastro-help" className="text-xs text-muted-foreground">
                Use o formato nome.sobrenome@wepink.com.br
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password-cadastro" className="text-xs font-semibold text-foreground/80">
              Senha
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password-cadastro"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                value={password}
                disabled={isSubmitting}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? 'password-cadastro-error' : undefined}
                onChange={(event) => changeField('password', event.target.value)}
                onBlur={() => touch('password')}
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
              <p id="password-cadastro-error" className="text-xs text-destructive">
                {passwordError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password" className="text-xs font-semibold text-foreground/80">
              Confirmar senha
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repita a senha"
                value={confirmPassword}
                disabled={isSubmitting}
                aria-invalid={confirmError ? true : undefined}
                aria-describedby={confirmError ? 'confirm-password-error' : undefined}
                onChange={(event) => changeField('confirmPassword', event.target.value)}
                onBlur={() => touch('confirmPassword')}
                className="pl-9 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {confirmError && (
              <p id="confirm-password-error" className="text-xs text-destructive">
                {confirmError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Criar acesso
          </Button>
        </CardContent>
      </form>

      <CardFooter className="flex flex-col items-center justify-center pt-2 pb-6 border-t border-border/60">
        <Link
          to="/login"
          className="text-sm font-medium text-primary hover:text-primary/90 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md p-1 min-h-[44px] flex items-center justify-center"
        >
          Já tenho acesso
        </Link>
      </CardFooter>
    </Card>
  )
}

export default Cadastro
