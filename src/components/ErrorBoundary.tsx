import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-gradient-to-br from-[#1f1436] via-[#5c234d] to-[#b86b77] p-6 text-[#fff6fa]">
          <div className="coquette-card-solid max-w-md rounded-3xl p-8 text-center">
            <h1 className="font-display text-3xl font-bold text-pink-200">Something Went Wrong</h1>
            <p className="mt-3 text-sm text-pink-100/85">
              {this.state.error.message || 'An unexpected error prevented the game from rendering.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-gradient-to-r from-pink-300 to-amber-200 px-6 py-2.5 text-sm font-bold text-[#2b0f27]"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
