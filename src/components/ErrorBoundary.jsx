import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
    // You can also log to an error reporting service here
    // console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    // Force a re-render of children
    if (this.props.onRetry) this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 24, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Inter, Arial' }}>
          <h1 style={{ color: '#b91c1c', marginBottom: 12 }}>Something went wrong.</h1>
          {this.state.error && (
            <pre style={{ background: '#fee2e2', color: '#7f1d1d', padding: 12, borderRadius: 8, overflowX: 'auto' }}>
              {String(this.state.error)}
            </pre>
          )}
          {this.state.errorInfo && this.state.errorInfo.componentStack && (
            <details style={{ whiteSpace: 'pre-wrap', marginTop: 12 }}>
              {this.state.errorInfo.componentStack}
            </details>
          )}
          <button onClick={this.handleRetry} style={{ marginTop: 16, padding: '8px 12px', borderRadius: 6, background: '#2563eb', color: 'white', border: 0 }}>Retry</button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
