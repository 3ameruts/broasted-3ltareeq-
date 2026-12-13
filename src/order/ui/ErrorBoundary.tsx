import { Component, type ReactNode } from 'react';

// a crash anywhere in the page shows a way out instead of a frozen screen; the cart is kept on the device
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error('order page crashed', e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div dir="rtl" className="grid min-h-screen place-items-center bg-paper p-6 text-center">
        <div className="flex max-w-sm flex-col items-center gap-4">
          <img src="/img/logo-sm.png" alt="" className="h-16 w-auto" />
          <p className="text-lg font-bold">صار خلل بسيط بالصفحة.</p>
          <p className="text-soft">سلتك محفوظة. اكبس الزر وكمّل طلبك.</p>
          <button onClick={() => location.reload()} className="h-14 w-full rounded-2xl bg-brand-deep px-6 text-lg font-bold text-white">كمّل طلبي</button>
        </div>
      </div>
    );
  }
}
