# GHL Attribution Overlay

Enterprise-grade Chrome Extension for performance marketers to overlay GoHighLevel (GHL) attribution data on Facebook Ads Manager and YouTube Ads Dashboard.

## ✨ Features

- **🎯 Real-Time Attribution**: See true ROI and lead attribution directly in Facebook Ads Manager and YouTube Ads Dashboard
- **🔐 Secure OAuth**: Enterprise-grade authentication with GHL OAuth 2.0
- **⚡ Live Data Sync**: Auto-refresh every 5 minutes with manual sync controls
- **🎨 Modern UI**: Clean, responsive interface with dark/light mode toggle
- **📊 Advanced Filtering**: Filter by pipeline, stage, tags, value ranges, and sources
- **🚀 Performance Optimized**: Intelligent caching, rate limiting, and retry logic
- **🛠 Debug Panel**: Comprehensive debugging tools for troubleshooting

## 🚀 Quick Start

### Prerequisites

- Chrome Browser (v88+)
- GoHighLevel account with API access
- Facebook Ads Manager or YouTube Ads Dashboard access

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ghl-attribution-overlay
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure GHL OAuth**
   
   Update `manifest.json` with your GHL OAuth credentials:
   ```json
   {
     "oauth2": {
       "client_id": "YOUR_GHL_CLIENT_ID",
       "scopes": [
         "https://www.gohighlevel.com/oauth/scopes/opportunities.read",
         "https://www.gohighlevel.com/oauth/scopes/pipelines.read",
         "https://www.gohighlevel.com/oauth/scopes/campaigns.read"
       ]
     }
   }
   ```

4. **Build the extension**
   ```bash
   # Development build with hot reload
   npm run dev
   
   # Production build
   npm run build
   ```

5. **Load in Chrome**
   - Open Chrome Extensions (`chrome://extensions/`)
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `dist` folder

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```env
GHL_CLIENT_ID=your_ghl_client_id
GHL_CLIENT_SECRET=your_ghl_client_secret
NODE_ENV=development
```

### Build Configuration

The extension supports multiple build environments:

- **Development**: Source maps, hot reload, debug logging
- **Production**: Minified, optimized, no source maps

## 📖 Usage

### Initial Setup

1. **Install Extension**: Load the extension in Chrome
2. **Authenticate**: Click the extension icon and connect to GHL
3. **Navigate**: Go to Facebook Ads Manager or YouTube Ads Dashboard
4. **View Attribution**: The overlay will automatically appear

### Interface Overview

#### Floating Button
- **Blue Circle**: Extension is active and healthy
- **Pulsing**: Data is syncing
- **Red Ring**: Connection issues detected

#### Main Panel
- **Overview Tab**: Summary metrics and ROAS
- **Campaigns Tab**: Detailed campaign attribution
- **Settings Tab**: Filters, sync preferences, theme
- **Debug Tab**: Logs, performance metrics, troubleshooting

### Attribution Correlation

The extension uses multiple strategies to match campaigns:

1. **UTM Parameter Matching**: Exact match on `utm_campaign`, `utm_source`
2. **Campaign Name Fuzzy Matching**: Intelligent string similarity
3. **Source-Based Attribution**: Broader platform-based correlation
4. **Manual Override**: Custom mapping capabilities

## 🎯 Attribution Logic

### Matching Strategies

```typescript
// 1. Exact UTM Match
utm_campaign = "Summer Sale 2024"
utm_medium = "facebook" | "youtube"

// 2. Fuzzy Name Match (70% similarity threshold)
campaign_name = "Summer Sale FB Campaign"
ghl_source = "Summer Sale"

// 3. Platform Indicators
facebook: ["facebook", "fb", "meta"]
youtube: ["youtube", "yt", "google", "video"]
```

### Calculated Metrics

- **ROAS**: Total Opportunity Value ÷ Ad Spend
- **Cost Per Lead**: Ad Spend ÷ Total Opportunities
- **Lead Value**: Total Opportunity Value ÷ Total Opportunities
- **Conversion Rate**: Total Opportunities ÷ Total Clicks

## 🏗 Architecture

### Project Structure

```
src/
├── background/          # Service worker
├── content/            # Content script injection
├── overlay/            # React overlay app
│   ├── components/     # UI components
│   ├── store/         # Zustand state management
│   └── utils/         # Utilities
├── popup/             # Extension popup
├── services/          # Core business logic
│   ├── auth.ts        # OAuth authentication
│   ├── ghl-api.ts     # GHL API client
│   ├── platform-detector.ts  # FB/YT detection
│   └── attribution-engine.ts # Attribution correlation
└── types/             # TypeScript definitions
```

### Technology Stack

- **Frontend**: React 18, TypeScript, TailwindCSS
- **State Management**: Zustand with persistence
- **Build Tool**: Webpack 5 with TypeScript
- **Testing**: Jest with Chrome extension mocks
- **API Client**: Axios with retry logic and rate limiting

## 🔒 Security

### Data Protection

- **OAuth 2.0**: Secure token-based authentication
- **Token Refresh**: Automatic token renewal
- **Local Storage**: Encrypted sensitive data storage
- **HTTPS Only**: All API communications use HTTPS
- **CSP**: Content Security Policy enforcement

### Privacy

- **No Data Collection**: No user data is collected or transmitted to third parties
- **Local Processing**: All attribution calculations happen locally
- **Minimal Permissions**: Only requests necessary Chrome permissions

## 🚀 Performance

### Optimization Features

- **Intelligent Caching**: 5-minute cache for attribution data
- **Rate Limiting**: Respects GHL API rate limits
- **Lazy Loading**: Components load on demand
- **Debounced Updates**: Prevents excessive API calls
- **Background Sync**: Non-blocking data updates

### Monitoring

```typescript
// Performance metrics tracked:
- API response times
- DOM injection performance
- Memory usage
- Error rates
- Cache hit rates
```

## 🐛 Debugging

### Debug Panel

Access via Settings → Debug Mode:

- **API Logs**: Request/response logging
- **Performance Metrics**: Timing and memory usage
- **Error Tracking**: Detailed error information
- **Cache Status**: Cache hit/miss statistics
- **DOM Inspector**: Platform detection details

### Common Issues

#### Authentication Problems
```bash
# Check OAuth configuration
Console → Application → Storage → Local Storage
# Look for: ghl_token, isAuthenticated
```

#### Attribution Not Showing
```bash
# Verify platform detection
Console → "GHL Attribution Overlay: Detected platform"
# Check: Campaign extraction success
```

#### Rate Limiting
```bash
# Monitor API usage
Console → "GHL API: Rate limit remaining"
# Adjust sync frequency in settings
```

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### E2E Testing
```bash
# Manual testing checklist:
1. Install extension
2. Authenticate with GHL
3. Navigate to FB Ads Manager
4. Verify overlay injection
5. Check attribution data display
6. Test filtering functionality
7. Validate sync operations
```

### QA Checklist

- [ ] DOM injection on Facebook Ads Manager
- [ ] DOM injection on YouTube Ads Dashboard  
- [ ] OAuth authentication flow
- [ ] Attribution data correlation accuracy
- [ ] Filter functionality
- [ ] Sync reliability
- [ ] Error handling
- [ ] Performance under load
- [ ] Mobile responsiveness
- [ ] Dark/light theme switching

## 🔄 Development Workflow

### Local Development

1. **Start development server**
   ```bash
   npm run dev
   ```

2. **Load extension in Chrome**
   - Navigate to `chrome://extensions/`
   - Click "Reload" after code changes

3. **Monitor logs**
   ```bash
   # Content script logs
   Console → Filter: "GHL Attribution Overlay"
   
   # Background script logs  
   Extensions → Background Page → Console
   ```

### Build for Production

```bash
# Clean previous builds
npm run clean

# Type check
npm run type-check

# Build production bundle
npm run build

# Test production build
# Load dist/ folder in Chrome
```

## 📝 Contributing

### Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks

### Commit Convention

```bash
feat: add new attribution correlation strategy
fix: resolve Facebook DOM selector issue  
docs: update API integration guide
style: improve overlay responsiveness
refactor: optimize GHL API service
test: add attribution engine unit tests
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Support

### Documentation

- [GHL API Documentation](https://highlevel.stoplight.io/)
- [Chrome Extension API](https://developer.chrome.com/docs/extensions/)
- [Facebook Marketing API](https://developers.facebook.com/docs/marketing-api/)

### Issues

For bug reports and feature requests, please use the GitHub Issues tracker.

### Enterprise Support

For enterprise deployment and custom integrations, contact: [your-email@domain.com]

---

**Built for performance marketers who demand accurate attribution data** 🎯 