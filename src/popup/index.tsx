import React from 'react';
import { createRoot } from 'react-dom/client';
import { PopupApp } from './components/PopupApp';
import './styles/popup.css';
import { ErrorBoundary } from '../overlay/components/ui/ErrorBoundary';

if ((window as any).__GHL_POPUP_INITIALIZED__) {
  console.log('Popup already initialized, skipping...');
} else {
  (window as any).__GHL_POPUP_INITIALIZED__ = true;

  document.addEventListener('DOMContentLoaded', () => {
    let container = document.getElementById('popup-root');
    if (!container) {
      container = document.createElement('div');
      container.id = 'popup-root';
      document.body.appendChild(container);
      console.log('Created new #popup-root');
    } else {
      console.log('Found existing #popup-root');
    }

    const root = createRoot(container);
    console.log('Calling root.render...');
    root.render(
      <React.StrictMode>
        <ErrorBoundary>
          <PopupApp />
        </ErrorBoundary>
      </React.StrictMode>
    );
    console.log('GHL Attribution Popup: Rendered');
  });
} 