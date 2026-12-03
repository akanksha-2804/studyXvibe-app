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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('studyXvibe ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
            <h1 className="font-display text-xl font-bold text-[#0F2442] dark:text-white mb-2">
              Something needs a refresh
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
              We hit an unexpected issue while loading this view. Your saved cloud work remains safe.
            </p>
            <div className="text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-slate-700 dark:text-slate-300 mb-5 break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-medium rounded-xl hover:bg-[#1752BA] transition-colors"
            >
              Reload studyXvibe
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
