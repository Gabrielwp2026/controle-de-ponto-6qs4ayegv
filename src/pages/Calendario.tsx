import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PlaceholderCard } from '@/components/layout/PlaceholderCard'

const Calendario: React.FC = () => {
  return (
    <div className="animate-page-enter">
      <PageHeader title="Calendário" subtitle="Visualize seus dias, feriados e registros do mês." />
      <PlaceholderCard description="Nesta área você terá a visão mensal dos dias trabalhados, folgas, feriados nacionais e totais de horas acumuladas." />
    </div>
  )
}

export default Calendario
