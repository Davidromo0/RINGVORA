import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  resetNonce: number;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    resetNonce: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado de renderizado.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[RingVora GM ErrorBoundary]', error, info.componentStack);
  }

  private handleRetry = () => {
    this.setState((prev) => ({
      hasError: false,
      errorMessage: '',
      resetNonce: prev.resetNonce + 1,
    }));
  };

  private handleReturnToMenu = () => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    this.setState((prev) => ({
      hasError: false,
      errorMessage: '',
      resetNonce: prev.resetNonce + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl bg-[#141923] border border-red-500/35 p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-red-400">
                Recuperación de Emergencia
              </div>
              <h1 className="font-display text-2xl font-extrabold text-white">
                Ocurrió un error inesperado en RingVora GM
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                La interfaz encontró un fallo inesperado, pero todas tus partidas guardadas siguen intactas.
              </p>
            </div>
            {this.state.errorMessage && (
              <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 text-xs text-slate-400 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-sm font-bold cursor-pointer transition-colors"
              >
                Reintentar
              </button>
              <button
                type="button"
                onClick={this.handleReturnToMenu}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                Volver al menú
              </button>
            </div>
          </div>
        </div>
      );
    }

    return <React.Fragment key={this.state.resetNonce}>{this.props.children}</React.Fragment>;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);

