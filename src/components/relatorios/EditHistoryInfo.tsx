import React from 'react'
import { History } from 'lucide-react'

import { PUNCH_TYPE_LABELS } from '@/constants'
import type { Punch, PunchType } from '@/types'
import { formatTimeInTz } from '@/utils/punches'

export interface EditHistoryInfoProps {
  punch: Punch
}

export const EditHistoryInfo: React.FC<EditHistoryInfoProps> = ({ punch }) => {
  const hasPreviousEdit = Boolean(punch.editedAt || punch.editReason || punch.originalType)
  if (!hasPreviousEdit) return null

  const originalTypeLabel = punch.originalType
    ? (PUNCH_TYPE_LABELS[punch.originalType as PunchType] ?? punch.originalType)
    : null
  const originalTimeFormatted = punch.originalTimestamp
    ? formatTimeInTz(punch.originalTimestamp)
    : null

  return (
    <div className="pt-2.5 mt-2 border-t border-border/60 text-[12px] space-y-1.5 text-muted-foreground">
      <div className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-300">
        <History className="h-3.5 w-3.5 shrink-0" />
        <span>Histórico da marcação:</span>
      </div>
      {originalTypeLabel && (
        <div className="flex justify-between gap-2">
          <span>Tipo original:</span>
          <span className="font-medium text-foreground">{originalTypeLabel}</span>
        </div>
      )}
      {originalTimeFormatted && (
        <div className="flex justify-between gap-2">
          <span>Horário original:</span>
          <span className="font-medium tabular-nums text-foreground">{originalTimeFormatted}</span>
        </div>
      )}
      {punch.editReason && (
        <div className="flex flex-col gap-0.5 pt-0.5">
          <span>Motivo anterior:</span>
          <span className="font-sans italic text-foreground bg-background/50 p-2 rounded-[6px] border border-border/40">
            "{punch.editReason}"
          </span>
        </div>
      )}
    </div>
  )
}
