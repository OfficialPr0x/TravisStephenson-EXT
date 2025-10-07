import React, { useState } from 'react';
import { useOverlayStore } from '../../../overlay/store/overlayStore';
import { AttributionData, ErrorState } from '@/types';
import { AuthService } from '@/services/auth';
import { getToken } from '@/utils/storage';
import { GHLApiImplementation } from '@/services/ghl-api';

export const DebugTab: React.FC = () => {
  const errors = useOverlayStore(state => state.errors);
  const clearErrors = useOverlayStore(state => state.clearErrors);
  const [selectorStatus, setSelectorStatus] = useState<string>('Unknown');
  const [apiTestResult, setApiTestResult] = useState<string>('');
  const [apiTestLoading, setApiTestLoading] = useState(false);
  const [forceSyncLoading, setForceSyncLoading] = useState(false);
  const [verbose, setVerbose] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  // Selector status: ask content script for selector health
  const checkSelectorStatus = async () => {
    setSelectorStatus('Checking...');
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab.id) {
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'DEBUG_SELECTOR_STATUS' });
        setSelectorStatus(response?.status || 'Unavailable');
      } else {
        setSelectorStatus('No active tab');
      }
    } catch (err) {
      setSelectorStatus('Error: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // API test: call GHL API and show result
  const runApiTest = async () => {
    setApiTestLoading(true);
    setApiTestResult('');
    try {
      const token = await getToken();
      if (!token) throw new Error('No API token found');
      const api = new GHLApiImplementation(token);
      const start = Date.now();
      const result = await api.getCurrentUser();
      const latency = Date.now() - start;
      setApiTestResult(`Success (${latency}ms): ${JSON.stringify(result)}`);
    } catch (err) {
      setApiTestResult('Error: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setApiTestLoading(false);
    }
  };

  // Force sync: reload attribution data
  const forceSync = async () => {
    setForceSyncLoading(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab.id) {
        await chrome.tabs.sendMessage(tab.id, { action: 'SYNC_DATA', force: true });
      }
    } catch (err) {
      // No-op, error will be surfaced in error logs
    } finally {
      setForceSyncLoading(false);
    }
  };

  // Clear cache: clear local storage/zustand
  const clearCache = () => {
    useOverlayStore.getState().reset();
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2000);
  };

  // Toggle verbose logging
  const handleVerboseToggle = () => {
    setVerbose(v => !v);
    useOverlayStore.getState().setDebugMode(!verbose);
  };

  return (
    <div className="ghl-debug-tab">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4">Debug Tools</h3>
      <div className="ghl-debug-section flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1 px-4 rounded shadow-sm transition-colors" onClick={checkSelectorStatus}>Check Selector Status</button>
          <span className="ghl-debug-status">{selectorStatus}</span>
        </div>
      </div>
      <div className="ghl-debug-section flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button className="bg-green-600 hover:bg-green-700 text-white font-semibold py-1 px-4 rounded shadow-sm transition-colors" onClick={runApiTest} disabled={apiTestLoading}>{apiTestLoading ? 'Testing...' : 'Run API Test'}</button>
          <span className="ghl-debug-status">{apiTestResult}</span>
        </div>
      </div>
      <div className="ghl-debug-section flex flex-col gap-2">
        <button className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-1 px-4 rounded shadow-sm transition-colors" onClick={forceSync} disabled={forceSyncLoading}>{forceSyncLoading ? 'Syncing...' : 'Force Sync'}</button>
      </div>
      <div className="ghl-debug-section flex flex-col gap-2">
        <button className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-1 px-4 rounded shadow-sm transition-colors" onClick={clearCache}>Clear Cache</button>
        {cacheCleared && <span className="ghl-debug-status">Cache cleared!</span>}
      </div>
      <div className="ghl-debug-section flex flex-col gap-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={verbose} onChange={handleVerboseToggle} /> Verbose Logging
        </label>
      </div>
      <div className="ghl-debug-section ghl-debug-errors flex flex-col gap-2">
        <h4 className="font-semibold text-gray-700 dark:text-gray-200 mb-2">Error Logs</h4>
        {errors.length === 0 ? (
          <div>No errors logged.</div>
        ) : (
          <ul>
            {errors.map((err, idx) => (
              <li key={idx} className="ghl-debug-error-item">
                <span>{err.timestamp} [{err.type}] {err.message}</span>
              </li>
            ))}
          </ul>
        )}
        <button className="bg-red-600 hover:bg-red-700 text-white font-semibold py-1 px-4 rounded shadow-sm transition-colors" onClick={clearErrors} disabled={errors.length === 0}>Clear Errors</button>
      </div>
    </div>
  );
}; 