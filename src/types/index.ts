export interface GHLAuthToken {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  user_id: string;
  location_id: string;
  expires_at: number;
}

export interface GHLUser {
  id: string;
  name: string;
  email: string;
  locationId: string;
  roles: string[];
  avatarUrl?: string;
  phone?: string;
  permissions?: string[];
  accountId?: string;
}

export interface GHLAccount {
  id: string;
  name: string;
  organizationName?: string;
  createdAt: string;
  owner: GHLUser;
  users: GHLUser[];
  plan?: string;
  limits?: Record<string, any>;
  branding?: {
    logoUrl?: string;
    color?: string;
  };
  contactEmail?: string;
  contactPhone?: string;
}

export interface GHLPipeline {
  id: string;
  name: string;
  stages: GHLPipelineStage[];
  locationId: string;
}

export interface GHLPipelineStage {
  id: string;
  name: string;
  position: number;
}

export interface GHLOpportunity {
  id: string;
  name: string;
  pipelineId: string;
  pipelineStageId: string;
  assignedTo: string;
  monetaryValue: number;
  status: 'open' | 'won' | 'lost' | 'abandoned';
  source: string;
  tags: string[];
  customFields: Record<string, any>;
  dateCreated: string;
  dateUpdated: string;
  contactId: string;
  locationId: string;
  campaignId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

export interface FacebookCampaign {
  id: string;
  name: string;
  status: 'ACTIVE' | 'PAUSED' | 'DELETED';
  objective: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  cpm: number;
  cpc: number;
  dateStart: string;
  dateStop: string;
  accountId: string;
}

export interface YouTubeCampaign {
  id: string;
  name: string;
  status: 'ENABLED' | 'PAUSED' | 'REMOVED';
  advertisingChannelType: string;
  cost: number;
  impressions: number;
  clicks: number;
  ctr: number;
  averageCpm: number;
  averageCpc: number;
  customerId: string;
}

export interface AttributionData {
  campaignId: string;
  campaignName: string;
  platform: 'facebook' | 'youtube';
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  opportunities: GHLOpportunity[];
  totalOpportunityValue: number;
  conversionCount: number;
  roas: number;
  costPerLead: number;
  leadValue: number;
  dateRange: {
    start: string;
    end: string;
  };
}

export interface OverlayState {
  isVisible: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  isCollapsed: boolean;
  activeTab: 'overview' | 'campaigns' | 'settings' | 'debug';
  selectedPipelines: string[];
  selectedDateRange: DateRange;
  attributionFilter: AttributionFilter;
  debugMode: boolean;
  theme: 'light' | 'dark';
  user: GHLUser | null;
  lastSync: string | null;
  isRefreshing: boolean;
  autoSyncEnabled?: boolean;
  syncIntervalMinutes?: number;
  platform?: 'facebook' | 'youtube' | null;
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface AttributionFilter {
  pipelines: string[];
  stages: string[];
  tags: string[];
  minValue: number;
  maxValue: number;
  sources: string[];
}

export interface SyncStatus {
  lastSync: string;
  isConnected: boolean;
  errors: string[];
  rateLimit: {
    remaining: number;
    resetTime: string;
  };
}

export interface ErrorState {
  type: 'auth' | 'api' | 'network' | 'parsing' | 'rate_limit';
  message: string;
  code?: string;
  details?: any;
  timestamp: string;
  retry?: boolean;
}

export interface MessagePayload {
  type: 'GET_ATTRIBUTION_DATA' | 'UPDATE_AUTH' | 'SYNC_DATA' | 'UPDATE_FILTERS' | 'TOGGLE_OVERLAY' | 'DEBUG_INFO';
  data?: any;
  requestId?: string;
}

export interface ChromeMessage {
  action: string;
  payload: MessagePayload;
  sender: 'popup' | 'content' | 'background' | 'overlay';
}

export interface DOMSelector {
  facebook: {
    campaignTable: string;
    campaignRow: string;
    campaignName: string;
    spend: string;
    impressions: string;
    clicks: string;
  };
  youtube: {
    campaignTable: string;
    campaignRow: string;
    campaignName: string;
    cost: string;
    impressions: string;
    clicks: string;
  };
}

export interface PlatformConfig {
  name: 'facebook' | 'youtube';
  selectors: DOMSelector['facebook'] | DOMSelector['youtube'];
  urlPatterns: string[];
  extractors: {
    campaigns: (element: Element) => any[];
    campaignMetrics: (element: Element) => any;
  };
}

export interface DebugInfo {
  platform: string;
  isInjected: boolean;
  authStatus: boolean;
  lastApiCall: string;
  domElements: number;
  errors: ErrorState[];
  performance: {
    injectionTime: number;
    apiResponseTime: number;
    renderTime: number;
  };
} 