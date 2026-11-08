import React from 'react'

interface PageHeaderProps {
  title: string
  subtitle: string
  action?: React.ReactNode
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
      <div>
        <h1 className="font-heading font-semibold text-2xl sm:text-3xl lg:text-[32px] tracking-tight text-foreground">
          {title}
        </h1>
        <p className="font-sans text-[15px] text-muted-foreground mt-1.5 leading-relaxed">
          {subtitle}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
