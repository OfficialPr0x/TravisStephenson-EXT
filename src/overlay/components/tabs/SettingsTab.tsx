import React, { useState } from 'react';

export interface SettingsTabProps {
  settings: {
    autoSyncEnabled: boolean;
    syncIntervalMinutes: number;
    theme: 'light' | 'dark';
    debugMode: boolean;
  };
  onUpdateSettings: (settings: any) => void;
  onSyncNow: () => void;
  onLogout: () => void;
  syncStatus: {
    lastSync: string;
    isConnected: boolean;
  } | null;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdateSettings,
  onSyncNow,
  onLogout,
  syncStatus
}) => {
  const [localSettings, setLocalSettings] = useState(settings);
  
  const handleChange = (key: string, value: any) => {
    setLocalSettings({
      ...localSettings,
      [key]: value
    });
  };
  
  const handleSave = () => {
    onUpdateSettings(localSettings);
  };
  
  const formatLastSync = (lastSync: string | undefined) => {
    if (!lastSync) return 'Never';
    
    try {
      const date = new Date(lastSync);
      return date.toLocaleString();
    } catch (e) {
      return 'Unknown';
    }
  };

  return (
    <div className="ghl-settings-tab">
      <div className="ghl-settings-section">
        <h3 className="ghl-settings-title">Sync Settings</h3>
        
        <div className="ghl-settings-row">
          <label className="ghl-settings-label">
            Auto-Sync Data
            <input
              type="checkbox"
              checked={localSettings.autoSyncEnabled}
              onChange={(e) => handleChange('autoSyncEnabled', e.target.checked)}
              className="ghl-toggle-switch"
            />
          </label>
        </div>
        
        <div className="ghl-settings-row">
          <label className="ghl-settings-label">
            Sync Interval (minutes)
            <select
              value={localSettings.syncIntervalMinutes}
              onChange={(e) => handleChange('syncIntervalMinutes', parseInt(e.target.value, 10))}
              disabled={!localSettings.autoSyncEnabled}
              className="ghl-settings-select"
            >
              <option value={1}>1 minute</option>
              <option value={5}>5 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </label>
        </div>
        
        <div className="ghl-settings-row">
          <span className="ghl-settings-info">
            Last synced: {formatLastSync(syncStatus?.lastSync)}
          </span>
          <button
            className="ghl-sync-button"
            onClick={onSyncNow}
          >
            Sync Now
          </button>
        </div>
      </div>
      
      <div className="ghl-settings-section">
        <h3 className="ghl-settings-title">Appearance</h3>
        
        <div className="ghl-settings-row">
          <label className="ghl-settings-label">
            Theme
            <select
              value={localSettings.theme}
              onChange={(e) => handleChange('theme', e.target.value)}
              className="ghl-settings-select"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
        </div>
      </div>
      
      <div className="ghl-settings-section">
        <h3 className="ghl-settings-title">Advanced</h3>
        
        <div className="ghl-settings-row">
          <label className="ghl-settings-label">
            Debug Mode
            <input
              type="checkbox"
              checked={localSettings.debugMode}
              onChange={(e) => handleChange('debugMode', e.target.checked)}
              className="ghl-toggle-switch"
            />
          </label>
        </div>
      </div>
      
      <div className="ghl-settings-actions">
        <button
          className="ghl-save-button"
          onClick={handleSave}
        >
          Save Settings
        </button>
        <button
          className="ghl-logout-button"
          onClick={onLogout}
        >
          Logout
        </button>
      </div>
    </div>
  );
}; 