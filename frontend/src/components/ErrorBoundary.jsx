// src/components/ErrorBoundary.jsx
// Temporary diagnostic component — remove once the blank-screen bug is fixed.
// Drop-in: wraps any subtree and shows the crash message + stack instead of
// a blank white screen.
import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { error: null, info: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.setState({ info });
    // Also log to console in case DevTools are open
    console.error("[ErrorBoundary caught]", error, info);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <div
          style={{
            padding: "2rem",
            fontFamily: "monospace",
            fontSize: "13px",
            lineHeight: 1.6,
            color: "#c0392b",
            background: "#fff5f5",
            minHeight: "100vh",
          }}
        >
          <h2 style={{ fontFamily: "sans-serif", color: "#7b0e0e", marginBottom: "1rem" }}>
            Render error — paste this in your support request
          </h2>

          <strong>Message:</strong>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              background: "#ffe5e5",
              padding: "0.75rem 1rem",
              borderRadius: "6px",
              marginBottom: "1.5rem",
            }}
          >
            {this.state.error.message}
          </pre>

          <strong>Stack trace:</strong>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              background: "#fff",
              border: "1px solid #faa",
              padding: "0.75rem 1rem",
              borderRadius: "6px",
              fontSize: "11px",
              marginBottom: "1.5rem",
            }}
          >
            {this.state.error.stack}
          </pre>

          {this.state.info?.componentStack && (
            <>
              <strong>Component stack:</strong>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  background: "#fff",
                  border: "1px solid #faa",
                  padding: "0.75rem 1rem",
                  borderRadius: "6px",
                  fontSize: "11px",
                }}
              >
                {this.state.info.componentStack}
              </pre>
            </>
          )}

          <button
            onClick={() => this.setState({ error: null, info: null })}
            style={{
              marginTop: "1.5rem",
              padding: "0.5rem 1.25rem",
              background: "#c0392b",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontFamily: "sans-serif",
            }}
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}