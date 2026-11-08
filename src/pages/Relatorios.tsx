import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PlaceholderCard } from '@/components/layout/PlaceholderCard'

const Relatorios: React.FC = () => {
  return (
    <div className="animate-page-enter">
      <PageHeader title="Relatórios" subtitle="Acompanhe horas, pendências e resumos da equipe." />
      <PlaceholderCard description="Nesta área líderes poderão gerar relatórios de horas extras, banco de horas, absenteísmo e exportações em PDF e planilha." />
    </div>
  )
}

export default Relatorios
