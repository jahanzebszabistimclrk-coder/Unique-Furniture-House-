import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while loading this section.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-lg mx-auto my-12 p-6 bg-white border border-[#8B5E3C]/20 rounded-2xl text-center shadow-sm">
          <h2 className="text-lg font-semibold text-[#222222] mb-2">Unable to load page</h2>
          <p className="text-sm text-[#222222]/75 mb-4 break-words">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#8B5E3C] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
