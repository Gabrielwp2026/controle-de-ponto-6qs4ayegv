import React, { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Calendar, Clock, Info, Loader2, Plus } from 'lucide-react'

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
import type { PunchType, User } from '@/types'
import { getTodayDateKey } from '@/utils/punches'
import { compareTimeHms, getCurrentTimeInTz, isValidTimeHms } from '@/utils/timeTz'
import { manualPunchFormSchema } from './manualPunchSchema'

export interface CreateManualPunchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  agent: User | null
  startDateKey: string
  endDateKey: string
  initialDateKey?: string | null
  isSubmitting: boolean
  backendError?: string | null
  onSubmit: (params: {
    userId: string
    type: PunchType
    dateKey: string
    time: string
    reason: string
  }) => Promise<void>
}

export const CreateManualPunchDialog: React.FC<CreateManualPunchDialogProps> = ({
  open,
  onOpenChange,
  agent,
  startDateKey,
  endDateKey,
  initialDateKey,
  isSubmitting,
  backendError,
  onSubmit,
}) => {
  const todayKey = useMemo(() => getTodayDateKey(), [])
  const maxDateKey = useMemo(
    () => (endDateKey < todayKey ? endDateKey : todayKey),
    [endDateKey, todayKey],
  )
  const minDateKey = startDateKey

  const defaultDateKey = useMemo(() => {
    if (initialDateKey && initialDateKey >= minDateKey && initialDateKey <= maxDateKey) {
      return initialDateKey
    }
    return maxDateKey
  }, [initialDateKey, minDateKey, maxDateKey])

  const [dateInput, setDateInput] = useState<string>(defaultDateKey)
  const [selectedType, setSelectedType] = useState<PunchType | ''>('')
  const [timeInput, setTimeInput] = useState<string>('')
  const [reasonInput, setReasonInput] = useState<string>('')
  const [touched, setTouched] = useState({ date: false, type: false, time: false, reason: false })

  useEffect(() => {
    if (open) {
      setDateInput(defaultDateKey)
      setSelectedType('')
      setTimeInput('')
      setReasonInput('')
      setTouched({ date: false, type: false, time: false, reason: false })
    }
  }, [open, defaultDateKey])

  const isFutureDateTime = useMemo(() => {
    if (dateInput > todayKey) return true
    if (dateInput === todayKey && isValidTimeHms(timeInput)) {
      const currentTzTime = getCurrentTimeInTz()
      return compareTimeHms(timeInput, currentTzTime) > 0
    }
    return false
  }, [dateInput, todayKey, timeInput])

  const validationResult = useMemo(() => {
    return manualPunchFormSchema.safeParse({
      dateKey: dateInput,
      type: selectedType,
      timeHms: timeInput,
      reason: reasonInput,
    })
  }, [dateInput, selectedType, timeInput, reasonInput])

  const dateError = useMemo(() => {
    if (!touched.date) return null
    if (!dateInput) return 'Informe uma data.'
    if (dateInput < minDateKey || dateInput > maxDateKey) {
      return 'A data deve estar no período aplicado (máximo hoje).'
    }
    return null
  }, [touched.date, dateInput, minDateKey, maxDateKey])

  const typeError = useMemo(() => {
    if (!touched.type) return null
    if (!selectedType) return 'Selecione o tipo de batida.'
    return null
  }, [touched.type, selectedType])

  const timeError = useMemo(() => {
    if (!touched.time) return null
    if (!timeInput) return 'Informe o horário no formato HH:mm:ss.'
    if (!isValidTimeHms(timeInput)) return 'Informe um horário válido no formato HH:mm:ss.'
    if (isFutureDateTime) return 'O horário não pode estar no futuro.'
    return null
  }, [touched.time, timeInput, isFutureDateTime])

  const reasonError = useMemo(() => {
    if (!touched.reason) return null
    const trimmed = reasonInput.trim()
    if (trimmed.length < 5) return 'Informe o motivo do lançamento.'
    if (trimmed.length > 200) return 'O motivo deve ter no máximo 200 caracteres.'
    return null
  }, [touched.reason, reasonInput])

  const isValid = useMemo(() => {
    if (!validationResult.success) return false
    if (isFutureDateTime) return false
    if (dateInput < minDateKey || dateInput > maxDateKey) return false
    return true
  }, [validationResult, isFutureDateTime, dateInput, minDateKey, maxDateKey])

  const canSubmit = isValid && !isSubmitting

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ date: true, type: true, time: true, reason: true })
    if (!canSubmit || !agent || !selectedType) return

    await onSubmit({
      userId: agent.id,
      type: selectedType,
      dateKey: dateInput,
      time: timeInput.trim(),
      reason: reasonInput.trim(),
    })
  }

  if (!agent) return null

  return (
    <Dialog open={open} onOpenChange={(val) => !isSubmitting && onOpenChange(val)}>
      <DialogContent className="w-full h-full max-h-none sm:h-auto sm:max-h-[92vh] sm:max-w-[540px] flex flex-col p-0 rounded-none sm:rounded-[16px] border border-border bg-background shadow-xl overflow-hidden gap-0">
        <DialogHeader className="p-6 pb-5 border-b border-border bg-card text-left shrink-0">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/[0.12] text-primary mb-3">
            <Plus className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="font-heading font-semibold text-[20px] text-foreground leading-tight">
            Lançar batida esquecida
          </DialogTitle>
          <DialogDescription className="font-sans text-[14px] text-muted-foreground mt-1.5 leading-relaxed">
            Lance uma marcação esquecida pelo agente informando a data, horário e justificativa.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Caixa muted: Avatar + Nome do agente + E-mail */}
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
                    {agent.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Campo Data */}
            <div className="space-y-1.5">
              <Label
                htmlFor="manual-punch-date"
                className="font-sans font-medium text-[13px] text-foreground"
              >
                Data da batida <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="manual-punch-date"
                  type="date"
                  min={minDateKey}
                  max={maxDateKey}
                  value={dateInput}
                  onChange={(e) => {
                    setDateInput(e.target.value)
                    if (!touched.date) setTouched((prev) => ({ ...prev, date: true }))
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, date: true }))}
                  disabled={isSubmitting}
                  className="h-12 rounded-[12px] bg-background border border-border text-[14px] pl-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
              {dateError && (
                <p className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{dateError}</span>
                </p>
              )}
            </div>

            {/* Campo Tipo */}
            <div className="space-y-1.5">
              <Label
                htmlFor="manual-punch-type"
                className="font-sans font-medium text-[13px] text-foreground"
              >
                Tipo de batida <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedType}
                onValueChange={(val) => {
                  setSelectedType(val as PunchType)
                  if (!touched.type) setTouched((prev) => ({ ...prev, type: true }))
                }}
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id="manual-punch-type"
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
              {typeError && (
                <p className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{typeError}</span>
                </p>
              )}
            </div>

            {/* Campo Horário */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="manual-punch-time"
                  className="font-sans font-medium text-[13px] text-foreground"
                >
                  Horário (HH:mm:ss) <span className="text-destructive">*</span>
                </Label>
                <span className="text-[11px] text-muted-foreground font-sans">
                  Fuso America/Sao_Paulo (UTC-3)
                </span>
              </div>
              <div className="relative">
                <Input
                  id="manual-punch-time"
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
                />
                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
              {timeError && (
                <p className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{timeError}</span>
                </p>
              )}
            </div>

            {/* Campo Motivo */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="manual-punch-reason"
                  className="font-sans font-medium text-[13px] text-foreground"
                >
                  Motivo do lançamento <span className="text-destructive">*</span>
                </Label>
                <span
                  className={cn(
                    'text-[12px] tabular-nums font-sans',
                    reasonInput.length > 200
                      ? 'text-destructive font-semibold'
                      : 'text-muted-foreground',
                  )}
                >
                  {reasonInput.length}/200
                </span>
              </div>
              <Textarea
                id="manual-punch-reason"
                placeholder="Descreva o motivo do lançamento manual (mínimo 5 caracteres)..."
                value={reasonInput}
                onChange={(e) => {
                  setReasonInput(e.target.value)
                  if (!touched.reason) setTouched((prev) => ({ ...prev, reason: true }))
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, reason: true }))}
                disabled={isSubmitting}
                maxLength={200}
                rows={3}
                className="min-h-[96px] resize-none rounded-[12px] bg-background border border-border text-[13px] p-3.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              {reasonError && (
                <p className="text-[13px] text-destructive flex items-center gap-1.5 font-medium pt-0.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{reasonError}</span>
                </p>
              )}
            </div>

            {/* Aviso informativo de lançamento manual */}
            <div className="rounded-[12px] bg-primary/[0.08] border border-primary/20 px-4 py-3 flex items-start gap-2.5 text-foreground">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
              <p className="text-[13px] leading-relaxed">
                Esta batida ficará marcada como lançamento manual e identificará você como
                responsável.
              </p>
            </div>

            {backendError && (
              <div className="rounded-[12px] bg-destructive/10 border border-destructive/30 px-4 py-3 flex items-center gap-2 text-destructive text-[13px] font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{backendError}</span>
              </div>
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
              disabled={!canSubmit}
              className="w-full sm:w-auto h-12 px-6 rounded-[12px] font-semibold text-[14px] gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Lançando...</span>
                </>
              ) : (
                <span>Lançar batida</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
