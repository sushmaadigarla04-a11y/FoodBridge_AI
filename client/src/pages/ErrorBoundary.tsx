import React from "react";
import { withTranslation, WithTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";

interface ErrorBoundaryProps extends WithTranslation {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundaryBase extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught:", error, info);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const { t } = this.props;
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center bg-white px-4 py-24 text-center">
          <AlertTriangle
            className="h-16 w-16 text-gray-300"
            strokeWidth={1.5}
          />
          <h1 className="mt-6 text-2xl font-bold text-gray-900">
            {t("errors.serverError")}
          </h1>
          <p className="mt-2 text-base text-gray-600">
            {t("errors.serverErrorDesc")}
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-6 rounded bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
          >
            {t("common.retry")}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const ErrorBoundary = withTranslation()(ErrorBoundaryBase);

export default ErrorBoundary;
