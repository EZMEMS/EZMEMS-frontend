import { Component, type PropsWithChildren } from "react";

export class ErrorBoundary extends Component<PropsWithChildren> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (
      <p role="alert">Unable to load EZMEMS. Please refresh.</p>
    ) : (
      this.props.children
    );
  }
}
