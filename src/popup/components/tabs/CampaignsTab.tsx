import React, { useMemo, useState } from 'react';
import { useOverlayStore } from '../../../overlay/store/overlayStore';
import { AttributionData } from '@/types';
import { LoadingSpinner } from '../../../overlay/components/ui/LoadingSpinner';

interface SortConfig {
  key: keyof AttributionData;
  direction: 'asc' | 'desc';
}

export const CampaignsTab: React.FC = () => {
  const attributionData = useOverlayStore(state => state.attributionData);
  const isLoading = useOverlayStore(state => state.isLoading);
  const error = useOverlayStore(state => state.errors.length > 0 ? state.errors[state.errors.length - 1].message : undefined);
  const [platformFilter, setPlatformFilter] = useState<'all' | 'facebook' | 'youtube'>('all');
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'roas', direction: 'desc' });
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  // Filtering
  const filteredCampaigns = useMemo(() => {
    let data = attributionData;
    if (platformFilter !== 'all') {
      data = data.filter(c => c.platform === platformFilter);
    }
    return data;
  }, [attributionData, platformFilter]);

  // Sorting
  const sortedCampaigns = useMemo(() => {
    const sorted = [...filteredCampaigns].sort((a, b) => {
      const aValue = a[sortConfig.key] ?? 0;
      const bValue = b[sortConfig.key] ?? 0;
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredCampaigns, sortConfig]);

  // Handlers
  const handleSort = (key: keyof AttributionData) => {
    setSortConfig(prev => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'desc' };
    });
  };

  const handleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  if (isLoading) {
    return (
      <div className="ghl-tab-loading">
        <LoadingSpinner size="medium" label="Loading campaign data..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="ghl-tab-error">
        <h3>Error Loading Campaigns</h3>
        <p>{error}</p>
        <button className="ghl-retry-button" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  if (!sortedCampaigns || sortedCampaigns.length === 0) {
    return (
      <div className="ghl-tab-empty">
        <h3>No Campaigns Available</h3>
        <p>No campaigns found in the current view.</p>
      </div>
    );
  }

  return (
    <div className="ghl-campaigns-tab">
      <div className="ghl-card ghl-campaigns-header flex flex-col gap-2 mb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Campaign Attribution</h3>
          <div className="flex gap-2">
            <select
              className="ghl-filter-select border rounded px-2 py-1 text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
              value={platformFilter}
              onChange={e => setPlatformFilter(e.target.value as 'all' | 'facebook' | 'youtube')}
              aria-label="Filter by platform"
            >
              <option value="all">All Platforms</option>
              <option value="facebook">Facebook</option>
              <option value="youtube">YouTube</option>
            </select>
            <select
              className="ghl-sort-select border rounded px-2 py-1 text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
              value={sortConfig.key}
              onChange={e => handleSort(e.target.value as keyof AttributionData)}
              aria-label="Sort by metric"
            >
              <option value="roas">Sort by ROAS</option>
              <option value="totalSpend">Sort by Spend</option>
              <option value="conversionCount">Sort by Leads</option>
              <option value="totalOpportunityValue">Sort by Value</option>
              <option value="costPerLead">Sort by CPL</option>
            </select>
          </div>
        </div>
      </div>
      <div className="ghl-table-card">
        <div className="ghl-table-header" role="rowgroup">
          <div className="ghl-table-cell" role="columnheader">Campaign</div>
          <div className="ghl-table-cell" role="columnheader">Platform</div>
          <div className="ghl-table-cell" role="columnheader">Spend</div>
          <div className="ghl-table-cell" role="columnheader">Leads</div>
          <div className="ghl-table-cell" role="columnheader">Value</div>
          <div className="ghl-table-cell" role="columnheader">ROAS</div>
          <div className="ghl-table-cell" role="columnheader">CPL</div>
          <div className="ghl-table-cell" role="columnheader">Expand</div>
        </div>
        <div className="ghl-table-body" role="rowgroup">
          {sortedCampaigns.map((campaign, index) => (
            <React.Fragment key={campaign.campaignId}>
              <div
                className={`ghl-table-row${expandedIndex === index ? ' expanded' : ''}`}
                role="row"
                tabIndex={0}
                aria-expanded={expandedIndex === index}
                onClick={() => handleExpand(index)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') handleExpand(index); }}
              >
                <div className="ghl-table-cell ghl-campaign-name font-medium">{campaign.campaignName}</div>
                <div className="ghl-table-cell">{campaign.platform.charAt(0).toUpperCase() + campaign.platform.slice(1)}</div>
                <div className="ghl-table-cell">${campaign.totalSpend.toFixed(2)}</div>
                <div className="ghl-table-cell">{campaign.conversionCount}</div>
                <div className="ghl-table-cell">${campaign.totalOpportunityValue.toFixed(2)}</div>
                <div className="ghl-table-cell">{campaign.roas.toFixed(2)}x</div>
                <div className="ghl-table-cell">${campaign.costPerLead.toFixed(2)}</div>
                <div className="ghl-table-cell">
                  <button
                    className="ghl-expand-btn"
                    aria-label={expandedIndex === index ? 'Collapse details' : 'Expand details'}
                    tabIndex={-1}
                  >
                    {expandedIndex === index ? '-' : '+'}
                  </button>
                </div>
              </div>
              {expandedIndex === index && (
                <div className="ghl-table-row ghl-campaign-details" role="row">
                  <div className="ghl-table-cell ghl-campaign-details-cell">
                    <div className="mb-1"><strong>Date Range:</strong> {campaign.dateRange.start} - {campaign.dateRange.end}</div>
                    <div className="mb-1"><strong>Impressions:</strong> {campaign.totalImpressions}</div>
                    <div className="mb-1"><strong>Clicks:</strong> {campaign.totalClicks}</div>
                    <div className="mb-1"><strong>Lead Value:</strong> ${campaign.leadValue.toFixed(2)}</div>
                    <div><strong>Opportunities:</strong> {campaign.opportunities.length}</div>
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}; 