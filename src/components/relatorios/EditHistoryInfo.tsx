import React from 'react'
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
    <div className="pt-3 mt-3 border-t border-dashed border-border text-[13px] space-y-1.5 text-muted-foreground">
      {originalTypeLabel && (
        <div className="flex items-center justify-between gap-2">
          <span className="font-sans font-semibold text-muted-foreground">Tipo original:</span>
          <span className="font-sans text-foreground">{originalTypeLabel}</span>
        </div>
      )}
      {originalTimeFormatted && (
        <div className="flex items-center justify-between gap-2">
          <span className="font-sans font-semibold text-muted-foreground">Horário original:</span>
          <span className="font-sans tabular-nums text-foreground">{originalTimeFormatted}</span>
        </div>
      )}
      {punch.editReason && (
        <div className="flex flex-col gap-1 pt-0.5">
          <span className="font-sans font-semibold text-muted-foreground">Motivo anterior:</span>
          <span className="font-sans italic text-foreground bg-background/60 p-2 rounded-[8px] border border-border/60 text-[13px] leading-relaxed">
            "{punch.editReason}"
          </span>
        </div>
      )}
    </div>
  )
}
