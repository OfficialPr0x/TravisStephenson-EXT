import React, { useState } from 'react';
import { useOverlayStore } from '../../../overlay/store/overlayStore';
import { getToken, storeToken, removeToken } from '@/utils/storage';
import { AuthService } from '@/services/auth';
import { GHLUser, GHLAccount } from '@/types';
import { ApiKeyModal } from '../ApiKeyModal';

export const SettingsTab: React.FC = () => {
  const theme = useOverlayStore(state => state.theme);
  const setTheme = useOverlayStore(state => state.setTheme);
  const demoMode = useOverlayStore(state => state.demoMode);
  const setDemoMode = useOverlayStore(state => state.setDemoMode);
  const user = useOverlayStore(state => state.user) as GHLUser | null;
  const account = useOverlayStore(state => state.account) as GHLAccount | null;
  const setIsAuthenticated = useOverlayStore(state => state.setAuthenticated);
  const resetStore = useOverlayStore(state => state.reset);
  const [syncEnabled, setSyncEnabled] = useState(true); // Placeholder for future granular sync
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const authService = new AuthService();

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setTheme(e.target.value as 'light' | 'dark');
  };

  const handleDemoModeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDemoMode(e.target.checked);
  };

  const handleLogout = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await authService.logout();
      await removeToken(); // Remove from chrome.storage
      resetStore(); // Reset zustand store
      setIsAuthenticated(false, null, null);
      setShowApiKeyModal(true); // Show API key modal
    } catch (err) {
      setError('Logout failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (showApiKeyModal) {
    return (
      <ApiKeyModal 
        onSave={() => setShowApiKeyModal(false)}
        onCancel={() => setShowApiKeyModal(false)}
      />
    );
  }

  return (
    <div className="ghl-settings-tab">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">Settings</h3>
      <div className="ghl-settings-section flex flex-col gap-2">
        <label className="ghl-settings-label flex items-center gap-2">
          <input
            type="checkbox"
            checked={syncEnabled}
            onChange={e => setSyncEnabled(e.target.checked)}
            disabled
            aria-disabled="true"
          />
          <span>Sync overlay & popup state (always enabled)</span>
        </label>
      </div>
      <div className="ghl-settings-section flex flex-col gap-2">
        <label className="ghl-settings-label" htmlFor="theme-select">Theme</label>
        <select
          id="theme-select"
          value={theme}
          onChange={handleThemeChange}
          aria-label="Theme selector"
          className="border rounded px-2 py-1 text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
      <div className="ghl-settings-section flex flex-col gap-2">
        <label className="ghl-settings-label flex items-center gap-2">
          <input
            type="checkbox"
            checked={demoMode}
            onChange={handleDemoModeChange}
          />
          <span>Enable Demo Mode (mock data)</span>
        </label>
      </div>
      <div className="ghl-settings-section ghl-account-info">
        <h4 className="font-semibold text-gray-700 dark:text-gray-200 mb-2">Account Info</h4>
        {user ? (
          <div className="flex flex-col gap-1">
            <div><strong>Name:</strong> {user.name}</div>
            <div><strong>Email:</strong> {user.email}</div>
            {account && <div><strong>Organization:</strong> {account.organizationName || account.name}</div>}
          </div>
        ) : (
          <div>Not authenticated.</div>
        )}
      </div>
      <div className="ghl-settings-section flex flex-col gap-2">
        <button
          className="ghl-logout-btn"
          onClick={() => setLogoutConfirm(true)}
          disabled={isLoading || !user}
        >
          {isLoading ? 'Logging out...' : 'Logout'}
        </button>
        {logoutConfirm && (
          <div className="ghl-logout-confirm">
            <span>Are you sure you want to logout?</span>
            <button className="bg-red-600 hover:bg-red-700 text-white font-semibold py-1 px-3 rounded" onClick={handleLogout} disabled={isLoading}>Yes</button>
            <button className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold py-1 px-3 rounded" onClick={() => setLogoutConfirm(false)} disabled={isLoading}>No</button>
          </div>
        )}
      </div>
      {error && <div className="ghl-settings-error">{error}</div>}
    </div>
  );
}; 