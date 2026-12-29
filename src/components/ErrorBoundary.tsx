import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Prevents full white-screen crashes: any uncaught render error is shown as a
 * readable panel with the message, so issues can be debugged instead of a blank page.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Surface the stack in the browser console for debugging.
    console.error("KrushiMitra render error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4">
          <div className="card max-w-lg space-y-3 p-8 text-center">
            <h1 className="text-xl font-extrabold text-brand">Something went wrong</h1>
            <p className="text-sm text-slate-500">{this.state.error.message}</p>
            <button type="button" className="btn-green" onClick={() => window.location.reload()}>
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
