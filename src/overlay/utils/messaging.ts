import { ChromeMessage } from '@/types';

type MessageHandler = (data: any) => void;
type UnsubscribeFunction = () => void;

interface OverlayMessaging {
  subscribe: (type: string, handler: MessageHandler) => UnsubscribeFunction;
  unsubscribe: (type: string, handler: MessageHandler) => void;
  checkAuthStatus: () => Promise<{ isAuthenticated: boolean; user: any }>;
  initiateAuth: () => Promise<any>;
  logout: () => Promise<any>;
  getPipelines: (locationId: string) => Promise<any>;
  syncData: () => Promise<any>;
  getSyncStatus: () => Promise<any>;
  updateSettings: (settings: any) => Promise<any>;
  getDebugInfo: () => Promise<any>;
  requestAttributionData: (payload: any) => void;
}

class OverlayMessagingService implements OverlayMessaging {
  private handlers: Map<string, Set<MessageHandler>> = new Map();
  
  constructor() {
    this.setupMessageListener();
  }
  
  private setupMessageListener(): void {
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      
      const { type, data, source } = event.data;
      
      if (source === 'ghl-content-script' && type && this.handlers.has(type)) {
        const handlers = this.handlers.get(type);
        if (handlers) {
          handlers.forEach(handler => {
            try {
              handler(data);
            } catch (error) {
              console.error(`Error in message handler for ${type}:`, error);
            }
          });
        }
      }
    });
  }
  
  subscribe(type: string, handler: MessageHandler): UnsubscribeFunction {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    
    const handlers = this.handlers.get(type);
    handlers?.add(handler);
    
    return () => this.unsubscribe(type, handler);
  }
  
  unsubscribe(type: string, handler: MessageHandler): void {
    const handlers = this.handlers.get(type);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.handlers.delete(type);
      }
    }
  }
  
  private async sendMessage(action: string, payload: any = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage({
          action,
          payload: {
            type: action,
            data: payload
          },
          sender: 'overlay'
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(chrome.runtime.lastError);
            return;
          }
          
          if (response && response.error) {
            reject(new Error(response.error));
            return;
          }
          
          resolve(response);
        });
      } catch (error) {
        reject(error);
      }
    });
  }
  
  async checkAuthStatus(): Promise<{ isAuthenticated: boolean; user: any }> {
    try {
      const response = await this.sendMessage('CHECK_AUTH_STATUS');
      return response;
    } catch (error) {
      console.error('Failed to check auth status:', error);
      return { isAuthenticated: false, user: null };
    }
  }

  async initiateAuth(): Promise<any> {
    try {
      const response = await this.sendMessage('INITIATE_AUTH');
      return response;
    } catch (error) {
      console.error('Failed to initiate authentication:', error);
      throw error;
    }
  }

  async logout(): Promise<any> {
    try {
      const response = await this.sendMessage('LOGOUT');
      return response;
    } catch (error) {
      console.error('Failed to logout:', error);
      throw error;
    }
  }
  
  async getPipelines(locationId: string): Promise<any> {
    try {
      const response = await this.sendMessage('GET_PIPELINES', { locationId });
      return response;
    } catch (error) {
      console.error('Failed to get pipelines:', error);
      throw error;
    }
  }
  
  async syncData(): Promise<any> {
    try {
      const response = await this.sendMessage('SYNC_DATA', {});
      return response;
    } catch (error) {
      console.error('Failed to sync data:', error);
      throw error;
    }
  }
  
  async getSyncStatus(): Promise<any> {
    try {
      const response = await this.sendMessage('GET_SYNC_STATUS');
      return response;
    } catch (error) {
      console.error('Failed to get sync status:', error);
      throw error;
    }
  }

  async updateSettings(settings: any): Promise<any> {
    try {
      const response = await this.sendMessage('UPDATE_SYNC_SETTINGS', settings);
      return response;
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw error;
    }
  }

  async getDebugInfo(): Promise<any> {
    try {
      const response = await this.sendMessage('GET_DEBUG_INFO');
      return response;
    } catch (error) {
      console.error('Failed to get debug info:', error);
      throw error;
    }
  }
  
  requestAttributionData(payload: any): void {
    window.postMessage({
      type: 'GHL_OVERLAY_REQUEST_ATTRIBUTION',
      payload,
      source: 'ghl-overlay-app'
    }, '*');
  }
}

export const overlayMessaging = new OverlayMessagingService(); 