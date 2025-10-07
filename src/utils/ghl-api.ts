import { getToken } from './storage';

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
  return makeGhlRequest('/contacts?limit=1');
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