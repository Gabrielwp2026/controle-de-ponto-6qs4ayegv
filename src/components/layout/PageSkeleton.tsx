import React from 'react'

export const PageSkeleton: React.FC = () => {
  return (
    <div className="w-full flex flex-col gap-8 animate-skeleton-shimmer">
      {/* Skeleton do Header da página */}
      <div className="space-y-2.5">
        <div className="h-8 sm:h-9 w-48 sm:w-64 bg-muted rounded-xl" />
        <div className="h-4 w-72 sm:w-96 max-w-full bg-muted/70 rounded-lg" />
      </div>

      {/* Skeleton do Card de Conteúdo */}
      <div className="w-full h-80 sm:h-96 rounded-2xl bg-muted/40 border-2 border-dashed border-border flex flex-col items-center justify-center p-8 gap-4">
        <div className="h-14 w-14 rounded-2xl bg-muted/80" />
        <div className="h-5 w-40 bg-muted/80 rounded-lg" />
        <div className="h-4 w-64 max-w-full bg-muted/60 rounded-md" />
      </div>
    </div>
  )
}
