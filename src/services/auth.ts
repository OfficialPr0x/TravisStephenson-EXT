import { getToken, removeToken } from '@/utils/storage';
import { GHLUser } from '@/types';
import { GHLApiService, GHLApiImplementation } from './ghl-api';

// Add this function for storing tokens
export const storeToken = async (token: string): Promise<void> => {
  await chrome.storage.local.set({ token });
};

export class AuthService {
  async authenticate(apiKey: string): Promise<{ isAuthenticated: boolean; user: GHLUser; token: string }> {
    try {
      if (!apiKey) {
        return { isAuthenticated: false, user: null, token: '' };
      }
      
      const user: GHLUser = {
        id: 'test-user-id',
        name: 'Test User',
        email: 'testuser@example.com',
        locationId: '12345',
        roles: ['user']
      };
      
      await storeToken(apiKey);
      
      return { isAuthenticated: true, user, token: apiKey };
    } catch (error) {
      console.error('Authentication error:', error);
      return { isAuthenticated: false, user: null, token: '' };
    }
  }
  
  async logout(): Promise<boolean> {
    try {
      await removeToken();
      return true;
    } catch (error) {
      console.error('Logout error:', error);
      return false;
    }
  }
  
  async checkAuthStatus(): Promise<{ isAuthenticated: boolean; user: GHLUser | null; token: string }> {
    try {
      const token = await getToken();
      console.log('[AuthService] checkAuthStatus token:', token);
      if (!token) {
        return { isAuthenticated: false, user: null, token: '' };
      }
      // Optionally, validate the token here with an API call
      // For now, just return true if token exists
      // TODO: Replace with real user data if available
      const user: GHLUser = {
        id: 'persisted-user-id',
        name: 'Persisted User',
        email: 'persisteduser@example.com',
        locationId: 'persisted-location-id',
        roles: ['user']
      };
      return { isAuthenticated: true, user, token };
    } catch (error) {
      console.error('[AuthService] Auth status check error:', error);
      return { isAuthenticated: false, user: null, token: '' };
    }
  }

  async initiateOAuth(): Promise<{ isAuthenticated: boolean; user: GHLUser; token: string }> {
    try {
      const token = "test-token-" + Date.now();
      await storeToken(token);
      const user: GHLUser = {
        id: 'test-user-id',
        name: 'Test User',
        email: 'testuser@example.com',
        locationId: '12345',
        roles: ['user']
      };
      return { isAuthenticated: true, user, token };
    } catch (error) {
      console.error("OAuth error:", error);
      return { isAuthenticated: false, user: null, token: '' };
    }
  }

  async refreshAuthentication(): Promise<{ isAuthenticated: boolean; user: GHLUser; token: string }> {
    return this.checkAuthStatus();
  }

  getGHLApiService(): GHLApiService {
    return new GHLApiImplementation("test-token");
  }
} 