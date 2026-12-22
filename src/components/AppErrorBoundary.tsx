import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export interface AppErrorBoundaryProps {
  children?: React.ReactNode;
  sectionName?: string;
  compact?: boolean;
  resetKey?: string | number;
  onFallbackAction?: () => void;
  fallbackActionLabel?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering issue.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(
      `[KnowIQ Boundary${this.props.sectionName ? `: ${this.props.sectionName}` : ''}]`,
      error,
      info.componentStack
    );
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const label = this.props.sectionName || 'This view';

    if (this.props.compact) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/35 bg-[var(--kq-surface)] p-5 text-center space-y-3"
        >
          <div className="w-9 h-9 mx-auto rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--kq-text)]">{label} paused</p>
            <p className="text-xs text-[var(--kq-muted)] mt-0.5">
              Tap reload to restore this challenge cleanly.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="kq-btn-primary px-4 py-1.5 text-xs inline-flex items-center gap-1.5 min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Try Again
            </button>
            {this.props.onFallbackAction && (
              <button
                type="button"
                onClick={this.props.onFallbackAction}
                className="kq-btn-secondary px-3.5 py-1.5 text-xs min-h-[38px]"
              >
                {this.props.fallbackActionLabel || 'Back'}
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="min-h-[240px] max-w-md mx-auto my-8 rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-surface)] p-6 text-center space-y-4"
      >
        <div className="w-11 h-11 mx-auto rounded-xl bg-[var(--kq-accent-soft)] text-[var(--kq-accent)] flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--kq-text)]">
            {label} hit a snag
          </h2>
          <p className="text-xs text-[var(--kq-muted)] leading-relaxed">
            Your streak and XP are safe on this device. Reload to jump right back in.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="kq-btn-primary px-5 py-2 text-sm inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Reload View
          </button>
          {this.props.onFallbackAction && (
            <button
              type="button"
              onClick={this.props.onFallbackAction}
              className="kq-btn-secondary px-4 py-2 text-sm"
            >
              {this.props.fallbackActionLabel || 'Go Home'}
            </button>
          )}
        </div>
      </div>
    );
  }
}
