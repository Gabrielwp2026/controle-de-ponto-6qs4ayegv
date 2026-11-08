import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { toast } from 'sonner'
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react'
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
import { AuthError, changeOwnPassword } from '@/services/auth'

const NETWORK_MESSAGE = 'Não foi possível conectar. Tente novamente.'

const schema = z
  .object({
    currentPassword: z.string().min(1, { error: 'Informe a senha atual.' }),
    newPassword: z
      .string()
      .min(8, { error: 'A nova senha deve ter pelo menos 8 caracteres.' })
      .refine((value) => value.trim() !== '', {
        error: 'A nova senha deve ter pelo menos 8 caracteres.',
      }),
    confirmPassword: z.string().min(1, { error: 'Confirme a nova senha.' }),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    error: 'A nova senha deve ser diferente da senha atual.',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    error: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })

type FieldName = 'currentPassword' | 'newPassword' | 'confirmPassword'

type Passwords = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const EMPTY_PASSWORDS: Passwords = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

interface PasswordFieldProps {
  id: FieldName
  label: string
  placeholder: string
  value: string
  autoComplete?: string
  disabled: boolean
  error: string | null
  onChange: (value: string) => void
  onBlur: () => void
}

/** Campo de senha com botão mostrar/ocultar (aria-labels Mostrar/Ocultar senha). */
const PasswordField: React.FC<PasswordFieldProps> = ({
  id,
  label,
  placeholder,
  value,
  autoComplete,
  disabled,
  error,
  onChange,
  onBlur,
}) => {
  const [show, setShow] = useState(false)

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs font-semibold text-foreground/80">
        {label}
      </Label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className="pl-9 pr-11 h-11 min-h-[44px] rounded-xl bg-muted/30 border-border text-sm focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="button"
          onClick={() => setShow((prev) => !prev)}
          disabled={disabled}
          aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

const TrocarSenha: React.FC = () => {
  const { user, signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const [passwords, setPasswords] = useState<Passwords>(EMPTY_PASSWORDS)
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  })
  const [currentPasswordError, setCurrentPasswordError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const parsed = useMemo(() => schema.safeParse(passwords), [passwords])
  const isValid = parsed.success

  const fieldError = (field: FieldName): string | null => {
    if (field === 'currentPassword' && currentPasswordError) return currentPasswordError
    if (!touched[field] || parsed.success) return null
    const issue = parsed.error.issues.find((item) => item.path[0] === field)
    return issue ? issue.message : null
  }

  const goToRoleHome = (): void => {
    navigate(user ? (user.role === 'lideranca' ? '/relatorios' : '/meu-ponto') : '/', {
      replace: true,
    })
  }

  const signInAgain = async (email: string, password: string): Promise<void> => {
    try {
      await signIn(email, password)
      toast.success('Senha alterada com sucesso')
      goToRoleHome()
    } catch {
      signOut()
      toast.info('Senha alterada. Entre novamente.')
      navigate('/login', { replace: true })
    }
  }

  const submitChange = async (): Promise<void> => {
    if (!parsed.success || isSubmitting || !user) return

    setIsSubmitting(true)
    setCurrentPasswordError(null)
    try {
      await changeOwnPassword({
        userId: user.id,
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      })
      await signInAgain(user.email, parsed.data.newPassword)
    } catch (error: unknown) {
      setIsSubmitting(false)
      if (error instanceof AuthError && error.code === 'network') {
        toast.error(NETWORK_MESSAGE, {
          action: {
            label: 'Tentar novamente',
            onClick: () => {
              void submitChange()
            },
          },
        })
        return
      }
      if (error instanceof AuthError && error.code === 'invalid_credentials') {
        setCurrentPasswordError('Senha atual incorreta.')
        return
      }
      setCurrentPasswordError(
        error instanceof AuthError
          ? error.message
          : 'Não foi possível trocar a senha. Tente novamente.',
      )
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setTouched({ currentPassword: true, newPassword: true, confirmPassword: true })
    void submitChange()
  }

  return (
    <Card className="w-full border-border/80 shadow-md rounded-2xl bg-card">
      <CardHeader className="space-y-1.5 text-center pb-4">
        <CardTitle className="font-heading font-semibold text-2xl tracking-tight text-foreground">
          Crie uma nova senha
        </CardTitle>
        <CardDescription className="font-sans text-[15px] text-muted-foreground">
          Por segurança, você precisa trocar a senha temporária antes de continuar.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          <PasswordField
            id="currentPassword"
            label="Senha atual"
            placeholder="Senha temporária recebida"
            value={passwords.currentPassword}
            autoComplete="current-password"
            disabled={isSubmitting}
            error={fieldError('currentPassword')}
            onChange={(value) => {
              setCurrentPasswordError(null)
              setPasswords((prev) => ({ ...prev, currentPassword: value }))
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, currentPassword: true }))}
          />

          <PasswordField
            id="newPassword"
            label="Nova senha"
            placeholder="Mínimo de 8 caracteres"
            value={passwords.newPassword}
            autoComplete="new-password"
            disabled={isSubmitting}
            error={fieldError('newPassword')}
            onChange={(value) => setPasswords((prev) => ({ ...prev, newPassword: value }))}
            onBlur={() => setTouched((prev) => ({ ...prev, newPassword: true }))}
          />

          <PasswordField
            id="confirmPassword"
            label="Confirmar nova senha"
            placeholder="Repita a nova senha"
            value={passwords.confirmPassword}
            autoComplete="new-password"
            disabled={isSubmitting}
            error={fieldError('confirmPassword')}
            onChange={(value) => setPasswords((prev) => ({ ...prev, confirmPassword: value }))}
            onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
          />

          <Button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Salvar nova senha
          </Button>

          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => {
              signOut()
              navigate('/login', { replace: true })
            }}
            className="w-full min-h-[44px] rounded-xl font-semibold text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sair
          </Button>
        </CardContent>
      </form>

      <CardFooter className="justify-center pt-2 pb-6 border-t border-border/60">
        <p className="text-xs text-muted-foreground">Dúvidas? Fale com a liderança.</p>
      </CardFooter>
      {/* rodapé simples, mantém o padrão visual do /login */}
      <span className="sr-only">Formulário de troca de senha obrigatória</span>
    </Card>
  )
}

export default TrocarSenha
