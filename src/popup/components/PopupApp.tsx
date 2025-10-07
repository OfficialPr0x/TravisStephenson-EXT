import React, { useEffect, useState } from 'react';
import { getToken, storeToken } from '@/utils/storage';
import { AuthService } from '@/services/auth';
import { GHLUser } from '@/types';
import { ApiKeyModal } from './ApiKeyModal';
import { useOverlayStore } from '../../overlay/store/overlayStore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { CampaignsTab } from './tabs/CampaignsTab';
import { SettingsTab } from './tabs/SettingsTab';
import { DebugTab } from './tabs/DebugTab';

const DEBUG = false; // Set to true for debug logging
const log = (...args: any[]) => { if (DEBUG) console.log('[Popup]', ...args); };

export const PopupApp: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [userData, setUserData] = useState<GHLUser | null>(null);
  const [isOverlayActive, setIsOverlayActive] = useState(false);
  const [currentTab, setCurrentTab] = useState<chrome.tabs.Tab | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState<string | null>(null);
  const authService = new AuthService();
  const attributionData = useOverlayStore(state => state.attributionData);
  const demoMode = useOverlayStore(state => state.demoMode);
  const setDemoMode = useOverlayStore(state => state.setDemoMode);
  const [tab, setTab] = useState<'overview' | 'campaigns' | 'settings' | 'debug'>('overview');

  // Summary metrics
  const totalSpend = attributionData.reduce((sum, item) => sum + (item.totalSpend || 0), 0);
  const totalOpportunityValue = attributionData.reduce((sum, item) => sum + (item.totalOpportunityValue || 0), 0);
  const totalLeads = attributionData.reduce((sum, item) => sum + (item.conversionCount || 0), 0);
  const roas = totalSpend > 0 ? totalOpportunityValue / totalSpend : 0;
  const costPerLead = totalLeads > 0 ? totalSpend / totalLeads : 0;
  const topCampaign = attributionData.reduce((top, curr) => (curr.roas > (top?.roas || 0) ? curr : top), null);

  useEffect(() => {
    const init = async () => {
      try {
        log('Initializing...');
        const token = await getToken();
        log('getToken result:', token);
        if (token) {
          const authResult = await authService.checkAuthStatus();
          log('Auth status:', authResult);
          setIsAuthenticated(authResult.isAuthenticated);
          setUserData(authResult.user);
          setShowApiKeyModal(!authResult.isAuthenticated);
        } else {
          setShowApiKeyModal(true);
        }
        // Get current tab
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs[0]) {
          setCurrentTab(tabs[0]);
          // Check if overlay is active on this tab
          if (tabs[0].id) {
            // Try to inject content script and check overlay state
            await chrome.scripting.executeScript({
              target: { tabId: tabs[0].id },
              files: ['content-script.js']
            }).catch(() => {});
            const response = await chrome.tabs.sendMessage(tabs[0].id, {
              action: 'GET_OVERLAY_STATE'
            }).catch(() => ({ isActive: false }));
            setIsOverlayActive(!!response?.isActive);
          }
        }
      } catch (error) {
        setError('Initialization error. Please reload the popup.');
        log('Initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const handleTokenSave = async (token: string) => {
    try {
      setIsLoading(true);
      setError(null);
      log('handleTokenSave called with:', token);
      await storeToken(token); // Always store in sync
      const result = await authService.authenticate(token);
      log('Auth result:', result);
      if (result.isAuthenticated && result.user) {
        setIsAuthenticated(true);
        setUserData(result.user);
        setShowApiKeyModal(false);
      } else {
        setError('Authentication failed. Please check your API key.');
      }
    } catch (error) {
      setError('Authentication error. Please try again.');
      log('Authentication error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      setError(null);
      log('handleLogout called');
      await authService.logout();
      setIsAuthenticated(false);
      setUserData(null);
      setShowApiKeyModal(true);
    } catch (error) {
      setError('Logout error. Please try again.');
      log('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const navigateTo = async (platform: 'facebook' | 'youtube') => {
    try {
      let url = '';
      if (platform === 'facebook') {
        url = 'https://www.facebook.com/adsmanager';
      } else {
        url = 'https://ads.youtube.com';
      }
      await chrome.tabs.create({ url });
    } catch (error) {
      setError(`Navigation error to ${platform}.`);
      log(`Navigation error to ${platform}:`, error);
    }
  };

  const toggleOverlay = async () => {
    if (!currentTab?.id) return;
    setError(null);
    try {
      log('toggleOverlay called for tab:', currentTab.id);
      // Always inject content script before toggling
      await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        files: ['content-script.js']
      }).catch(() => {});
      // Then try to send the message
      const response = await chrome.tabs.sendMessage(currentTab.id, {
        action: 'TOGGLE_OVERLAY'
      }).catch(error => {
        log('Toggle overlay message error:', error);
        setError('Unable to communicate with overlay. Try reloading the tab.');
        return { success: false };
      });
      log('TOGGLE_OVERLAY response:', response);
      if (response?.success) {
        setIsOverlayActive(response.isActive);
      } else {
        setError('Overlay could not be toggled. Make sure you are on a supported page.');
      }
    } catch (error) {
      setError('Failed to toggle overlay.');
      log('Failed to toggle overlay:', error);
    }
  };

  // Tab bar UI
  const renderTabBar = () => (
    <div className="ghl-popup-tab-bar">
      <button className={`ghl-popup-tab${tab === 'overview' ? ' active' : ''}`} onClick={() => setTab('overview')}>Overview</button>
      <button className={`ghl-popup-tab${tab === 'campaigns' ? ' active' : ''}`} onClick={() => setTab('campaigns')}>Campaigns</button>
      <button className={`ghl-popup-tab${tab === 'settings' ? ' active' : ''}`} onClick={() => setTab('settings')}>Settings</button>
      <button className={`ghl-popup-tab${tab === 'debug' ? ' active' : ''}`} onClick={() => setTab('debug')}>Debug</button>
    </div>
  );

  // Tab content UI
  const renderTabContent = () => {
    switch (tab) {
      case 'overview':
        return (
          <>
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
            {demoMode && (
              <div className="ghl-demo-banner">Demo Mode: Mock data in use</div>
            )}
            <div className="ghl-metrics">
              <div className="ghl-metric-card">
                <div className="ghl-metric-label">ROAS</div>
                <div className="ghl-metric-value">{roas.toFixed(2)}x</div>
              </div>
              <div className="ghl-metric-card">
                <div className="ghl-metric-label">Spend</div>
                <div className="ghl-metric-value">${totalSpend.toFixed(2)}</div>
              </div>
              <div className="ghl-metric-card">
                <div className="ghl-metric-label">Leads</div>
                <div className="ghl-metric-value">{totalLeads}</div>
              </div>
            </div>
            {topCampaign && (
              <div className="ghl-card ghl-popup-top-campaign">
                <strong>Top Campaign:</strong> {topCampaign.campaignName} ({topCampaign.roas.toFixed(2)}x ROAS)
              </div>
            )}
            <div className="ghl-popup-chart-container">
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={attributionData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="campaignName" hide />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="roas" fill="#22c55e" name="ROAS" />
                  <Bar dataKey="totalSpend" fill="#3b82f6" name="Spend" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        );
      case 'campaigns':
        return <CampaignsTab />;
      case 'settings':
        return <SettingsTab />;
      case 'debug':
        return <DebugTab />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-600 to-indigo-800">
        <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (showApiKeyModal) {
    return (
      <ApiKeyModal 
        onSave={handleTokenSave} 
        onCancel={() => setShowApiKeyModal(false)} 
      />
    );
  }

  return (
    <div className="ghl-popup-app">
      {renderTabBar()}
      {renderTabContent()}
    </div>
  );
};