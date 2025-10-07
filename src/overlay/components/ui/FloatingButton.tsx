import React from 'react';

export interface FloatingButtonProps {
  onClick: () => void;
  isHealthy?: boolean;
  isAuthenticated: boolean;
  platform: 'facebook' | 'youtube' | null;
}

export const FloatingButton: React.FC<FloatingButtonProps> = ({
  onClick,
  isHealthy,
  isAuthenticated,
  platform
}) => {
  const hasError = isAuthenticated && !isHealthy;
  
  return (
    <button
      className={`ghl-floating-button ${isAuthenticated ? 'active' : ''} ${hasError ? 'error' : ''} ${platform ? `platform-${platform}` : ''}`}
      onClick={onClick}
      title="GHL Attribution Overlay"
      aria-label="Toggle GHL Attribution Overlay"
    >
      <div className="ghl-floating-button-inner">
        <span className="ghl-icon">GHL</span>
      </div>
      {isAuthenticated && isHealthy && <div className="ghl-pulse-ring"></div>}
      {hasError && <div className="ghl-error-ring"></div>}
    </button>
  );
}; 