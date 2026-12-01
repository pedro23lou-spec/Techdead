import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class GameErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro capturado pela camada de segurança do jogo:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[100dvh] w-screen bg-[#435B35] flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#F1EDE4] border-2 border-[#1B241B] rounded-2xl shadow-xl p-5 text-center">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#1B241B]">
              Ops! Algo inesperado aconteceu
            </h2>
            <p className="text-xs text-slate-700 mt-1 mb-4">
              Ocorreu uma falha temporária de interface. Você pode retomar a partida sem perder seu progresso salvo.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="w-full py-2.5 rounded-xl bg-[#35605A] hover:bg-[#2B4F4A] text-white font-display text-sm font-bold flex items-center justify-center gap-2 border-2 border-[#1B241B] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retomar Partida</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
