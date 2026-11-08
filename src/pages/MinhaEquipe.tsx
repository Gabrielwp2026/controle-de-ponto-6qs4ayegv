import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PlaceholderCard } from '@/components/layout/PlaceholderCard'

const MinhaEquipe: React.FC = () => {
  return (
    <div className="animate-page-enter">
      <PageHeader title="Minha Equipe" subtitle="Gerencie os membros e a escala da sua equipe." />
      <PlaceholderCard description="Nesta área você poderá acompanhar em tempo real quem está trabalhando, em intervalo, folga ou ausente." />
    </div>
  )
}

export default MinhaEquipe
