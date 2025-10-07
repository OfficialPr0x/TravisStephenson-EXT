import React from 'react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { useOverlayStore } from '../../store/overlayStore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

export interface OverviewTabProps {
  isLoading: boolean;
  attributionData?: any[];
  error?: string;
  onManualSync: () => Promise<void>;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  isLoading,
  attributionData = [],
  error,
  onManualSync
}) => {
  const user = useOverlayStore(state => state.user);
  const account = useOverlayStore(state => state.account);

  if (isLoading) {
    return (
      <div className="ghl-tab-loading">
        <LoadingSpinner size="medium" label="Loading attribution data..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="ghl-tab-error">
        <h3>Error Loading Data</h3>
        <p>{error}</p>
        <button className="ghl-retry-button" onClick={onManualSync}>Retry</button>
      </div>
    );
  }

  if (!attributionData || attributionData.length === 0) {
    return (
      <div className="ghl-tab-empty">
        <h3>No Attribution Data Available</h3>
        <p>No campaigns found or no attribution data available for the current view.</p>
        <button className="ghl-retry-button" onClick={onManualSync}>Sync Data</button>
      </div>
    );
  }

  // Calculate summary metrics
  const totalSpend = attributionData.reduce((sum: number, item: any) => sum + (item.totalSpend || 0), 0);
  const totalOpportunityValue = attributionData.reduce((sum: number, item: any) => sum + (item.totalOpportunityValue || 0), 0);
  const totalLeads = attributionData.reduce((sum: number, item: any) => sum + (item.conversionCount || 0), 0);
  const roas = totalSpend > 0 ? totalOpportunityValue / totalSpend : 0;
  const costPerLead = totalLeads > 0 ? totalSpend / totalLeads : 0;

  // Insights
  const topCampaign = attributionData.reduce((top: any, curr: any) => (curr.roas > (top?.roas || 0) ? curr : top), null);
  const roasDrop = attributionData.find((c: any) => c.roas < 1);
  const anomaly = attributionData.find((c: any) => c.conversionCount > 0 && c.totalSpend === 0);

  return (
    <div className="ghl-overview-tab">
      {/* User/Account Info */}
      {(user || account) && (
        <div className="ghl-user-account-info">
          {user && (
            <div className="ghl-user-info">
              {user.avatarUrl && <img src={user.avatarUrl} alt="avatar" className="ghl-user-avatar" />}
              <div>
                <div className="ghl-user-name">{user.name}</div>
                <div className="ghl-user-email">{user.email}</div>
              </div>
            </div>
          )}
          {account && (
            <div className="ghl-account-info">
              <div className="ghl-account-name">{account.name}</div>
              {account.organizationName && <div className="ghl-account-org">Org: {account.organizationName}</div>}
              {account.plan && <div className="ghl-account-plan">Plan: {account.plan}</div>}
            </div>
          )}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="ghl-summary-metrics">
        <div className="ghl-metric-card">
          <h4 className="ghl-metric-title">ROAS</h4>
          <div className="ghl-metric-value">{roas.toFixed(2)}x</div>
        </div>
        <div className="ghl-metric-card">
          <h4 className="ghl-metric-title">Total Spend</h4>
          <div className="ghl-metric-value">${totalSpend.toFixed(2)}</div>
        </div>
        <div className="ghl-metric-card">
          <h4 className="ghl-metric-title">Opportunity Value</h4>
          <div className="ghl-metric-value">${totalOpportunityValue.toFixed(2)}</div>
        </div>
        <div className="ghl-metric-card">
          <h4 className="ghl-metric-title">Cost Per Lead</h4>
          <div className="ghl-metric-value">${costPerLead.toFixed(2)}</div>
        </div>
      </div>

      {/* Insight Cards */}
      <div className="ghl-insight-cards">
        {topCampaign && (
          <div className="ghl-insight-card top-campaign">
            <strong>Top Campaign:</strong> {topCampaign.campaignName} ({topCampaign.roas.toFixed(2)}x ROAS)
          </div>
        )}
        {roasDrop && (
          <div className="ghl-insight-card roas-drop">
            <strong>ROAS Drop:</strong> {roasDrop.campaignName} (ROAS: {roasDrop.roas.toFixed(2)})
          </div>
        )}
        {anomaly && (
          <div className="ghl-insight-card anomaly">
            <strong>Anomaly:</strong> {anomaly.campaignName} (Leads: {anomaly.conversionCount}, Spend: $0)
          </div>
        )}
      </div>

      {/* Campaign Performance Chart */}
      <div className="ghl-chart-container">
        <h3 className="ghl-chart-title">Campaign Performance</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={attributionData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="campaignName" angle={-20} textAnchor="end" height={60} interval={0} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="roas" fill="#22c55e" name="ROAS" />
            <Bar dataKey="totalSpend" fill="#3b82f6" name="Spend" />
            <Bar dataKey="conversionCount" fill="#f59e42" name="Leads" />
          </BarChart>
        </ResponsiveContainer>
        <button className="ghl-sync-button" onClick={onManualSync}>
          Refresh Data
        </button>
      </div>
    </div>
  );
}; 