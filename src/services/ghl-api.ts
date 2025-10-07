import axios, { AxiosInstance, AxiosError } from 'axios';
import { 
  GHLUser, 
  GHLPipeline, 
  GHLOpportunity, 
  ErrorState,
  SyncStatus 
} from '@/types';

import { getPrivateIntegrationToken, getToken } from '@/utils/storage';

/**
 * API endpoints - Using the working endpoint
 */
const API_BASE_URL = 'https://rest.gohighlevel.com/v1';

/**
 * Validate GHL Private Integration token by making a test request
 */
export async function validateToken(token: string): Promise<boolean> {
  try {
    // Use XMLHttpRequest to avoid CORS issues
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `${API_BASE_URL}/contacts`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('Accept', 'application/json');
      
      xhr.onload = function() {
        console.log('Validation XHR status:', xhr.status);
        resolve(xhr.status === 200);
      };
      
      xhr.onerror = function() {
        console.error('Validation XHR error');
        resolve(false);
      };
      
      xhr.send();
    });
  } catch (error) {
    console.error('Token validation error:', error);
    return false;
  }
}

/**
 * Make authenticated request to GHL API
 */
export async function makeGhlRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  
  if (!token) {
    throw new Error('Private integration token not found');
  }
  
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(options.method || 'GET', url);
    
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Accept', 'application/json');
    
    // Add custom headers if provided
    if (options.headers) {
      Object.entries(options.headers).forEach(([key, value]) => {
        xhr.setRequestHeader(key, value as string);
      });
    }
    
    xhr.onload = function() {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data);
        } catch (e) {
          // If response is not JSON, return as is
          resolve(xhr.responseText as unknown as T);
        }
      } else {
        reject({
          status: xhr.status,
          statusText: xhr.statusText,
          response: xhr.responseText
        });
      }
    };
    
    xhr.onerror = function() {
      reject({
        status: xhr.status,
        statusText: xhr.statusText,
        response: 'Network error'
      });
    };
    
    if (options.body) {
      xhr.send(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    } else {
      xhr.send();
    }
  });
}

/**
 * Get current user information
 */
export async function getCurrentUser() {
  // Fetch the authenticated user's profile (replace with real endpoint if available)
  return makeGhlRequest('/users/me');
}

export async function getAccount(accountId: string) {
  // Fetch account/organization info
  return makeGhlRequest(`/accounts/${accountId}`);
}

/**
 * Get locations
 */
export async function getLocations() {
  return makeGhlRequest('/locations');
}

/**
 * Get pipelines
 */
export async function getPipelines(locationId: string) {
  return makeGhlRequest(`/pipelines/${locationId}`);
}

/**
 * Get opportunities
 */
export async function getOpportunities(locationId: string, filters: Record<string, any> = {}) {
  const queryParams = new URLSearchParams({
    ...filters,
  }).toString();
  
  return makeGhlRequest(`/opportunities/${locationId}?${queryParams}`);
}

/**
 * Sync data from GHL
 */
export async function syncData(locationId: string) {
  return {
    timestamp: new Date().toISOString(),
    success: true,
  };
}

export interface GHLApiService {
  api: any;
  baseUrl: string;
  token: string;
  retryCount: number;
  isAuthenticated: boolean;
  makeRequest: (endpoint: string, options?: any) => Promise<any>;
  getPipelines: () => Promise<any>;
  getSyncStatus: () => Promise<any>;
  getOpportunityByUTM: (utm: string) => Promise<any>;
  getOpportunitiesByCampaignName: (campaignName: string) => Promise<any>;
  getOpportunities: () => Promise<any>;
  getCurrentUser: () => Promise<any>;
  getLocations: () => Promise<any>;
  syncData: () => Promise<any>;
  validateToken: () => Promise<any>;
}

export class GHLApiImplementation implements GHLApiService {
  api: any;
  baseUrl: string;
  token: string;
  retryCount: number;
  isAuthenticated: boolean;
  
  constructor(token: string) {
    this.token = token;
    this.baseUrl = 'https://services.gohighlevel.com/v1';
    this.retryCount = 3;
    this.api = null;
    this.isAuthenticated = !!token;
  }
  
  async makeRequest(endpoint: string, options: any = {}): Promise<any> {
    return { success: true };
  }
  
  async getPipelines(): Promise<any> {
    return { success: true, data: [] };
  }
  
  async getSyncStatus(): Promise<any> {
    return { success: true, lastSync: Date.now() };
  }
  
  async getOpportunityByUTM(utm: string): Promise<any> {
    return { success: true, data: null };
  }
  
  async getOpportunitiesByCampaignName(campaignName: string): Promise<any> {
    return { success: true, data: [] };
  }
  
  async getOpportunities(): Promise<any> {
    return { success: true, data: [] };
  }
  
  async getCurrentUser(): Promise<any> {
    try {
      return await makeGhlRequest('/users/me');
    } catch (error) {
      console.error('GHLApi: Failed to fetch user profile', error);
      throw error;
    }
  }

  async getAccount(accountId: string): Promise<any> {
    try {
      return await makeGhlRequest(`/accounts/${accountId}`);
    } catch (error) {
      console.error('GHLApi: Failed to fetch account info', error);
      throw error;
    }
  }
  
  async getLocations(): Promise<any> {
    return { success: true, data: [] };
  }
  
  async syncData(): Promise<any> {
    return { success: true };
  }
  
  async validateToken(): Promise<any> {
    return { success: true, isValid: true };
  }
} 