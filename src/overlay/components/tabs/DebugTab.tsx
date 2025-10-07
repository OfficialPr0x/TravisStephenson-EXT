import React, { useState, useEffect } from 'react';
import { OverlayState, ErrorState } from '@/types';
import { getSelectorStatus } from '@/services/platform-detector';
import { useOverlayStore } from '../../store/overlayStore';
import { overlayMessaging } from '../../utils/messaging';

export interface DebugTabProps {
  debugInfo: OverlayState & {
    errors: ErrorState[];
  };
  onRefreshDebugInfo: () => Promise<any>;
  onClearErrors: () => void;
}

export const DebugTab: React.FC<DebugTabProps> = ({
  debugInfo,
  onRefreshDebugInfo,
  onClearErrors
}) => {
  const [activeSection, setActiveSection] = useState('overview');
  const [refreshCount, setRefreshCount] = useState(0);
  const [selectorStatus, setSelectorStatus] = useState(getSelectorStatus());
  const [lastSelectorCheck, setLastSelectorCheck] = useState(new Date());
  const demoMode = useOverlayStore(state => state.demoMode);
  const setDemoMode = useOverlayStore(state => state.setDemoMode);
  const [apiTestResult, setApiTestResult] = useState<string | null>(null);
  const [apiTestStatus, setApiTestStatus] = useState<'success' | 'error' | null>(null);

  const handleTestApi = async () => {
    setApiTestResult(null);
    setApiTestStatus(null);
    try {
      const response = await overlayMessaging.getSyncStatus();
      if (response && response.isConnected) {
        setApiTestResult('API connectivity: OK. Attribution data available.');
        setApiTestStatus('success');
      } else {
        setApiTestResult('API connectivity failed or no data available.');
        setApiTestStatus('error');
      }
    } catch (err) {
      setApiTestResult('API test failed: ' + (err instanceof Error ? err.message : String(err)));
      setApiTestStatus('error');
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      onRefreshDebugInfo();
      setRefreshCount(prev => prev + 1);
    }, 5000);
    
    return () => clearInterval(timer);
  }, [onRefreshDebugInfo]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSelectorStatus(getSelectorStatus());
      setLastSelectorCheck(new Date());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const errors = debugInfo.errors || [];
  const platform = debugInfo.platform || 'unknown';

  return (
    <div className="ghl-debug-tab">
      {/* Demo Mode Toggle */}
      <div className="ghl-demo-toggle-row">
        <label className="ghl-demo-toggle-label">
          <input
            type="checkbox"
            checked={demoMode}
            onChange={e => setDemoMode(e.target.checked)}
          />
          <span style={{ marginLeft: 8 }}>Enable Demo Mode (mock data)</span>
        </label>
      </div>
      {/* API Test Button */}
      <div className="ghl-api-test-row">
        <button className="ghl-api-test-btn" onClick={handleTestApi}>Test API Connectivity</button>
        {apiTestResult && (
          <div className={`ghl-api-test-banner ${apiTestStatus}`}>{apiTestResult}</div>
        )}
      </div>
      <div className="ghl-debug-header">
        <h3>Debug Information</h3>
        <div className="ghl-debug-controls">
          <button
            className="ghl-refresh-button"
            onClick={() => {
              onRefreshDebugInfo();
              setRefreshCount(prev => prev + 1);
            }}
          >
            Refresh
          </button>
          <span className="ghl-debug-refresh-count">
            Auto-refreshed {refreshCount} times
          </span>
        </div>
      </div>
      
      <div className="ghl-debug-tabs">
        <button
          className={`ghl-debug-tab-button ${activeSection === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveSection('overview')}
        >
          Overview
        </button>
        <button
          className={`ghl-debug-tab-button ${activeSection === 'performance' ? 'active' : ''}`}
          onClick={() => setActiveSection('performance')}
        >
          Performance
        </button>
        <button
          className={`ghl-debug-tab-button ${activeSection === 'errors' ? 'active' : ''}`}
          onClick={() => setActiveSection('errors')}
        >
          Errors {errors.length > 0 && `(${errors.length})`}
        </button>
      </div>
      
      <div className="ghl-debug-content">
        {activeSection === 'overview' && (
          <div className="ghl-debug-section">
            <table className="ghl-debug-table">
              <tbody>
                <tr>
                  <td>Theme</td>
                  <td>{debugInfo.theme}</td>
                </tr>
                <tr>
                  <td>Debug Mode</td>
                  <td>{debugInfo.debugMode ? 'Enabled' : 'Disabled'}</td>
                </tr>
                <tr>
                  <td>Authentication</td>
                  <td>{debugInfo.isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</td>
                </tr>
                <tr>
                  <td>Last Sync</td>
                  <td>{debugInfo.lastSync ? new Date(debugInfo.lastSync).toLocaleString() : 'Never'}</td>
                </tr>
                <tr>
                  <td>Active Tab</td>
                  <td>{debugInfo.activeTab}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        
        {activeSection === 'performance' && (
          <div className="ghl-debug-section">
            <table className="ghl-debug-table">
              <tbody>
                <tr>
                  <td>Is Loading</td>
                  <td>{debugInfo.isLoading ? 'Yes' : 'No'}</td>
                </tr>
                <tr>
                  <td>Is Refreshing</td>
                  <td>{debugInfo.isRefreshing ? 'Yes' : 'No'}</td>
                </tr>
                <tr>
                  <td>Attribution Data Count</td>
                  <td>{(debugInfo as any).attributionData?.length || 0} items</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        
        {activeSection === 'errors' && (
          <div className="ghl-debug-section">
            {errors.length === 0 ? (
              <p className="ghl-no-errors">No errors recorded</p>
            ) : (
              <>
                <div className="ghl-error-list">
                  {errors.map((error, index) => (
                    <div key={index} className="ghl-error-item">
                      <div className="ghl-error-type">{error.type}</div>
                      <div className="ghl-error-message">{error.message}</div>
                      <div className="ghl-error-timestamp">{new Date(error.timestamp).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
                <button
                  className="ghl-clear-errors-button"
                  onClick={onClearErrors}
                >
                  Clear Errors
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="ghl-selector-status-row">
        <span className={`selector-status ${selectorStatus.facebook ? 'ok' : 'fail'}`}>Selector Match (FB): {selectorStatus.facebook ? '✅' : '❌'}</span>
        <span className={`selector-status ${selectorStatus.youtube ? 'ok' : 'fail'}`}>Selector Match (YT): {selectorStatus.youtube ? '✅' : '❌'}</span>
        <span className="selector-status-timestamp">Last checked: {lastSelectorCheck.toLocaleTimeString()}</span>
      </div>
    </div>
  );
}; 