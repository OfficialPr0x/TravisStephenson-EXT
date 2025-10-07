import React, { useState } from 'react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { overlayMessaging } from '../../utils/messaging';

export interface AuthScreenProps {
  onLogin: () => Promise<void>;
  isLoading: boolean;
  platform?: 'facebook' | 'youtube' | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLogin,
  isLoading,
  platform
}) => {
  const [error, setError] = useState<string | undefined>(undefined);
  const [isHovered, setIsHovered] = useState(false);

  const handleLogin = async () => {
    try {
      setError(undefined);
      await onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className={`ghl-auth-screen ${platform ? `platform-${platform}` : ''}`}>
      <div className="ghl-auth-container">
        <div className="ghl-auth-logo">
          <span className="ghl-logo-text">GHL</span>
          <span className="ghl-logo-subtext">Attribution Overlay</span>
        </div>
        
        <h2 className="ghl-auth-title">Connect to GoHighLevel</h2>
        <p className="ghl-auth-description">
          Connect to your GoHighLevel account to view attribution data directly in your {platform || 'ads'} platform.
        </p>
        
        {error && (
          <div className="ghl-auth-error">
            <span className="ghl-error-icon">⚠️</span>
            <span className="ghl-error-text">{error}</span>
          </div>
        )}
        
        <button
          className={`ghl-auth-button ${isHovered ? 'hover' : ''} ${platform ? `platform-${platform}` : ''}`}
          onClick={handleLogin}
          disabled={isLoading}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {isLoading ? (
            <LoadingSpinner size="small" color="white" />
          ) : (
            <>
              <span className="ghl-button-icon">🔐</span>
              <span className="ghl-button-text">Connect with GHL</span>
            </>
          )}
        </button>
        
        <div className="ghl-auth-footer">
          <p className="ghl-auth-privacy">
            Your data is secure and never leaves your browser.
          </p>
        </div>
      </div>
    </div>
  );
}; 