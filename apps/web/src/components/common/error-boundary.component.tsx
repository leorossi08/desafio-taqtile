import { Button } from '@atomic/atm.button';
import { Body, H1 } from '@atomic/atm.typography';
import { recordTelemetryEvent, shortRef } from '@core/telemetry/logger';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { style } from './error-boundary.component.style';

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
    recordTelemetryEvent({
      event: 'ui.error',
      message: error.message,
      requestId: (error as { requestId?: string }).requestId,
      componentStack: errorInfo.componentStack?.slice(0, 300),
    });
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

      const classes = style();

      return (
        <div role="alert" className={classes.container()}>
          <span className={classes.icon()}>⚠️</span>
          <H1 className={classes.title()}>Algo deu errado na Guilda</H1>
          <Body className={classes.message()}>
            {this.state.error?.message || 'Ocorreu um erro inesperado ao processar a aventura.'}
          </Body>
          {shortRef((this.state.error as { requestId?: string } | null)?.requestId) && (
            <Body className={classes.message()}>
              Ref: {shortRef((this.state.error as { requestId?: string }).requestId)}
            </Body>
          )}
          <Button variant="cta" onClick={this.handleReset}>
            Tentar novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
