import React from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PlaceholderCard } from '@/components/layout/PlaceholderCard'

const MeuPonto: React.FC = () => {
  return (
    <div className="animate-page-enter">
      <PageHeader title="Meu Ponto" subtitle="Registre e acompanhe seus horários de trabalho." />
      <PlaceholderCard description="Nesta área você poderá bater ponto com geolocalização, visualizar seu espelho diário e solicitar ajustes de marcação." />
    </div>
  )
}

export default MeuPonto
