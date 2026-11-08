import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo)
  }

  private handleReload = () => {
    window.location.reload()
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center p-6 bg-background text-foreground">
          <Card className="w-full max-w-[420px] border-border shadow-lg rounded-2xl bg-card text-center">
            <CardContent className="p-8 sm:p-10 flex flex-col items-center">
              <div className="h-14 w-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-5 border border-destructive/20">
                <AlertTriangle className="h-7 w-7 stroke-[2.25]" />
              </div>

              <h1 className="font-heading font-semibold text-2xl text-foreground tracking-tight mb-2">
                Algo deu errado
              </h1>

              <p className="font-sans text-[15px] text-muted-foreground leading-relaxed mb-6">
                Tente recarregar a página para continuar.
              </p>

              <Button
                type="button"
                onClick={this.handleReload}
                className="w-full h-11 min-h-[44px] rounded-xl font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Recarregar</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}
