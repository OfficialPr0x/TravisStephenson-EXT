import React from 'react';
import { LoadingSpinner } from '../ui/LoadingSpinner';

export interface CampaignsTabProps {
  isLoading: boolean;
  campaigns?: any[];
  error?: string;
}

export const CampaignsTab: React.FC<CampaignsTabProps> = ({
  isLoading,
  campaigns = [],
  error
}) => {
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
        <button className="ghl-retry-button">Retry</button>
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="ghl-tab-empty">
        <h3>No Campaigns Available</h3>
        <p>No campaigns found in the current view.</p>
      </div>
    );
  }

  return (
    <div className="ghl-campaigns-tab">
      <div className="ghl-campaigns-header">
        <h3>Campaign Attribution</h3>
        <div className="ghl-campaigns-filters">
          <select className="ghl-filter-select">
            <option value="all">All Campaigns</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
          <select className="ghl-sort-select">
            <option value="roas">Sort by ROAS</option>
            <option value="spend">Sort by Spend</option>
            <option value="leads">Sort by Leads</option>
          </select>
        </div>
      </div>
      
      <div className="ghl-campaigns-table">
        <div className="ghl-table-header">
          <div className="ghl-table-cell">Campaign</div>
          <div className="ghl-table-cell">Spend</div>
          <div className="ghl-table-cell">Leads</div>
          <div className="ghl-table-cell">Value</div>
          <div className="ghl-table-cell">ROAS</div>
        </div>
        
        <div className="ghl-table-body">
          {campaigns.map((campaign, index) => (
            <div key={campaign.id || index} className="ghl-table-row">
              <div className="ghl-table-cell ghl-campaign-name">{campaign.name || 'Unknown Campaign'}</div>
              <div className="ghl-table-cell">${campaign.totalSpend?.toFixed(2) || '0.00'}</div>
              <div className="ghl-table-cell">{campaign.conversionCount || 0}</div>
              <div className="ghl-table-cell">${campaign.totalOpportunityValue?.toFixed(2) || '0.00'}</div>
              <div className="ghl-table-cell">
                {campaign.roas?.toFixed(2) || '0.00'}x
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}; 