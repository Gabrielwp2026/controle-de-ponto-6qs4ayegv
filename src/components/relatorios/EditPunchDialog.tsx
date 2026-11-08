import React, { useEffect, useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, Clock, Loader2, Pencil } from 'lucide-react'

import { InitialsAvatar } from '@/components/aprovacoes/UsersAdminShared'
import { PUNCH_TYPE_COLORS } from '@/components/punches/punchColors'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PUNCH_TYPE_LABELS, PUNCH_TYPES } from '@/constants'
import { cn } from '@/lib/utils'
import type { Punch, PunchType, User } from '@/types'
import { formatDateKeyLong, formatTimeInTz, getTodayDateKey } from '@/utils/punches'
import {
  compareTimeHms,
  dateTimeInTzToUtcIso,
  getCurrentTimeInTz,
  isValidTimeHms,
} from '@/utils/timeTz'
import { EditHistoryInfo } from './EditHistoryInfo'
import { editPunchFormSchema } from './editPunchSchema'

export interface EditPunchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  punch: Punch | null
  agent: User | null
  dayPunches: Punch[]
  isSubmitting: boolean
  backendError?: string | null
  onSubmit: (params: {
    punchId: string
    type: PunchType
    timestampIso: string
    editReason: string
  }) => Promise<void>
}

export const EditPunchDialog: React.FC<EditPunchDialogProps> = ({
  open,
  onOpenChange,
  punch,
  agent,
  dayPunches,
  isSubmitting,
  backendError,
  onSubmit,
}) => {
  const [selectedType, setSelectedType] = useState<PunchType>('entrada')
  const [timeInput, setTimeInput] = useState<string>('')
  const [editReasonInput, setEditReasonInput] = useState<string>('')
  const [touched, setTouched] = useState<{ time: boolean; reason: boolean }>({
    time: false,
    reason: false,
  })

  // Horário inicial original no fuso
  const initialTimeHms = useMemo(() => {
    if (!punch) return '00:00:00'
    return formatTimeInTz(punch.timestamp)
  }, [punch])

  const initialType: PunchType = punch?.type ?? 'entrada'

  // Preenche o formulário quando o diálogo é aberto com uma nova batida
  useEffect(() => {
    if (open && punch) {
      setSelectedType(punch.type)
      setTimeInput(formatTimeInTz(punch.timestamp))
      setEditReasonInput('')
      setTouched({ time: false, reason: false })
    }
  }, [open, punch])

  // Validação do horário no futuro
  const isFutureTime = useMemo(() => {
    if (!punch) return false
    const todayKey = getTodayDateKey()
    if (punch.dateKey !== todayKey) {
      return false
    }
    if (!isValidTimeHms(timeInput)) {
      return false
    }
    const currentTzTime = getCurrentTimeInTz()
    return compareTimeHms(timeInput, currentTzTime) > 0
  }, [punch, timeInput])

  // Validação Zod
  const validationResult = useMemo(() => {
    return editPunchFormSchema.safeParse({
      type: selectedType,
      timeHms: timeInput,
      editReason: editReasonInput,
    })
  }, [selectedType, timeInput, editReasonInput])

  // Erros específicos
  const timeError = useMemo(() => {
    if (!touched.time && timeInput === initialTimeHms) return null
    if (!isValidTimeHms(timeInput)) {
      return 'Informe um horário válido no formato HH:mm:ss.'
    }
    if (isFutureTime) {
      return 'O horário não pode estar no futuro.'
    }
    return null
  }, [touched.time, timeInput, initialTimeHms, isFutureTime])

  const reasonError = useMemo(() => {
    if (!touched.reason) return null
    const trimmed = editReasonInput.trim()
    if (trimmed.length < 5) {
      return 'Informe o motivo da alteração.'
    }
    if (trimmed.length > 200) {
      return 'O motivo deve ter no máximo 200 caracteres.'
    }
    return null
  }, [touched.reason, editReasonInput])

  // Houve mudança no tipo ou horário?
  const hasChanges = useMemo(() => {
    if (!punch) return false
    const typeChanged = selectedType !== initialType
    const timeChanged = timeInput.trim() !== initialTimeHms
    return typeChanged || timeChanged
  }, [punch, selectedType, initialType, timeInput, initialTimeHms])

  // Formulário válido?
  const isValid = useMemo(() => {
    if (!validationResult.success) return false
    if (isFutureTime) return false
    return true
  }, [validationResult, isFutureTime])

  // Pode salvar?
  const canSave = hasChanges && isValid && !isSubmitting

  // Detecção de reordenação (aviso não-bloqueante)
  const isReordered = useMemo(() => {
    if (!punch || !isValidTimeHms(timeInput)) return false
    const otherPunches = dayPunches.filter((p) => p.id !== punch.id)
    if (otherPunches.length === 0) return false

    // Índice da batida original na ordem cronológica do dia
    const sortedOriginal = [...dayPunches].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    const originalIndex = sortedOriginal.findIndex((p) => p.id === punch.id)
    if (originalIndex === -1) return false

    // Novo timestamp hipotético
    const newTimestampIso = dateTimeInTzToUtcIso(punch.dateKey, timeInput.trim())

    // Simula a nova lista
    const simulated = [...otherPunches, { ...punch, timestamp: newTimestampIso }].sort((a, b) =>
      a.timestamp.localeCompare(b.timestamp),
    )

    const newIndex = simulated.findIndex((p) => p.id === punch.id)
    return newIndex !== originalIndex
  }, [punch, dayPunches, timeInput])

  if (!punch || !agent) {
    return null
  }

  const dateFormatted = formatDateKeyLong(punch.dateKey)
  const capitalizedDate = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1)

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ time: true, reason: true })

    if (!canSave) return

    const timestampIso = dateTimeInTzToUtcIso(punch.dateKey, timeInput.trim())
    await onSubmit({
      punchId: punch.id,
      type: selectedType,
      timestampIso,
      editReason: editReasonInput.trim(),
    })
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !isSubmitting && onOpenChange(val)}>
      <DialogContent className="w-full h-full max-h-none sm:h-auto sm:max-h-[92vh] sm:max-w-[540px] flex flex-col p-0 rounded-none sm:rounded-[16px] border border-border bg-background shadow-xl overflow-hidden gap-0">
        {/* Header */}
        <DialogHeader className="p-6 pb-5 border-b border-border bg-card text-left shrink-0">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/[0.12] text-primary mb-3">
            <Pencil className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="font-heading font-semibold text-[20px] text-foreground leading-tight">
            Alterar marcação
          </DialogTitle>
          <DialogDescription className="font-sans text-[14px] text-muted-foreground mt-1.5 leading-relaxed">
            Ajuste o tipo ou horário da batida. O motivo é obrigatório e fica registrado no
            histórico.
          </DialogDescription>
        </DialogHeader>

        {/* Form Body Scrollable */}
        <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Caixa muted: Avatar + Nome do agente + Data da batida */}
            <div className="rounded-[12px] bg-muted/70 border border-border/80 px-4 py-3">
              <div className="flex items-center gap-3">
                <InitialsAvatar
                  name={agent.name}
                  className="h-8 w-8 text-xs shrink-0 rounded-full bg-secondary text-primary font-semibold"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-sans font-semibold text-[14px] text-foreground truncate leading-tight">
                    {agent.name}
                  </p>
                  <p className="font-sans text-[13px] text-muted-foreground truncate leading-tight mt-0.5">
                    {capitalizedDate}
                  </p>
                </div>
              </div>

              {/* Histórico anterior se já foi editada (sob borda tracejada no mesmo bloco) */}
              <EditHistoryInfo punch={punch} />
            </div>

            {/* Campo Tipo */}
            <div className="space-y-1.5">
              <Label
                htmlFor="edit-punch-type"
                className="font-sans font-medium text-[13px] text-foreground"
              >
                Tipo de batida
              </Label>
              <Select
                value={selectedType}
                onValueChange={(val) => setSelectedType(val as PunchType)}
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id="edit-punch-type"
                  className="h-12 rounded-[12px] bg-background border border-border text-[14px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent className="rounded-[12px]">
                  {PUNCH_TYPES.map((type) => {
                    const dotColor = PUNCH_TYPE_COLORS[type]?.solid ?? 'hsl(var(--primary))'
                    return (
                      <SelectItem
                        key={type}
                        value={type}
                        className="text-[14px] cursor-pointer py-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                            aria-hidden="true"
                          />
                          <span>{PUNCH_TYPE_LABELS[type]}</span>
                        </div>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Campo Horário */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="edit-punch-time"
                  className="font-sans font-medium text-[13px] text-foreground"
                >
                  Horário (HH:mm:ss)
                </Label>
                <span className="text-[11px] text-muted-foreground font-sans">
                  Fuso America/Sao_Paulo (UTC-3)
                </span>
              </div>
              <div className="relative">
                <Input
                  id="edit-punch-time"
                  type="text"
                  placeholder="00:00:00"
                  value={timeInput}
                  onChange={(e) => {
                    setTimeInput(e.target.value)
                    if (!touched.time) setTouched((prev) => ({ ...prev, time: true }))
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, time: true }))}
                  disabled={isSubmitting}
                  maxLength={8}
                  className="h-12 rounded-[12px] bg-background border border-border tabular-nums font-mono text-[14px] pl-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-invalid={Boolean(timeError)}
                  aria-describedby={timeError ? 'edit-punch-time-error' : undefined}
                />
                <Clock
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
                  aria-hidden="true"
                />
              </div>
              {timeError ? (
                <p
                  id="edit-punch-time-error"
                  className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{timeError}</span>
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Informe o horário exato com horas, minutos e segundos. A data permanece
                  inalterada.
                </p>
              )}
            </div>

            {/* Aviso não-bloqueante de reordenação */}
            {isReordered && (
              <div className="rounded-[12px] bg-amber-500/15 border border-amber-500/30 px-4 py-3 flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
                <div className="text-[13px] leading-relaxed">
                  <span className="font-semibold block mb-0.5">Aviso de ordenação</span>
                  <span>
                    Esta alteração muda a ordem das batidas do dia. Confira o resultado após salvar.
                  </span>
                </div>
              </div>
            )}

            {/* Campo Motivo */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="edit-punch-reason"
                  className="font-sans font-medium text-[13px] text-foreground"
                >
                  Motivo da alteração <span className="text-destructive">*</span>
                </Label>
                <span
                  className={cn(
                    'text-[12px] tabular-nums font-sans',
                    editReasonInput.length > 200
                      ? 'text-destructive font-semibold'
                      : 'text-muted-foreground',
                  )}
                >
                  {editReasonInput.length}/200
                </span>
              </div>
              <Textarea
                id="edit-punch-reason"
                placeholder="Descreva o motivo do ajuste manual (mínimo 5 caracteres)..."
                value={editReasonInput}
                onChange={(e) => {
                  setEditReasonInput(e.target.value)
                  if (!touched.reason) setTouched((prev) => ({ ...prev, reason: true }))
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, reason: true }))}
                disabled={isSubmitting}
                maxLength={200}
                rows={3}
                className="min-h-[96px] resize-none rounded-[12px] bg-background border border-border text-[13px] p-3.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-invalid={Boolean(reasonError)}
                aria-describedby={reasonError ? 'edit-punch-reason-error' : undefined}
              />
              {reasonError ? (
                <p
                  id="edit-punch-reason-error"
                  className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{reasonError}</span>
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Ex.: Esquecimento de registrar saída para almoço; correção de fuso; etc.
                </p>
              )}
            </div>

            {/* Erro do backend inline caso exista */}
            {backendError && (
              <div className="rounded-[12px] bg-destructive/10 border border-destructive/30 px-4 py-3 flex items-center gap-2 text-destructive text-[13px] font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{backendError}</span>
              </div>
            )}

            {!hasChanges && (
              <p className="text-[11px] text-muted-foreground text-center italic">
                Altere o tipo ou o horário da marcação para habilitar o salvamento.
              </p>
            )}
          </div>

          {/* Footer fixo no mobile / alinhado à direita no desktop */}
          <DialogFooter className="sticky bottom-0 z-10 shrink-0 p-4 sm:p-6 border-t border-border bg-card flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-12 px-5 rounded-[12px] font-medium text-[14px]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!canSave}
              className="w-full sm:w-auto h-12 px-6 rounded-[12px] font-semibold text-[14px] gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <span>Salvar alteração</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
