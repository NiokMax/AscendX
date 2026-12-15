import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#100d19] text-white flex items-center justify-center p-6">
          <div className="ax-surface rounded-2xl p-8 max-w-md w-full space-y-4 text-center">
            <p className="ax-kicker justify-center">AscendX Recovery</p>
            <h1 className="font-display text-3xl text-white">Something went wrong</h1>
            <p className="text-sm text-[#cfc8de] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ax-btn-primary px-5 py-2.5 rounded-lg text-sm cursor-pointer"
            >
              Reload AscendX
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
