import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-app)] flex flex-col items-center justify-center p-8 text-center">
          <div className="bg-[var(--card-bg)] rounded-[32px] p-8 max-w-sm w-full border border-[var(--card-border)] shadow-xl">
            <div className="bg-red-500/10 size-16 rounded-3xl flex items-center justify-center text-red-500 mx-auto mb-4">
              <span className="material-symbols-outlined text-4xl">error</span>
            </div>
            <h2 className="text-xl font-black text-[var(--text-main)] uppercase tracking-tight mb-2">
              Algo deu errado
            </h2>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6">
              O app encontrou um erro inesperado
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/';
              }}
              className="w-full bg-primary text-black h-12 rounded-2xl font-black uppercase tracking-widest text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
            >
              VOLTAR AO INÍCIO
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
