import { Component } from 'react';
import type { ReactNode } from 'react';

interface LoadBoundaryProps {
  /** Shown instead of the children once something below could not be loaded or drawn. */
  fallback: ReactNode;
  children: ReactNode;
}

/**
 * Keeps a page whose code could not be fetched (the connection dropped, or the app was updated while the tab stayed
 * open and the old file is gone) from blanking the whole window. A failed `lazy()` stays failed, so the fallback asks for a reload.
 */
export class LoadBoundary extends Component<LoadBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
