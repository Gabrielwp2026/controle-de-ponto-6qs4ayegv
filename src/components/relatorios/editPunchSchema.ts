import { z } from 'zod'

import { isValidTimeHms } from '@/utils/timeTz'

export const editPunchFormSchema = z.object({
  type: z.enum([
    'entrada',
    'saida',
    'pausa_cafe',
    'ajuda_administrativa',
    'pessoal',
    'almoco',
    'pausa_bh_plus',
  ] as const),
  timeHms: z
    .string()
    .trim()
    .refine((val) => isValidTimeHms(val), {
      message: 'Informe um horário válido no formato HH:mm:ss.',
    }),
  editReason: z
    .string()
    .trim()
    .min(5, { message: 'Informe o motivo da alteração.' })
    .max(200, { message: 'O motivo deve ter no máximo 200 caracteres.' }),
})

export type EditPunchFormValues = z.infer<typeof editPunchFormSchema>
