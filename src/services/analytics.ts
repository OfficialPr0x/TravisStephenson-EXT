import { logger } from '../utils/logger';

interface Event {
  category: string;
  action: string;
  label?: string;
  value?: number;
  timestamp: number;
}

export class Analytics {
  private events: Event[] = [];
  private readonly MAX_EVENTS = 1000;
  
  trackEvent(category: string, action: string, label?: string, value?: number): void {
    const event: Event = {
      category,
      action,
      label,
      value,
      timestamp: Date.now()
    };
    
    this.events.push(event);
    
    // Trim events array if it gets too large
    if (this.events.length > this.MAX_EVENTS) {
      this.events = this.events.slice(-this.MAX_EVENTS);
    }
    
    // Send to background for persistence
    try {
      chrome.runtime.sendMessage({
        action: 'TRACK_EVENT',
        event
      });
    } catch (e) {
      logger.error('Failed to send analytics event', { error: e, event });
    }
    
    logger.debug('Event tracked', { event });
  }
  
  getEvents(): Event[] {
    return [...this.events];
  }
  
  clearEvents(): void {
    this.events = [];
  }
}

export const analytics = new Analytics(); 