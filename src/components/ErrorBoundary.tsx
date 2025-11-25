import { Component, ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "./ui/button";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);

    // Log to Electron if available
    if (
      typeof window !== "undefined" &&
      window.clarityDeck?.logError
    ) {
      window.clarityDeck.logError({
        message: error.message,
        stack: error.stack || "",
      });
    }

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="max-w-2xl w-full bg-card border border-border rounded-lg p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Something went wrong
                </h1>
                <p className="text-muted-foreground">
                  An unexpected error occurred in the application
                </p>
              </div>
            </div>

            {this.state.error && (
              <div className="mb-6">
                <h2 className="text-sm font-semibold text-foreground mb-2">
                  Error Message:
                </h2>
                <div className="bg-muted/50 border border-border rounded p-4">
                  <pre className="text-sm text-foreground whitespace-pre-wrap break-words">
                    {this.state.error.message}
                  </pre>
                </div>
              </div>
            )}

            {this.state.error?.stack && (
              <details className="mb-6">
                <summary className="text-sm font-semibold text-foreground cursor-pointer mb-2">
                  Stack Trace
                </summary>
                <div className="bg-muted/50 border border-border rounded p-4 max-h-64 overflow-auto">
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-words font-mono">
                    {this.state.error.stack}
                  </pre>
                </div>
              </details>
            )}

            <div className="flex gap-3">
              <Button onClick={this.handleReload} className="flex-1">
                Reload Application
              </Button>
              <Button
                onClick={this.handleReset}
                variant="outline"
                className="flex-1"
              >
                Try Again
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mt-4 text-center">
              If this problem persists, please check the logs or contact support
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
