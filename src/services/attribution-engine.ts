import { 
  AttributionData, 
  FacebookCampaign, 
  YouTubeCampaign, 
  GHLOpportunity,
  AttributionFilter,
  DateRange 
} from '@/types';
import { GHLApiService } from './ghl-api';

export class AttributionEngine {
  private ghlApi: GHLApiService;
  private cache: Map<string, AttributionData> = new Map();
  private cacheTimeout = 5 * 60 * 1000; // 5 minutes

  constructor(ghlApi: GHLApiService) {
    this.ghlApi = ghlApi;
  }

  async correlateAttributionData(
    campaigns: (FacebookCampaign | YouTubeCampaign)[],
    platform: 'facebook' | 'youtube',
    locationId: string,
    filters: AttributionFilter,
    dateRange: DateRange
  ): Promise<AttributionData[]> {
    const attributionData: AttributionData[] = [];

    for (const campaign of campaigns) {
      try {
        const cacheKey = this.generateCacheKey(campaign.id, platform, locationId, dateRange);
        
        // Check cache first
        if (this.cache.has(cacheKey)) {
          const cachedData = this.cache.get(cacheKey)!;
          if (Date.now() - new Date(cachedData.dateRange.start).getTime() < this.cacheTimeout) {
            attributionData.push(this.applyFilters(cachedData, filters));
            continue;
          }
        }

        // Get opportunities for this campaign
        const opportunities = await this.getOpportunitiesForCampaign(
          campaign,
          platform,
          locationId,
          dateRange
        );

        // Filter opportunities based on criteria
        const filteredOpportunities = this.filterOpportunities(opportunities, filters);

        // Calculate attribution metrics
        const attribution = this.calculateAttributionMetrics(
          campaign,
          platform,
          filteredOpportunities,
          dateRange
        );

        // Cache the result
        this.cache.set(cacheKey, attribution);
        attributionData.push(attribution);

      } catch (error) {
        console.error(`Failed to correlate attribution for campaign ${campaign.name}:`, error);
        
        // Return empty attribution data for failed campaigns
        attributionData.push(this.createEmptyAttribution(campaign, platform, dateRange));
      }
    }

    return attributionData;
  }

  private async getOpportunitiesForCampaign(
    campaign: FacebookCampaign | YouTubeCampaign,
    platform: 'facebook' | 'youtube',
    locationId: string,
    dateRange: DateRange
  ): Promise<GHLOpportunity[]> {
    const utmMedium = platform === 'facebook' ? 'facebook' : 'youtube';
    const dateRangeStr = {
      start: dateRange.start.toISOString().split('T')[0],
      end: dateRange.end.toISOString().split('T')[0]
    };

    // Strategy 1: Exact UTM campaign match
    let opportunities = await this.ghlApi.getOpportunityByUTM(campaign.name);

    // Strategy 2: Campaign name fuzzy matching
    if (opportunities.length === 0) {
      opportunities = await this.ghlApi.getOpportunitiesByCampaignName(campaign.name);
    }

    // Strategy 3: Partial name matching with common variations
    if (opportunities.length === 0) {
      const nameVariations = this.generateNameVariations(campaign.name);
      
      for (const variation of nameVariations) {
        const varOpportunities = await this.ghlApi.getOpportunitiesByCampaignName(variation);
        opportunities.push(...varOpportunities);
        
        if (opportunities.length > 0) break;
      }
    }

    // Strategy 4: Source-based matching for broader attribution
    if (opportunities.length === 0) {
      const allOpportunities = await this.ghlApi.getOpportunities();
      opportunities = allOpportunities.data.filter(opp => {
        return this.isLikelyFromCampaign(opp, campaign, platform);
      });
    }

    return this.deduplicateOpportunities(opportunities);
  }

  private generateNameVariations(campaignName: string): string[] {
    const variations: string[] = [];
    const cleanName = campaignName.toLowerCase().trim();
    
    // Remove common prefixes/suffixes
    const commonPrefixes = ['campaign', 'ad', 'ads', 'promo', 'promotion'];
    const commonSuffixes = ['campaign', 'ad', 'ads', 'v1', 'v2', 'test', 'final'];
    
    let baseName = cleanName;
    
    // Remove prefixes
    for (const prefix of commonPrefixes) {
      if (baseName.startsWith(prefix + ' ')) {
        baseName = baseName.substring(prefix.length + 1);
      }
    }
    
    // Remove suffixes
    for (const suffix of commonSuffixes) {
      if (baseName.endsWith(' ' + suffix)) {
        baseName = baseName.substring(0, baseName.length - suffix.length - 1);
      }
    }
    
    variations.push(baseName);
    
    // Extract key words (remove stop words)
    const stopWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = baseName.split(/\s+/).filter(word => 
      word.length > 2 && !stopWords.includes(word)
    );
    
    if (words.length > 1) {
      // Add combinations of key words
      variations.push(words.join(' '));
      variations.push(words.slice(0, 2).join(' '));
      
      // Add individual significant words
      words.forEach(word => {
        if (word.length > 4) {
          variations.push(word);
        }
      });
    }
    
    // Remove duplicates and empty strings
    return [...new Set(variations)].filter(v => v.length > 0);
  }

  private isLikelyFromCampaign(
    opportunity: GHLOpportunity,
    campaign: FacebookCampaign | YouTubeCampaign,
    platform: 'facebook' | 'youtube'
  ): boolean {
    const oppText = `${opportunity.source} ${opportunity.utmSource} ${opportunity.utmMedium} ${opportunity.utmCampaign}`.toLowerCase();
    const campaignText = campaign.name.toLowerCase();
    
    // Check for platform indicators
    const platformIndicators = platform === 'facebook' ? 
      ['facebook', 'fb', 'meta'] : 
      ['youtube', 'yt', 'google', 'video'];
    
    const hasPlatformIndicator = platformIndicators.some(indicator => 
      oppText.includes(indicator)
    );
    
    if (!hasPlatformIndicator) return false;
    
    // Check for campaign name similarity
    const similarity = this.calculateStringSimilarity(campaignText, oppText);
    return similarity > 0.3; // 30% similarity threshold
  }

  private calculateStringSimilarity(str1: string, str2: string): number {
    const words1 = str1.split(/\s+/);
    const words2 = str2.split(/\s+/);
    
    let commonWords = 0;
    words1.forEach(word => {
      if (words2.some(w => w.includes(word) || word.includes(w))) {
        commonWords++;
      }
    });
    
    return commonWords / Math.max(words1.length, words2.length);
  }

  private filterOpportunities(
    opportunities: GHLOpportunity[],
    filters: AttributionFilter
  ): GHLOpportunity[] {
    return opportunities.filter(opp => {
      // Pipeline filter
      if (filters.pipelines.length > 0 && !filters.pipelines.includes(opp.pipelineId)) {
        return false;
      }
      
      // Stage filter
      if (filters.stages.length > 0 && !filters.stages.includes(opp.pipelineStageId)) {
        return false;
      }
      
      // Tags filter
      if (filters.tags.length > 0) {
        const hasRequiredTag = filters.tags.some(tag => 
          opp.tags.includes(tag)
        );
        if (!hasRequiredTag) return false;
      }
      
      // Value range filter
      if (opp.monetaryValue < filters.minValue || opp.monetaryValue > filters.maxValue) {
        return false;
      }
      
      // Source filter
      if (filters.sources.length > 0) {
        const hasRequiredSource = filters.sources.some(source => 
          opp.source.toLowerCase().includes(source.toLowerCase())
        );
        if (!hasRequiredSource) return false;
      }
      
      return true;
    });
  }

  private calculateAttributionMetrics(
    campaign: FacebookCampaign | YouTubeCampaign,
    platform: 'facebook' | 'youtube',
    opportunities: GHLOpportunity[],
    dateRange: DateRange
  ): AttributionData {
    const totalOpportunityValue = opportunities.reduce((sum, opp) => sum + opp.monetaryValue, 0);
    const conversionCount = opportunities.length;
    
    const spend = 'spend' in campaign ? campaign.spend : campaign.cost;
    const roas = spend > 0 ? totalOpportunityValue / spend : 0;
    const costPerLead = conversionCount > 0 ? spend / conversionCount : 0;
    const leadValue = conversionCount > 0 ? totalOpportunityValue / conversionCount : 0;

    return {
      campaignId: campaign.id,
      campaignName: campaign.name,
      platform,
      totalSpend: spend,
      totalImpressions: campaign.impressions,
      totalClicks: campaign.clicks,
      opportunities,
      totalOpportunityValue,
      conversionCount,
      roas,
      costPerLead,
      leadValue,
      dateRange: {
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString()
      }
    };
  }

  private createEmptyAttribution(
    campaign: FacebookCampaign | YouTubeCampaign,
    platform: 'facebook' | 'youtube',
    dateRange: DateRange
  ): AttributionData {
    const spend = 'spend' in campaign ? campaign.spend : campaign.cost;
    
    return {
      campaignId: campaign.id,
      campaignName: campaign.name,
      platform,
      totalSpend: spend,
      totalImpressions: campaign.impressions,
      totalClicks: campaign.clicks,
      opportunities: [],
      totalOpportunityValue: 0,
      conversionCount: 0,
      roas: 0,
      costPerLead: 0,
      leadValue: 0,
      dateRange: {
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString()
      }
    };
  }

  private applyFilters(attribution: AttributionData, filters: AttributionFilter): AttributionData {
    const filteredOpportunities = this.filterOpportunities(attribution.opportunities, filters);
    
    if (filteredOpportunities.length === attribution.opportunities.length) {
      return attribution; // No change needed
    }
    
    // Recalculate metrics with filtered opportunities
    return this.calculateAttributionMetrics(
      {
        id: attribution.campaignId,
        name: attribution.campaignName,
        spend: attribution.totalSpend,
        cost: attribution.totalSpend,
        impressions: attribution.totalImpressions,
        clicks: attribution.totalClicks
      } as any,
      attribution.platform,
      filteredOpportunities,
      {
        start: new Date(attribution.dateRange.start),
        end: new Date(attribution.dateRange.end)
      }
    );
  }

  private deduplicateOpportunities(opportunities: GHLOpportunity[]): GHLOpportunity[] {
    const seen = new Set<string>();
    return opportunities.filter(opp => {
      if (seen.has(opp.id)) return false;
      seen.add(opp.id);
      return true;
    });
  }

  private generateCacheKey(
    campaignId: string,
    platform: string,
    locationId: string,
    dateRange: DateRange
  ): string {
    return `${campaignId}_${platform}_${locationId}_${dateRange.start.getTime()}_${dateRange.end.getTime()}`;
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
} 