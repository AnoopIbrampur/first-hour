import { Component, createRef, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

type State = { failed: boolean };

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };
  private heading = createRef<HTMLHeadingElement>();

  componentDidUpdate() {
    this.heading.current?.focus();
  }

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-[47.5rem] p-6">
        <div className="rounded-sheet bg-sheet p-6 sm:p-10">
          <h1 ref={this.heading} tabIndex={-1} className="mb-4 text-[1.875rem]">This page did not load</h1>
          <p className="mb-6">Nothing you typed was sent anywhere. Try loading the page again.</p>
          <Button onClick={() => window.location.reload()}>Load the page again</Button>
        </div>
      </div>
    );
  }
}
