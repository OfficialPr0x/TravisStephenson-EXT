                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      import { FacebookCampaign, YouTubeCampaign, PlatformConfig, DOMSelector } from '@/types';

export class PlatformDetectorService {
  private platformConfig: Record<string, PlatformConfig>;
  private currentPlatform: 'facebook' | 'youtube' | null = null;
  private domObserver: MutationObserver | null = null;
  private retryAttempts = 0;
  private maxRetries = 5;

  constructor() {
    this.platformConfig = {
      facebook: {
        name: 'facebook',
        urlPatterns: [
          'facebook.com/adsmanager',
          'business.facebook.com/adsmanager'
        ],
        selectors: {
          campaignTable: '[data-testid="campaign-table"], .adsManagerTable, [role="grid"]',
          campaignRow: '[data-testid="campaign-row"], .adsManagerRow, [role="row"]',
          campaignName: '[data-testid="campaign-name"], .campaignName, .adsManagerCampaignName',
          spend: '[data-testid="spend"], .spend, .adsManagerSpend',
          impressions: '[data-testid="impressions"], .impressions, .adsManagerImpressions',
          clicks: '[data-testid="clicks"], .clicks, .adsManagerClicks'
        },
        extractors: {
          campaigns: this.extractFacebookCampaigns.bind(this),
          campaignMetrics: this.extractFacebookMetrics.bind(this)
        }
      },
      youtube: {
        name: 'youtube',
        urlPatterns: [
          'ads.youtube.com'
        ],
        selectors: {
          campaignTable: '.campaign-table, [data-test="campaign-table"], .summary-table',
          campaignRow: '.campaign-row, [data-test="campaign-row"], .summary-row',
          campaignName: '.campaign-name, [data-test="campaign-name"], .summary-campaign-name',
          cost: '.cost, [data-test="cost"], .summary-cost',
          impressions: '.impressions, [data-test="impressions"], .summary-impressions',
          clicks: '.clicks, [data-test="clicks"], .summary-clicks'
        },
        extractors: {
          campaigns: this.extractYouTubeCampaigns.bind(this),
          campaignMetrics: this.extractYouTubeMetrics.bind(this)
        }
      }
    };

    this.detectCurrentPlatform();
    this.setupDOMObserver();
  }

  detectCurrentPlatform(): 'facebook' | 'youtube' | null {
    const url = window.location.href;
    
    for (const [platform, config] of Object.entries(this.platformConfig)) {
      if (config.urlPatterns.some(pattern => url.includes(pattern))) {
        this.currentPlatform = platform as 'facebook' | 'youtube';
        return this.currentPlatform;
      }
    }
    
    return null;
  }

  getCurrentPlatform(): 'facebook' | 'youtube' | null {
    return this.currentPlatform;
  }

  async waitForElement(selector: string, timeout: number = 10000): Promise<Element | null> {
    return new Promise((resolve) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        resolve(null);
      }, timeout);
    });
  }

  async extractCampaignData(): Promise<FacebookCampaign[] | YouTubeCampaign[]> {
    if (!this.currentPlatform) {
      throw new Error('Platform not detected');
    }

    const config = this.platformConfig[this.currentPlatform];
    
    // Wait for campaign table to load
    const table = await this.waitForElement(config.selectors.campaignTable);
    if (!table) {
      throw new Error('Campaign table not found');
    }

    // Extract campaigns using platform-specific extractor
    const campaigns = config.extractors.campaigns(table);
    
    if (campaigns.length === 0 && this.retryAttempts < this.maxRetries) {
      this.retryAttempts++;
      await this.delay(1000);
      return this.extractCampaignData();
    }

    this.retryAttempts = 0;
    return campaigns;
  }

  private extractFacebookCampaigns(tableElement: Element): FacebookCampaign[] {
    const campaigns: FacebookCampaign[] = [];
    const config = this.platformConfig.facebook;
    
    // Try multiple selector strategies
    const selectors = [
      config.selectors.campaignRow,
      '[role="row"]:not([role="row"] [role="row"])', // Top-level rows only
      '.adsManagerTable tr',
      '[data-testid*="campaign"]',
      '.campaignRow'
    ];

    let rows: NodeListOf<Element> | null = null;
    
    for (const selector of selectors) {
      rows = tableElement.querySelectorAll(selector);
      if (rows.length > 0) break;
    }

    if (!rows || rows.length === 0) return campaigns;

    rows.forEach((row, index) => {
      try {
        // Skip header row
        if (index === 0 && this.isHeaderRow(row)) return;

        const campaign = this.extractFacebookMetrics(row);
        if (campaign && campaign.name) {
          campaigns.push(campaign);
        }
      } catch (error) {
        console.warn('Failed to extract campaign from row:', error);
      }
    });

    return campaigns;
  }

  private extractFacebookMetrics(rowElement: Element): FacebookCampaign | null {
    try {
      // Campaign name extraction with multiple strategies
      const nameElement = this.findElementBySelectors(rowElement, [
        '[data-testid*="campaign-name"]',
        '.campaignName',
        'a[href*="campaign"]',
        '.adsManagerCampaignName',
        'span[title]',
        '.link'
      ]);

      const name = nameElement?.textContent?.trim() || 
                   nameElement?.getAttribute('title') || '';

      if (!name) return null;

      // Extract metrics with fallback strategies
      const spend = this.extractNumericValue(rowElement, [
        '[data-testid*="spend"]',
        '.spend',
        '.adsManagerSpend',
        'span:contains("$")',
        '[title*="$"]'
      ]);

      const impressions = this.extractNumericValue(rowElement, [
        '[data-testid*="impressions"]',
        '.impressions',
        '.adsManagerImpressions'
      ]);

      const clicks = this.extractNumericValue(rowElement, [
        '[data-testid*="clicks"]',
        '.clicks', 
        '.adsManagerClicks'
      ]);

      // Calculate derived metrics
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const cpc = clicks > 0 ? spend / clicks : 0;
      const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0;

      return {
        id: this.generateCampaignId(name),
        name,
        status: this.extractCampaignStatus(rowElement),
        objective: this.extractCampaignObjective(rowElement) || 'Unknown',
        spend,
        impressions,
        clicks,
        ctr,
        cpm,
        cpc,
        dateStart: this.getCurrentDateRange().start,
        dateStop: this.getCurrentDateRange().end,
        accountId: this.extractAccountId() || 'unknown'
      };
    } catch (error) {
      console.error('Error extracting Facebook campaign metrics:', error);
      return null;
    }
  }

  private extractYouTubeCampaigns(tableElement: Element): YouTubeCampaign[] {
    const campaigns: YouTubeCampaign[] = [];
    const config = this.platformConfig.youtube;
    
    const rows = tableElement.querySelectorAll(config.selectors.campaignRow);
    
    rows.forEach((row, index) => {
      try {
        // Skip header row
        if (index === 0 && this.isHeaderRow(row)) return;

        const campaign = this.extractYouTubeMetrics(row);
        if (campaign && campaign.name) {
          campaigns.push(campaign);
        }
      } catch (error) {
        console.warn('Failed to extract YouTube campaign from row:', error);
      }
    });

    return campaigns;
  }

  private extractYouTubeMetrics(rowElement: Element): YouTubeCampaign | null {
    try {
      const nameElement = this.findElementBySelectors(rowElement, [
        '[data-test*="campaign-name"]',
        '.campaign-name',
        '.summary-campaign-name',
        'a[href*="campaign"]'
      ]);

      const name = nameElement?.textContent?.trim() || '';
      if (!name) return null;

      const cost = this.extractNumericValue(rowElement, [
        '[data-test*="cost"]',
        '.cost',
        '.summary-cost'
      ]);

      const impressions = this.extractNumericValue(rowElement, [
        '[data-test*="impressions"]',
        '.impressions',
        '.summary-impressions'
      ]);

      const clicks = this.extractNumericValue(rowElement, [
        '[data-test*="clicks"]',
        '.clicks',
        '.summary-clicks'
      ]);

      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const averageCpc = clicks > 0 ? cost / clicks : 0;
      const averageCpm = impressions > 0 ? (cost / impressions) * 1000 : 0;

      return {
        id: this.generateCampaignId(name),
        name,
        status: this.extractYouTubeStatus(rowElement),
        advertisingChannelType: 'VIDEO',
        cost,
        impressions,
        clicks,
        ctr,
        averageCpm,
        averageCpc,
        customerId: this.extractCustomerId() || 'unknown'
      };
    } catch (error) {
      console.error('Error extracting YouTube campaign metrics:', error);
      return null;
    }
  }

  private findElementBySelectors(parent: Element, selectors: string[]): Element | null {
    for (const selector of selectors) {
      const element = parent.querySelector(selector);
      if (element) return element;
    }
    return null;
  }

  private extractNumericValue(parent: Element, selectors: string[]): number {
    const element = this.findElementBySelectors(parent, selectors);
    if (!element) return 0;

    const text = element.textContent || element.getAttribute('title') || '0';
    const numericText = text.replace(/[$,\s%]/g, '');
    return parseFloat(numericText) || 0;
  }

  private extractCampaignStatus(rowElement: Element): 'ACTIVE' | 'PAUSED' | 'DELETED' {
    const statusElement = this.findElementBySelectors(rowElement, [
      '[data-testid*="status"]',
      '.status',
      '.campaignStatus'
    ]);

    const statusText = statusElement?.textContent?.toLowerCase() || '';
    
    if (statusText.includes('active') || statusText.includes('running')) return 'ACTIVE';
    if (statusText.includes('paused')) return 'PAUSED';
    return 'ACTIVE'; // Default
  }

  private extractYouTubeStatus(rowElement: Element): 'ENABLED' | 'PAUSED' | 'REMOVED' {
    const statusElement = this.findElementBySelectors(rowElement, [
      '[data-test*="status"]',
      '.status'
    ]);

    const statusText = statusElement?.textContent?.toLowerCase() || '';
    
    if (statusText.includes('enabled') || statusText.includes('active')) return 'ENABLED';
    if (statusText.includes('paused')) return 'PAUSED';
    return 'ENABLED'; // Default
  }

  private extractCampaignObjective(rowElement: Element): string | null {
    const objectiveElement = this.findElementBySelectors(rowElement, [
      '[data-testid*="objective"]',
      '.objective',
      '.campaignObjective'
    ]);

    return objectiveElement?.textContent?.trim() || null;
  }

  private extractAccountId(): string | null {
    const url = window.location.href;
    const match = url.match(/act=(\d+)/);
    return match ? match[1] : null;
  }

  private extractCustomerId(): string | null {
    const url = window.location.href;
    const match = url.match(/customer\/(\d+)/);
    return match ? match[1] : null;
  }

  private getCurrentDateRange(): { start: string; end: string } {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    return {
      start: thirtyDaysAgo.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  }

  private generateCampaignId(name: string): string {
    return btoa(name).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
  }

  private isHeaderRow(row: Element): boolean {
    const text = row.textContent?.toLowerCase() || '';
    return text.includes('campaign') && 
           (text.includes('spend') || text.includes('cost') || text.includes('impressions'));
  }

  private setupDOMObserver(): void {
    this.domObserver = new MutationObserver((mutations) => {
      let shouldReextract = false;
      
      mutations.forEach((mutation) => {
        // Check if campaign table content has changed
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          const hasRelevantChanges = Array.from(mutation.addedNodes).some(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as Element;
              return element.querySelector('[data-testid*="campaign"]') ||
                     element.querySelector('.campaign') ||
                     element.classList.contains('campaign') ||
                     element.getAttribute('data-testid')?.includes('campaign');
            }
            return false;
          });
          
          if (hasRelevantChanges) {
            shouldReextract = true;
          }
        }
      });

      if (shouldReextract) {
        this.dispatchDataUpdateEvent();
      }
    });

    this.domObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false
    });
  }

  private dispatchDataUpdateEvent(): void {
    window.dispatchEvent(new CustomEvent('ghl-campaign-data-updated', {
      detail: { platform: this.currentPlatform }
    }));
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  destroy(): void {
    if (this.domObserver) {
      this.domObserver.disconnect();
      this.domObserver = null;
    }
  }
} 

export function detectPlatform(): 'facebook' | 'youtube' | null {
  const fbMarkers = [
    () => document.querySelector('[data-testid="ads_manager"]'),
    () => document.querySelector('[aria-label="Campaigns"]'),
    () => document.querySelector('div[role="navigation"]'),
    () => !!document.querySelector('meta[content*="facebook"]')
  ];
  if (fbMarkers.some(fn => !!fn())) return 'facebook';
  // Add YouTube detection as needed
  const ytMarkers = [
    () => document.querySelector('ytd-app'),
    () => document.querySelector('meta[content*="youtube"]')
  ];
  if (ytMarkers.some(fn => !!fn())) return 'youtube';
  return null;
}

export function getSelectorStatus() {
  const fbMarkers = [
    () => document.querySelector('[data-testid="ads_manager"]'),
    () => document.querySelector('[aria-label="Campaigns"]'),
    () => document.querySelector('div[role="navigation"]'),
    () => !!document.querySelector('meta[content*="facebook"]')
  ];
  const ytMarkers = [
    () => document.querySelector('ytd-app'),
    () => document.querySelector('meta[content*="youtube"]')
  ];
  return {
    facebook: fbMarkers.some(fn => !!fn()),
    youtube: ytMarkers.some(fn => !!fn())
  };
} 