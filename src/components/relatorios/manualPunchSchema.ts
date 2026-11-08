import { z } from 'zod'

import { isValidTimeHms } from '@/utils/timeTz'

export const manualPunchFormSchema = z.object({
  dateKey: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Informe uma data válida.' }),
  type: z.enum(
    [
      'entrada',
      'saida',
      'pausa_cafe',
      'ajuda_administrativa',
      'pessoal',
      'almoco',
      'pausa_bh_plus',
    ] as const,
    {
      message: 'Selecione o tipo de batida.',
    },
  ),
  timeHms: z
    .string()
    .trim()
    .refine((val) => isValidTimeHms(val), {
      message: 'Informe um horário válido no formato HH:mm:ss.',
    }),
  reason: z
    .string()
    .trim()
    .min(5, { message: 'Informe o motivo do lançamento.' })
    .max(200, { message: 'O motivo deve ter no máximo 200 caracteres.' }),
})

export type ManualPunchFormValues = z.infer<typeof manualPunchFormSchema>
