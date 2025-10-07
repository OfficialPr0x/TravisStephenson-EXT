import debounce from 'lodash.debounce';
import { useOverlayStore } from '../store/overlayStore';
import { overlayMessaging } from './messaging';

function isTabActive() {
  return !document.hidden;
}

// Triggers a sync using the current overlay state
export const fetchAttributionData = () => {
  const { user, selectedDateRange, attributionFilter } = useOverlayStore.getState();
  if (!user?.locationId) return;
  overlayMessaging.requestAttributionData({
    locationId: user.locationId,
    filters: attributionFilter,
    dateRange: selectedDateRange,
  });
};

export const smartSync = debounce(
  fetchAttributionData,
  isTabActive() ? 5 * 60 * 1000 : 10 * 60 * 1000
);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    setTimeout(() => smartSync(), 30 * 1000); // 30s delay on tab activation
  }
});

export { isTabActive }; 