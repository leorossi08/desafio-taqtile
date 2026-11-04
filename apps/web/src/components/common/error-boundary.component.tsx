import { Button } from '@atomic/atm.button';
import { Body, H1 } from '@atomic/atm.typography';
import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          className="mx-auto my-xl max-w-[500px] rounded-[8px] border border-feedback-danger/30 bg-feedback-danger/10 p-lg text-center">
          <span className="mb-md block text-4xl">⚠️</span>
          <H1 className="font-secondary text-2xl font-bold text-feedback-danger mb-xs">Algo deu errado na Guilda</H1>
          <Body className="text-sm text-tinta-2 mb-md">
            {this.state.error?.message || 'Ocorreu um erro inesperado ao processar a aventura.'}
          </Body>
          <Button variant="cta" onClick={this.handleReset}>
            Tentar novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
