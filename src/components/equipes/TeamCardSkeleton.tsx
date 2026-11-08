import React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

export const TeamCardSkeleton: React.FC = () => {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-border bg-card p-5 shadow-sm">
      {/* Barra de acento topo */}
      <Skeleton className="absolute top-0 left-0 right-0 h-1 rounded-none" />

      {/* Conteúdo superior */}
      <div className="space-y-3.5 pt-1">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-36 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>

        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4 rounded-sm" />
          <Skeleton className="h-4 w-24 rounded-md" />
        </div>

        <div className="space-y-1.5 py-1">
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-3/4 rounded" />
        </div>

        {/* Avatares sobrepostos skeleton */}
        <div className="flex items-center -space-x-2 pt-1">
          <Skeleton className="h-7 w-7 rounded-full ring-2 ring-card" />
          <Skeleton className="h-7 w-7 rounded-full ring-2 ring-card" />
          <Skeleton className="h-7 w-7 rounded-full ring-2 ring-card" />
        </div>
      </div>

      {/* Linha de ações separada por borda 1px */}
      <div className="mt-5 pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <Skeleton className="h-11 w-full sm:w-36 rounded-[10px]" />
          <Skeleton className="h-11 w-full sm:w-32 rounded-[10px]" />
        </div>
        <Skeleton className="h-11 w-11 rounded-[10px] self-end sm:self-auto shrink-0" />
      </div>
    </div>
  )
}

export const TeamsGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <TeamCardSkeleton key={i} />
      ))}
    </div>
  )
}
