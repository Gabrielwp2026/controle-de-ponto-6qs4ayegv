import React, { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Calendar, Clock, Loader2, PlusCircle } from 'lucide-react'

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
      <DialogContent className="w-full h-full max-h-none sm:h-auto sm:max-h-[92vh] sm:max-w-[540px] flex flex-col p-0 rounded-none sm:rounded-[16px] border border-border bg-background shadow-xl overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-card text-left shrink-0">
          <div className="flex items-center gap-2 text-primary">
            <PlusCircle className="h-5 w-5" aria-hidden="true" />
            <DialogTitle className="font-heading font-semibold text-[20px] text-foreground">
              Lançar batida esquecida
            </DialogTitle>
          </div>
          <DialogDescription className="font-sans text-[14px] text-muted-foreground mt-1">
            Lance uma marcação esquecida pelo agente informando a data, horário e justificativa.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="rounded-[12px] bg-muted/60 border border-border/80 p-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[13px]">
              <span className="text-muted-foreground font-sans">Agente:</span>
              <span className="font-semibold text-foreground font-sans truncate">{agent.name}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[13px]">
              <span className="text-muted-foreground font-sans">E-mail:</span>
              <span className="font-medium text-foreground font-sans truncate">{agent.email}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="manual-punch-date"
              className="text-[13px] font-semibold text-foreground"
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
                className="h-11 min-h-[44px] rounded-[10px] bg-background border-border text-[14px] pl-10"
              />
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
            {dateError && (
              <p className="text-[12px] text-destructive flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{dateError}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="manual-punch-type"
              className="text-[13px] font-semibold text-foreground"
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
              <SelectTrigger id="manual-punch-type" className="h-11 min-h-[44px] rounded-[10px]">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {PUNCH_TYPES.map((type) => (
                  <SelectItem key={type} value={type} className="text-[14px] cursor-pointer">
                    {PUNCH_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {typeError && (
              <p className="text-[12px] text-destructive flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{typeError}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="manual-punch-time"
                className="text-[13px] font-semibold text-foreground"
              >
                Horário (HH:mm:ss) <span className="text-destructive">*</span>
              </Label>
              <span className="text-[11px] text-muted-foreground font-sans">America/Sao_Paulo</span>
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
                className="h-11 min-h-[44px] rounded-[10px] tabular-nums font-mono text-[14px] pl-10"
              />
              <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
            {timeError && (
              <p className="text-[12px] text-destructive flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{timeError}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="manual-punch-reason"
                className="text-[13px] font-semibold text-foreground"
              >
                Motivo do lançamento <span className="text-destructive">*</span>
              </Label>
              <span className="text-[11px] text-muted-foreground tabular-nums font-sans">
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
              className="resize-none rounded-[10px] text-[13px] p-3"
            />
            {reasonError && (
              <p className="text-[12px] text-destructive flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{reasonError}</span>
              </p>
            )}
          </div>

          <div className="rounded-[10px] bg-muted/60 border border-border p-3 text-[12px] text-muted-foreground leading-relaxed">
            Esta batida ficará marcada como lançamento manual e identificará você como responsável.
          </div>

          {backendError && (
            <div className="rounded-[10px] bg-destructive/10 border border-destructive/30 p-3 flex items-center gap-2 text-destructive text-[12px] font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{backendError}</span>
            </div>
          )}

          <DialogFooter className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-11 min-h-[44px] px-5 rounded-[12px] font-medium text-[14px]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              className="h-11 min-h-[44px] px-6 rounded-[12px] font-semibold text-[14px] gap-2"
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
