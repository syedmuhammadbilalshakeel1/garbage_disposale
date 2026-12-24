import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let displayMessage = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.operationType && parsed.error) {
        displayMessage = `Unable to complete ${parsed.operationType} on ${parsed.path || 'database'}: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: displayMessage };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F7F5] px-4">
          <div className="w-full max-w-md rounded-xl border border-[#DDE4DF] bg-white p-6 text-center">
            <h1 className="font-display text-xl font-bold text-[#122019]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#4E6056]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#0F6A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5234]"
            >
              Reload Saaf Karachi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
