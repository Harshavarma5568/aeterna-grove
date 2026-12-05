import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { error: Error | null; }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('UI error:', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;
    return (
      <div role="alert" className="mx-auto my-24 max-w-md rounded-3xl bg-white p-8 text-center shadow-lift">
        <h2 className="text-2xl font-semibold text-forest">This section could not load</h2>
        <p className="mt-2 text-sm text-charcoal/70">{this.state.error.message}</p>
        <button className="btn-forest mt-6" onClick={() => this.setState({ error: null })}>Try again</button>
      </div>
    );
  }
}
