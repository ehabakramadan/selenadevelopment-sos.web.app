import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { installSameWindowLinkInterceptor } from './utils/sameWindowModal';

installSameWindowLinkInterceptor({
  brandLabel: 'Veranda Sahl Hasheesh · Document Viewer',
  accentColor: '#0E8FA8',
  headerBg: '#1D3E53',
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  });
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, fontFamily: 'sans-serif', background: '#0B3B49', color: '#fff', minHeight: '100vh' }}>
          <h2 style={{ color: '#E2B486' }}>Veranda Sahl Hasheesh SOS V2 — Recovery</h2>
          <pre style={{ background: '#0F4D5E', padding: 16, borderRadius: 8, overflow: 'auto', fontSize: 12 }}>
            {this.state.error.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
