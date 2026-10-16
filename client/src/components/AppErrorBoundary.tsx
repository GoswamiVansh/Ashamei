import { Component, type ReactNode } from 'react';

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return (
      <main className="min-h-screen grid place-items-center p-8 bg-white text-teal-950">
        <div className="max-w-md text-center" role="alert">
          <h1 className="text-2xl font-bold mb-3">This page could not be loaded</h1>
          <p className="mb-6">Please reload to try again.</p>
          <button className="rounded-full bg-orange-500 text-teal-950 px-6 py-3 font-bold" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      </main>
    );
    return this.props.children;
  }
}
