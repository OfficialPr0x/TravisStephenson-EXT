import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from 'react-query';
import { OverlayApp } from './components/OverlayApp';
import './styles/overlay.css';

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    },
  },
});

// Initialize overlay when DOM is ready
function initializeOverlay() {
  const container = document.getElementById('ghl-attribution-overlay-root');
  
  if (!container) {
    console.error('GHL Attribution Overlay: Root container not found');
    return;
  }

  const root = createRoot(container);
  
  root.render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <OverlayApp />
      </QueryClientProvider>
    </React.StrictMode>
  );

  console.log('GHL Attribution Overlay: React app initialized');
}

// Wait for container to be available
function waitForContainer() {
  const checkContainer = () => {
    const container = document.getElementById('ghl-attribution-overlay-root');
    if (container) {
      initializeOverlay();
    } else {
      setTimeout(checkContainer, 100);
    }
  };
  
  checkContainer();
}

// Start initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', waitForContainer);
} else {
  waitForContainer();
} 