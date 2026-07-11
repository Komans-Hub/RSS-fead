import { Component, type ReactNode, type ErrorInfo } from 'react';
import styles from './ErrorBoundary.module.css';

interface Props {
  children: ReactNode;
  /** Optional label shown in the error UI, e.g. "Feed view" */
  context?: string;
}

interface State {
  error: Error | null;
}

/**
 * Class-based error boundary — the only React pattern that catches render
 * errors. Wrap any subtree that performs user-driven data work (feed parsing,
 * XML rendering, dynamic item lookups) so a single bad article or malformed
 * feed can't blank out the whole app.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In a real app you'd ship this to Sentry / Datadog / etc.
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    const { children, context = 'this section' } = this.props;

    if (!error) return children;

    return (
      <div className={styles.container} role="alert">
        <div className={styles.icon} aria-hidden>⚠️</div>
        <h2 className={styles.title}>Something went wrong in {context}</h2>
        <p className={styles.message}>
          {error.message || 'An unexpected error occurred.'}
        </p>
        <details className={styles.details}>
          <summary className={styles.summary}>Technical details</summary>
          <pre className={styles.stack}>{error.stack}</pre>
        </details>
        <button className={styles.retryBtn} onClick={this.handleReset}>
          Try again
        </button>
      </div>
    );
  }
}
