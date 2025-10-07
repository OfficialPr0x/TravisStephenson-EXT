import React, { useEffect, useState } from 'react';
import { useOverlayStore, useOverlaySelectors } from '../store/overlayStore';
import { overlayMessaging } from '../utils/messaging';
import { FloatingButton } from './ui/FloatingButton';
import { OverlayPanel } from './ui/OverlayPanel';
import { AuthScreen } from './screens/AuthScreen';
import { OverviewTab } from './tabs/OverviewTab';
import { CampaignsTab } from './tabs/CampaignsTab';
import { SettingsTab } from './tabs/SettingsTab';
import { DebugTab } from './tabs/DebugTab';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { cn } from '../utils/cn';

const MOCK_USER = {
  id: 'demo-user',
  name: 'Demo User',
  email: 'demo@example.com',
  locationId: 'demo-location',
  roles: ['admin'],
  avatarUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
};
const MOCK_ACCOUNT = {
  id: 'demo-account',
  name: 'Demo Agency',
  organizationName: 'Demo Org',
  createdAt: new Date().toISOString(),
  owner: MOCK_USER,
  users: [MOCK_USER],
  plan: 'Enterprise',
  limits: { campaigns: 100 },
  branding: { logoUrl: '', color: '#3b82f6' },
  contactEmail: 'support@demo.com',
  contactPhone: '+1-555-555-5555',
};
const MOCK_ATTRIBUTION = [
  {
    campaignId: 'c1',
    campaignName: 'Spring Sale',
    platform: 'facebook' as 'facebook',
    totalSpend: 1200,
    totalImpressions: 50000,
    totalClicks: 1200,
    opportunities: [],
    totalOpportunityValue: 4800,
    conversionCount: 40,
    roas: 4.0,
    costPerLead: 30,
    leadValue: 120,
    dateRange: { start: '2024-05-01', end: '2024-05-31' },
  },
  {
    campaignId: 'c2',
    campaignName: 'YouTube Launch',
    platform: 'youtube' as 'youtube',
    totalSpend: 800,
    totalImpressions: 30000,
    totalClicks: 900,
    opportunities: [],
    totalOpportunityValue: 1600,
    conversionCount: 20,
    roas: 2.0,
    costPerLead: 40,
    leadValue: 80,
    dateRange: { start: '2024-05-01', end: '2024-05-31' },
  },
  {
    campaignId: 'c3',
    campaignName: 'Retargeting',
    platform: 'facebook' as 'facebook',
    totalSpend: 500,
    totalImpressions: 20000,
    totalClicks: 400,
    opportunities: [],
    totalOpportunityValue: 200,
    conversionCount: 5,
    roas: 0.4,
    costPerLead: 100,
    leadValue: 40,
    dateRange: { start: '2024-05-01', end: '2024-05-31' },
  },
];

export const OverlayApp: React.FC = () => {
  const {
    isAuthenticated,
    isVisible,
    isCollapsed,
    activeTab,
    theme,
    isLoading,
    user,
    setAuthenticated,
    setCollapsed,
    setLoading,
    addError,
    updateLastSync,
    demoMode,
    setAttributionData,
    setAccount
  } = useOverlayStore();

  const { isHealthy } = useOverlaySelectors();
  
  const [platform, setPlatform] = useState<'facebook' | 'youtube' | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize overlay
  useEffect(() => {
    const initializeOverlay = async () => {
      try {
        setLoading(true);

        // Check authentication status
        const authStatus = await overlayMessaging.checkAuthStatus();
        setAuthenticated(authStatus.isAuthenticated, authStatus.user);

        // Load initial data if authenticated
        if (authStatus.isAuthenticated && authStatus.user) {
          await loadInitialData(authStatus.user.locationId);
        }

        setIsInitialized(true);
      } catch (error) {
        console.error('GHL Overlay: Initialization failed', error);
        addError({
          type: 'api',
          message: 'Failed to initialize overlay',
          timestamp: new Date().toISOString()
        });
      } finally {
        setLoading(false);
      }
    };

    initializeOverlay();
  }, []);

  useEffect(() => {
    if (demoMode) {
      setAuthenticated(true, MOCK_USER, MOCK_ACCOUNT);
      setAccount(MOCK_ACCOUNT);
      setAttributionData(MOCK_ATTRIBUTION);
    }
  }, [demoMode, setAuthenticated, setAccount, setAttributionData]);

  // Setup message listeners
  useEffect(() => {
    const unsubscribes: (() => void)[] = [];

    // Listen for initialization from content script
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_OVERLAY_INIT', (data: any) => {
        setPlatform(data.platform);
        if (data.debugMode !== undefined) {
          useOverlayStore.getState().setDebugMode(data.debugMode);
        }
        setIsInitialized(true);
      })
    );

    // Listen for authentication updates
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_AUTH_UPDATE', (data: any) => {
        setAuthenticated(data.isAuthenticated, data.user);
        if (data.isAuthenticated && data.user) {
          loadInitialData(data.user.locationId);
        }
      })
    );

    // Listen for data sync notifications
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_DATA_SYNCED', () => {
        updateLastSync();
        if (user?.locationId) {
          loadAttributionData(user.locationId);
        }
      })
    );

    // Listen for campaign data updates from page
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_CAMPAIGN_DATA_UPDATED', () => {
        if (isAuthenticated && user?.locationId) {
          // Debounced reload
          setTimeout(() => {
            loadAttributionData(user.locationId);
          }, 1000);
        }
      })
    );

    // Listen for attribution data responses
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_ATTRIBUTION_DATA', (response: any) => {
        if (response.success) {
          useOverlayStore.getState().setAttributionData(response.data);
        } else {
          addError({
            type: 'api',
            message: response.error || 'Failed to load attribution data',
            timestamp: new Date().toISOString()
          });
        }
        setLoading(false);
      })
    );

    // Listen for attribution errors
    unsubscribes.push(
      overlayMessaging.subscribe('GHL_ATTRIBUTION_ERROR', (data: any) => {
        addError({
          type: 'api',
          message: data.error || 'Attribution request failed',
          timestamp: new Date().toISOString()
        });
        setLoading(false);
      })
    );

    return () => {
      unsubscribes.forEach(unsubscribe => unsubscribe());
    };
  }, [isAuthenticated, user]);

  const loadInitialData = async (locationId: string) => {
    try {
      // Load pipelines
      const pipelinesResponse = await overlayMessaging.getPipelines(locationId);
      if (pipelinesResponse.success) {
        useOverlayStore.getState().setPipelines(pipelinesResponse.data);
      }

      // Load attribution data
      await loadAttributionData(locationId);

      // Load sync status
      const syncStatus = await overlayMessaging.getSyncStatus();
      useOverlayStore.getState().setSyncStatus(syncStatus);
    } catch (error) {
      console.error('GHL Overlay: Failed to load initial data', error);
      addError({
        type: 'api',
        message: 'Failed to load initial data',
        timestamp: new Date().toISOString()
      });
    }
  };

  const loadAttributionData = async (locationId: string) => {
    try {
      setLoading(true);
      
      const { selectedDateRange, attributionFilter } = useOverlayStore.getState();
      
      overlayMessaging.requestAttributionData({
        locationId,
        filters: attributionFilter,
        dateRange: selectedDateRange
      });
    } catch (error) {
      console.error('GHL Overlay: Failed to request attribution data', error);
      addError({
        type: 'api',
        message: 'Failed to load attribution data',
        timestamp: new Date().toISOString()
      });
      setLoading(false);
    }
  };

  const handleFloatingButtonClick = () => {
    setCollapsed(!isCollapsed);
  };

  const handleManualSync = async () => {
    if (!user?.locationId) return;
    
    try {
      setLoading(true);
      
      const response = await overlayMessaging.syncData();
      
      if (response.success) {
        updateLastSync();
        await loadAttributionData(user.locationId);
      } else {
        addError({
          type: 'api',
          message: response.error || 'Sync failed',
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('GHL Overlay: Manual sync failed', error);
      addError({
        type: 'api',
        message: 'Manual sync failed',
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      setLoading(true);
      const response = await overlayMessaging.initiateAuth();
      
      if (response.success && response.user) {
        setAuthenticated(true, response.user);
        await loadInitialData(response.user.locationId);
      } else {
        addError({
          type: 'auth',
          message: response.error || 'Authentication failed',
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('GHL Overlay: Authentication failed', error);
      addError({
        type: 'auth',
        message: 'Authentication failed',
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await overlayMessaging.logout();
      setAuthenticated(false, null);
    } catch (error) {
      console.error('GHL Overlay: Logout failed', error);
    }
  };

  const handleUpdateSettings = async (settings: any) => {
    try {
      await overlayMessaging.updateSettings(settings);
    } catch (error) {
      console.error('GHL Overlay: Failed to update settings', error);
    }
  };

  const handleGetDebugInfo = async () => {
    try {
      const debugInfo = await overlayMessaging.getDebugInfo();
      return debugInfo;
    } catch (error) {
      console.error('GHL Overlay: Failed to get debug info', error);
      return null;
    }
  };

  const handleClearErrors = () => {
    useOverlayStore.getState().clearErrors();
  };

  const renderTabContent = () => {
    if (!isAuthenticated) {
      return (
        <AuthScreen 
          onLogin={handleLogin} 
          isLoading={isLoading} 
        />
      );
    }

    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab 
            onManualSync={handleManualSync}
            attributionData={useOverlayStore.getState().attributionData}
            isLoading={isLoading}
          />
        );
      case 'campaigns':
        return (
          <CampaignsTab 
            isLoading={isLoading}
            campaigns={useOverlayStore.getState().attributionData}
          />
        );
      case 'settings':
        const store = useOverlayStore.getState();
        return (
          <SettingsTab 
            settings={{
              autoSyncEnabled: store.autoSyncEnabled || false,
              syncIntervalMinutes: store.syncIntervalMinutes || 5,
              theme: store.theme,
              debugMode: store.debugMode
            }}
            onUpdateSettings={handleUpdateSettings}
            onSyncNow={handleManualSync}
            onLogout={handleLogout}
            syncStatus={useOverlayStore.getState().syncStatus}
          />
        );
      case 'debug':
        return (
          <DebugTab 
            debugInfo={useOverlayStore.getState()}
            onRefreshDebugInfo={handleGetDebugInfo}
            onClearErrors={handleClearErrors}
          />
        );
      default:
        return (
          <OverviewTab 
            onManualSync={handleManualSync}
            attributionData={useOverlayStore.getState().attributionData}
            isLoading={isLoading}
          />
        );
    }
  };

  if (!isInitialized) {
    return (
      <div className="ghl-overlay-app">
        <LoadingSpinner size="small" label="Initializing..." />
      </div>
    );
  }

  if (!isVisible) {
    return null;
  }

  return (
    <ErrorBoundary>
      {demoMode && (
        <div className="ghl-demo-banner">Demo Mode: Mock data in use</div>
      )}
      <div className={cn('ghl-overlay-app', theme === 'dark' ? 'dark' : '')}>
        <FloatingButton 
          onClick={handleFloatingButtonClick} 
          isAuthenticated={isAuthenticated} 
          isHealthy={isHealthy}
          platform={platform}
        />
        
        {!isCollapsed && (
          <OverlayPanel 
            onClose={() => setCollapsed(true)}
            activeTab={activeTab}
            onTabChange={useOverlayStore.getState().setActiveTab}
            platform={platform}
          >
            {renderTabContent()}
          </OverlayPanel>
        )}
      </div>
    </ErrorBoundary>
  );
}; 