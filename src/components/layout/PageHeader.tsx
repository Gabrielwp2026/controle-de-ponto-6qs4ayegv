import React from 'react'

interface PageHeaderProps {
  title: string
  subtitle: string
  action?: React.ReactNode
  className?: string
  titleClassName?: string
  subtitleClassName?: string
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  action,
  className,
  titleClassName,
  subtitleClassName,
}) => {
  return (
    <div className={className}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1
            className={
              titleClassName ??
              'text-2xl font-semibold tracking-tight text-foreground leading-tight'
            }
          >
            {title}
          </h1>
          <p className={subtitleClassName ?? 'text-sm text-muted-foreground mt-1 leading-relaxed'}>
            {subtitle}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  )
}
