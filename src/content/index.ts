console.log('GHL Attribution Overlay content script loaded');
console.log('[ContentScript] Loaded');

let overlayVisible = false;
let overlayElement: HTMLDivElement | null = null;

// Add this attribution data model
interface AttributionData {
  platform: string;
  campaignId?: string;
  campaignName?: string;
  adsetId?: string;
  adsetName?: string;
  adId?: string;
  adName?: string;
  clickId?: string;
  source?: string;
  medium?: string;
  landingPage: string;
  timestamp: number;
  utmParams: Record<string, string>;
}

// Function to extract UTM parameters
function extractUtmParams(): Record<string, string> {
  const utmParams: Record<string, string> = {};
  const urlParams = new URLSearchParams(window.location.search);
  
  ['source', 'medium', 'campaign', 'term', 'content'].forEach(param => {
    const value = urlParams.get(`utm_${param}`);
    if (value) utmParams[`utm_${param}`] = value;
  });
  
  return utmParams;
}

// Function to detect the ad platform
function detectPlatform(): string {
  const host = window.location.hostname;
  
  if (host.includes('facebook') || host.includes('fb.com')) {
    return 'Facebook';
  } else if (host.includes('youtube') || host.includes('google')) {
    return 'Google/YouTube';
  } else if (host.includes('linkedin')) {
    return 'LinkedIn';
  } else if (host.includes('twitter') || host.includes('x.com')) {
    return 'Twitter/X';
  } else if (host.includes('tiktok')) {
    return 'TikTok';
  }
  
  return 'Unknown';
}

// Collect attribution data
function collectAttributionData(): AttributionData {
  const platform = detectPlatform();
  const utmParams = extractUtmParams();
  
  // Extract campaign IDs from URL or page
  let campaignId = '';
  let adsetId = '';
  let adId = '';
  
  // Facebook-specific extraction
  if (platform === 'Facebook') {
    // Look for campaign IDs in URL or DOM
    const campaignMatch = window.location.href.match(/campaign_id=(\d+)/);
    if (campaignMatch) campaignId = campaignMatch[1];
    
    const adsetMatch = window.location.href.match(/adset_id=(\d+)/);
    if (adsetMatch) adsetId = adsetMatch[1];
    
    const adMatch = window.location.href.match(/ad_id=(\d+)/);
    if (adMatch) adId = adMatch[1];
  }
  
  // Google-specific extraction
  if (platform === 'Google/YouTube') {
    // Extract Google campaign parameters
    const campaignMatch = window.location.href.match(/campaignid=(\d+)/i);
    if (campaignMatch) campaignId = campaignMatch[1];
  }
  
  return {
    platform,
    campaignId,
    adsetId,
    adId,
    clickId: utmParams.utm_id || '',
    source: utmParams.utm_source || '',
    medium: utmParams.utm_medium || '',
    landingPage: window.location.href,
    timestamp: Date.now(),
    utmParams
  };
}

// Optimize overlay creation and rendering
// Add this to your content script

// Use a throttled function for data collection
function throttle<T extends (...args: any[]) => any>(func: T, limit: number): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return function(this: any, ...args: Parameters<T>): void {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Throttled data collection
const throttledCollectData = throttle(collectAttributionData, 1000);

// Use Shadow DOM for style isolation
function createOverlayWithShadowDOM() {
  if (overlayElement) return;
  
  // Create container element
  const container = document.createElement('div');
  container.id = 'ghl-attribution-container';
  document.body.appendChild(container);
  
  // Attach shadow DOM
  const shadow = container.attachShadow({ mode: 'closed' });
  
  // Create overlay inside shadow DOM
  overlayElement = document.createElement('div');
  overlayElement.id = 'ghl-attribution-overlay';
  
  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    #ghl-attribution-overlay {
      position: fixed;
      top: 20px;
      right: 20px;
      width: 350px;
      background: #2563eb;
      color: white;
      padding: 15px;
      border-radius: 8px;
      z-index: 9999999;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      font-family: Arial, sans-serif;
      display: none;
    }
    /* Add more styles here */
  `;
  
  shadow.appendChild(style);
  shadow.appendChild(overlayElement);
  
  // Rest of your overlay creation code...
}

// Update the overlay creation function
function createOverlay() {
  if (overlayElement) return;
  
  const attributionData = collectAttributionData();
  
  overlayElement = document.createElement('div');
  overlayElement.id = 'ghl-attribution-overlay';
  overlayElement.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 350px;
    background: #2563eb;
    color: white;
    padding: 15px;
    border-radius: 8px;
    z-index: 9999999;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    font-family: Arial, sans-serif;
    display: none;
  `;
  
  overlayElement.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
      <h3 style="margin: 0; font-size: 16px; font-weight: bold;">GHL Attribution</h3>
      <button id="ghl-close-overlay" style="background: none; border: none; color: white; cursor: pointer;">✕</button>
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <p style="margin: 0; font-size: 14px;"><strong>Platform:</strong> ${attributionData.platform}</p>
      <p style="margin: 5px 0 0; font-size: 14px;"><strong>URL:</strong> ${attributionData.landingPage.substring(0, 25)}...</p>
      <p style="margin: 5px 0 0; font-size: 14px;"><strong>Time:</strong> ${new Date(attributionData.timestamp).toLocaleString()}</p>
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <h4 style="margin: 0 0 8px; font-size: 14px; color: white;">Campaign Details</h4>
      ${attributionData.campaignId ? `<p style="margin: 0; font-size: 12px;"><strong>Campaign ID:</strong> ${attributionData.campaignId}</p>` : ''}
      ${attributionData.adsetId ? `<p style="margin: 5px 0 0; font-size: 12px;"><strong>Adset ID:</strong> ${attributionData.adsetId}</p>` : ''}
      ${attributionData.adId ? `<p style="margin: 5px 0 0; font-size: 12px;"><strong>Ad ID:</strong> ${attributionData.adId}</p>` : ''}
      ${attributionData.clickId ? `<p style="margin: 5px 0 0; font-size: 12px;"><strong>Click ID:</strong> ${attributionData.clickId}</p>` : ''}
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <h4 style="margin: 0 0 8px; font-size: 14px; color: white;">UTM Parameters</h4>
      ${Object.entries(attributionData.utmParams).map(([key, value]) => 
        `<p style="margin: 0 0 5px; font-size: 12px;"><strong>${key}:</strong> ${value}</p>`
      ).join('') || '<p style="margin: 0; font-size: 12px; color: rgba(255,255,255,0.7);">No UTM parameters found</p>'}
    </div>
    
    <div style="display: flex; gap: 10px;">
      <button id="ghl-refresh-data" style="flex: 1; padding: 8px; background: white; color: #2563eb; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
        Refresh Data
      </button>
      <button id="ghl-simulate-data" style="flex: 1; padding: 8px; background: rgba(255,255,255,0.2); color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
        Simulate Data
      </button>
    </div>
  `;
  
  document.body.appendChild(overlayElement);
  
  // Add event listeners
  document.getElementById('ghl-close-overlay')?.addEventListener('click', () => {
    toggleOverlay(false);
  });
  
  document.getElementById('ghl-refresh-data')?.addEventListener('click', () => {
    updateAttributionData();
  });
  
  document.getElementById('ghl-simulate-data')?.addEventListener('click', () => {
    simulateAttributionData();
  });
  
  console.log('GHL Attribution Overlay created with real-time data');
}

// Function to update the attribution data in the overlay
function updateAttributionData() {
  if (!overlayElement) return;
  
  const attributionData = collectAttributionData();
  console.log('Updated attribution data:', attributionData);
  
  // Send data to background for storage/processing
  chrome.runtime.sendMessage({
    action: 'STORE_ATTRIBUTION_DATA',
    data: attributionData
  });
  
  // Recreate the overlay with fresh data
  if (overlayElement && overlayElement.parentNode === document.body) {
    document.body.removeChild(overlayElement);
  }
  overlayElement = null;
  createOverlay();
  toggleOverlay(true);
}

// Function to simulate rich attribution data for testing
function simulateAttributionData() {
  if (!overlayElement) return;
  
  const platforms = ['Facebook', 'Google/YouTube', 'LinkedIn', 'Twitter/X', 'TikTok'];
  const platform = platforms[Math.floor(Math.random() * platforms.length)];
  
  const simulatedData: AttributionData = {
    platform,
    campaignId: `camp_${Math.floor(10000000 + Math.random() * 90000000)}`,
    campaignName: ['Brand Awareness', 'Lead Generation', 'Website Traffic', 'Conversion'][Math.floor(Math.random() * 4)],
    adsetId: `adset_${Math.floor(10000000 + Math.random() * 90000000)}`,
    adsetName: ['Desktop Users', 'Mobile Users', 'Retargeting', 'Lookalike'][Math.floor(Math.random() * 4)],
    adId: `ad_${Math.floor(10000000 + Math.random() * 90000000)}`,
    adName: ['Video Ad', 'Carousel Ad', 'Image Ad', 'Collection Ad'][Math.floor(Math.random() * 4)],
    clickId: `click_${Math.floor(10000000 + Math.random() * 90000000)}`,
    source: platform.toLowerCase(),
    medium: ['cpc', 'display', 'social', 'email'][Math.floor(Math.random() * 4)],
    landingPage: window.location.href,
    timestamp: Date.now(),
    utmParams: {
      utm_source: platform.toLowerCase(),
      utm_medium: ['cpc', 'display', 'social', 'email'][Math.floor(Math.random() * 4)],
      utm_campaign: ['summer_sale', 'new_product', 'brand_awareness', 'lead_gen'][Math.floor(Math.random() * 4)],
      utm_content: ['header', 'footer', 'sidebar', 'popup'][Math.floor(Math.random() * 4)],
      utm_term: ['buy+now', 'learn+more', 'sign+up', 'free+trial'][Math.floor(Math.random() * 4)]
    }
  };
  
  console.log('Simulated attribution data:', simulatedData);
  
  // Update the overlay with simulated data
  overlayElement.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
      <h3 style="margin: 0; font-size: 16px; font-weight: bold;">GHL Attribution (Simulated)</h3>
      <button id="ghl-close-overlay" style="background: none; border: none; color: white; cursor: pointer;">✕</button>
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <p style="margin: 0; font-size: 14px;"><strong>Platform:</strong> ${simulatedData.platform}</p>
      <p style="margin: 5px 0 0; font-size: 14px;"><strong>URL:</strong> ${simulatedData.landingPage.substring(0, 25)}...</p>
      <p style="margin: 5px 0 0; font-size: 14px;"><strong>Time:</strong> ${new Date(simulatedData.timestamp).toLocaleString()}</p>
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <h4 style="margin: 0 0 8px; font-size: 14px; color: white;">Campaign Details</h4>
      <p style="margin: 0; font-size: 12px;"><strong>Campaign ID:</strong> ${simulatedData.campaignId}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Campaign Name:</strong> ${simulatedData.campaignName}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Adset ID:</strong> ${simulatedData.adsetId}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Adset Name:</strong> ${simulatedData.adsetName}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Ad ID:</strong> ${simulatedData.adId}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Ad Name:</strong> ${simulatedData.adName}</p>
      <p style="margin: 5px 0 0; font-size: 12px;"><strong>Click ID:</strong> ${simulatedData.clickId}</p>
    </div>
    
    <div style="padding: 10px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-bottom: 10px;">
      <h4 style="margin: 0 0 8px; font-size: 14px; color: white;">UTM Parameters</h4>
      ${Object.entries(simulatedData.utmParams).map(([key, value]) => 
        `<p style="margin: 0 0 5px; font-size: 12px;"><strong>${key}:</strong> ${value}</p>`
      ).join('')}
    </div>
    
    <div style="display: flex; gap: 10px;">
      <button id="ghl-refresh-data" style="flex: 1; padding: 8px; background: white; color: #2563eb; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
        Refresh Data
      </button>
      <button id="ghl-simulate-data" style="flex: 1; padding: 8px; background: rgba(255,255,255,0.2); color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
        Simulate Data
      </button>
    </div>
  `;
  
  // Re-add event listeners
  document.getElementById('ghl-close-overlay')?.addEventListener('click', () => {
    toggleOverlay(false);
  });
  
  document.getElementById('ghl-refresh-data')?.addEventListener('click', () => {
    updateAttributionData();
  });
  
  document.getElementById('ghl-simulate-data')?.addEventListener('click', () => {
    simulateAttributionData();
  });
  
  // Send simulated data to background for testing
  chrome.runtime.sendMessage({
    action: 'STORE_ATTRIBUTION_DATA',
    data: simulatedData
  });
}

// Toggle overlay visibility
function toggleOverlay(show?: boolean) {
  if (!overlayElement) {
    createOverlay();
  }
  
  if (show === undefined) {
    overlayVisible = !overlayVisible;
  } else {
    overlayVisible = show;
  }
  
  if (overlayElement) {
    overlayElement.style.display = overlayVisible ? 'block' : 'none';
  }
  
  console.log('GHL Attribution Overlay visibility:', overlayVisible);
  return { success: true, isActive: overlayVisible };
}

// Initialize overlay on page load
window.addEventListener('load', () => {
  createOverlay();
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[ContentScript] Received message:', message);
  
  if (message.action === 'TOGGLE_OVERLAY') {
    const result = toggleOverlay();
    sendResponse(result);
  }
  
  if (message.action === 'GET_OVERLAY_STATE') {
    sendResponse({ isActive: overlayVisible });
  }
  
  return true; // Keep the message channel open
});

// Also listen for DOM events as a fallback
document.addEventListener('GHL_TOGGLE_OVERLAY', () => {
  console.log('GHL Attribution: DOM event received to toggle overlay');
  toggleOverlay();
});

console.log('GHL Attribution: Content script fully initialized'); 