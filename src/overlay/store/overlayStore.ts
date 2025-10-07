import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  OverlayState, 
  AttributionData, 
  GHLUser, 
  GHLAccount,
  GHLPipeline,
  AttributionFilter,
  DateRange,
  ErrorState,
  SyncStatus
} from '@/types';

interface OverlayStore extends OverlayState {
  // Data
  attributionData: AttributionData[];
  user: GHLUser | null;
  account: GHLAccount | null;
  pipelines: GHLPipeline[];
  syncStatus: SyncStatus | null;
  errors: ErrorState[];
  
  // UI State
  isCollapsed: boolean;
  activeTab: 'overview' | 'campaigns' | 'settings' | 'debug';
  
  // Performance
  lastSync: string | null;
  isRefreshing: boolean;
  
  // Actions
  setAuthenticated: (isAuthenticated: boolean, user?: GHLUser | null, account?: GHLAccount | null) => void;
  setAttributionData: (data: AttributionData[]) => void;
  updateFilters: (filters: Partial<AttributionFilter>) => void;
  setDateRange: (dateRange: DateRange) => void;
  setPipelines: (pipelines: GHLPipeline[]) => void;
  setSyncStatus: (status: SyncStatus) => void;
  addError: (error: ErrorState) => void;
  clearErrors: () => void;
  setLoading: (isLoading: boolean) => void;
  setCollapsed: (isCollapsed: boolean) => void;
  setActiveTab: (tab: 'overview' | 'campaigns' | 'settings' | 'debug') => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setDebugMode: (debugMode: boolean) => void;
  setRefreshing: (isRefreshing: boolean) => void;
  updateLastSync: () => void;
  reset: () => void;
  setAccount: (account: GHLAccount | null) => void;
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
}

const defaultDateRange: DateRange = {
  start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
  end: new Date()
};

const defaultFilters: AttributionFilter = {
  pipelines: [],
  stages: [],
  tags: [],
  minValue: 0,
  maxValue: 1000000,
  sources: []
};

const initialState: Omit<OverlayStore, keyof Actions> = {
  // Auth & User
  isAuthenticated: false,
  user: null,
  account: null,
  
  // UI State
  isVisible: true,
  isLoading: false,
  isCollapsed: false,
  activeTab: 'overview',
  debugMode: false,
  theme: 'light',
  
  // Data
  attributionData: [],
  pipelines: [],
  syncStatus: null,
  errors: [],
  
  // Filters
  selectedPipelines: [],
  selectedDateRange: defaultDateRange,
  attributionFilter: defaultFilters,
  
  // Performance
  lastSync: null,
  isRefreshing: false,
  demoMode: false
};

type Actions = Pick<OverlayStore, 
  | 'setAuthenticated'
  | 'setAttributionData'
  | 'updateFilters'
  | 'setDateRange'
  | 'setPipelines'
  | 'setSyncStatus'
  | 'addError'
  | 'clearErrors'
  | 'setLoading'
  | 'setCollapsed'
  | 'setActiveTab'
  | 'setTheme'
  | 'setDebugMode'
  | 'setRefreshing'
  | 'updateLastSync'
  | 'reset'
  | 'setAccount'
  | 'setDemoMode'
>;

const DEMO_MODE_KEY = 'ghl_demo_mode';

const getInitialDemoMode = async () => {
  return new Promise<boolean>(resolve => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get([DEMO_MODE_KEY], result => {
        resolve(!!result[DEMO_MODE_KEY]);
      });
    } else {
      resolve(false);
    }
  });
};

export const useOverlayStore = create<OverlayStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      setAuthenticated: (isAuthenticated: boolean, user?: GHLUser | null, account?: GHLAccount | null) => {
        set({ isAuthenticated, user: user ?? null, account: account ?? null });
      },

      setAttributionData: (attributionData: AttributionData[]) => {
        set({ attributionData, isLoading: false });
      },

      updateFilters: (newFilters: Partial<AttributionFilter>) => {
        const currentFilters = get().attributionFilter;
        set({
          attributionFilter: { ...currentFilters, ...newFilters }
        });
      },

      setDateRange: (selectedDateRange: DateRange) => {
        set({ selectedDateRange });
      },

      setPipelines: (pipelines: GHLPipeline[]) => {
        set({ pipelines });
      },

      setSyncStatus: (syncStatus: SyncStatus) => {
        set({ syncStatus });
      },

      addError: (error: ErrorState) => {
        const errors = get().errors;
        set({ 
          errors: [...errors, error].slice(-10) // Keep only last 10 errors
        });
      },

      clearErrors: () => {
        set({ errors: [] });
      },

      setLoading: (isLoading: boolean) => {
        set({ isLoading });
      },

      setCollapsed: (isCollapsed: boolean) => {
        set({ isCollapsed });
      },

      setActiveTab: (activeTab: 'overview' | 'campaigns' | 'settings' | 'debug') => {
        set({ activeTab });
      },

      setTheme: (theme: 'light' | 'dark') => {
        set({ theme });
        
        // Apply theme to document
        document.documentElement.classList.toggle('dark', theme === 'dark');
      },

      setDebugMode: (debugMode: boolean) => {
        set({ debugMode });
      },

      setRefreshing: (isRefreshing: boolean) => {
        set({ isRefreshing });
      },

      updateLastSync: () => {
        set({ lastSync: new Date().toISOString() });
      },

      setAccount: (account: GHLAccount | null) => {
        set({ account });
      },

      setDemoMode: (enabled: boolean) => {
        set({ demoMode: enabled });
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
          chrome.storage.sync.set({ [DEMO_MODE_KEY]: enabled });
        }
      },

      reset: () => {
        set(initialState);
      }
    }),
    {
      name: 'ghl-overlay-store',
      partialize: (state) => ({
        // Persist only UI preferences, not data
        theme: state.theme,
        debugMode: state.debugMode,
        isCollapsed: state.isCollapsed,
        activeTab: state.activeTab,
        attributionFilter: state.attributionFilter,
        selectedDateRange: state.selectedDateRange,
        demoMode: state.demoMode
      }),
      // On rehydrate, sync demoMode from chrome.storage.sync
      onRehydrateStorage: () => async (state) => {
        const demoMode = await getInitialDemoMode();
        if (demoMode !== state?.demoMode) {
          state.demoMode = demoMode;
        }
      }
    }
  )
);

// Selectors for computed values
export const useOverlaySelectors = () => {
  const store = useOverlayStore();
  
  return {
    // Total metrics across all campaigns
    totalSpend: store.attributionData.reduce((sum, data) => sum + data.totalSpend, 0),
    totalLeads: store.attributionData.reduce((sum, data) => sum + data.conversionCount, 0),
    totalRevenue: store.attributionData.reduce((sum, data) => sum + data.totalOpportunityValue, 0),
    
    // Average metrics
    averageROAS: store.attributionData.length > 0 
      ? store.attributionData.reduce((sum, data) => sum + data.roas, 0) / store.attributionData.length
      : 0,
    
    averageCPL: store.attributionData.length > 0
      ? store.attributionData.reduce((sum, data) => sum + data.costPerLead, 0) / store.attributionData.length
      : 0,
    
    // Filtered campaigns
    filteredCampaigns: store.attributionData.filter(data => {
      const filters = store.attributionFilter;
      
      // Apply pipeline filter if specified
      if (filters.pipelines.length > 0) {
        const hasMatchingPipeline = data.opportunities.some(opp => 
          filters.pipelines.includes(opp.pipelineId)
        );
        if (!hasMatchingPipeline) return false;
      }
      
      // Apply value range filter
      if (data.totalOpportunityValue < filters.minValue || data.totalOpportunityValue > filters.maxValue) {
        return false;
      }
      
      return true;
    }),
    
    // Error counts by type
    errorCounts: store.errors.reduce((counts, error) => {
      counts[error.type] = (counts[error.type] || 0) + 1;
      return counts;
    }, {} as Record<string, number>),
    
    // Connection health
    isHealthy: store.isAuthenticated && 
               store.syncStatus?.isConnected && 
               store.errors.filter(e => e.timestamp > new Date(Date.now() - 5 * 60 * 1000).toISOString()).length === 0
  };
}; 