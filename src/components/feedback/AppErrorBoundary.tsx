import React, { Component, ErrorInfo, ReactNode } from 'react';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { GlobalErrorScreen } from '@/features/error/screens/GlobalErrorScreen';
import { logger } from '@/core/lib/logger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class InternalErrorBoundary extends Component<Props & { onReset: () => void }, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('[AppErrorBoundary] Uncaught JS Error:', error, errorInfo);
  }

  private handleReset = () => {
    this.props.onReset();
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <GlobalErrorScreen
          title="Well, this is embarrassing"
          message="An unexpected issue occurred. Tap below to reset the application state."
          buttonLabel="Try Again"
          onRetry={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * 🛡️ Global App Error Boundary integrated with React Query's QueryErrorResetBoundary.
 * Uses GlobalErrorScreen for a unified, ultra-premium branded fallback UI.
 */
export const AppErrorBoundary: React.FC<Props> = ({ children, fallback }) => {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <InternalErrorBoundary onReset={reset} fallback={fallback}>
          {children}
        </InternalErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
};
