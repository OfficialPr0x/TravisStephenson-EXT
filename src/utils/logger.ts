// Create a dedicated logging utility
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

export class Logger {
  private static instance: Logger;
  private logBuffer: Array<{level: LogLevel, message: string, data?: any, timestamp: number}> = [];
  
  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }
  
  log(level: LogLevel, message: string, data?: any): void {
    const logEntry = {
      level,
      message,
      data,
      timestamp: Date.now()
    };
    
    this.logBuffer.push(logEntry);
    
    // Keep buffer at a reasonable size
    if (this.logBuffer.length > 1000) {
      this.logBuffer.shift();
    }
    
    // Log to console in development
    const isProduction = typeof window !== 'undefined' && 
                         window.location?.hostname !== 'localhost';
    
    if (!isProduction) {
      // Safe console access
      if (level === LogLevel.DEBUG) console.debug(message, data || '');
      if (level === LogLevel.INFO) console.info(message, data || '');
      if (level === LogLevel.WARN) console.warn(message, data || '');
      if (level === LogLevel.ERROR) console.error(message, data || '');
    }
    
    // Send critical logs to background script for storage
    if (level === LogLevel.ERROR) {
      try {
        chrome.runtime.sendMessage({
          action: 'STORE_LOG',
          log: logEntry
        });
      } catch (e) {
        // Failsafe in case messaging fails
        console.error('Failed to send log to background:', e);
      }
    }
  }
  
  debug(message: string, data?: any): void {
    this.log(LogLevel.DEBUG, message, data);
  }
  
  info(message: string, data?: any): void {
    this.log(LogLevel.INFO, message, data);
  }
  
  warn(message: string, data?: any): void {
    this.log(LogLevel.WARN, message, data);
  }
  
  error(message: string, data?: any): void {
    this.log(LogLevel.ERROR, message, data);
  }
  
  getLogs(): Array<{level: LogLevel, message: string, data?: any, timestamp: number}> {
    return [...this.logBuffer];
  }
}

export const logger = Logger.getInstance(); 