import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PlaceholderCard } from '@/components/layout/PlaceholderCard'

const Aprovacoes: React.FC = () => {
  return (
    <div className="animate-page-enter">
      <PageHeader title="Aprovações" subtitle="Valide solicitações e ajustes de ponto da equipe." />
      <PlaceholderCard description="Nesta área a liderança poderá aprovar ou recusar solicitações de abono, horas extras e ajustes de ponto pendentes." />
    </div>
  )
}

export default Aprovacoes
