import { logger } from '../utils/logger';

export class ApiService {
  private baseUrl: string;
  private apiKey: string | null = null;
  
  constructor(baseUrl: string = 'https://api.gohighlevel.com/v1') {
    this.baseUrl = baseUrl;
  }
  
  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }
  
  async sendAttributionData(data: any): Promise<{success: boolean, message?: string, data?: any}> {
    if (!this.apiKey) {
      logger.error('API key not set');
      return { success: false, message: 'API key not set' };
    }
    
    try {
      const response = await fetch(`${this.baseUrl}/attribution`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      
      const result = await response.json();
      logger.info('Attribution data sent successfully', { data });
      return { success: true, data: result };
    } catch (error) {
      logger.error('Failed to send attribution data', { error, data });
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  async validateConnection(): Promise<boolean> {
    if (!this.apiKey) return false;
    
    try {
      const response = await fetch(`${this.baseUrl}/auth/validate`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });
      
      return response.ok;
    } catch (error) {
      logger.error('Connection validation failed', { error });
      return false;
    }
  }
}

export const apiService = new ApiService(); 