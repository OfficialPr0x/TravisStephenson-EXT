import { ChromeMessage, GHLUser, SyncStatus } from '@/types';
import { AuthService } from '@/services/auth';
import { GHLApiService } from '@/services/ghl-api';
import { getToken, removeToken, storeToken } from '@/utils/storage';

class BackgroundService {
  private authService: AuthService;
  private ghlApi: GHLApiService;
  private syncInterval: number | null = null;
  private autoSyncEnabled = true;
  private syncIntervalMinutes = 5;

  constructor() {
    this.authService = new AuthService();
    this.ghlApi = this.authService.getGHLApiService();
    
    this.setupMessageListeners();
    this.setupAutoSync();
    this.setupTokenRefreshAlarm();
  }

  private setupMessageListeners(): void {
    chrome.runtime.onMessage.addListener((message: ChromeMessage, sender, sendResponse) => {
      this.handleMessage(message, sender)
        .then(sendResponse)
        .catch(error => {
          console.error('Background message handling error:', error);
          sendResponse({ error: error.message });
        });
      
      return true; // Keep message channel open for async response
    });
  }

  private async handleMessage(message: ChromeMessage, sender: chrome.runtime.MessageSender): Promise<any> {
    const { action, payload } = message;

    switch (action) {
      case 'INITIATE_AUTH':
        return this.handleInitiateAuth();

      case 'CHECK_AUTH_STATUS':
        return this.handleCheckAuthStatus();

      case 'LOGOUT':
        return this.handleLogout();

      case 'GET_ATTRIBUTION_DATA':
        return this.handleGetAttributionData(payload);

      case 'SYNC_DATA':
        return this.handleSyncData(payload);

      case 'GET_PIPELINES':
        return this.handleGetPipelines(payload);

      case 'GET_SYNC_STATUS':
        return this.handleGetSyncStatus();

      case 'UPDATE_SYNC_SETTINGS':
        return this.handleUpdateSyncSettings(payload);

      case 'REFRESH_TOKEN':
        return this.handleRefreshToken();

      case 'GET_DEBUG_INFO':
        return this.handleGetDebugInfo();

      case 'API_REQUEST':
        return this.handleApiRequest(payload);

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  private async handleInitiateAuth(): Promise<{ success: boolean; user?: GHLUser; error?: string }> {
    try {
      const auth = await this.authService.initiateOAuth();
      await storeToken(auth.token);
      const { user } = auth;
      
      return { success: true, user };
    } catch (error) {
      console.error('Authentication failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Authentication failed' };
    }
  }

  private async handleCheckAuthStatus(): Promise<{ isAuthenticated: boolean; user: GHLUser | null }> {
    const authStatus = await this.authService.checkAuthStatus();
    return { isAuthenticated: authStatus.isAuthenticated, user: authStatus.user };
  }

  private async handleLogout(): Promise<{ success: boolean }> {
    await this.authService.logout();
    this.stopAutoSync();
    return { success: true };
  }

  private async handleGetAttributionData(payload: any): Promise<any> {
    const { locationId, campaigns, platform, filters, dateRange } = payload.data;
    
    if (!this.ghlApi.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      // Import attribution engine dynamically to avoid circular dependencies
      const { AttributionEngine } = await import('@/services/attribution-engine');
      const attributionEngine = new AttributionEngine(this.ghlApi);
      
      const attributionData = await attributionEngine.correlateAttributionData(
        campaigns,
        platform,
        locationId,
        filters,
        dateRange
      );

      return { success: true, data: attributionData };
    } catch (error) {
      console.error('Attribution data fetch failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch attribution data' };
    }
  }

  private async handleSyncData(payload: any): Promise<{ success: boolean; lastSync?: string; error?: string }> {
    if (!this.ghlApi.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      // Force refresh of data cache
      const { AttributionEngine } = await import('@/services/attribution-engine');
      const attributionEngine = new AttributionEngine(this.ghlApi);
      attributionEngine.clearCache();

      // Notify content scripts about sync completion
      this.notifyContentScripts('DATA_SYNCED', { timestamp: new Date().toISOString() });

      return { success: true, lastSync: new Date().toISOString() };
    } catch (error) {
      console.error('Data sync failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Sync failed' };
    }
  }

  private async handleGetPipelines(payload: any): Promise<any> {
    const { locationId } = payload.data;
    
    if (!this.ghlApi.isAuthenticated) {
      throw new Error('Not authenticated');
    }

    try {
      const pipelines = await this.ghlApi.getPipelines();
      return { success: true, data: pipelines };
    } catch (error) {
      console.error('Failed to fetch pipelines:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to fetch pipelines' };
    }
  }

  private async handleGetSyncStatus(): Promise<SyncStatus> {
    return this.ghlApi.getSyncStatus();
  }

  private async handleUpdateSyncSettings(payload: any): Promise<{ success: boolean }> {
    const { autoSyncEnabled, intervalMinutes } = payload.data;
    
    this.autoSyncEnabled = autoSyncEnabled;
    this.syncIntervalMinutes = intervalMinutes;
    
    await chrome.storage.local.set({
      autoSyncEnabled,
      syncIntervalMinutes: intervalMinutes
    });

    if (autoSyncEnabled) {
      this.setupAutoSync();
    } else {
      this.stopAutoSync();
    }

    return { success: true };
  }

  private async handleRefreshToken(): Promise<{ success: boolean; error?: string }> {
    try {
      const authResult = await this.authService.refreshAuthentication();
      const isAuthenticated = authResult.isAuthenticated;
      return { success: isAuthenticated };
    } catch (error) {
      console.error('Token refresh failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Token refresh failed' };
    }
  }

  private async handleGetDebugInfo(): Promise<any> {
    const cacheStats = await this.getCacheStats();
    const authStatus = await this.authService.checkAuthStatus();
    const syncStatus = await this.ghlApi.getSyncStatus();
    
    return {
      success: true,
      data: {
        authStatus: authStatus.isAuthenticated,
        user: authStatus.user,
        syncStatus,
        cacheStats,
        autoSyncEnabled: this.autoSyncEnabled,
        syncIntervalMinutes: this.syncIntervalMinutes,
        version: chrome.runtime.getManifest().version
      }
    };
  }

  private async getCacheStats(): Promise<any> {
    try {
      const { AttributionEngine } = await import('@/services/attribution-engine');
      const attributionEngine = new AttributionEngine(this.ghlApi);
      return attributionEngine.getCacheStats();
    } catch {
      return { size: 0, keys: [] };
    }
  }

  private setupAutoSync(): void {
    this.stopAutoSync(); // Clear existing interval
    
    if (!this.autoSyncEnabled) return;

    this.syncInterval = setInterval(async () => {
      try {
        if (this.ghlApi.isAuthenticated) {
          await this.handleSyncData({ data: {} });
        }
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }, this.syncIntervalMinutes * 60 * 1000) as any;
  }

  private stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  private setupTokenRefreshAlarm(): void {
    // Set up alarm to check token expiry every hour
    chrome.alarms.create('tokenRefresh', { periodInMinutes: 60 });
    
    chrome.alarms.onAlarm.addListener(async (alarm) => {
      if (alarm.name === 'tokenRefresh') {
        try {
          const authStatus = await this.authService.checkAuthStatus();
          if (authStatus.isAuthenticated) {
            // Check if token expires within next 30 minutes
            const tokenData = await getToken();
            // TODO: Update this logic if tokenData structure changes to include expires_at
            // For now, skip expiry check since tokenData is a string
            // const expiresAt = tokenData.expires_at;
            // const thirtyMinutesFromNow = Date.now() + (30 * 60 * 1000);
            // if (expiresAt <= thirtyMinutesFromNow) {
            //   await this.authService.refreshAuthentication();
            // }
          }
        } catch (error) {
          console.error('Token refresh alarm error:', error);
        }
      }
    });
  }

  private notifyContentScripts(action: string, data: any): void {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id && (
          tab.url?.includes('facebook.com/adsmanager') ||
          tab.url?.includes('ads.youtube.com')
        )) {
          chrome.tabs.sendMessage(tab.id, {
            action,
            payload: { type: action, data },
            sender: 'background'
          }).catch(() => {
            // Tab might not have content script loaded
          });
        }
      });
    });
  }

  async initialize(): Promise<void> {
    try {
      // Load sync settings
      const settings = await chrome.storage.local.get(['autoSyncEnabled', 'syncIntervalMinutes']);
      this.autoSyncEnabled = settings.autoSyncEnabled ?? true;
      this.syncIntervalMinutes = settings.syncIntervalMinutes ?? 5;

      // Check initial auth status
      await this.authService.checkAuthStatus();

      // Setup auto-sync if enabled
      if (this.autoSyncEnabled) {
        this.setupAutoSync();
      }

      console.log('Background service initialized');
    } catch (error) {
      console.error('Background service initialization failed:', error);
    }
  }

  private async handleApiRequest(payload: any): Promise<any> {
    const { endpoint, method = 'GET', headers = {}, body } = payload.data;
    
    try {
      const response = await fetch(endpoint, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
      
      const responseData = await response.json().catch(() => ({}));
      
      return {
        success: response.ok,
        data: responseData,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      };
    } catch (error) {
      console.error('API request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'API request failed'
      };
    }
  }
}

console.log('GHL Attribution background script loaded');

// Listen for install or update
chrome.runtime.onInstalled.addListener(() => {
  console.log('GHL Attribution extension installed or updated');
});

// Listen for tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.startsWith('http')) {
    console.log('Tab updated, attempting to inject content script');
    
    // Try to force inject the content script
    chrome.scripting.executeScript({
      target: { tabId },
      files: ['content-script.js']
    }).catch(error => {
      console.error('Failed to inject content script:', error);
    });
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);
  
  if (message.action === 'INJECT_CONTENT_SCRIPT' && message.tabId) {
    chrome.scripting.executeScript({
      target: { tabId: message.tabId },
      files: ['content-script.js']
    }).then(() => {
      sendResponse({ success: true });
    }).catch(error => {
      console.error('Script injection error:', error);
      sendResponse({ success: false, error: error.message });
    });
    
    return true; // Keep the message channel open
  }
});

// Add storage for attribution data
let attributionData: any[] = [];

// Add this handler to your existing message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);
  
  if (message.action === 'STORE_ATTRIBUTION_DATA') {
    // Store the attribution data
    attributionData.push({
      ...message.data,
      tabId: sender.tab?.id,
      url: sender.tab?.url,
      timestamp: Date.now()
    });
    
    console.log('Attribution data stored:', attributionData);
    
    // Optionally, sync with storage
    chrome.storage.local.set({ attributionData });
    
    sendResponse({ success: true });
    return true;
  }
  
  if (message.action === 'GET_ATTRIBUTION_DATA') {
    // Return stored attribution data
    sendResponse({ success: true, data: attributionData });
    return true;
  }
  
  // ... other message handlers
});

// Initialize background service
const backgroundService = new BackgroundService();
backgroundService.initialize();

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('GHL Attribution Overlay installed');
    // Set default settings
    chrome.storage.local.set({
      autoSyncEnabled: true,
      syncIntervalMinutes: 5,
      debugMode: false,
      theme: 'light'
    });
  }
});

// Handle extension startup
chrome.runtime.onStartup.addListener(() => {
  console.log('GHL Attribution Overlay started');
  backgroundService.initialize();
});

// Export for testing
export {}; 