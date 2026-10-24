import React, { Component, ErrorInfo, ReactNode } from "react";
import { safeStorage } from "../utils/storage";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  props: Props;
  state: State;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error in React Application:", error, errorInfo);
  }

  private handleReset = () => {
    try {
      safeStorage.clear();
      window.location.reload();
    } catch (e) {
      window.location.href = window.location.pathname;
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07131a] text-white flex flex-col items-center justify-center p-6 text-center dir-rtl font-sans">
          <div className="max-w-md w-full bg-[#0d222e] border-2 border-teal-500/40 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-16 h-16 bg-amber-500/10 text-amber-400 rounded-2xl flex items-center justify-center mx-auto text-3xl font-black border border-amber-500/30">
              ⚡
            </div>
            
            <h2 className="text-xl font-black text-teal-300">
              برق كاشير - تعذر تحميل الشاشة
            </h2>
            
            <p className="text-xs text-neutral-300 leading-relaxed font-semibold">
              حدث خطأ غير متوقع أثناء تشغيل واجهة التطبيق. اضغط على الزر أدناه لإعادة تشغيل النظام ومسح المؤقت.
            </p>

            {this.state.error && (
              <div className="p-3 bg-black/40 rounded-xl text-[10px] text-red-300 font-mono text-left overflow-x-auto max-h-28 text-direction-ltr border border-red-500/20">
                {this.state.error.toString()}
              </div>
            )}

            <button
              type="button"
              onClick={this.handleReset}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-[#0da19c] to-teal-700 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-110 cursor-pointer active:scale-95 transition-all"
            >
              🔄 إعادة تشغيل التطبيق (Reset & Reload)
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
