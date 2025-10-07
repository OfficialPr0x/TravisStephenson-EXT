import React, { useState, useEffect } from 'react';

export interface OverlayPanelProps {
  activeTab: 'overview' | 'campaigns' | 'settings' | 'debug';
  onTabChange: (tab: 'overview' | 'campaigns' | 'settings' | 'debug') => void;
  onClose: () => void;
  children: React.ReactNode;
  platform: 'facebook' | 'youtube' | null;
  width?: number;
}

export const OverlayPanel: React.FC<OverlayPanelProps> = ({
  activeTab,
  onTabChange,
  onClose,
  children,
  platform,
  width = 400
}) => {
  const [panelWidth, setPanelWidth] = useState(width);
  
  useEffect(() => {
    // Notify content script about panel resize
    window.postMessage({
      type: 'GHL_OVERLAY_RESIZE',
      data: { width: panelWidth },
      source: 'ghl-overlay-app'
    }, '*');
  }, [panelWidth]);

  const handleResize = (newWidth: number) => {
    setPanelWidth(Math.max(300, Math.min(800, newWidth)));
  };

  return (
    <div 
      className={`ghl-overlay-panel ${platform ? `platform-${platform}` : ''}`}
      style={{ width: `${panelWidth}px` }}
    >
      <div className="ghl-overlay-header">
        <h2 className="ghl-overlay-title">GHL Attribution</h2>
        <div className="ghl-overlay-controls">
          <button 
            className="ghl-overlay-resize-handle"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = panelWidth;
              
              const handleMouseMove = (moveEvent: MouseEvent) => {
                const deltaX = moveEvent.clientX - startX;
                handleResize(startWidth - deltaX);
              };
              
              const handleMouseUp = () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          >
            <span className="ghl-resize-icon">⋮</span>
          </button>
          <button 
            className="ghl-overlay-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      </div>
      
      <div className="ghl-tabs">
        <button 
          className={`ghl-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => onTabChange('overview')}
        >
          Overview
        </button>
        <button 
          className={`ghl-tab ${activeTab === 'campaigns' ? 'active' : ''}`}
          onClick={() => onTabChange('campaigns')}
        >
          Campaigns
        </button>
        <button 
          className={`ghl-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => onTabChange('settings')}
        >
          Settings
        </button>
        <button 
          className={`ghl-tab ${activeTab === 'debug' ? 'active' : ''}`}
          onClick={() => onTabChange('debug')}
        >
          Debug
        </button>
      </div>
      
      <div className="ghl-overlay-content">
        {children}
      </div>
    </div>
  );
}; 