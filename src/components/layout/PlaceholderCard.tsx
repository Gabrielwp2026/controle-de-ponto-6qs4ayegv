import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Sparkles } from 'lucide-react'

interface PlaceholderCardProps {
  description?: string
}

export const PlaceholderCard: React.FC<PlaceholderCardProps> = ({
  description = 'Esta funcionalidade será implementada nas próximas fases do projeto com persistência de dados em tempo real.',
}) => {
  return (
    <Card className="border-dashed border-2 border-border/80 bg-card/50 shadow-xs rounded-2xl overflow-hidden">
      <CardContent className="flex flex-col items-center justify-center text-center p-8 sm:p-12 md:p-16">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 border border-primary/20">
          <Sparkles className="h-7 w-7 stroke-[2]" />
        </div>
        <h3 className="font-heading font-semibold text-lg sm:text-xl text-foreground mb-2">
          Conteúdo em breve
        </h3>
        <p className="text-sm text-muted-foreground max-w-md leading-relaxed font-sans">
          {description}
        </p>
      </CardContent>
    </Card>
  )
}
